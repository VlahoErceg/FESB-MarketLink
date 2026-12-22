import type { Order } from '../types'

export function orderStatus(order: Order, now: number) {
  if (order.cancelledAt) return 'Otkazana'
  const elapsed = now - order.createdAt
  if (elapsed >= 30_000) return 'Dostavljena'
  if (elapsed >= 15_000) return 'Poslana'
  return 'U pripremi'
}
