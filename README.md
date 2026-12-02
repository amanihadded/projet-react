# TechLeaf — Plateforme e-commerce fullstack

Boutique de produits high-tech : **React + TypeScript**, **Node.js/Express**, **MongoDB Atlas**, **Stripe**, avec un **espace administrateur** et un **éditeur d'images** intégré.

![Accueil](docs/screenshots/02-accueil.png)

## Fonctionnalités

| Côté client | Côté admin |
|---|---|
| Catalogue, recherche, filtres par catégorie, tri | Tableau de bord (CA, commandes, ventes sur 7 jours, stock faible) |
| Fiche produit (quantité, onglets, favoris) | CRUD produits |
| Panier persistant (MongoDB, expiration auto 7 j) | Éditeur d'image : recadrage, zoom, rotation, miroir, filtres, luminosité/contraste/saturation, fond |
| Paiement Stripe Elements + webhook | Gestion du statut des commandes |
| Confirmation de commande, suivi « Mes commandes » | Liste des utilisateurs |
| Inscription / connexion JWT | Routes protégées par rôle `admin` |

## Architecture

```
projet react/                 (monorepo npm workspaces)
├── backend/                  API REST Express
│   ├── src/
│   │   ├── models/           Product, Cart, Order, User, Image (Mongoose)
│   │   ├── controllers/      logique métier par ressource
│   │   ├── routes/index.js   toutes les routes /api
│   │   ├── services/         stripeService (SDK isolé → mockable), orderService
│   │   ├── middleware/       auth JWT (protect / optionalAuth / adminOnly), erreurs
│   │   ├── app.js            app Express (webhook en raw AVANT express.json)
│   │   ├── server.js         démarrage + connexion Atlas
│   │   ├── seed.js           données de démo + compte admin
│   │   └── dev-memory.js     mode démo sans Atlas (MongoDB en mémoire)
│   └── tests/                Jest + Supertest + mongodb-memory-server
├── frontend/                 React 18 + TypeScript + Vite
│   └── src/
│       ├── api/              client Axios (X-Cart-Id + JWT), services typés
│       ├── context/          CartContext, AuthContext, ToastContext
│       ├── components/       Layout, ProductCard, ImageEditor, ui…
│       ├── pages/            Home, ProductDetails, Cart, Checkout, Confirmation…
│       ├── pages/admin/      Dashboard, Produits, Formulaire + éditeur, Commandes, Utilisateurs
│       └── test/             Vitest + Testing Library
├── .github/workflows/ci.yml  tests → build → images Docker → déploiement
├── docker-compose.yml        mongo + api + front
└── render.yaml               blueprint Render
```

### Flux de paiement

1. Le front envoie l'adresse → `POST /api/payments/create-intent`
2. Le serveur **recalcule le total depuis le panier en base** (le client n'envoie jamais de montant), vérifie le stock, crée la commande `pending`, puis le PaymentIntent Stripe (`metadata.orderId`).
3. Le front confirme la carte avec **Stripe Elements** (`confirmPayment`).
4. Stripe appelle `POST /api/payments/webhook` (signature vérifiée) → commande `paid`, **stock décrémenté**, panier vidé. Traitement idempotent.
5. La page de confirmation interroge `POST /api/payments/verify/:id`, qui re-synchronise avec Stripe si le webhook n'est pas encore arrivé.

### Choix techniques

- **Panier en base, identifié par un UUID** (`X-Cart-Id`) : fonctionne sans compte, survit au rechargement, index TTL pour l'expiration.
- **Images stockées dans MongoDB** (`/api/images/:id`) : le disque de Render est éphémère, les images survivent aux redéploiements.
- **Éditeur d'image en Canvas** (aucune librairie) : l'image retouchée est exportée en Blob puis uploadée (multer, 5 Mo max, types contrôlés).
- **Context API** pour l'état (panier, auth, notifications) : suffisant pour la taille du projet.
- **Vitest** côté front (API compatible Jest, intégré à Vite).

## Installation

Prérequis : Node.js 20+, comptes MongoDB Atlas et Stripe (mode test).

```bash
npm install                         # installe backend + frontend
cp backend/.env.example backend/.env    # puis remplir les valeurs
cp frontend/.env.example frontend/.env
npm run seed                        # produits de démo + admin
npm run dev                         # API :5000 + front :5173
```

Compte admin par défaut : `admin@techshop.dev` / `Admin123!` (modifiable dans `.env`).

**Sans Atlas** (démo rapide) : `npm run dev:memory -w backend` démarre l'API avec une base en mémoire déjà remplie.

### Variables d'environnement

| backend/.env | rôle |
|---|---|
| `MONGO_URI` | chaîne de connexion Atlas |
| `JWT_SECRET` | secret de signature des tokens |
| `CLIENT_URL` | origine(s) autorisée(s) par CORS, séparées par des virgules |
| `STRIPE_SECRET_KEY` | `sk_test_…` |
| `STRIPE_WEBHOOK_SECRET` | `whsec_…` (donné par `stripe listen` ou le dashboard) |
| `CURRENCY` | devise de la boutique : `tnd` (dinar tunisien) |
| `STRIPE_CURRENCY` / `TND_TO_STRIPE_RATE` | Stripe ne supporte pas le TND : le total est converti dans cette devise (`eur`) à ce taux (`0.29`) |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | compte créé par le seed |

| frontend/.env | rôle |
|---|---|
| `VITE_API_URL` | URL de l'API |
| `VITE_STRIPE_PUBLISHABLE_KEY` | `pk_test_…` |

### Webhook en local

```bash
stripe login
npm run stripe:listen     # = stripe listen --forward-to localhost:5000/api/payments/webhook
```
Copier le `whsec_…` affiché dans `STRIPE_WEBHOOK_SECRET`. Carte de test : `4242 4242 4242 4242`, date future, CVC quelconque.

## Tests

```bash
npm test                  # tout
npm run test:backend      # 33 tests — Jest + Supertest, Stripe mocké, MongoDB en mémoire
npm run test:frontend     # 20 tests — Vitest + Testing Library
```

## Docker & CI/CD

- `docker compose up --build` → front sur http://localhost:8080, API sur :5000, MongoDB local.
- GitHub Actions (`.github/workflows/ci.yml`) : tests backend, tests + build frontend, build des images Docker, puis déploiement sur `main` (Deploy Hook Render via le secret `RENDER_DEPLOY_HOOK`; Vercel via son intégration GitHub).

## Déploiement

**Backend → Render** : New Web Service, root `backend`, build `npm install`, start `node src/server.js` (ou utiliser `render.yaml`). Renseigner les variables d'environnement, avec `CLIENT_URL` = URL Vercel. Dans MongoDB Atlas, autoriser l'accès réseau (`0.0.0.0/0`). Lancer le seed une fois.

**Webhook Stripe en production** : Dashboard Stripe → Developers → Webhooks → endpoint `https://<api>.onrender.com/api/payments/webhook`, événements `payment_intent.succeeded` et `payment_intent.payment_failed` → copier le secret dans Render.

**Frontend → Vercel** : importer le dépôt, root `frontend`, framework Vite, variables `VITE_API_URL` et `VITE_STRIPE_PUBLISHABLE_KEY`. `vercel.json` gère les routes SPA.

## API (résumé)

| Méthode | Route | Accès |
|---|---|---|
| GET | `/api/products?category&search&sort&page` | public |
| GET | `/api/products/:id` | public |
| POST/PUT/DELETE | `/api/products[/:id]` | admin |
| GET/POST/PATCH/DELETE | `/api/cart`, `/api/cart/items[/:productId]` | `X-Cart-Id` |
| POST | `/api/payments/create-intent` | `X-Cart-Id` |
| POST | `/api/payments/webhook` | Stripe (signé) |
| POST | `/api/payments/verify/:orderId` | propriétaire |
| GET | `/api/orders/:id`, `/api/orders/mine` | propriétaire / connecté |
| POST | `/api/auth/register`, `/api/auth/login` · GET `/api/auth/me` | public / connecté |
| POST | `/api/images` · GET `/api/images/:id` | admin / public |
| GET | `/api/admin/stats`, `/api/admin/orders`, `/api/admin/users` · PATCH `/api/admin/orders/:id/status` | admin |
