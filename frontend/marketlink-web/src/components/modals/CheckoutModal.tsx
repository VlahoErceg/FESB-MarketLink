import type { FormEvent } from 'react'
import type { CartEntry, PaymentOutcome } from '../../types'

type CheckoutModalProps = {
  cartItems: CartEntry[]
  cartTotal: number
  paymentOutcome: PaymentOutcome
  paymentMessage: string
  paymentProcessing: boolean
  onPaymentOutcomeChange: (value: PaymentOutcome) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  onClose: () => void
}

export function CheckoutModal({ cartItems, cartTotal, paymentOutcome, paymentMessage, paymentProcessing, onPaymentOutcomeChange, onSubmit, onClose }: CheckoutModalProps) {
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !paymentProcessing) onClose() }}>
      <section className="app-modal checkout-modal" role="dialog" aria-modal="true" aria-labelledby="checkout-title">
        <button className="modal-close" aria-label="Zatvori" disabled={paymentProcessing} onClick={onClose}>×</button>
        <div className="eyebrow">POTVRDA NARUDŽBE</div>
        <h2 id="checkout-title">Plaćanje</h2>
        <p>Pregledaj stavke i odaberi ishod simulacije. Ne tražimo niti obrađujemo podatke kartice.</p>
        <div className="checkout-items">
          {cartItems.map(({ line, product }) => (
            <div key={product.id}>
              <span>{product.name} <small>× {line.quantity}</small><em>Prodavač: {product.seller}</em></span>
              <b>€{(product.price * line.quantity).toFixed(2)}</b>
            </div>
          ))}
        </div>
        <div className="checkout-total"><span>Ukupno</span><strong>€{cartTotal.toFixed(2)}</strong></div>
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
          <label>Scenarij plaćanja za demonstraciju<select value={paymentOutcome} onChange={(event) => onPaymentOutcomeChange(event.target.value as PaymentOutcome)} disabled={paymentProcessing}>
            <option value="success">Uspješno</option>
            <option value="declined">Odbijeno</option>
            <option value="timeout">Istek vremena</option>
          </select></label>
          {paymentMessage && <p className="payment-message" role="status">{paymentMessage}</p>}
          <button className="auth-submit" type="submit" disabled={paymentProcessing}>{paymentProcessing ? 'Obrada…' : 'Potvrdi simulirano plaćanje'} <span>↗</span></button>
        </form>
      </section>
    </div>
  )
}
