import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { adminApi, productsApi } from '../../api/services';
import { errorMessage } from '../../api/client';
import type { Category, Product } from '../../types';
import ImageEditor from '../../components/ImageEditor';
import { ProductImage, Spinner } from '../../components/ui';
import { useToast } from '../../context/ToastContext';
import { CATEGORY_LABELS } from '../../utils/format';

type FormState = Omit<Product, '_id' | 'createdAt' | 'features'> & { features: string };

const EMPTY: FormState = {
  name: '',
  brand: '',
  description: '',
  price: 0,
  category: 'laptops',
  stock: 0,
  image: '',
  rating: 4.5,
  features: '',
  isFeatured: false,
};

export default function ProductForm() {
  const { id } = useParams();
  const isNew = !id || id === 'new';
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState<FormState | null>(isNew ? EMPTY : null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isNew) return;
    productsApi
      .get(id!)
      .then((p) => setForm({ ...p, features: p.features.join(', ') }))
      .catch((err) => setError(errorMessage(err)));
  }, [id, isNew]);

  if (error && !form) return <div className="alert">{error}</div>;
  if (!form) return <Spinner />;

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm({ ...form, [key]: value });

  const uploadEdited = async (blob: Blob) => {
    setUploading(true);
    try {
      const ext = blob.type === 'image/png' ? 'png' : 'jpg';
      const { url } = await adminApi.uploadImage(blob, `product.${ext}`);
      setForm((f) => (f ? { ...f, image: url } : f));
      toast.show('Image enregistrée — pensez à sauvegarder le produit');
    } catch (err) {
      toast.show(errorMessage(err), 'error');
    } finally {
      setUploading(false);
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    const payload = {
      ...form,
      price: Number(form.price),
      stock: Number(form.stock),
      rating: Number(form.rating),
      features: form.features
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    };
    try {
      if (isNew) await productsApi.create(payload);
      else await productsApi.update(id!, payload);
      toast.show(isNew ? 'Produit créé' : 'Produit mis à jour');
      navigate('/admin/products');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="page-title">
        <button className="icon-btn" onClick={() => navigate('/admin/products')} aria-label="Retour">
          <ArrowLeft size={20} />
        </button>
        <h1>{isNew ? 'Nouveau produit' : `Modifier : ${form.name}`}</h1>
      </div>

      <form onSubmit={submit} className="stack">
        <section className="card stack">
          <div className="row between">
            <h3>Image du produit</h3>
            {form.image && (
              <div className="row">
                <span className="muted" style={{ fontSize: 13 }}>
                  Image actuelle
                </span>
                <div className="thumb">
                  <ProductImage src={form.image} alt="actuelle" />
                </div>
              </div>
            )}
          </div>
          <ImageEditor initialSrc={form.image} onExport={uploadEdited} busy={uploading} />
          <div className="field">
            <label htmlFor="image">…ou URL de l’image</label>
            <input id="image" className="input" value={form.image} onChange={(e) => set('image', e.target.value)} placeholder="https://…" />
          </div>
        </section>

        <section className="card form-grid">
          <div className="field">
            <label htmlFor="name">Nom</label>
            <input id="name" className="input" required value={form.name} onChange={(e) => set('name', e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="brand">Marque</label>
            <input id="brand" className="input" value={form.brand} onChange={(e) => set('brand', e.target.value)} />
          </div>
          <div className="field full">
            <label htmlFor="description">Description</label>
            <textarea id="description" className="textarea" required value={form.description} onChange={(e) => set('description', e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="price">Prix (DT)</label>
            <input id="price" type="number" min="0" step="0.001" className="input" required value={form.price} onChange={(e) => set('price', Number(e.target.value))} />
          </div>
          <div className="field">
            <label htmlFor="stock">Stock</label>
            <input id="stock" type="number" min="0" step="1" className="input" required value={form.stock} onChange={(e) => set('stock', Number(e.target.value))} />
          </div>
          <div className="field">
            <label htmlFor="category">Catégorie</label>
            <select id="category" value={form.category} onChange={(e) => set('category', e.target.value as Category)}>
              {Object.entries(CATEGORY_LABELS)
                .filter(([k]) => k !== 'all')
                .map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="rating">Note (0–5)</label>
            <input id="rating" type="number" min="0" max="5" step="0.1" className="input" value={form.rating} onChange={(e) => set('rating', Number(e.target.value))} />
          </div>
          <div className="field full">
            <label htmlFor="features">Points forts (séparés par des virgules)</label>
            <input id="features" className="input" value={form.features} onChange={(e) => set('features', e.target.value)} />
          </div>
          <label className="row full" style={{ cursor: 'pointer' }}>
            <input type="checkbox" checked={form.isFeatured} onChange={(e) => set('isFeatured', e.target.checked)} style={{ accentColor: 'var(--coral)', width: 18, height: 18 }} />
            Mettre en avant sur la page d’accueil
          </label>
        </section>

        {error && <div className="alert">{error}</div>}
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn--ghost" onClick={() => navigate('/admin/products')}>
            Annuler
          </button>
          <button className="btn btn--primary" disabled={saving || uploading}>
            {saving ? 'Enregistrement…' : 'Enregistrer le produit'}
          </button>
        </div>
      </form>
    </>
  );
}
