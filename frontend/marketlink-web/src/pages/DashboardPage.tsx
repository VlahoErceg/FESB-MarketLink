import { useState, type FormEvent } from 'react'
import { SalesChart } from '../components/SalesChart'
import { ProductArtwork } from '../components/ProductArtwork'
import { EditListingModal } from '../components/modals/EditListingModal'
import { conditions } from '../data/catalog'
import type {
  CategoryOption,
  Order,
  Product,
  ProductUpdateInput,
  User,
} from '../types'
import { labelForRole } from '../utils/roles'

type DashboardPageProps = {
  user: User
  orders: Order[]
  activeProducts: Product[]
  sellerProducts: Product[]
  categoryOptions: CategoryOption[]
  cityNames: string[]
  roleSales: number
  unreadCount: number
  showNewProduct: boolean
  showNewAuction: boolean
  onToggleNewProduct: () => void
  onToggleNewAuction: () => void
  onAddProduct: (event: FormEvent<HTMLFormElement>) => void
  onCreateAuction: (event: FormEvent<HTMLFormElement>) => void
  onUpdateStock: (productId: number, stock: number) => Promise<void>
  onUpdateProduct: (
    productId: number,
    input: ProductUpdateInput,
  ) => Promise<void>
  onToggleActive: (productId: number) => void
}

export function DashboardPage({ user, orders, activeProducts, sellerProducts, categoryOptions, cityNames, roleSales, unreadCount, showNewProduct, showNewAuction, onToggleNewProduct, onToggleNewAuction, onAddProduct, onCreateAuction, onUpdateStock, onUpdateProduct, onToggleActive }: DashboardPageProps) {
  const [stockDrafts, setStockDrafts] = useState<Record<number, string>>({})
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)

  function saveStockDraft(productId: number, currentStock: number) {
    const draft = stockDrafts[productId]
    if (draft === undefined) return
    const stock = Number(draft)
    if (!Number.isInteger(stock) || stock < 0 || stock === currentStock) {
      setStockDrafts((current) => {
        const next = { ...current }
        delete next[productId]
        return next
      })
      return
    }

    void onUpdateStock(productId, stock).finally(() => {
      setStockDrafts((current) => {
        if (current[productId] !== draft) return current
        const next = { ...current }
        delete next[productId]
        return next
      })
    })
  }

  return (
    <>
      <main className="app-page">
        <div className="page-heading">
          <div>
            <div className="eyebrow">RADNI PROSTOR · {labelForRole[user.role].toLocaleUpperCase('hr')}</div>
            <h1>{user.role === 'admin' ? 'Pregled tržnice.' : user.role === 'seller' ? 'Moja prodaja.' : 'Moj pregled.'}</h1>
            <p>Oglasi, zaliha i status sinkroniziraju se s MarketLink bazom.</p>
          </div>
          <div className="role-label">Uloga <strong>{labelForRole[user.role]}</strong></div>
        </div>
        <div className="dashboard-metrics">
          <article><span>{user.role === 'buyer' ? 'MOJE NARUDŽBE' : 'NARUDŽBE'}</span><strong>{orders.length}</strong><small>{user.role === 'seller' ? 'Samo stavke iz tvojih narudžbi' : 'Ukupan broj u demo profilu'}</small></article>
          <article><span>{user.role === 'admin' ? 'AKTIVNI PROIZVODI' : 'MOJI PROIZVODI'}</span><strong>{sellerProducts.filter((product) => product.active).length}</strong><small>{sellerProducts.reduce((sum, product) => sum + product.stock, 0)} komada na zalihi</small></article>
          <article><span>{user.role === 'seller' ? 'VRIJEDNOST PRODAJE' : 'VRIJEDNOST NARUDŽBI'}</span><strong>€{roleSales.toFixed(2)}</strong><small>{user.role === 'seller' ? 'Samo tvoje stavke u narudžbama' : 'Simulirani promet'}</small></article>
          <article><span>OBAVIJESTI</span><strong>{unreadCount}</strong><small>Spremljene u ovom pregledniku</small></article>
        </div>
        {user.role === 'buyer' ? (
          <section className="dashboard-panel">
            <div className="panel-title"><div><h2>Preporuke za kupca</h2><p>Prijedlozi su objašnjeni kategorijom i ocjenama iz demo kataloga.</p></div></div>
            <div className="buyer-recos">{activeProducts.slice(0, 4).map((product) => <div key={product.id}><ProductArtwork product={product} emojiClassName="buyer-reco-emoji" photoClassName="buyer-reco-photo" /><b>{product.name}</b><small>Popularno u kategoriji {product.category} · ★ {product.rating.toFixed(1)}</small></div>)}</div>
          </section>
        ) : (
          <section className="dashboard-panel">
            <div className="panel-title">
              <div><h2>{user.role === 'admin' ? 'Moderiranje kataloga' : 'Upravljanje proizvodima'}</h2><p>{user.role === 'seller' ? 'Uređuj zalihu i status samo svojih artikala.' : 'Pregled svih aktivnih i uklonjenih artikala na tržnici.'}</p></div>
              {user.role === 'seller' && <div className="panel-actions"><button className="button-primary" onClick={onToggleNewProduct}>＋ Dodaj proizvod</button><button className="subtle-action" type="button" onClick={onToggleNewAuction}>＋ Stvori aukciju</button></div>}
            </div>
            {showNewProduct && user.role === 'seller' && (
              <form className="new-product-form" onSubmit={onAddProduct}>
                <label>Naziv<input name="name" required minLength={3} placeholder="Naziv proizvoda" /></label>
                <label>Kategorija<select name="category" required disabled={!categoryOptions.length}>{categoryOptions.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
                <label>Cijena (€)<input name="price" type="number" min="0.01" step="0.01" required /></label>
                <label>Zaliha<input name="stock" type="number" min="0" required defaultValue="1" /></label>
                <label>Grad<select name="city">{cityNames.map((item) => <option key={item}>{item}</option>)}</select></label>
                <label>Stanje<select name="condition">{conditions.slice(1).map((item) => <option key={item}>{item}</option>)}</select></label>
                <button type="submit" className="auth-submit">Objavi proizvod</button>
              </form>
            )}
            {showNewAuction && user.role === 'seller' && (
              <form className="new-product-form" onSubmit={onCreateAuction}>
                <label>Naziv<input name="title" required minLength={3} maxLength={150} placeholder="Naziv artikla" /></label>
                <label>Kategorija<select name="categoryId" required disabled={!categoryOptions.length}>{categoryOptions.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
                <label>Lokacija<input name="location" required maxLength={120} placeholder="Grad" /></label>
                <label>Stanje<select name="condition" required>{conditions.slice(1).map((item) => <option key={item}>{item}</option>)}</select></label>
                <label>Trajanje<select name="durationDays" required defaultValue="1"><option value="1">1 dan</option><option value="3">3 dana</option><option value="7">7 dana</option></select></label>
                <label>Početna cijena (€)<input name="startingPrice" type="number" min="0.01" max="99999999.99" step="0.01" placeholder="Neobavezno" /></label>
                <label>Kupi odmah (€)<input name="buyNowPrice" type="number" min="0.01" max="99999999.99" step="0.01" placeholder="Neobavezno" /></label>
                <label>URL slike<input name="imageUrl" type="url" maxLength={2048} placeholder="https://" /></label>
                <label className="auction-description-field">Opis<textarea name="description" maxLength={5000} rows={3} placeholder="Opiši aukcijski artikl" /></label>
                <button type="submit" className="auth-submit">Objavi aukciju</button>
              </form>
            )}
            <div className="inventory-list">
              {sellerProducts.map((product) => (
                <article key={product.id}>
                  <span className={`inventory-art ${product.tone}`}><ProductArtwork product={product} emojiClassName="inventory-emoji" photoClassName="inventory-photo" /></span>
                  <div><strong>{product.name}</strong><small>{product.seller} · {product.city} · €{product.price.toFixed(2)}</small></div>
                  <label>Zaliha<input type="number" min="0" step="1" value={stockDrafts[product.id] ?? product.stock} onChange={(event) => setStockDrafts((current) => ({ ...current, [product.id]: event.target.value }))} onBlur={() => saveStockDraft(product.id, product.stock)} /></label>
                  <span className={product.active ? 'inventory-active' : 'inventory-removed'}>{product.active ? 'Aktivan' : 'Skriven'}</span>
                  <button className="subtle-action edit-listing-trigger" onClick={() => setEditingProduct(product)}>Uredi</button>
                  <button className="subtle-action" onClick={() => onToggleActive(product.id)}>{user.role === 'admin' ? (product.active ? 'Ukloni' : 'Vrati') : (product.active ? 'Sakrij' : 'Objavi')}</button>
                </article>
              ))}
            </div>
          </section>
        )}
      </main>
      <SalesChart orders={orders} role={user.role} userId={user.id} />
      {editingProduct && (
        <EditListingModal
          product={editingProduct}
          categoryOptions={categoryOptions}
          cityNames={cityNames}
          isAdmin={user.role === 'admin'}
          onSave={async (productId, input) => {
            await onUpdateProduct(productId, input)
            setEditingProduct(null)
          }}
          onClose={() => setEditingProduct(null)}
        />
      )}
    </>
  )
}
