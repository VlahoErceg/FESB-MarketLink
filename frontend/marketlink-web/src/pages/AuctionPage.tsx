import { Art } from '../components/Art'
import type { Auction } from '../types'
import { auctionTimeRemaining } from '../utils/auctions'

type AuctionPageProps = {
  auction: Auction
  update: { bid: number; bids: number } | undefined
  now: number
  onBack: () => void
  onBid: (id: number) => void
}

export function AuctionPage({ auction, update, now, onBack, onBid }: AuctionPageProps) {
  const remaining = auctionTimeRemaining(auction.end_time, now)
  const ended = remaining === 'Završena'

  return (
    <main className="app-page item-detail-page">
      <button className="subtle-action" onClick={onBack}>← Natrag na tržnicu</button>
      <div className="item-detail-layout">
        <div className={'item-detail-image ' + auction.tone}><span><Art glyph={auction.image} /></span><small>{auction.condition}</small></div>
        <article className="item-detail-content">
          <div className="eyebrow">{ended ? 'ZAVRŠENA AUKCIJA' : 'AUKCIJA U TIJEKU'} · {auction.category}</div>
          <h1>{auction.title}</h1>
          <p className="item-detail-description">{ended ? 'Ova aukcija je završena i nove ponude više nisu moguće.' : <>Ovaj artikl prodaje član MarketLink zajednice. Preostalo vrijeme: {remaining}.</>}</p>
          <div className="auction-detail-facts">
            <span>Trenutačna ponuda<strong>€{(update?.bid ?? auction.bid).toFixed(2)}</strong></span>
            <span>Broj ponuda<strong>{update?.bids ?? auction.bids}</strong></span>
            <span>{ended ? 'Status aukcije' : 'Preostalo vrijeme'}<strong>{remaining}</strong></span>
            <span>Završava<strong>{new Date(auction.end_time).toLocaleString('hr-HR')}</strong></span>
            <span>Stanje<strong>{auction.condition}</strong></span>
            <span>Lokacija<strong>{auction.city}</strong></span>
            <span>Kategorija<strong>{auction.category}</strong></span>
          </div>
          <section className="item-seller-panel">
            <span className="seller-avatar">{auction.seller.split(' ').map((part) => part[0]).join('')}</span>
            <div><small>PRODAVAČ</small><strong>{auction.seller}</strong><span>Član lokalne MarketLink zajednice · {auction.city}</span></div>
          </section>
          <button className="auth-submit" disabled={ended} onClick={() => onBid(auction.id)}>{ended ? 'Aukcija završena' : 'Daj ponudu'} <span>{ended ? '✓' : '→'}</span></button>
          <small className="demo-disclaimer">Ponude su demonstracijske i spremaju se samo u ovom pregledniku.</small>
        </article>
      </div>
    </main>
  )
}
