import { useState } from 'react';
import { ImageOff, Leaf, Minus, Plus, Star } from 'lucide-react';
import { imageUrl } from '../api/client';
import { STATUS_LABELS } from '../utils/format';

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className="logo" style={light ? { color: '#fff' } : undefined}>
      <span className="logo__mark">
        <Leaf size={22} />
      </span>
      <span>TECHLEAF</span>
    </span>
  );
}

/** Image produit avec repli élégant si l'URL est cassée. */
export function ProductImage({ src, alt }: { src?: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed)
    return (
      <div className="img-fallback" aria-label={alt}>
        <ImageOff size={32} />
      </div>
    );
  return <img src={imageUrl(src)} alt={alt} loading="lazy" onError={() => setFailed(true)} />;
}

export function Stars({ value, showValue = false, size = 14 }: { value: number; showValue?: boolean; size?: number }) {
  return (
    <span className="stars" aria-label={`Note ${value} sur 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} size={size} fill={i <= Math.round(value) ? 'currentColor' : 'none'} />
      ))}
      {showValue && <span>{value.toFixed(1)}</span>}
    </span>
  );
}

interface QuantityProps {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  light?: boolean;
}

export function QuantityControl({ value, onChange, min = 1, max = 99, light }: QuantityProps) {
  return (
    <div className={`qty${light ? ' qty--light' : ''}`}>
      <button type="button" aria-label="Diminuer" disabled={value <= min} onClick={() => onChange(value - 1)}>
        <Minus size={14} />
      </button>
      <span data-testid="qty-value">{value}</span>
      <button type="button" aria-label="Augmenter" disabled={value >= max} onClick={() => onChange(value + 1)}>
        <Plus size={14} />
      </button>
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  return <span className={`status status--${status}`}>{STATUS_LABELS[status] || status}</span>;
}

export function Spinner() {
  return <div className="spinner" role="progressbar" aria-label="Chargement" />;
}
