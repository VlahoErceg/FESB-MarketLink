import type { FormEvent } from 'react'
import type { Auction, PaymentOutcome } from '../../types'

type AuctionCheckoutModalProps = {
  auction: Auction
  price: number
  mode: 'buy-now' | 'winning-bid'
  paymentOutcome: PaymentOutcome
  paymentMessage: string
  paymentProcessing: boolean
  onPaymentOutcomeChange: (value: PaymentOutcome) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  onClose: () => void
}

export function AuctionCheckoutModal({
  auction,
  price,
  mode,
  paymentOutcome,
  paymentMessage,
  paymentProcessing,
  onPaymentOutcomeChange,
  onSubmit,
  onClose,
}: AuctionCheckoutModalProps) {
  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !paymentProcessing) onClose()
      }}
    >
      <section
        className="app-modal checkout-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="auction-checkout-title"
      >
        <button
          className="modal-close"
          aria-label="Zatvori"
          disabled={paymentProcessing}
          onClick={onClose}
        >
          ×
        </button>
        <div className="eyebrow">
          {mode === 'buy-now' ? 'KUPI ODMAH' : 'POBJEDNIČKA PONUDA'}
        </div>
        <h2 id="auction-checkout-title">Dovrši kupnju</h2>
        <p>{auction.title}</p>
        <div className="checkout-items">
          <div>
            <span>
              {auction.title}
              <em>Prodavač: {auction.seller}</em>
            </span>
            <b>€{price.toFixed(2)}</b>
          </div>
        </div>
        <div className="checkout-total">
          <span>Ukupno</span>
          <strong>€{price.toFixed(2)}</strong>
        </div>
        <form className="app-form" onSubmit={onSubmit}>
          <label>
            Adresa dostave
            <input
              name="shippingAddress"
              type="text"
              autoComplete="street-address"
              required
              minLength={5}
              maxLength={500}
              disabled={paymentProcessing}
              placeholder="Ulica i kućni broj, grad"
            />
          </label>
          <label>
            Scenarij plaćanja za demonstraciju
            <select
              value={paymentOutcome}
              onChange={(event) =>
                onPaymentOutcomeChange(event.target.value as PaymentOutcome)
              }
              disabled={paymentProcessing}
            >
              <option value="success">Uspješno</option>
              <option value="declined">Odbijeno</option>
              <option value="timeout">Istek vremena</option>
            </select>
          </label>
          {paymentMessage && (
            <p className="payment-message" role="status">
              {paymentMessage}
            </p>
          )}
          <button
            className="auth-submit"
            type="submit"
            disabled={paymentProcessing}
          >
            {paymentProcessing ? 'Obrada…' : 'Potvrdi simulirano plaćanje'}{' '}
            <span>↗</span>
          </button>
        </form>
        <small className="demo-disclaimer">
          Ne tražimo niti obrađujemo podatke kartice.
        </small>
      </section>
    </div>
  )
}
