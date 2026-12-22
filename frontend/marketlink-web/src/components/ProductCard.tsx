import type { Product } from '../types'
import { ProductArtwork } from './ProductArtwork'

type ProductCardProps = {
  product: Product
  saved: boolean
  onOpen: (id: number) => void
  onToggleSaved: (id: number) => void
  onAddToCart: (product: Product) => void
}

export function ProductCard({ product, saved, onOpen, onToggleSaved, onAddToCart }: ProductCardProps) {
  return (
    <article className="product-card">
      <button className={`product-image ${product.tone}`} onClick={() => onOpen(product.id)} aria-label={`Pogledaj ${product.name}`}>
        <ProductArtwork product={product} emojiClassName="product-emoji" photoClassName="product-photo" />
        <span className="product-category-chip">{product.category}</span>
        <span className="product-condition-chip">{product.condition}</span>
      </button>
      <div className="product-card-content">
        <div className="product-rating">★ <b>{product.rating ? product.rating.toFixed(1) : 'Novo'}</b> <span>({product.reviews} recenzija)</span><button className={`save-product ${saved ? 'is-saved' : ''}`} aria-label={saved ? 'Ukloni iz spremljenih' : 'Spremi proizvod'} onClick={() => onToggleSaved(product.id)}>{saved ? '♥' : '♡'}</button></div>
        <button className="product-title" onClick={() => onOpen(product.id)}>{product.name}</button>
        <div className="product-seller">{product.seller} <span>· {product.city}</span></div>
        <div className="product-buy-row">
          <strong>€{product.price.toFixed(2)}</strong>
          <button disabled={product.stock < 1} onClick={() => onAddToCart(product)}>{product.stock < 1 ? 'Rasprodano' : '＋ Dodaj'}</button>
        </div>
        <div className={product.stock <= 2 ? 'stock-note low-stock' : 'stock-note'}>{product.stock > 0 ? `${product.stock} kom. dostupno` : 'Trenutačno nedostupno'}</div>
      </div>
    </article>
  )
}
