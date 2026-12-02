import { useNavigate } from 'react-router-dom';
import { ArrowRight, Leaf } from 'lucide-react';

export const WELCOME_KEY = 'techleaf_welcomed';

/** Écran d'accueil inspiré du splash + onboarding de la maquette. */
export default function Welcome() {
  const navigate = useNavigate();
  const start = () => {
    localStorage.setItem(WELCOME_KEY, '1');
    navigate('/');
  };

  return (
    <main className="welcome">
      <section className="welcome__splash">
        <div>
          <Leaf size={110} strokeWidth={1.6} />
          <h1>TECHLEAF</h1>
        </div>
      </section>
      <section className="welcome__story">
        <span className="promo__badge">
          <span>
            <strong>100%</strong>testé
          </span>
        </span>
        <h2>Une tech durable, choisie pour durer et pensée pour vous.</h2>
        <button className="btn btn--dark" style={{ alignSelf: 'flex-start', padding: '14px 36px' }} onClick={start}>
          Commencer <ArrowRight size={18} />
        </button>
      </section>
    </main>
  );
}
