import { useMemo, useState } from 'react'
import type { Auction, AuctionUpdates } from '../types'
import { auctionTimeRemaining } from '../utils/auctions'

type AuctionSectionProps = {
  auctions: Auction[]
  updates: AuctionUpdates
  onBid: (id: number) => void
  onBuyNow: (id: number) => void
  onSelect: (id: number) => void
  now: number
}

export function AuctionSection({
  auctions,
  updates,
  onBid,
  onBuyNow,
  onSelect,
  now,
}: AuctionSectionProps) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('Sve kategorije')
  const [city, setCity] = useState('Svi gradovi')
  const [ending, setEnding] = useState('Bilo kada')
  const [sort, setSort] = useState('Uskoro završavaju')
  const categories = useMemo(
    () => [...new Set(auctions.map((auction) => auction.category))].sort((a, b) => a.localeCompare(b, 'hr')),
    [auctions],
  )
  const cities = useMemo(
    () => [...new Set(auctions.map((auction) => auction.city))].sort((a, b) => a.localeCompare(b, 'hr')),
    [auctions],
  )
  const filtered = useMemo(
    () =>
      auctions
        .filter((lot) => {
          const remaining = new Date(lot.end_time).getTime() - now
          const endsToday =
            new Date(lot.end_time).toDateString() === new Date(now).toDateString()
          return (
            (category === 'Sve kategorije' || lot.category === category) &&
            (city === 'Svi gradovi' || lot.city === city) &&
            (ending === 'Uskoro'
              ? remaining > 0 && remaining <= 6 * 60 * 60 * 1000
              : ending === 'Danas'
                ? endsToday
                : true) &&
            `${lot.title} ${lot.seller} ${lot.city}`
              .toLocaleLowerCase('hr')
              .includes(query.toLocaleLowerCase('hr'))
          )
        })
        .sort((a, b) =>
          sort === 'Najviše ponuda'
            ? (updates[b.id]?.bids ?? b.bids) - (updates[a.id]?.bids ?? a.bids)
            : sort === 'Najniža cijena'
              ? (updates[a.id]?.bid ?? a.bid) - (updates[b.id]?.bid ?? b.bid)
              : new Date(a.end_time).getTime() - new Date(b.end_time).getTime(),
        ),
    [auctions, category, city, ending, query, sort, updates, now],
  )
  const activeCount = auctions.filter(
    (lot) => lot.status === 'ACTIVE' && new Date(lot.end_time).getTime() > now,
  ).length

  return (
    <section className="auction-section" id="auctions">
      <div className="auction-heading">
        <div>
          <span className="eyebrow">LICITIRAJ ZA NEŠTO POSEBNO</span>
          <h2>Aukcije <span>u tijeku.</span></h2>
          <p>Pronađi rijetke komade i daj svoju ponudu prije isteka vremena.</p>
        </div>
        <span className="auction-live"><i /> {activeCount} aktivnih aukcija</span>
      </div>
      <div className="auction-filters">
        <label>Pretraži aukcije<input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Naziv, prodavač ili grad" /></label>
        <label>Kategorija<select value={category} onChange={(event) => setCategory(event.target.value)}><option>Sve kategorije</option>{categories.map((item) => <option key={item}>{item}</option>)}</select></label>
        <label>Lokacija<select value={city} onChange={(event) => setCity(event.target.value)}><option>Svi gradovi</option>{cities.map((item) => <option key={item}>{item}</option>)}</select></label>
        <label>Završetak<select value={ending} onChange={(event) => setEnding(event.target.value)}><option>Bilo kada</option><option>Uskoro</option><option>Danas</option></select></label>
        <label>Poredaj<select value={sort} onChange={(event) => setSort(event.target.value)}><option>Uskoro završavaju</option><option>Najviše ponuda</option><option>Najniža cijena</option></select></label>
      </div>
      <div className="auction-grid">
        {filtered.map((lot) => {
          const bid = updates[lot.id]?.bid ?? lot.bid
          const bids = updates[lot.id]?.bids ?? lot.bids
          const remaining = auctionTimeRemaining(lot.end_time, now)
          const ended = lot.status === 'ENDED' || remaining === 'Završena'
          const displayBid = bids ? bid : lot.startingPrice ?? 0.01
          return (
            <article className="auction-card" key={lot.id}>
              <button
                className={`auction-art ${lot.tone}`}
                onClick={() => onSelect(lot.id)}
                aria-label={`Pogledaj detalje: ${lot.title}`}
              >
                {lot.imageUrl
                  ? <img src={lot.imageUrl} alt="" />
                  : <span>{lot.image}</span>}
                <small>{lot.condition}</small>
                <b className={ended ? 'auction-ended' : ''}>{remaining}</b>
              </button>
              <div className="auction-info">
                <small>{lot.category} · {lot.city}</small>
                <button className="auction-title-link" onClick={() => onSelect(lot.id)}>{lot.title}</button>
                <p>Prodaje {lot.seller}</p>
                <div className="auction-price">
                  <span>{bids ? 'Trenutačna ponuda' : 'Početna ponuda'}<strong>€{displayBid.toFixed(2)}</strong></span>
                  <span>{bids} ponuda</span>
                </div>
                {lot.buyNowPrice !== null && lot.buyNowPrice !== undefined && !ended && bids === 0 && (
                  <button className="auction-buy-now-button" onClick={() => onBuyNow(lot.id)}>
                    Kupi odmah · €{lot.buyNowPrice.toFixed(2)}
                  </button>
                )}
                <button className="auction-bid-button" disabled={ended} onClick={() => onBid(lot.id)}>
                  {ended ? 'Aukcija završena' : 'Daj ponudu'} <span>{ended ? '✓' : '→'}</span>
                </button>
              </div>
            </article>
          )
        })}
        {!filtered.length && (
          <p className="auction-empty">
            {auctions.length
              ? 'Nema aukcija koje odgovaraju odabranim filtrima.'
              : 'Trenutačno nema objavljenih aukcija.'}
          </p>
        )}
      </div>
    </section>
  )
}
