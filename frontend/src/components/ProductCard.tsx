import { Link } from 'react-router-dom';
import { Heart, ShoppingCart } from 'lucide-react';
import type { Product } from '../types';
import { ProductImage, Stars } from './ui';
import { formatPrice } from '../utils/format';
import { useCart } from '../context/CartContext';
import { useFavorites } from '../hooks/useFavorites';

export default function ProductCard({ product }: { product: Product }) {
  const { addToCart } = useCart();
  const { isFavorite, toggle } = useFavorites();
  const fav = isFavorite(product._id);
  const soldOut = product.stock <= 0;

  return (
    <article className="pcard" data-testid="product-card">
      <button
        className="icon-btn icon-btn--sm pcard__fav"
        aria-label={fav ? 'Retirer des favoris' : 'Ajouter aux favoris'}
        onClick={() => toggle(product._id)}
      >
        <Heart size={16} color="#f07c7a" fill={fav ? '#f07c7a' : 'none'} />
      </button>

      <Link to={`/products/${product._id}`} className="pcard__media">
        <ProductImage src={product.image} alt={product.name} />
      </Link>

      <div className="pcard__body">
        <Link to={`/products/${product._id}`}>
          <div className="pcard__brand">{product.brand || product.name}</div>
          <div className="pcard__name">{product.brand ? product.name : product.category}</div>
        </Link>
        {soldOut ? (
          <span className="stock-tag">Rupture</span>
        ) : (
          product.stock <= 5 && <span className="stock-tag">Plus que {product.stock}</span>
        )}
        <div className="pcard__foot">
          <div>
            <div className="price">{formatPrice(product.price)}</div>
            <Stars value={product.rating} />
          </div>
          <button
            className="icon-btn icon-btn--dark"
            aria-label={`Ajouter ${product.name} au panier`}
            disabled={soldOut}
            onClick={() => addToCart(product._id)}
          >
            <ShoppingCart size={18} />
          </button>
        </div>
      </div>
    </article>
  );
}
