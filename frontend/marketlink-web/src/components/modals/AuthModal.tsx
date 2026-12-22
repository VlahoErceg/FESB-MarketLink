import type { FormEvent } from 'react'
import type { Role } from '../../types'
import { labelForRole } from '../../utils/roles'

type AuthModalProps = {
  email: string
  name: string
  role: Role
  onEmailChange: (value: string) => void
  onNameChange: (value: string) => void
  onRoleChange: (value: Role) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  onClose: () => void
}

export function AuthModal({ email, name, role, onEmailChange, onNameChange, onRoleChange, onSubmit, onClose }: AuthModalProps) {
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="app-modal auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-title">
        <button className="modal-close" aria-label="Zatvori" onClick={onClose}>×</button>
        <span className="brand-mark">m</span>
        <div className="eyebrow">MARKETLINK DEMO RAČUN</div>
        <h2 id="auth-title">Prijava i korisnička uloga</h2>
        <p>Unesi podatke za lokalni demo. Ne postoji stvarna autentikacija ni pohrana lozinke.</p>
        <form className="app-form" onSubmit={onSubmit}>
          <label>Email<input type="email" required value={email} onChange={(event) => onEmailChange(event.target.value)} placeholder="ime@primjer.hr" /></label>
          <label>Ime za prikaz<input value={name} onChange={(event) => onNameChange(event.target.value)} placeholder="Nije obavezno" /></label>
          <label>Demo uloga<select value={role} onChange={(event) => onRoleChange(event.target.value as Role)}>
            <option value="buyer">Kupac — košarica, narudžbe i recenzije</option>
            <option value="seller">Prodavač — samo vlastiti proizvodi i stavke narudžbi</option>
            <option value="admin">Administrator — upravljanje katalogom</option>
          </select></label>
          <button type="submit" className="auth-submit">Nastavi kao {labelForRole[role].toLocaleLowerCase('hr')} <span>↗</span></button>
        </form>
        <small className="demo-disclaimer">Frontend prototip: prijava se simulira i uloga služi samo za prikaz odgovarajućeg sučelja.</small>
      </section>
    </div>
  )
}
