import { Art } from '../components/Art'
import type { FormEvent } from 'react'
import { SalesChart } from '../components/SalesChart'
import { categories, cities, conditions } from '../data/catalog'
import type { Order, Product, Role, User } from '../types'
import { labelForRole } from '../utils/roles'

type DashboardPageProps = {
  user: User
  orders: Order[]
  activeProducts: Product[]
  sellerProducts: Product[]
  roleSales: number
  unreadCount: number
  showNewProduct: boolean
  onRoleChange: (role: Role) => void
  onToggleNewProduct: () => void
  onAddProduct: (event: FormEvent<HTMLFormElement>) => void
  onUpdateStock: (productId: number, stock: number) => void
  onToggleActive: (productId: number) => void
}

export function DashboardPage({ user, orders, activeProducts, sellerProducts, roleSales, unreadCount, showNewProduct, onRoleChange, onToggleNewProduct, onAddProduct, onUpdateStock, onToggleActive }: DashboardPageProps) {
  return (
    <>
      <main className="app-page">
        <div className="page-heading">
          <div>
            <div className="eyebrow">RADNI PROSTOR · {labelForRole[user.role].toLocaleUpperCase('hr')}</div>
            <h1>{user.role === 'admin' ? 'Pregled tržnice.' : user.role === 'seller' ? 'Moja prodaja.' : 'Moj pregled.'}</h1>
            <p>Podaci i radnje demonstriraju sučelje na lokalnim podacima ovog preglednika.</p>
          </div>
          <label className="role-switch"><span>Demo uloga</span><select value={user.role} onChange={(event) => onRoleChange(event.target.value as Role)}>
            <option value="buyer">Kupac</option>
            <option value="seller">Prodavač</option>
            <option value="admin">Administrator</option>
          </select></label>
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
            <div className="buyer-recos">{activeProducts.slice(0, 4).map((product) => <div key={product.id}><span><Art glyph={product.image} /></span><b>{product.name}</b><small>Popularno u kategoriji {product.category} · ★ {product.rating.toFixed(1)}</small></div>)}</div>
          </section>
        ) : (
          <section className="dashboard-panel">
            <div className="panel-title">
              <div><h2>{user.role === 'admin' ? 'Moderiranje kataloga' : 'Upravljanje proizvodima'}</h2><p>{user.role === 'seller' ? 'Uređuj zalihu i status samo svojih artikala.' : 'Pregled svih aktivnih i uklonjenih artikala na tržnici.'}</p></div>
              {user.role === 'seller' && <button className="button-primary" onClick={onToggleNewProduct}>＋ Dodaj proizvod</button>}
            </div>
            {showNewProduct && user.role === 'seller' && (
              <form className="new-product-form" onSubmit={onAddProduct}>
                <label>Naziv<input name="name" required minLength={3} placeholder="Naziv proizvoda" /></label>
                <label>Kategorija<select name="category">{categories.slice(1).map((item) => <option key={item}>{item}</option>)}</select></label>
                <label>Cijena (€)<input name="price" type="number" min="0.01" step="0.01" required /></label>
                <label>Zaliha<input name="stock" type="number" min="0" required defaultValue="1" /></label>
                <label>Grad<select name="city">{cities.slice(1).map((item) => <option key={item}>{item}</option>)}</select></label>
                <label>Stanje<select name="condition">{conditions.slice(1).map((item) => <option key={item}>{item}</option>)}</select></label>
                <button type="submit" className="auth-submit">Objavi proizvod</button>
              </form>
            )}
            <div className="inventory-list">
              {sellerProducts.map((product) => (
                <article key={product.id}>
                  <span className={`inventory-art ${product.tone}`}><Art glyph={product.image} /></span>
                  <div><strong>{product.name}</strong><small>{product.seller} · {product.city} · €{product.price.toFixed(2)}</small></div>
                  <label>Zaliha<input type="number" min="0" value={product.stock} onChange={(event) => onUpdateStock(product.id, Number(event.target.value))} /></label>
                  <span className={product.active ? 'inventory-active' : 'inventory-removed'}>{product.active ? 'Aktivan' : 'Skriven'}</span>
                  <button className="subtle-action" onClick={() => onToggleActive(product.id)}>{user.role === 'admin' ? (product.active ? 'Ukloni' : 'Vrati') : (product.active ? 'Sakrij' : 'Objavi')}</button>
                </article>
              ))}
            </div>
          </section>
        )}
      </main>
      <SalesChart orders={orders} role={user.role} userId={user.id} />
    </>
  )
}
