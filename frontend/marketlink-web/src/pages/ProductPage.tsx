import type { Product } from '../types'
import { ProductArtwork } from '../components/ProductArtwork'

export function ProductPage({ product, onBack, onAddToCart }: { product: Product; onBack: () => void; onAddToCart: (product: Product) => void }) {
  return (
    <main className="app-page item-detail-page">
      <button className="subtle-action" onClick={onBack}>← Natrag na tržnicu</button>
      <div className="item-detail-layout">
        <div className={`item-detail-image ${product.tone}`}><ProductArtwork product={product} emojiClassName="detail-emoji" photoClassName="item-detail-photo" /><small>{product.condition}</small></div>
        <article className="item-detail-content">
          <div className="eyebrow">{product.category} · ARTIKL #{product.id}</div>
          <h1>{product.name}</h1>
          <div className="item-detail-rating">★ {product.rating ? product.rating.toFixed(1) : 'Novo'} <span>({product.reviews} recenzija)</span></div>
          <strong className="item-detail-price">€{product.price.toFixed(2)}</strong>
          <p className="item-detail-description">Ovaj {product.category.toLocaleLowerCase('hr')} artikl prodaje član MarketLink zajednice. Pregledaj stanje i podatke o prodavaču prije kupnje.</p>
          <div className="item-detail-facts">
            <div><span>Stanje</span><strong>{product.condition}</strong></div>
            <div><span>Dostupnost</span><strong>{product.stock ? `${product.stock} komada` : 'Nedostupno'}</strong></div>
            <div><span>Lokacija</span><strong>{product.city}</strong></div>
            <div><span>Kategorija</span><strong>{product.category}</strong></div>
          </div>
          <section className="item-seller-panel">
            <span className="seller-avatar">{product.seller.split(' ').map((part) => part[0]).join('')}</span>
            <div><small>PRODAVAČ</small><strong>{product.seller}</strong><span>★ {product.rating.toFixed(1)} · {product.reviews} recenzija</span></div>
          </section>
          <button className="auth-submit" disabled={!product.stock} onClick={() => onAddToCart(product)}>{product.stock ? 'Dodaj u košaricu' : 'Trenutačno nedostupno'} <span>＋</span></button>
          <small className="demo-disclaimer">Informacije o artiklu prikazuju se iz lokalnih demo podataka.</small>
        </article>
      </div>
    </main>
  )
}
