import type { Notice, Page, User } from '../../types'

type HeaderProps = {
  page: Page
  user: User | null
  cartCount: number
  notices: Notice[]
  unreadCount: number
  notificationOpen: boolean
  authRestoring: boolean
  onHome: () => void
  onOpenPage: (page: Page) => void
  onToggleNotifications: () => void
  onMarkAllRead: () => void
  onLogin: () => void
  onLogout: () => void
}

export function Header({ page, user, cartCount, notices, unreadCount, notificationOpen, authRestoring, onHome, onOpenPage, onToggleNotifications, onMarkAllRead, onLogin, onLogout }: HeaderProps) {
  return (
    <>
      <div className="announcement"><span>✦</span> Dobri proizvodi zaslužuju novi dom. <a href="#catalog">Istraži ponudu <span>↗</span></a></div>
      <header className="topbar shop-topbar">
        <a className="brand" href="#home" onClick={onHome} aria-label="MarketLink naslovnica"><span className="brand-mark">m</span><span>market<span className="brand-light">link</span></span></a>
        <nav className="main-nav" aria-label="Glavna navigacija">
          <a href="#auctions" onClick={onHome}>Aukcije</a>
          <button className={page === 'shop' ? 'nav-active' : ''} onClick={() => onOpenPage('shop')}>Tržnica</button>
          {user && <button className={page === 'orders' ? 'nav-active' : ''} onClick={() => onOpenPage('orders')}>Moje narudžbe</button>}
          {user && <button className={page === 'dashboard' ? 'nav-active' : ''} onClick={() => onOpenPage('dashboard')}>Nadzorna ploča</button>}
        </nav>
        <div className="top-actions shop-top-actions">
          <button className="notification-trigger" aria-label={`${unreadCount} nepročitanih obavijesti`} onClick={onToggleNotifications}><svg className="bell" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 16h12l-1.6-2.4V10.5a4.4 4.4 0 0 0-8.8 0v3.1z" /><path d="M10 19a2 2 0 0 0 4 0" /></svg>{unreadCount > 0 && <span>{unreadCount}</span>}</button>
          <button className="cart-trigger" onClick={() => onOpenPage('cart')}>Košarica <b>{cartCount}</b></button>
          {user
            ? <button className="user-pill" onClick={onLogout}><span>{user.name.split(' ').map((name) => name[0]).join('').slice(0, 2)}</span>{user.name.split(' ')[0]} · Odjava</button>
            : <button className="login-button" disabled={authRestoring} onClick={onLogin}>{authRestoring ? 'Provjera…' : 'Prijava'}</button>}
        </div>
        {notificationOpen && (
          <div className="notification-panel">
            <div className="notification-heading"><strong>Obavijesti</strong><button onClick={onMarkAllRead}>Označi pročitano</button></div>
            {notices.length
              ? notices.slice(0, 8).map((notice) => (
                <div className={notice.read ? 'notice-row' : 'notice-row notice-unread'} key={notice.id}>
                  <span>{notice.text}</span>
                  <small>{new Date(notice.createdAt).toLocaleTimeString('hr-HR', { hour: '2-digit', minute: '2-digit' })}</small>
                </div>
              ))
              : <p className="no-notices">Obavijesti o narudžbama pojavit će se ovdje.</p>}
          </div>
        )}
      </header>
    </>
  )
}
