import { AuctionSection } from '../components/AuctionSection'
import { ProductCard } from '../components/ProductCard'
import { ProductArtwork } from '../components/ProductArtwork'
import { conditions, sortOptions } from '../data/catalog'
import type { CatalogFilters } from '../hooks/useCatalogFilters'
import type { Auction, AuctionUpdates, Product } from '../types'

type ShopPageProps = {
  activeProducts: Product[]
  categoryNames: string[]
  cityNames: string[]
  catalogLoading: boolean
  filters: CatalogFilters
  favorites: number[]
  auctions: Auction[]
  auctionUpdates: AuctionUpdates
  now: number
  onOpenProduct: (id: number) => void
  onToggleFavorite: (id: number) => void
  onAddToCart: (product: Product) => void
  onStartSelling: () => void
  onBid: (id: number) => void
  onBuyNow: (id: number) => void
  onOpenAuction: (id: number) => void
}

export function ShopPage({ activeProducts, categoryNames, cityNames, catalogLoading, filters, favorites, auctions, auctionUpdates, now, onOpenProduct, onToggleFavorite, onAddToCart, onStartSelling, onBid, onBuyNow, onOpenAuction }: ShopPageProps) {
  const { query, setQuery, category, setCategory, condition, setCondition, city, setCity, minPrice, setMinPrice, maxPrice, setMaxPrice, inStockOnly, setInStockOnly, sort, setSort, currentPage, setCurrentPage, filteredProducts, pageSize, pageCount, pageProducts, resetFilters } = filters
  const recommendations = activeProducts.filter((product) => product.category === category && category !== 'Sve kategorije').slice(0, 3)

  return (
    <>
      <main id="home">
        <section className="shop-hero">
          <div className="shop-hero-content">
            <div className="eyebrow"><span className="eyebrow-dot"/> LOKALNA VIŠEPRODAVAČKA TRŽNICA</div>
            <h1>Pronađi dobro.<br /><span>Proslijedi dalje.</span></h1>
            <p>Otkrij jedinstvene rabljene i nove stvari od prodavača iz svoje blizine. Kupuj pažljivo, prodaj jednostavno.</p>
            <div className="shop-hero-actions"><a href="#catalog" className="button-primary">Istraži proizvode <span>↗</span></a><button className="button-text" onClick={onStartSelling}>Imaš nešto za prodati? <span>→</span></button></div>
            <div className="hero-stats"><span><b>{activeProducts.length}</b> pažljivo odabranih artikala</span><i/><span><b>{new Set(activeProducts.map((product) => product.sellerId)).size}</b> lokalnih prodavača</span></div>
          </div>
          <div className="shop-hero-visual">
            <div className="shop-hero-blob"/>
            <div className="hero-product hero-product-one">🪑</div>
            <div className="hero-product hero-product-two">📷</div>
            <div className="hero-product hero-product-three">👜</div>
            <div className="hero-product-tag">Lijepo pronađeno.<br /><strong>Još ljepše podijeljeno.</strong></div>
            <div className="shop-hero-caption">DOBRE STVARI, BLIZU TEBE <span>✳</span></div>
          </div>
        </section>
        <section className="catalog-section" id="catalog">
          <div className="catalog-heading">
            <div>
              <div className="eyebrow"><span className="eyebrow-dot"/> TRŽNICA ZAJEDNICE</div>
              <h2>Pronađi svoj <span>sljedeći favorit.</span></h2>
              <p>Svaki artikl ima svoju priču. Napiši mu novo poglavlje.</p>
            </div>
            <div className="catalog-trust"><span>✓ Sigurna simulirana kupnja</span><span>✓ Lokalni prodavači</span></div>
          </div>
          <div className="catalog-toolbar">
            <label className="catalog-search"><span>⌕</span><input placeholder="Pretraži proizvode, prodavače, gradove..." value={query} onChange={(event) => { setQuery(event.target.value); setCurrentPage(1) }} /><kbd>⌘ K</kbd></label>
            <div className="catalog-filters">
              <label><span>Kategorija</span><select value={category} onChange={(event) => { setCategory(event.target.value); setCurrentPage(1) }}>{categoryNames.map((item) => <option key={item}>{item}</option>)}</select></label>
              <label><span>Stanje</span><select value={condition} onChange={(event) => { setCondition(event.target.value); setCurrentPage(1) }}>{conditions.map((item) => <option key={item}>{item}</option>)}</select></label>
              <label><span>Lokacija</span><select value={city} onChange={(event) => { setCity(event.target.value); setCurrentPage(1) }}>{cityNames.map((item) => <option key={item}>{item}</option>)}</select></label>
              <label><span>Sortiraj</span><select value={sort} onChange={(event) => setSort(event.target.value)}>{sortOptions.map((item) => <option key={item}>{item}</option>)}</select></label>
              <label className="price-filter"><span>Najniža cijena (€)</span><input type="number" min="0" placeholder="0" value={minPrice} onChange={(event) => { setMinPrice(event.target.value); setCurrentPage(1) }} /></label>
              <label className="price-filter"><span>Najviša cijena (€)</span><input type="number" min="0" placeholder="Bez limita" value={maxPrice} onChange={(event) => { setMaxPrice(event.target.value); setCurrentPage(1) }} /></label>
              <label className="stock-filter"><input type="checkbox" checked={inStockOnly} onChange={(event) => setInStockOnly(event.target.checked)} /> Samo dostupno</label>
              <button className="reset-filter" onClick={resetFilters}>Očisti filtre</button>
            </div>
          </div>
          <div className="catalog-results"><span>Prikazano <strong>{pageProducts.length}</strong> od <strong>{filteredProducts.length}</strong> proizvoda</span><span>Prodaju <strong>provjereni članovi zajednice</strong></span></div>
          {catalogLoading
            ? <div className="empty-state">Učitavanje oglasa iz baze…</div>
            : pageProducts.length
            ? <div className="product-grid">{pageProducts.map((product) => <ProductCard key={product.id} product={product} saved={favorites.includes(product.id)} onOpen={onOpenProduct} onToggleSaved={onToggleFavorite} onAddToCart={onAddToCart} />)}</div>
            : <div className="empty-state">Nema proizvoda koji odgovaraju odabranim filtrima. <button onClick={resetFilters}>Očisti filtre</button></div>}
          {filteredProducts.length > pageSize && (
            <nav className="pagination" aria-label="Stranice kataloga">
              <button disabled={currentPage === 1} onClick={() => setCurrentPage((value) => value - 1)}>← Prethodna</button>
              <span>Stranica {currentPage} od {pageCount}</span>
              <button disabled={currentPage === pageCount} onClick={() => setCurrentPage((value) => value + 1)}>Sljedeća →</button>
            </nav>
          )}
        </section>
        <section className="recommendation-section">
          <div className="recommendation-heading">
            <div>
              <div className="eyebrow"><span className="eyebrow-dot"/> PRIJEDLOZI ZA TEBE</div>
              <h2>{category === 'Sve kategorije' ? 'Dobro ocijenjeno u zajednici.' : `Još iz kategorije ${category.toLocaleLowerCase('hr')}.`}</h2>
              <p>{category === 'Sve kategorije' ? 'Ovo su artikli s najboljim ocjenama kupaca.' : `Prikazujemo još proizvoda iz kategorije koju istražuješ: ${category}.`}</p>
            </div>
          </div>
          <div className="recommendation-list">
            {(recommendations.length ? recommendations : [...activeProducts].sort((a, b) => b.rating - a.rating).slice(0, 3)).map((product) => (
              <button className="recommendation-item" key={product.id} onClick={() => onOpenProduct(product.id)}>
                <span className={`recommendation-art ${product.tone}`}><ProductArtwork product={product} emojiClassName="recommendation-emoji" photoClassName="recommendation-photo" /></span>
                <span><small>{recommendations.length ? `Još iz kategorije ${product.category}` : 'Popularno u zajednici'}</small><strong>{product.name}</strong><em>€{product.price.toFixed(2)} · ★ {product.rating.toFixed(1)}</em></span>
                <b>↗</b>
              </button>
            ))}
          </div>
        </section>
        <section className="community-banner" id="community">
          <div className="community-mark">m.</div>
          <div><div className="eyebrow">DOBRE STVARI PUTUJU</div><h2>Kupi pažljivo.<br /><span>Proslijedi dalje.</span></h2></div>
          <button className="button-light" onClick={onStartSelling}>Postani prodavač <span>↗</span></button>
          <div className="community-decoration">✳</div>
        </section>
      </main>
      <AuctionSection auctions={auctions} updates={auctionUpdates} onBid={onBid} onBuyNow={onBuyNow} onSelect={onOpenAuction} now={now} />
    </>
  )
}
