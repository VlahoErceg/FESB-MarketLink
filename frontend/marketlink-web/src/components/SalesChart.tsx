import type { Order, Role } from '../types'

export function SalesChart({ orders, role, userId }: { orders: Order[]; role: Role; userId: string }) {
  const week = Array.from({ length: 7 }, (_, index) => {
    const date = new Date()
    date.setHours(0, 0, 0, 0)
    date.setDate(date.getDate() - (6 - index))
    const amount = orders.reduce((total, order) => {
      if (order.cancelledAt || new Date(order.createdAt).toDateString() !== date.toDateString()) return total
      return total + order.items.filter((item) => role !== 'seller' || item.sellerId === userId).reduce((sum, item) => sum + item.price * item.quantity, 0)
    }, 0)
    return { day: date.toLocaleDateString('hr-HR', { weekday: 'short' }), amount }
  })
  const maxAmount = Math.max(1, ...week.map((day) => day.amount))

  return (
    <section className="app-page chart-section">
      <div className="sales-chart-panel">
        <div className="panel-title">
          <div>
            <h2>Prodaja po danima</h2>
            <p>{role === 'seller' ? 'Uključene su samo tvoje stavke iz potvrđenih narudžbi.' : 'Pregled vrijednosti uspješnih narudžbi u zadnjih sedam dana.'}</p>
          </div>
          <strong>€{week.reduce((sum, day) => sum + day.amount, 0).toFixed(2)}</strong>
        </div>
        <div className="sales-chart-bars" role="img" aria-label="Stupčasti prikaz prodaje u zadnjih sedam dana">
          {week.map((day) => (
            <div className="sales-chart-day" key={day.day} title={`${day.day}: €${day.amount.toFixed(2)}`}>
              <span>€{day.amount ? Math.round(day.amount) : '—'}</span>
              <div className="sales-bar-track"><i style={{ height: `${day.amount ? Math.max(8, day.amount / maxAmount * 100) : 2}%` }} /></div>
              <small>{day.day}</small>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
