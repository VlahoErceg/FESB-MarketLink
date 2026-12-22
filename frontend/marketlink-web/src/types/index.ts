export type Role = 'buyer' | 'seller' | 'admin'

export type Page = 'shop' | 'product' | 'auction' | 'cart' | 'orders' | 'dashboard'

export type Product = { id: number; name: string; category: string; price: number; stock: number; sellerId: string; seller: string; city: string; condition: string; rating: number; reviews: number; image: string; imageUrl?: string; description?: string; categoryId?: number; status?: 'ACTIVE' | 'INACTIVE' | 'REMOVED'; tone: string; active: boolean }

export type ProductUpdateInput = {
  title: string
  description: string
  price: number
  categoryId: number
  location: string
  stockQuantity: number
  condition: string
  imageUrl: string
  status: 'ACTIVE' | 'INACTIVE' | 'REMOVED'
}

export type CategoryOption = { id: number; name: string }

export type CartLine = { productId: number; quantity: number }

export type CartEntry = { line: CartLine; product: Product }

export type OrderItem = { productId: number; name: string; category: string; price: number; quantity: number; sellerId: string; seller: string }

export type Review = { rating: number; text: string }

export type Order = { id: string; buyerId: string; buyerName: string; createdAt: number; items: OrderItem[]; total: number; payment: 'success'; cancelledAt?: number; review?: Review }

export type Notice = { id: string; text: string; createdAt: number; read: boolean }

export type User = { id: string; name: string; email: string; role: Role }

export type PaymentOutcome = 'success' | 'declined' | 'timeout'

export type AuctionDurationDays = 1 | 3 | 7

export type Auction = {
  id: number
  title: string
  category: string
  city: string
  seller: string
  bid: number
  bids: number
  end_time: string
  condition: string
  image: string
  tone: string
  productId?: number
  sellerId?: number
  description?: string
  imageUrl?: string
  startingPrice?: number | null
  buyNowPrice?: number | null
  minimumIncrement?: number
  status?: 'ACTIVE' | 'ENDED'
  highestBidderId?: number | null
  winnerPaymentExpiresAt?: string | null
}

export type AuctionUpdates = Record<number, { bid: number; bids: number }>
