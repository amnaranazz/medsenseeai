// One horizontal "Alternative Products" row. Cards reuse the catalogue ProductCard markup/classes so they look identical.
// Ingredient-overlap DISCOVERY only: there is deliberately no add-to-cart or "replace" action here; View / Quick View only.
import React from 'react';
import { Eye, ShoppingBag } from 'lucide-react';
import { Link } from 'react-router-dom';

export function matchRatioText(item) {
  return `${item.matchingIngredientCount}/${item.candidateIngredientCount}`;
}

export default function AlternativeProductsRow({ items, onQuickView }) {
  return (
    <div className="sf-carousel sf-alt-row" data-testid="alternative-products">
      {items.map((item) => {
        const isOutOfStock = !item.inStock || item.stockQty === 0;
        return (
          <article className="sf-product-card sf-alt-card" key={item.id} data-testid="alternative-product">
            <span
              className="sf-badge"
              data-testid="alternative-ratio"
              style={{ position: 'absolute', top: 14, left: 14 }}
              title="Matching ingredients / this product's total ingredients"
            >
              {matchRatioText(item)}
            </span>
            {isOutOfStock && (
              <span className="sf-badge" style={{ position: 'absolute', top: 14, right: 14, background: 'var(--sf-danger)', color: 'white' }}>
                Out of Stock
              </span>
            )}
            <div className="sf-product-visual">{item.imageLabel}</div>
            <strong style={{ display: 'block', fontSize: '1.02rem', minHeight: 48 }}>{item.name}</strong>
            <span className="sf-muted sf-alt-subtitle" style={{ display: 'block', fontSize: '0.88rem', marginTop: '0.2rem' }}>
              {item.subtitle}
            </span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem', margin: '0.55rem 0 0', minHeight: 24 }}>
              {item.matchLabels.map((label) => (
                <span
                  className={label === 'Pharmacist review required' ? 'sf-badge-warning' : 'sf-badge'}
                  key={label}
                  style={{ fontSize: '0.7rem' }}
                >
                  {label}
                </span>
              ))}
              {item.requiresPrescription && <span className="sf-badge-warning" style={{ fontSize: '0.7rem' }}>Rx</span>}
            </div>
            <div style={{ marginTop: '0.7rem' }}>
              <strong style={{ display: 'block', fontSize: '1.1rem' }}>PKR {item.price}</strong>
              {item.oldPrice && (
                <span className="sf-muted" style={{ textDecoration: 'line-through', fontSize: '0.84rem' }}>
                  PKR {item.oldPrice}
                </span>
              )}
              <span
                className={isOutOfStock ? 'sf-badge-danger' : 'sf-badge-success'}
                style={{ display: 'inline-block', marginTop: '0.3rem', marginLeft: item.oldPrice ? '0.5rem' : 0, fontSize: '0.75rem' }}
              >
                {isOutOfStock ? 'Out of Stock' : item.stockLabel || 'In Stock'}
              </span>
            </div>
            <div style={{ display: 'flex', gap: '0.65rem', marginTop: '0.9rem' }}>
              <Link className="sf-button-secondary" style={{ flex: 1, textAlign: 'center', textDecoration: 'none', padding: '0.72rem 0.85rem' }} to={`/product/${item.slug}`}>
                <ShoppingBag size={16} style={{ marginRight: 6, verticalAlign: 'text-bottom' }} />
                View
              </Link>
              <button className="sf-button-ghost" onClick={() => onQuickView?.(item)} type="button">
                <Eye size={16} style={{ marginRight: 6, verticalAlign: 'text-bottom' }} />
                Quick View
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );
}
