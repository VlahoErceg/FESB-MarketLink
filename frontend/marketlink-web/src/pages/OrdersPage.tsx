import { Art } from '../components/Art'
import type { Dispatch, SetStateAction } from 'react'
import type { Order, Review, User } from '../types'
import { orderStatus } from '../utils/orders'

type OrdersPageProps = {
  user: User | null
  orders: Order[]
  now: number
  reviewDrafts: Record<string, Review>
  setReviewDrafts: Dispatch<SetStateAction<Record<string, Review>>>
  onBack: () => void
  onCancelOrder: (order: Order) => void
  onLeaveReview: (order: Order) => void
}

export function OrdersPage({ user, orders, now, reviewDrafts, setReviewDrafts, onBack, onCancelOrder, onLeaveReview }: OrdersPageProps) {
  return (
    <main className="app-page">
      <div className="page-heading">
        <div><div className="eyebrow">PREGLED KUPNJE</div><h1>Moje <span>narudžbe.</span></h1><p>Status narudžbe se u demo prikazu mijenja automatski.</p></div>
        <button className="subtle-action" onClick={onBack}>← Tržnica</button>
      </div>
      {orders.length ? (
        <div className="order-list">
          {orders.map((order) => {
            const status = orderStatus(order, now)
            const displayedItems = user?.role === 'seller' ? order.items.filter((item) => item.sellerId === user.id) : order.items
            return (
              <article className="order-card" key={order.id}>
                <header>
                  <div><small>NARUDŽBA #{order.id}</small><strong>{new Date(order.createdAt).toLocaleString('hr-HR')}{user?.role === 'admin' && ` · Kupac: ${order.buyerName}`}</strong></div>
                  <span className={`order-status ${status === 'Dostavljena' ? 'status-delivered' : status === 'Otkazana' ? 'status-cancelled' : ''}`}>{status}</span>
                </header>
                <div className="order-items">
                  {displayedItems.map((item) => <div key={item.productId}><span>{item.name} <small>× {item.quantity}</small></span><span>{user?.role === 'seller' && <small>{item.seller} · </small>}€{(item.price * item.quantity).toFixed(2)}</span></div>)}
                </div>
                <footer><span>Plaćanje: <b>Simulirano — uspješno</b></span><strong>€{displayedItems.reduce((sum, item) => sum + item.price * item.quantity, 0).toFixed(2)}</strong></footer>
                {status === 'U pripremi' && user?.role !== 'seller' && <button className="cancel-order" onClick={() => onCancelOrder(order)}>Otkaži narudžbu</button>}
                {status === 'Dostavljena' && !order.review && user?.role === 'buyer' && (
                  <form className="review-form" onSubmit={(event) => { event.preventDefault(); onLeaveReview(order) }}>
                    <strong>Ostavite recenziju</strong>
                    <label>Ocjena <select value={reviewDrafts[order.id]?.rating ?? 5} onChange={(event) => setReviewDrafts((current) => ({ ...current, [order.id]: { rating: Number(event.target.value), text: current[order.id]?.text ?? '' } }))}>{[5, 4, 3, 2, 1].map((rating) => <option key={rating} value={rating}>{rating} zvjezdica</option>)}</select></label>
                    <label className="review-text">Vaše iskustvo <input required minLength={4} value={reviewDrafts[order.id]?.text ?? ''} onChange={(event) => setReviewDrafts((current) => ({ ...current, [order.id]: { rating: current[order.id]?.rating ?? 5, text: event.target.value } }))} placeholder="Kratko opišite kupnju i prodavača" /></label>
                    <button type="submit">Pošalji recenziju</button>
                  </form>
                )}
                {order.review && <p className="review-saved">Vaša recenzija: {'★'.repeat(order.review.rating)} — {order.review.text}</p>}
              </article>
            )
          })}
        </div>
      ) : (
        <div className="empty-panel">
          <span><Art glyph="📦" /></span>
          <h2>Još nema narudžbi</h2>
          <p>Nakon kupnje ovdje ćeš pratiti stanje narudžbe i dostave.</p>
          <button className="button-primary" onClick={onBack}>Otvori tržnicu <span>↗</span></button>
        </div>
      )}
    </main>
  )
}
