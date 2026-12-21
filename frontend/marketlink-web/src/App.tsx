import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import './styles/App.css'
import './styles/Nova.css'
import './styles/Shop.css'
import './styles/Auction.css'
import { Header } from './components/layout/Header'
import { AuthModal } from './components/modals/AuthModal'
import { BidModal } from './components/modals/BidModal'
import { CheckoutModal } from './components/modals/CheckoutModal'
import { Toast } from './components/Toast'
import { auctionLots } from './data/auctions'
import { cities } from './data/catalog'
import { useCatalogFilters } from './hooks/useCatalogFilters'
import { AuctionPage } from './pages/AuctionPage'
import { CartPage } from './pages/CartPage'
import { DashboardPage } from './pages/DashboardPage'
import { OrdersPage } from './pages/OrdersPage'
import { ProductPage } from './pages/ProductPage'
import { ShopPage } from './pages/ShopPage'
import type { AuctionUpdates, CartEntry, CartLine, Notice, Order, Page, PaymentOutcome, Product, Review, User } from './types'
import {
  clearAccessToken,
  getAccessToken,
  getCurrentUser,
  login,
  logout,
  register,
  storeAccessToken,
  type AuthUser,
} from './auth-api'
import {
  createListing,
  getCategories,
  getListings,
  getManagedListings,
  updateListing,
  type ApiListing,
} from './listings-api'
import { orderStatus } from './utils/orders'
import { labelForRole } from './utils/roles'
import { storage } from './utils/storage'
import type { CategoryOption } from './types'

type AuthMode = 'login' | 'register'

function mapApiListing(listing: ApiListing): Product {
  return {
    id: listing.id,
    name: listing.title,
    category: listing.categoryName,
    price: listing.price,
    stock: listing.stockQuantity,
    sellerId: String(listing.sellerId),
    seller: listing.sellerName,
    city: listing.location,
    condition: listing.condition,
    rating: 0,
    reviews: 0,
    image: '✨',
    ...(listing.imageUrl && {
      imageUrl: listing.imageUrl,
    }),
    tone: 'peach',
    active: listing.status === 'ACTIVE',
  }
}

function mapAuthUser(authUser: AuthUser): User {
  const role = (['admin', 'seller', 'buyer'] as const).find((candidate) =>
    authUser.roles.includes(candidate),
  )
  if (!role) {
    throw new Error('Korisnički račun nema dodijeljenu ulogu.')
  }

  return {
    id: String(authUser.id),
    name: `${authUser.firstName} ${authUser.lastName}`.trim(),
    email: authUser.email,
    role,
  }
}

function App() {
  const [page, setPage] = useState<Page>('shop')
  const [products, setProducts] = useState<Product[]>([])
  const [categoryOptions, setCategoryOptions] = useState<CategoryOption[]>([])
  const [catalogLoading, setCatalogLoading] = useState(true)
  const [cart, setCart] = useState<CartLine[]>(() => storage.read('cart', []))
  const [favorites, setFavorites] = useState<number[]>(() => storage.read('favorites', []))
  const [orders, setOrders] = useState<Order[]>(() => storage.read('orders', []))
  const [notices, setNotices] = useState<Notice[]>(() => storage.read('notices', []))
  const [user, setUser] = useState<User | null>(null)
  const [authOpen, setAuthOpen] = useState(false)
  const [authReturnToCheckout, setAuthReturnToCheckout] = useState(false)
  const [authMode, setAuthMode] = useState<AuthMode>('login')
  const [authFirstName, setAuthFirstName] = useState('')
  const [authLastName, setAuthLastName] = useState('')
  const [authEmail, setAuthEmail] = useState('')
  const [authPassword, setAuthPassword] = useState('')
  const [authError, setAuthError] = useState('')
  const [authBusy, setAuthBusy] = useState(false)
  const [authRestoring, setAuthRestoring] = useState(() => Boolean(getAccessToken()))
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const [paymentOutcome, setPaymentOutcome] = useState<PaymentOutcome>('success')
  const [paymentMessage, setPaymentMessage] = useState('')
  const [paymentProcessing, setPaymentProcessing] = useState(false)
  const paymentLock = useRef(false)
  const stockUpdateQueues = useRef(new Map<number, Promise<void>>())
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null)
  const [selectedAuctionId, setSelectedAuctionId] = useState<number | null>(null)
  const [notificationOpen, setNotificationOpen] = useState(false)
  const [showNewProduct, setShowNewProduct] = useState(false)
  const [reviewDrafts, setReviewDrafts] = useState<Record<string, Review>>({})
  const [now, setNow] = useState(Date.now())
  const [toast, setToast] = useState('')
  const [auctionUpdates, setAuctionUpdates] = useState<AuctionUpdates>(() => storage.read('auction-bids', {}))
  const [pendingAuctionId, setPendingAuctionId] = useState<number | null>(null)
  const [bidAuctionId, setBidAuctionId] = useState<number | null>(null)
  const [auctionBidAmount, setAuctionBidAmount] = useState('')

  useEffect(() => { storage.write('cart', cart) }, [cart])
  useEffect(() => { storage.write('favorites', favorites) }, [favorites])
  useEffect(() => { storage.write('orders', orders) }, [orders])
  useEffect(() => { storage.write('notices', notices) }, [notices])
  useEffect(() => { storage.write('auction-bids', auctionUpdates) }, [auctionUpdates])
  useEffect(() => {
    if (!getAccessToken()) return

    let active = true
    getCurrentUser()
      .then((authUser) => {
        if (active) {
          const nextUser = mapAuthUser(authUser)
          setUser(nextUser)
          void refreshProducts(nextUser)
        }
      })
      .catch((error: unknown) => {
        clearAccessToken()
        if (active) {
          setUser(null)
          setToast(error instanceof Error ? `Sesija nije obnovljena: ${error.message}` : 'Sesija nije obnovljena.')
          void refreshProducts(null)
        }
      })
      .finally(() => {
        if (active) setAuthRestoring(false)
      })

    return () => { active = false }
  }, [])
  useEffect(() => {
    let active = true
    getListings()
      .then((listingRows) => {
        if (active && !getAccessToken()) {
          setProducts(listingRows.map(mapApiListing))
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setToast(error instanceof Error ? `Katalog nije učitan: ${error.message}` : 'Katalog nije učitan.')
        }
      })
      .finally(() => {
        if (active && !getAccessToken()) setCatalogLoading(false)
      })
    getCategories()
      .then((categories) => {
        if (active) setCategoryOptions(categories)
      })
      .catch((error: unknown) => {
        if (active) {
          setToast(error instanceof Error ? `Kategorije nisu učitane: ${error.message}` : 'Kategorije nisu učitane.')
        }
      })

    return () => { active = false }
  }, [])
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1_000)
    return () => window.clearInterval(timer)
  }, [])
  useEffect(() => {
    for (const order of orders) {
      if (order.cancelledAt) continue
      const status = orderStatus(order, now)
      const noticeId = `${order.id}-${status}`
      if ((status === 'Poslana' || status === 'Dostavljena') && !notices.some((notice) => notice.id === noticeId)) {
        const title = status === 'Poslana' ? `Narudžba #${order.id} je poslana.` : `Narudžba #${order.id} je označena kao dostavljena.`
        setNotices((current) => current.some((notice) => notice.id === noticeId) ? current : [{ id: noticeId, text: title, createdAt: Date.now(), read: false }, ...current])
      }
    }
  }, [now, notices, orders])

  const activeProducts = useMemo(() => products.filter((product) => product.active), [products])
  const categoryNames = useMemo(
    () => ['Sve kategorije', ...categoryOptions.map((category) => category.name)],
    [categoryOptions],
  )
  const cityNames = useMemo(
    () => Array.from(new Set([...cities.slice(1), ...products.map((product) => product.city)])).sort((a, b) => a.localeCompare(b, 'hr')),
    [products],
  )
  const filterCities = useMemo(() => ['Svi gradovi', ...cityNames], [cityNames])
  const filters = useCatalogFilters(activeProducts)
  const cartItems = cart.map((line) => ({ line, product: products.find((item) => item.id === line.productId) })).filter((entry): entry is CartEntry => Boolean(entry.product))
  const cartCount = cart.reduce((total, line) => total + line.quantity, 0)
  const cartTotal = cartItems.reduce((total, entry) => total + entry.product.price * entry.line.quantity, 0)
  const selectedProduct = products.find((product) => product.id === selectedProductId)
  const selectedAuction = auctionLots.find((lot) => lot.id === selectedAuctionId)
  const unreadCount = notices.filter((notice) => !notice.read).length

  async function refreshProducts(nextUser: User | null) {
    try {
      const publicListings = await getListings()
      let allListings = publicListings
      if (nextUser?.role === 'seller' || nextUser?.role === 'admin') {
        try {
          const managedListings = await getManagedListings()
          const listingsById = new Map(
            publicListings.map((listing) => [listing.id, listing]),
          )
          for (const listing of managedListings) {
            listingsById.set(listing.id, listing)
          }
          allListings = [...listingsById.values()].sort(
            (left, right) =>
              Date.parse(right.createdAt) - Date.parse(left.createdAt),
          )
        } catch (error) {
          setToast(
            error instanceof Error
              ? `Oglasi za upravljanje nisu učitani: ${error.message}`
              : 'Oglasi za upravljanje nisu učitani.',
          )
        }
      }
      setProducts(allListings.map(mapApiListing))
      setCatalogLoading(false)
    } catch (error) {
      setCatalogLoading(false)
      setToast(
        error instanceof Error
          ? `Katalog nije osvježen: ${error.message}`
          : 'Katalog nije osvježen.',
      )
    }
  }

  function addNotice(text: string) {
    const notice: Notice = { id: `${Date.now()}-${Math.random().toString(16).slice(2)}`, text, createdAt: Date.now(), read: false }
    setNotices((current) => [notice, ...current])
  }

  function addToCart(product: Product) {
    if (product.stock < 1) { setToast('Artikl trenutačno nije dostupan.'); return }
    const existing = cart.find((line) => line.productId === product.id)
    if (existing && existing.quantity >= product.stock) { setToast('U košarici je već sva dostupna zaliha.'); return }
    setCart((current) => {
      const line = current.find((entry) => entry.productId === product.id)
      return line ? current.map((entry) => entry.productId === product.id ? { ...entry, quantity: entry.quantity + 1 } : entry) : [...current, { productId: product.id, quantity: 1 }]
    })
    setToast(`${product.name} dodan je u košaricu.`)
  }

  function updateQuantity(productId: number, quantity: number) {
    const product = products.find((item) => item.id === productId)
    if (!product) return
    if (quantity < 1) { setCart((current) => current.filter((line) => line.productId !== productId)); return }
    if (quantity > product.stock) { setToast(`Dostupno je još ${product.stock} kom.`); return }
    setCart((current) => current.map((line) => line.productId === productId ? { ...line, quantity } : line))
  }

  function requestCheckout() {
    if (!cartItems.length) return
    if (user && user.role !== 'buyer') { setToast('Narudžbu može predati samo prijavljeni kupac.'); return }
    if (!user) { setAuthMode('login'); setAuthReturnToCheckout(true); setAuthOpen(true); return }
    setPaymentMessage('')
    setCheckoutOpen(true)
  }

  function requestAuctionBid(id: number) {
    const lot = auctionLots.find((item) => item.id === id)
    if (!lot) return
    if (new Date(lot.end_time).getTime() <= now) { setToast('Aukcija je završena; ponude više nisu moguće.'); return }
    if (!user) { setPendingAuctionId(id); setAuthMode('login'); setAuthOpen(true); setToast('Prijavi se kao kupac prije slanja ponude.'); return }
    if (user.role !== 'buyer') { setToast('Za slanje ponude potreban je prijavljeni kupac.'); return }
    setBidAuctionId(id)
    setAuctionBidAmount(String((auctionUpdates[id]?.bid ?? lot.bid) + 5))
  }

  function submitAuctionBid(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (bidAuctionId === null) return
    const lot = auctionLots.find((item) => item.id === bidAuctionId)
    const amount = Number(auctionBidAmount)
    if (lot && new Date(lot.end_time).getTime() <= now) { setBidAuctionId(null); setToast('Aukcija je završena; ponuda nije prihvaćena.'); return }
    if (!lot || amount < (auctionUpdates[bidAuctionId]?.bid ?? lot.bid) + 5) { setToast('Ponuda mora biti barem 5 € viša od trenutačne.'); return }
    setAuctionUpdates((current) => ({ ...current, [bidAuctionId]: { bid: amount, bids: (current[bidAuctionId]?.bids ?? lot.bids) + 1 } }))
    setBidAuctionId(null)
    setToast('Ponuda je spremljena u ovom demo pregledniku.')
  }

  async function completeAuth(mode: AuthMode, email: string, password: string) {
    if (authBusy) return

    setAuthBusy(true)
    setAuthError('')
    try {
      const response = mode === 'login'
        ? await login(email, password)
        : await register({
            email,
            password,
            firstName: authFirstName,
            lastName: authLastName,
          })
      const nextUser = mapAuthUser(response.user)
      storeAccessToken(response.accessToken)
      setUser(nextUser)
      void refreshProducts(nextUser)
      setAuthOpen(false)
      setPage(nextUser.role === 'buyer' ? page : 'dashboard')
      addNotice(`Prijavljeni ste kao ${labelForRole[nextUser.role].toLocaleLowerCase('hr')}.`)

      if (authReturnToCheckout) {
        setAuthReturnToCheckout(false)
        if (nextUser.role === 'buyer') setCheckoutOpen(true)
        else setToast('Za kupnju potreban je račun Kupac.')
      }

      if (pendingAuctionId !== null) {
        const id = pendingAuctionId
        setPendingAuctionId(null)
        if (nextUser.role === 'buyer') {
          const lot = auctionLots.find((item) => item.id === id)
          if (lot && new Date(lot.end_time).getTime() > now) {
            setBidAuctionId(id)
            setAuctionBidAmount(String((auctionUpdates[id]?.bid ?? lot.bid) + 5))
          } else {
            setToast('Aukcija je završena; ponude više nisu moguće.')
          }
        } else {
          setToast('Za ponudu je potreban račun Kupac.')
        }
      }

      setAuthFirstName('')
      setAuthLastName('')
      setAuthEmail('')
      setAuthPassword('')
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'Prijava nije uspjela.')
    } finally {
      setAuthBusy(false)
    }
  }

  function handleAuthSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void completeAuth(authMode, authEmail, authPassword)
  }

  async function handleLogout() {
    try {
      await logout()
      setToast('Odjavljeni ste.')
    } catch (error) {
      setToast(error instanceof Error ? `Odjavljeni ste lokalno: ${error.message}` : 'Odjavljeni ste lokalno.')
    } finally {
      clearAccessToken()
      setUser(null)
      setPage('shop')
      void refreshProducts(null)
    }
  }

  function completePayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!user) { setCheckoutOpen(false); setAuthMode('login'); setAuthReturnToCheckout(true); setAuthOpen(true); return }
    if (user.role !== 'buyer') { setPaymentMessage('Za predaju narudžbe prijavi se s demo ulogom Kupac.'); return }
    const invalidLine = cart.find((line) => (products.find((product) => product.id === line.productId)?.stock ?? 0) < line.quantity)
    if (invalidLine) { setPaymentMessage('Zaliha artikla promijenila se. Uredi košaricu prije nove potvrde.'); return }
    if (paymentLock.current) return
    paymentLock.current = true
    setPaymentProcessing(true)
    setPaymentMessage('Obrađujemo simuliranu uplatu…')
    window.setTimeout(() => {
      if (paymentOutcome === 'declined') {
        setPaymentMessage('Plaćanje je odbijeno. Zaliha nije promijenjena; možete pokušati ponovno.')
        setPaymentProcessing(false)
        paymentLock.current = false
        return
      }
      if (paymentOutcome === 'timeout') {
        setPaymentMessage('Zahtjev je istekao bez potvrde. Narudžba nije stvorena i zaliha nije smanjena. Ako simulirana potvrda stigne kasnije, ignorira se.')
        setPaymentProcessing(false)
        paymentLock.current = false
        return
      }
      const order: Order = {
        id: String(Date.now()).slice(-8), buyerId: user.id, buyerName: user.name, createdAt: Date.now(), payment: 'success', total: cartTotal,
        items: cartItems.map(({ line, product }) => ({ productId: product.id, name: product.name, category: product.category, price: product.price, quantity: line.quantity, sellerId: product.sellerId, seller: product.seller })),
      }
      setProducts((current) => current.map((product) => {
        const bought = cart.find((line) => line.productId === product.id)
        return bought ? { ...product, stock: Math.max(0, product.stock - bought.quantity) } : product
      }))
      setOrders((current) => [order, ...current])
      setCart([])
      setCheckoutOpen(false)
      setPaymentProcessing(false)
      paymentLock.current = false
      setPage('orders')
      addNotice(`Narudžba #${order.id} je potvrđena. Plaćanje je simulirano.`)
      setToast('Narudžba je uspješno stvorena.')
    }, 650)
  }

  function cancelOrder(order: Order) {
    if (orderStatus(order, now) !== 'U pripremi' || order.cancelledAt) return
    setOrders((current) => current.map((item) => item.id === order.id ? { ...item, cancelledAt: Date.now() } : item))
    setProducts((current) => current.map((product) => {
      const line = order.items.find((item) => item.productId === product.id)
      return line ? { ...product, stock: product.stock + line.quantity } : product
    }))
    addNotice(`Narudžba #${order.id} je otkazana; zaliha je vraćena.`)
  }

  function leaveReview(order: Order) {
    const draft = reviewDrafts[order.id]
    if (!draft || draft.text.trim().length < 4) return
    setOrders((current) => current.map((item) => item.id === order.id ? { ...item, review: draft } : item))
    setProducts((current) => current.map((product) => {
      const purchased = order.items.some((item) => item.productId === product.id)
      if (!purchased) return product
      return { ...product, rating: Number(((product.rating * product.reviews + draft.rating) / (product.reviews + 1)).toFixed(1)), reviews: product.reviews + 1 }
    }))
    addNotice(`Hvala na recenziji narudžbe #${order.id}.`)
  }

  function openPage(nextPage: Page) {
    if ((nextPage === 'orders' || nextPage === 'dashboard') && !user) { setAuthOpen(true); return }
    setPage(nextPage)
    setNotificationOpen(false)
  }

  function updateStock(productId: number, stock: number): Promise<void> {
    const previous = stockUpdateQueues.current.get(productId) ?? Promise.resolve()
    const update = previous
      .then(async () => {
        const listing = await updateListing(productId, {
          stockQuantity: Math.max(0, stock),
        })
        setProducts((current) =>
          current.map((product) =>
            product.id === productId
              ? { ...product, stock: listing.stockQuantity }
              : product,
          ),
        )
      })
      .catch((error: unknown) => {
        setToast(error instanceof Error ? error.message : 'Zaliha nije spremljena.')
      })
    stockUpdateQueues.current.set(productId, update)
    void update.finally(() => {
      if (stockUpdateQueues.current.get(productId) === update) {
        stockUpdateQueues.current.delete(productId)
      }
    })
    return update
  }

  async function addProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!user) return
    const data = new FormData(event.currentTarget)
    const categoryId = Number(data.get('category'))
    if (!categoryOptions.some((category) => category.id === categoryId)) {
      setToast('Odaberi valjanu kategoriju proizvoda.')
      return
    }
    try {
      const listing = await createListing({
        title: String(data.get('name')).trim(),
        price: Number(data.get('price')),
        categoryId,
        location: String(data.get('city')),
        stockQuantity: Number(data.get('stock')),
        condition: String(data.get('condition')),
      })
      const product = mapApiListing(listing)
      setProducts((current) => [product, ...current.filter((item) => item.id !== product.id)])
      setShowNewProduct(false)
      setToast('Novi artikl objavljen je u katalogu.')
      addNotice(`Artikl „${product.name}” dodan je u katalog.`)
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'Proizvod nije objavljen.')
    }
  }

  async function toggleProductStatus(productId: number) {
    const product = products.find((item) => item.id === productId)
    if (!user || !product) return
    const status = product.active
      ? user.role === 'admin'
        ? 'REMOVED'
        : 'INACTIVE'
      : 'ACTIVE'
    try {
      const updated = await updateListing(productId, { status })
      setProducts((current) =>
        current.map((item) =>
          item.id === productId
            ? { ...item, active: updated.status === 'ACTIVE' }
            : item,
        ),
      )
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'Status oglasa nije spremljen.')
    }
  }

  const visibleOrders = useMemo(() => {
    if (!user) return []
    if (user.role === 'admin') return orders
    if (user.role === 'seller') return orders.filter((order) => order.items.some((item) => item.sellerId === user.id))
    return orders.filter((order) => order.buyerId === user.id)
  }, [orders, user])
  const sellerProducts = user?.role === 'admin' ? products : products.filter((product) => product.sellerId === user?.id)
  const roleSales = visibleOrders.reduce((total, order) => total + (order.cancelledAt ? 0 : order.items.filter((item) => user?.role !== 'seller' || item.sellerId === user.id).reduce((sum, item) => sum + item.price * item.quantity, 0)), 0)


  function openProduct(id: number) {
    setSelectedProductId(id); setPage('product'); window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function openAuction(id: number) {
    setSelectedAuctionId(id); setPage('auction'); window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function startSelling() {
    if (!user) { setAuthMode('login'); setAuthOpen(true); return }
    if (user.role === 'seller') {
      setPage('dashboard')
      setShowNewProduct(true)
      return
    }
    if (user.role === 'admin') {
      setPage('dashboard')
      setShowNewProduct(false)
      return
    }
    setToast('Računu nije dodijeljena uloga Prodavač.')
  }

  function closeAuth() {
    if (authBusy) return
    setAuthOpen(false)
    setAuthReturnToCheckout(false)
    setAuthError('')
  }

  const bidLot = auctionLots.find((lot) => lot.id === bidAuctionId)

  return (
    <div className="site-shell shop-shell">
      <Header
        page={page}
        user={user}
        cartCount={cartCount}
        notices={notices}
        unreadCount={unreadCount}
        notificationOpen={notificationOpen}
        authRestoring={authRestoring}
        onHome={() => setPage('shop')}
        onOpenPage={openPage}
        onToggleNotifications={() => setNotificationOpen(!notificationOpen)}
        onMarkAllRead={() => setNotices((current) => current.map((notice) => ({ ...notice, read: true })))}
        onLogin={() => { setAuthMode('login'); setAuthOpen(true) }}
        onLogout={() => void handleLogout()}
      />

      {page === 'shop' && (
        <ShopPage
          activeProducts={activeProducts}
          categoryNames={categoryNames}
          cityNames={filterCities}
          catalogLoading={catalogLoading}
          filters={filters}
          favorites={favorites}
          auctionUpdates={auctionUpdates}
          now={now}
          onOpenProduct={openProduct}
          onToggleFavorite={(id) => setFavorites((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id])}
          onAddToCart={addToCart}
          onStartSelling={startSelling}
          onBid={requestAuctionBid}
          onOpenAuction={openAuction}
        />
      )}

      {page === 'product' && selectedProduct && <ProductPage product={selectedProduct} onBack={() => setPage('shop')} onAddToCart={addToCart} />}

      {page === 'auction' && selectedAuction && <AuctionPage auction={selectedAuction} update={auctionUpdates[selectedAuction.id]} now={now} onBack={() => setPage('shop')} onBid={requestAuctionBid} />}

      {page === 'cart' && <CartPage cartItems={cartItems} cartCount={cartCount} cartTotal={cartTotal} onBack={() => setPage('shop')} onUpdateQuantity={updateQuantity} onCheckout={requestCheckout} />}

      {page === 'orders' && (
        <OrdersPage
          user={user}
          orders={visibleOrders}
          now={now}
          reviewDrafts={reviewDrafts}
          setReviewDrafts={setReviewDrafts}
          onBack={() => setPage('shop')}
          onCancelOrder={cancelOrder}
          onLeaveReview={leaveReview}
        />
      )}

      {page === 'dashboard' && user && (
        <DashboardPage
          user={user}
          orders={visibleOrders}
          activeProducts={activeProducts}
          sellerProducts={sellerProducts}
          categoryOptions={categoryOptions}
          cityNames={cityNames}
          roleSales={roleSales}
          unreadCount={unreadCount}
          showNewProduct={showNewProduct}
          onToggleNewProduct={() => setShowNewProduct(!showNewProduct)}
          onAddProduct={addProduct}
          onUpdateStock={updateStock}
          onToggleActive={(productId) => void toggleProductStatus(productId)}
        />
      )}

      {bidAuctionId !== null && (
        <BidModal
          lot={bidLot}
          minimumBid={(auctionUpdates[bidAuctionId]?.bid ?? bidLot?.bid ?? 0) + 5}
          amount={auctionBidAmount}
          onAmountChange={setAuctionBidAmount}
          onSubmit={submitAuctionBid}
          onClose={() => setBidAuctionId(null)}
        />
      )}

      {authOpen && (
        <AuthModal
          mode={authMode}
          firstName={authFirstName}
          lastName={authLastName}
          email={authEmail}
          password={authPassword}
          error={authError}
          busy={authBusy}
          onModeChange={(mode) => { setAuthMode(mode); setAuthError('') }}
          onFirstNameChange={setAuthFirstName}
          onLastNameChange={setAuthLastName}
          onEmailChange={setAuthEmail}
          onPasswordChange={setAuthPassword}
          onDemoLogin={(email, password) => void completeAuth('login', email, password)}
          onSubmit={handleAuthSubmit}
          onClose={closeAuth}
        />
      )}

      {checkoutOpen && (
        <CheckoutModal
          cartItems={cartItems}
          cartTotal={cartTotal}
          paymentOutcome={paymentOutcome}
          paymentMessage={paymentMessage}
          paymentProcessing={paymentProcessing}
          onPaymentOutcomeChange={setPaymentOutcome}
          onSubmit={completePayment}
          onClose={() => setCheckoutOpen(false)}
        />
      )}

      {toast && <Toast message={toast} onClose={() => setToast('')} />}
    </div>
  )
}

export default App
