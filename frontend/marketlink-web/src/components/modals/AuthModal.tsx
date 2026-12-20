import type { FormEvent } from 'react'
import type { Role } from '../../types'
import { labelForRole } from '../../utils/roles'

type AuthMode = 'login' | 'register'

type AuthModalProps = {
  mode: AuthMode
  firstName: string
  lastName: string
  email: string
  password: string
  error: string
  busy: boolean
  onModeChange: (mode: AuthMode) => void
  onFirstNameChange: (value: string) => void
  onLastNameChange: (value: string) => void
  onEmailChange: (value: string) => void
  onPasswordChange: (value: string) => void
  onDemoLogin: (email: string, password: string) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  onClose: () => void
}

const demoAccounts: { role: Role; email: string; password: string }[] = [
  { role: 'buyer', email: 'kupac@marketlink.test', password: 'Kupac123!' },
  { role: 'seller', email: 'prodavac@marketlink.test', password: 'Prodavac123!' },
  { role: 'admin', email: 'admin@marketlink.test', password: 'Admin123!' },
]

export function AuthModal({
  mode,
  firstName,
  lastName,
  email,
  password,
  error,
  busy,
  onModeChange,
  onFirstNameChange,
  onLastNameChange,
  onEmailChange,
  onPasswordChange,
  onDemoLogin,
  onSubmit,
  onClose,
}: AuthModalProps) {
  function close() {
    if (!busy) onClose()
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) close() }}>
      <section className="app-modal auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-title">
        <button className="modal-close" aria-label="Zatvori" disabled={busy} onClick={close}>×</button>
        <span className="brand-mark">m</span>
        <div className="eyebrow">MARKETLINK DEMO RAČUN</div>
        <h2 id="auth-title">{mode === 'login' ? 'Prijava' : 'Registracija'}</h2>
        <p>Registracija dodjeljuje ulogu Kupac. Demo računi i sesije čuvaju se samo u memoriji servera.</p>
        <div className="auth-mode-tabs" role="group" aria-label="Odabir načina autentikacije">
          <button type="button" className={mode === 'login' ? 'is-active' : ''} disabled={busy} onClick={() => onModeChange('login')}>Prijava</button>
          <button type="button" className={mode === 'register' ? 'is-active' : ''} disabled={busy} onClick={() => onModeChange('register')}>Registracija</button>
        </div>
        <form className="app-form" onSubmit={onSubmit}>
          {mode === 'register' && (
            <>
              <label>Ime<input required minLength={1} value={firstName} onChange={(event) => onFirstNameChange(event.target.value)} autoComplete="given-name" disabled={busy} /></label>
              <label>Prezime<input required minLength={1} value={lastName} onChange={(event) => onLastNameChange(event.target.value)} autoComplete="family-name" disabled={busy} /></label>
            </>
          )}
          <label>Email<input type="email" required value={email} onChange={(event) => onEmailChange(event.target.value)} placeholder="ime@primjer.hr" autoComplete="email" disabled={busy} /></label>
          <label>Lozinka<input type="password" required minLength={mode === 'register' ? 8 : undefined} value={password} onChange={(event) => onPasswordChange(event.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} disabled={busy} /></label>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button type="submit" className="auth-submit" disabled={busy}>{busy ? 'Obrada…' : mode === 'login' ? 'Prijavi se' : 'Registriraj se'} <span>↗</span></button>
        </form>
        {mode === 'login' && import.meta.env.DEV && (
          <div className="demo-accounts">
            <strong>Testni računi</strong>
            {demoAccounts.map((account) => (
              <div key={account.email}>
                <span>{labelForRole[account.role]} · {account.email}<small>Lozinka: {account.password}</small></span>
                <button type="button" disabled={busy} onClick={() => onDemoLogin(account.email, account.password)}>Prijava</button>
              </div>
            ))}
          </div>
        )}
        <small className="demo-disclaimer">Mock autentikacija za razvoj i testiranje; podaci i sesije brišu se ponovnim pokretanjem API-ja.</small>
      </section>
    </div>
  )
}
