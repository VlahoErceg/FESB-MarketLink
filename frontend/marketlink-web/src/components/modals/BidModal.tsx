import type { FormEvent } from 'react'
import type { Auction } from '../../types'

type BidModalProps = {
  lot: Auction | undefined
  minimumBid: number
  amount: string
  onAmountChange: (value: string) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  onClose: () => void
}

export function BidModal({ lot, minimumBid, amount, onAmountChange, onSubmit, onClose }: BidModalProps) {
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="app-modal" role="dialog" aria-modal="true" aria-labelledby="auction-bid-title">
        <button className="modal-close" aria-label="Zatvori" onClick={onClose}>×</button>
        <div className="eyebrow">PONUDA ZA AUKCIJU</div>
        <h2 id="auction-bid-title">Daj svoju ponudu</h2>
        <p>{lot?.title}</p>
        <form className="app-form" onSubmit={onSubmit}>
          <label>Iznos ponude (€)<input type="number" min={minimumBid} step="0.01" required value={amount} onChange={(event) => onAmountChange(event.target.value)} /></label>
          <small>Minimalna prihvatljiva ponuda je €{minimumBid.toFixed(2)}. Iznos se sprema u aukcijsku evidenciju.</small>
          <button className="auth-submit" type="submit">Potvrdi ponudu <span>→</span></button>
        </form>
      </section>
    </div>
  )
}
