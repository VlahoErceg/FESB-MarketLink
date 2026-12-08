import type { Product } from '../types'

export const initialProducts: Product[] = [
  { id: 1, name: 'Bežične slušalice Sony WH-1000XM5', category: 'Elektronika', price: 220, stock: 4, sellerId: 'mia', seller: 'Mia Kovač', city: 'Split', condition: 'Kao novo', rating: 4.9, reviews: 18, image: '🎧', tone: 'lavender', active: true },
  { id: 2, name: 'Vintage naslonjač od hrasta', category: 'Dom i namještaj', price: 180, stock: 2, sellerId: 'luka', seller: 'Luka Marić', city: 'Zagreb', condition: 'Dobro', rating: 4.8, reviews: 11, image: '🪑', tone: 'peach', active: true },
  { id: 3, name: 'Kožna torba za svaki dan', category: 'Moda', price: 45, stock: 7, sellerId: 'nika', seller: 'Nika Perić', city: 'Rijeka', condition: 'Kao novo', rating: 5, reviews: 6, image: '👜', tone: 'mint', active: true },
  { id: 4, name: 'The Creative Act — Rick Rubin', category: 'Knjige', price: 18, stock: 12, sellerId: 'ivan', seller: 'Ivan Babić', city: 'Osijek', condition: 'Vrlo dobro', rating: 4.7, reviews: 24, image: '📚', tone: 'yellow', active: true },
  { id: 5, name: 'Analogni fotoaparat Pentax', category: 'Elektronika', price: 95, stock: 1, sellerId: 'sara', seller: 'Sara Vuković', city: 'Zadar', condition: 'Dobro', rating: 4.9, reviews: 8, image: '📷', tone: 'blue', active: true },
  { id: 6, name: 'Set ručno rađene keramike', category: 'Dom i namještaj', price: 32, stock: 8, sellerId: 'ema', seller: 'Ema Radić', city: 'Pula', condition: 'Kao novo', rating: 4.8, reviews: 14, image: '🏺', tone: 'rose', active: true },
  { id: 7, name: 'Adidas Gazelle, veličina 39', category: 'Moda', price: 55, stock: 3, sellerId: 'petra', seller: 'Petra Lovrić', city: 'Split', condition: 'Dobro', rating: 4.6, reviews: 31, image: '👟', tone: 'mint', active: true },
  { id: 8, name: 'Teniski reket Wilson', category: 'Sport', price: 70, stock: 5, sellerId: 'noah', seller: 'Noah Delić', city: 'Zagreb', condition: 'Vrlo dobro', rating: 4.7, reviews: 9, image: '🎾', tone: 'peach', active: true },
  { id: 9, name: 'Prvo izdanje: Hobbit', category: 'Kolekcionarstvo', price: 130, stock: 1, sellerId: 'toma', seller: 'Toma Vitas', city: 'Rijeka', condition: 'Dobro', rating: 5, reviews: 3, image: '📖', tone: 'yellow', active: true },
  { id: 10, name: 'Polaroid SX-70 fotoaparat', category: 'Kolekcionarstvo', price: 85, stock: 2, sellerId: 'lana', seller: 'Lana Grgić', city: 'Osijek', condition: 'Korišteno', rating: 4.5, reviews: 12, image: '📸', tone: 'blue', active: true },
  { id: 11, name: 'Gradski bicikl sa 7 brzina', category: 'Sport', price: 110, stock: 2, sellerId: 'filip', seller: 'Filip Rukavina', city: 'Zagreb', condition: 'Dobro', rating: 4.8, reviews: 15, image: '🚲', tone: 'mint', active: true },
  { id: 12, name: 'Stolna lampa iz 60-ih', category: 'Dom i namještaj', price: 38, stock: 4, sellerId: 'iva', seller: 'Iva Šarić', city: 'Split', condition: 'Kao novo', rating: 4.9, reviews: 5, image: '💡', tone: 'rose', active: true },
]
