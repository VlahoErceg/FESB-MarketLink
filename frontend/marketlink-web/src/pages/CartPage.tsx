import type { CartEntry } from '../types'
import { ProductArtwork } from '../components/ProductArtwork'

type CartPageProps = {
  cartItems: CartEntry[]
  cartCount: number
  cartTotal: number
  onBack: () => void
  onUpdateQuantity: (productId: number, quantity: number) => void
  onCheckout: () => void
}

export function CartPage({ cartItems, cartCount, cartTotal, onBack, onUpdateQuantity, onCheckout }: CartPageProps) {
  return (
    <main className="app-page">
      <div className="page-heading">
        <div><div className="eyebrow">TVOJA KUPOVINA</div><h1>Košarica <span>({cartCount})</span></h1><p>Pregledaj artikle prije potvrde narudžbe.</p></div>
        <button className="subtle-action" onClick={onBack}>← Nastavi kupovati</button>
      </div>
      {cartItems.length ? (
        <div className="cart-layout">
          <section className="cart-lines">
            {cartItems.map(({ line, product }) => (
              <article className="cart-line" key={product.id}>
                <div className={`cart-line-art ${product.tone}`}><ProductArtwork product={product} emojiClassName="cart-line-emoji" photoClassName="cart-line-photo" /></div>
                <div className="cart-line-info">
                  <small>{product.seller} · {product.city}</small>
                  <h3>{product.name}</h3>
                  <span>€{product.price.toFixed(2)} po komadu · {product.stock} dostupno</span>
                  <div className="quantity-control">
                    <button aria-label="Smanji količinu" onClick={() => onUpdateQuantity(product.id, line.quantity - 1)}>−</button>
                    <span>{line.quantity}</span>
                    <button aria-label="Povećaj količinu" disabled={line.quantity >= product.stock} onClick={() => onUpdateQuantity(product.id, line.quantity + 1)}>＋</button>
                    <button className="remove-line" onClick={() => onUpdateQuantity(product.id, 0)}>Ukloni</button>
                  </div>
                </div>
                <strong>€{(product.price * line.quantity).toFixed(2)}</strong>
              </article>
            ))}
          </section>
          <aside className="order-summary">
            <h2>Sažetak narudžbe</h2>
            <div><span>Proizvodi ({cartCount})</span><b>€{cartTotal.toFixed(2)}</b></div>
            <div><span>Dostava</span><b>Izračun pri predaji</b></div>
            <div className="summary-total"><span>Ukupno</span><strong>€{cartTotal.toFixed(2)}</strong></div>
            <button className="button-primary checkout-button" onClick={onCheckout}>Nastavi na plaćanje <span>→</span></button>
            <p>Testno plaćanje je simulirano. Ne unosite podatke kartice.</p>
          </aside>
        </div>
      ) : (
        <div className="empty-panel">
          <span>🧺</span>
          <h2>Košarica je prazna</h2>
          <p>Pronađi nešto posebno na tržnici.</p>
          <button className="button-primary" onClick={onBack}>Istraži proizvode <span>↗</span></button>
        </div>
      )}
    </main>
  )
}
