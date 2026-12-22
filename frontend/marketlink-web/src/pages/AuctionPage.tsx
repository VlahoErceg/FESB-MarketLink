import type { Auction } from '../types'
import { auctionTimeRemaining } from '../utils/auctions'

type AuctionPageProps = {
  auction: Auction
  update: { bid: number; bids: number } | undefined
  now: number
  userId?: number
  onBack: () => void
  onBid: (id: number) => void
  onBuyNow: (id: number) => void
  onCheckout: (id: number) => void
}

export function AuctionPage({
  auction,
  update,
  now,
  userId,
  onBack,
  onBid,
  onBuyNow,
  onCheckout,
}: AuctionPageProps) {
  const remaining = auctionTimeRemaining(auction.end_time, now)
  const ended = auction.status === 'ENDED' || remaining === 'Završena'
  const bid = update?.bid ?? auction.bid
  const bids = update?.bids ?? auction.bids
  const displayBid = bids ? bid : auction.startingPrice ?? 0.01
  const isWinningBuyer =
    ended &&
    userId !== undefined &&
    auction.highestBidderId === userId &&
    Boolean(auction.winnerPaymentExpiresAt) &&
    Date.parse(auction.winnerPaymentExpiresAt ?? '') > now

  return (
    <main className="app-page item-detail-page">
      <button className="subtle-action" onClick={onBack}>← Natrag na tržnicu</button>
      <div className="item-detail-layout">
        <div className={'item-detail-image ' + auction.tone}>
          {auction.imageUrl
            ? <img className="auction-detail-photo" src={auction.imageUrl} alt={auction.title} />
            : <span>{auction.image}</span>}
          <small>{auction.condition}</small>
        </div>
        <article className="item-detail-content">
          <div className="eyebrow">{ended ? 'ZAVRŠENA AUKCIJA' : 'AUKCIJA U TIJEKU'} · {auction.category}</div>
          <h1>{auction.title}</h1>
          <p className="item-detail-description">
            {auction.description || 'Ovaj artikl prodaje član MarketLink zajednice.'}{' '}
            {ended
              ? 'Nove ponude više nisu moguće.'
              : <>Preostalo vrijeme: {remaining}.</>}
          </p>
          <div className="auction-detail-facts">
            <span>{bids ? 'Trenutačna ponuda' : 'Početna ponuda'}<strong>€{displayBid.toFixed(2)}</strong></span>
            <span>Broj ponuda<strong>{bids}</strong></span>
            <span>{ended ? 'Status aukcije' : 'Preostalo vrijeme'}<strong>{remaining}</strong></span>
            <span>Završava<strong>{new Date(auction.end_time).toLocaleString('hr-HR')}</strong></span>
            {auction.buyNowPrice !== null && auction.buyNowPrice !== undefined && bids === 0 && (
              <span>Kupi odmah<strong>€{auction.buyNowPrice.toFixed(2)}</strong></span>
            )}
            {isWinningBuyer && auction.winnerPaymentExpiresAt && (
              <span>Rok za plaćanje<strong>{new Date(auction.winnerPaymentExpiresAt).toLocaleString('hr-HR')}</strong></span>
            )}
            <span>Stanje<strong>{auction.condition}</strong></span>
            <span>Lokacija<strong>{auction.city}</strong></span>
            <span>Kategorija<strong>{auction.category}</strong></span>
          </div>
          <section className="item-seller-panel">
            <span className="seller-avatar">{auction.seller.split(' ').map((part) => part[0]).join('')}</span>
            <div><small>PRODAVAČ</small><strong>{auction.seller}</strong><span>Član lokalne MarketLink zajednice · {auction.city}</span></div>
          </section>
          {isWinningBuyer ? (
            <button className="auth-submit" onClick={() => onCheckout(auction.id)}>
              Dovrši kupnju <span>→</span>
            </button>
          ) : !ended ? (
            <>
              {auction.buyNowPrice !== null && auction.buyNowPrice !== undefined && bids === 0 && (
                <button className="auction-buy-now-detail" onClick={() => onBuyNow(auction.id)}>
                  Kupi odmah · €{auction.buyNowPrice.toFixed(2)}
                </button>
              )}
              <button className="auth-submit" onClick={() => onBid(auction.id)}>
                Daj ponudu <span>→</span>
              </button>
            </>
          ) : (
            <p className="auction-ended-message">
              {!auction.highestBidderId
                ? 'Aukcija je završila bez ponuda.'
                : !auction.winnerPaymentExpiresAt
                  ? 'Kupnja aukcijskog artikla je dovršena.'
                  : Date.parse(auction.winnerPaymentExpiresAt) <= now
                    ? 'Rok za dovršetak kupnje je istekao.'
                    : 'Pobjednik ima 24 sata za dovršetak kupnje.'}
            </p>
          )}
        </article>
      </div>
    </main>
  )
}
