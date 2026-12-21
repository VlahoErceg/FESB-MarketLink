import { useState, type FormEvent } from 'react'
import '../../styles/ListingEditor.css'
import type {
  CategoryOption,
  Product,
  ProductUpdateInput,
} from '../../types'

type EditListingModalProps = {
  product: Product
  categoryOptions: CategoryOption[]
  cityNames: string[]
  isAdmin: boolean
  onSave: (productId: number, input: ProductUpdateInput) => Promise<void>
  onClose: () => void
}

export function EditListingModal({
  product,
  categoryOptions,
  cityNames,
  isAdmin,
  onSave,
  onClose,
}: EditListingModalProps) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const status = String(form.get('status')) as ProductUpdateInput['status']
    setSaving(true)
    setError('')
    try {
      await onSave(product.id, {
        title: String(form.get('title')).trim(),
        description: String(form.get('description')).trim(),
        price: Number(form.get('price')),
        categoryId: Number(form.get('categoryId')),
        location: String(form.get('location')).trim(),
        stockQuantity: Number(form.get('stockQuantity')),
        condition: String(form.get('condition')),
        imageUrl: String(form.get('imageUrl')).trim(),
        status,
      })
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : 'Promjene oglasa nisu spremljene.',
      )
    } finally {
      setSaving(false)
    }
  }

  const categoryId =
    product.categoryId ??
    categoryOptions.find((category) => category.name === product.category)?.id

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose()
      }}
    >
      <section
        className="app-modal edit-listing-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-listing-title"
      >
        <button
          className="modal-close"
          type="button"
          aria-label="Zatvori"
          disabled={saving}
          onClick={onClose}
        >
          ×
        </button>
        <div className="eyebrow">UREĐIVANJE OGLASA</div>
        <h2 id="edit-listing-title">Uredi proizvod</h2>
        <form className="app-form" onSubmit={(event) => void submit(event)}>
          <label>
            Naziv
            <input
              name="title"
              required
              minLength={3}
              defaultValue={product.name}
            />
          </label>
          <label>
            Opis
            <textarea
              name="description"
              rows={3}
              defaultValue={product.description ?? ''}
            />
          </label>
          <label>
            Cijena (€)
            <input
              name="price"
              type="number"
              min="0.01"
              step="0.01"
              required
              defaultValue={product.price}
            />
          </label>
          <label>
            Kategorija
            <select
              name="categoryId"
              required
              disabled={!categoryOptions.length}
              defaultValue={categoryId}
            >
              {categoryOptions.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Zaliha
            <input
              name="stockQuantity"
              type="number"
              min="0"
              step="1"
              required
              defaultValue={product.stock}
            />
          </label>
          <label>
            Grad / lokacija
            <input
              name="location"
              required
              defaultValue={product.city}
              list="edit-listing-cities"
            />
            <datalist id="edit-listing-cities">
              {cityNames.map((city) => (
                <option key={city} value={city} />
              ))}
            </datalist>
          </label>
          <label>
            Stanje
            <select name="condition" required defaultValue={product.condition}>
              {['Kao novo', 'Vrlo dobro', 'Dobro', 'Korišteno', 'Nije navedeno'].map(
                (condition) => (
                  <option key={condition}>{condition}</option>
                ),
              )}
            </select>
          </label>
          <label>
            URL slike
            <input
              name="imageUrl"
              type="url"
              defaultValue={product.imageUrl ?? ''}
              placeholder="https://…"
            />
          </label>
          <label>
            Vidljivost
            <select
              name="status"
              required
              defaultValue={product.status ?? (product.active ? 'ACTIVE' : 'INACTIVE')}
            >
              <option value="ACTIVE">Aktivan</option>
              <option value="INACTIVE">Skriven</option>
              {isAdmin && <option value="REMOVED">Uklonjen</option>}
            </select>
          </label>
          <div className="edit-listing-actions">
            {error && <p className="payment-message" role="alert">{error}</p>}
            <button type="button" className="subtle-action" disabled={saving} onClick={onClose}>
              Odustani
            </button>
            <button type="submit" className="auth-submit" disabled={saving}>
              {saving ? 'Spremanje…' : 'Spremi promjene'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
