import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import './styles/App.css'
import './styles/Nova.css'
import './styles/Shop.css'
import './styles/Auction.css'
import { Header } from './components/layout/Header'
import { AuctionCheckoutModal } from './components/modals/AuctionCheckoutModal'
import { AuthModal } from './components/modals/AuthModal'
import { BidModal } from './components/modals/BidModal'
import { CheckoutModal } from './components/modals/CheckoutModal'
import { Toast } from './components/Toast'
import { cities } from './data/catalog'
import { useCatalogFilters } from './hooks/useCatalogFilters'
import { AuctionPage } from './pages/AuctionPage'
import { CartPage } from './pages/CartPage'
import { DashboardPage } from './pages/DashboardPage'
import { OrdersPage } from './pages/OrdersPage'
import { ProductPage } from './pages/ProductPage'
import { ShopPage } from './pages/ShopPage'
import type { Auction, AuctionUpdates, CartEntry, CartLine, Notice, Order, Page, PaymentOutcome, Product, ProductUpdateInput, Review, User } from './types'
import {
  clearAccessToken,
  addFavorite,
  getFavorites,
  getAccessToken,
  getCurrentUser,
  login,
  logout,
  register,
  removeFavorite,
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
import {
  cancelOrder as cancelApiOrder,
  checkout as checkoutApi,
  createNotification,
  getCart,
  getNotifications,
  getOrders,
  mergeCart,
  markAllNotificationsRead,
  saveCart,
  type ApiNotification,
  type ApiOrder,
} from './commerce-api'
import { orderStatus } from './utils/orders'
import { labelForRole } from './utils/roles'
import { storage } from './utils/storage'
import type { CategoryOption } from './types'
import {
  buyAuctionNow,
  checkoutAuctionWinner,
  createAuction as createAuctionApi,
  getAuctions,
  mapApiAuction,
  placeAuctionBid,
  type NewAuction,
} from './auctions-api'

type AuthMode = 'login' | 'register'

function mapApiListing(listing: ApiListing): Product {
  return {
    id: listing.id,
    name: listing.title,
    category: listing.categoryName,
    price: listing.price,
    stock: listing.stockQuantity,
    description: listing.description,
    categoryId: listing.categoryId,
    status: listing.status,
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

function mapApiOrder(order: ApiOrder): Order {
  const createdAt = Date.parse(order.createdAt)
  return {
    id: String(order.id),
    buyerId: String(order.buyerId),
    buyerName: order.buyerName,
    createdAt,
    payment: 'success',
    total: order.total,
    ...(order.status === 'CANCELLED' && { cancelledAt: createdAt }),
    items: order.items.map((item) => ({
      productId: item.productId,
      name: item.name,
      category: item.category,
      price: item.price,
      quantity: item.quantity,
      sellerId: String(item.sellerId),
      seller: item.seller,
    })),
  }
}

function mapApiNotification(notification: ApiNotification): Notice {
  return {
    id: String(notification.id),
    text: notification.text,
    createdAt: Date.parse(notification.createdAt),
    read: notification.read,
  }
}

function mapProfileOrders(apiOrders: ApiOrder[], user: User): Order[] {
  const savedReviews = storage.read<Record<string, Review>>(
    `reviews-${user.id}`,
    {},
  )
  const legacyOrders = storage
    .read<Order[]>('orders', [])
    .filter((order) => {
      if (user.role === 'admin') return true
      if (user.role === 'seller') {
        return order.items.some((item) => item.sellerId === user.id)
      }
      return order.buyerId === user.id
    })
  const ordersById = new Map<string, Order>(
    legacyOrders.map((order): [string, Order] => [order.id, order]),
  )

  for (const apiOrder of apiOrders) {
    const order = mapApiOrder(apiOrder)
    const previousOrder = ordersById.get(order.id)
    ordersById.set(order.id, {
      ...(previousOrder ?? {}),
      ...order,
      ...(savedReviews[order.id] && { review: savedReviews[order.id] }),
      ...(previousOrder?.review && !savedReviews[order.id]
        ? { review: previousOrder.review }
        : {}),
    })
  }

  return [...ordersById.values()].sort(
    (left, right) => right.createdAt - left.createdAt,
  )
}

function App() {
  const [page, setPage] = useState<Page>('shop')
  const [products, setProducts] = useState<Product[]>([])
  const [categoryOptions, setCategoryOptions] = useState<CategoryOption[]>([])
  const [catalogLoading, setCatalogLoading] = useState(true)
  const [cart, setCart] = useState<CartLine[]>(() => storage.read('cart', []))
  const cartRef = useRef(cart)
  const persistedCartRef = useRef(cart)
  const [cartOwnerId, setCartOwnerId] = useState<string | null>(null)
  const [cartLoading, setCartLoading] = useState(() => Boolean(getAccessToken()))
  const cartSaveQueue = useRef<Promise<void>>(Promise.resolve())
  const profileLoadId = useRef(0)
  const profileLoads = useRef(new Map<string, Promise<boolean>>())
  const initializedProfileTokens = useRef(new Map<string, boolean>())
  const noticeOwnerId = useRef<string | null>(null)
  const [favorites, setFavorites] = useState<number[]>(() => storage.read('favorites', []))
  const [orders, setOrders] = useState<Order[]>([])
  const [notices, setNotices] = useState<Notice[]>([])
  const [user, setUser] = useState<User | null>(null)
  const [profileDataReady, setProfileDataReady] = useState(
    () => !getAccessToken(),
  )
  const pendingNoticeKeys = useRef(new Set<string>())
  const initializeProfileRef = useRef(initializeProfile)
  const addNoticeRef = useRef(addNotice)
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
  const paymentAttemptKey = useRef<string | null>(null)
  const stockUpdateQueues = useRef(new Map<number, Promise<void>>())
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null)
  const [selectedAuctionId, setSelectedAuctionId] = useState<number | null>(null)
  const [notificationOpen, setNotificationOpen] = useState(false)
  const [showNewProduct, setShowNewProduct] = useState(false)
  const [showNewAuction, setShowNewAuction] = useState(false)
  const [reviewDrafts, setReviewDrafts] = useState<Record<string, Review>>({})
  const [now, setNow] = useState(() => Date.now())
  const [toast, setToast] = useState('')
  const [auctions, setAuctions] = useState<Auction[]>([])
  const [pendingAuctionId, setPendingAuctionId] = useState<number | null>(null)
  const [bidAuctionId, setBidAuctionId] = useState<number | null>(null)
  const [auctionBidAmount, setAuctionBidAmount] = useState('')
  const [pendingAuctionCheckout, setPendingAuctionCheckout] = useState<{ id: number; mode: 'buy-now' | 'winning-bid' } | null>(null)
  const [auctionCheckout, setAuctionCheckout] = useState<{ id: number; mode: 'buy-now' | 'winning-bid' } | null>(null)
  const [auctionPaymentOutcome, setAuctionPaymentOutcome] = useState<PaymentOutcome>('success')
  const [auctionPaymentMessage, setAuctionPaymentMessage] = useState('')
  const [auctionPaymentProcessing, setAuctionPaymentProcessing] = useState(false)
  const auctionPaymentLock = useRef(false)
  const auctionPaymentAttemptKey = useRef<string | null>(null)
  const auctionErrorShown = useRef(false)
  const favoriteUserId = user?.id

  useEffect(() => {
    if (!user) storage.write('favorites', favorites)
  }, [favorites, user])
  useEffect(() => {
    if (!favoriteUserId) return

    let active = true
    getFavorites()
      .then((savedFavorites) => {
        if (active) setFavorites(savedFavorites)
      })
      .catch((error: unknown) => {
        if (active) setToast(error instanceof Error ? `Favoriti nisu učitani: ${error.message}` : 'Favoriti nisu učitani.')
      })

    return () => { active = false }
  }, [favoriteUserId])
  useEffect(() => {
    let active = true
    const loadAuctions = async () => {
      try {
        const rows = await getAuctions()
        if (active) {
          setAuctions(rows.map(mapApiAuction))
          auctionErrorShown.current = false
        }
      } catch (error) {
        if (active) {
          if (!auctionErrorShown.current) {
            setToast(error instanceof Error ? `Aukcije nisu učitane: ${error.message}` : 'Aukcije nisu učitane.')
            auctionErrorShown.current = true
          }
        }
      }
    }
    void loadAuctions()
    const timer = window.setInterval(() => void loadAuctions(), 15_000)
    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [])
  useEffect(() => {
    if (!getAccessToken()) return

    let active = true
    getCurrentUser()
      .then((authUser) => {
        if (active) {
          const nextUser = mapAuthUser(authUser)
          setUser(nextUser)
          void initializeProfileRef.current(nextUser, cartRef.current)
          void refreshProducts(nextUser)
        }
      })
      .catch((error: unknown) => {
        clearAccessToken()
        if (active) {
          profileLoadId.current += 1
          profileLoads.current.clear()
          initializedProfileTokens.current.clear()
          noticeOwnerId.current = null
          setUser(null)
          setCartOwnerId(null)
          setCartLoading(false)
          setProfileDataReady(true)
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
    const timer = window.setInterval(() => {
      const current = Date.now()
      setNow(current)
    }, 1_000)
    return () => window.clearInterval(timer)
  }, [])
  useEffect(() => {
    if (!user || !profileDataReady) return
    let active = true
    let errorShown = false
    const refreshUserNotifications = async () => {
      try {
        const rows = await getNotifications()
        if (active && noticeOwnerId.current === user.id) {
          setNotices(rows.map(mapApiNotification))
          errorShown = false
        }
      } catch (error) {
        if (active && !errorShown && noticeOwnerId.current === user.id) {
          setToast(error instanceof Error ? `Obavijesti nisu osvježene: ${error.message}` : 'Obavijesti nisu osvježene.')
          errorShown = true
        }
      }
    }
    const timer = window.setInterval(() => void refreshUserNotifications(), 15_000)
    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [profileDataReady, user])
  useEffect(() => {
    if (!profileDataReady || !user) return
    for (const order of orders) {
      if (order.cancelledAt) continue
      const status = orderStatus(order, now)
      const noticeId = `${order.id}-${status}`
      if ((status === 'Poslana' || status === 'Dostavljena') && !notices.some((notice) => notice.text.includes(`Narudžba #${order.id}`) && notice.text.includes(status === 'Poslana' ? 'poslana' : 'dostavljena'))) {
        const title = status === 'Poslana' ? `Narudžba #${order.id} je poslana.` : `Narudžba #${order.id} je označena kao dostavljena.`
        addNoticeRef.current(title, user, noticeId)
      }
    }
  }, [now, notices, orders, profileDataReady, user])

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
  const selectedAuction = auctions.find((lot) => lot.id === selectedAuctionId)
  const auctionUpdates = useMemo<AuctionUpdates>(
    () => Object.fromEntries(auctions.map((auction) => [
      auction.id,
      { bid: auction.bid, bids: auction.bids },
    ])),
    [auctions],
  )

  async function reloadAuctions(): Promise<void> {
    try {
      const rows = await getAuctions()
      setAuctions(rows.map(mapApiAuction))
      auctionErrorShown.current = false
    } catch (error) {
      if (!auctionErrorShown.current) {
        setToast(error instanceof Error ? `Aukcije nisu osvježene: ${error.message}` : 'Aukcije nisu osvježene.')
        auctionErrorShown.current = true
      }
    }
  }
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

  function setCartState(nextCart: CartLine[]) {
    cartRef.current = nextCart
    setCart(nextCart)
  }

  function initializeProfile(
    profileUser: User,
    guestCart: CartLine[],
  ): Promise<boolean> {
    const token = getAccessToken()
    const requestKey = `${token ?? 'no-token'}:${profileUser.id}`
    const completed = initializedProfileTokens.current.get(requestKey)
    if (completed !== undefined) return Promise.resolve(completed)
    const inProgress = profileLoads.current.get(requestKey)
    if (inProgress) return inProgress

    const request = loadProfile(profileUser, guestCart)
    profileLoads.current.set(requestKey, request)
    void request.then(
      (cartReady) => {
        if (profileLoads.current.get(requestKey) === request) {
          profileLoads.current.delete(requestKey)
          initializedProfileTokens.current.set(requestKey, cartReady)
        }
      },
      () => {
        if (profileLoads.current.get(requestKey) === request) {
          profileLoads.current.delete(requestKey)
        }
      },
    )
    return request
  }

  async function loadProfile(
    profileUser: User,
    guestCart: CartLine[],
  ): Promise<boolean> {
    const requestId = ++profileLoadId.current
    noticeOwnerId.current = profileUser.id
    setCartLoading(true)
    setCartOwnerId(null)
    setProfileDataReady(false)
    setOrders([])
    setNotices([])
    let cartReady = false

    try {
      const mergedCart = await mergeCart(guestCart)
      if (profileLoadId.current !== requestId) return false
      setCartState(mergedCart.items)
      persistedCartRef.current = mergedCart.items
      setCartOwnerId(profileUser.id)
      storage.write('cart', [])
      cartReady = true
      if (mergedCart.omittedProductIds.length) {
        setToast(
          'Košarica je spojena; neke količine prilagođene su trenutačnoj zalihi.',
        )
      }
    } catch (error) {
      if (profileLoadId.current !== requestId) return false
      setToast(
        error instanceof Error
          ? `Košarica nije učitana: ${error.message}`
          : 'Košarica nije učitana.',
      )
    }

    try {
      const apiOrders = await getOrders()
      if (profileLoadId.current !== requestId) return false
      setOrders(mapProfileOrders(apiOrders, profileUser))
    } catch (error) {
      if (profileLoadId.current !== requestId) return false
      setOrders([])
      setToast(
        error instanceof Error
          ? `Narudžbe nisu učitane: ${error.message}`
          : 'Narudžbe nisu učitane.',
      )
    }

    try {
      const apiNotifications = await getNotifications()
      if (profileLoadId.current !== requestId) return false
      setNotices(apiNotifications.map(mapApiNotification))
    } catch (error) {
      if (profileLoadId.current !== requestId) return false
      setNotices([])
      setToast(
        error instanceof Error
          ? `Obavijesti nisu učitane: ${error.message}`
          : 'Obavijesti nisu učitane.',
      )
    }

    setProfileDataReady(true)
    setCartLoading(false)
    return cartReady
  }

  function commitCart(nextCart: CartLine[]) {
    if (cartLoading) {
      setToast('Pričekaj da se košarica učita.')
      return
    }
    if (!user) {
      setCartState(nextCart)
      persistedCartRef.current = nextCart
      storage.write('cart', nextCart)
      return
    }
    if (cartOwnerId !== user.id) {
      setToast('Košarica računa još se učitava. Pokušaj ponovno.')
      return
    }

    setCartState(nextCart)
    const save = cartSaveQueue.current.then(() => saveCart(nextCart))
    cartSaveQueue.current = save.then(
      () => undefined,
      () => undefined,
    )
    void save
      .then((savedCart) => {
        persistedCartRef.current = savedCart
        if (cartRef.current === nextCart) setCartState(savedCart)
      })
      .catch((error: unknown) => {
        if (cartRef.current === nextCart) {
          setCartState(persistedCartRef.current)
        }
        setToast(
          error instanceof Error
            ? `Košarica nije spremljena: ${error.message}`
            : 'Košarica nije spremljena.',
        )
      })
  }

  function addNotice(
    text: string,
    targetUser: User | null = user,
    dedupeKey?: string,
  ) {
    if (!targetUser || noticeOwnerId.current !== targetUser.id) return
    const requestKey = `${targetUser.id}:${dedupeKey ?? `${Date.now()}-${Math.random()}`}`
    if (
      pendingNoticeKeys.current.has(requestKey) ||
      (dedupeKey && notices.some((notice) => notice.text === text))
    ) {
      return
    }
    pendingNoticeKeys.current.add(requestKey)
    void createNotification(text)
      .then((notification) => {
        if (noticeOwnerId.current !== targetUser.id) return
        const notice = mapApiNotification(notification)
        setNotices((current) =>
          current.some((item) => item.id === notice.id)
            ? current
            : [notice, ...current],
        )
      })
      .catch((error: unknown) => {
        if (noticeOwnerId.current !== targetUser.id) return
        setToast(
          error instanceof Error
            ? `Obavijest nije spremljena: ${error.message}`
            : 'Obavijest nije spremljena.',
        )
      })
      .finally(() => pendingNoticeKeys.current.delete(requestKey))
  }

  function addToCart(product: Product) {
    if (product.stock < 1) {
      setToast('Artikl trenutačno nije dostupan.')
      return
    }
    const currentCart = cartRef.current
    const existing = currentCart.find((line) => line.productId === product.id)
    if (existing && existing.quantity >= product.stock) {
      setToast('U košarici je već sva dostupna zaliha.')
      return
    }
    const nextCart = existing
      ? currentCart.map((line) =>
          line.productId === product.id
            ? { ...line, quantity: line.quantity + 1 }
            : line,
        )
      : [...currentCart, { productId: product.id, quantity: 1 }]
    commitCart(nextCart)
    setToast(`${product.name} dodan je u košaricu.`)
  }

  function updateQuantity(productId: number, quantity: number) {
    const product = products.find((item) => item.id === productId)
    if (!product) return
    const currentCart = cartRef.current
    if (quantity < 1) {
      commitCart(
        currentCart.filter((line) => line.productId !== productId),
      )
      return
    }
    if (quantity > product.stock) {
      setToast(`Dostupno je još ${product.stock} kom.`)
      return
    }
    commitCart(
      currentCart.map((line) =>
        line.productId === productId ? { ...line, quantity } : line,
      ),
    )
  }

  function requestCheckout() {
    if (!cartItems.length) return
    if (user && user.role !== 'buyer') { setToast('Narudžbu može predati samo prijavljeni kupac.'); return }
    if (!user) { setAuthMode('login'); setAuthReturnToCheckout(true); setAuthOpen(true); return }
    if (cartLoading || cartOwnerId !== user.id) { setToast('Pričekaj da se košarica računa učita.'); return }
    setPaymentMessage('')
    setCheckoutOpen(true)
  }

  function requestAuctionBid(id: number) {
    const lot = auctions.find((item) => item.id === id)
    if (!lot) return
    if (lot.status !== 'ACTIVE' || new Date(lot.end_time).getTime() <= now) { setToast('Aukcija je završena; ponude više nisu moguće.'); return }
    if (!user) { setPendingAuctionId(id); setAuthMode('login'); setAuthOpen(true); setToast('Prijavi se kao kupac prije slanja ponude.'); return }
    if (user.role !== 'buyer') { setToast('Za slanje ponude potreban je prijavljeni kupac.'); return }
    setBidAuctionId(id)
    const minimumBid = lot.bids > 0
      ? lot.bid + (lot.minimumIncrement ?? Math.max(0.01, Math.ceil(lot.bid * 5) / 100))
      : lot.startingPrice ?? 0.01
    setAuctionBidAmount(minimumBid.toFixed(2))
  }

  async function submitAuctionBid(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (bidAuctionId === null) return
    const lot = auctions.find((item) => item.id === bidAuctionId)
    const amount = Number(auctionBidAmount)
    if (!lot || lot.status !== 'ACTIVE' || new Date(lot.end_time).getTime() <= now) {
      setBidAuctionId(null)
      setToast('Aukcija je završena; ponuda nije prihvaćena.')
      return
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      setToast('Unesi valjan iznos ponude.')
      return
    }
    try {
      const updated = await placeAuctionBid(bidAuctionId, amount)
      setAuctions((current) => current.map((auction) => auction.id === updated.id ? mapApiAuction(updated) : auction))
      setBidAuctionId(null)
      setToast('Ponuda je uspješno spremljena.')
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'Ponuda nije spremljena.')
      void reloadAuctions()
    }
  }

  function showAuctionCheckout(
    id: number,
    mode: 'buy-now' | 'winning-bid',
    buyerId = Number(user?.id),
  ) {
    const lot = auctions.find((item) => item.id === id)
    if (!lot) {
      setToast('Aukcija nije pronađena.')
      return
    }
    if (mode === 'buy-now') {
      if (
        lot.status !== 'ACTIVE' ||
        new Date(lot.end_time).getTime() <= now ||
        lot.bids > 0 ||
        lot.buyNowPrice === null ||
        lot.buyNowPrice === undefined
      ) {
        setToast('Kupnja odmah više nije dostupna za ovu aukciju.')
        return
      }
    } else if (
      lot.status !== 'ENDED' ||
      lot.highestBidderId !== buyerId ||
      !lot.winnerPaymentExpiresAt ||
      Date.parse(lot.winnerPaymentExpiresAt) <= now
    ) {
      setToast('Samo najviši ponuđač može dovršiti kupnju unutar roka od 24 sata.')
      return
    }
    setAuctionPaymentMessage('')
    setAuctionPaymentOutcome('success')
    auctionPaymentAttemptKey.current = null
    setAuctionCheckout({ id, mode })
  }

  function requestAuctionCheckout(
    id: number,
    mode: 'buy-now' | 'winning-bid',
  ) {
    if (!user) {
      setPendingAuctionCheckout({ id, mode })
      setAuthMode('login')
      setAuthOpen(true)
      setToast('Prijavi se kao kupac prije dovršetka kupnje.')
      return
    }
    if (user.role !== 'buyer') {
      setToast('Kupnju može dovršiti samo prijavljeni kupac.')
      return
    }
    showAuctionCheckout(id, mode)
  }

  async function completeAuctionPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!auctionCheckout || !user || user.role !== 'buyer') return
    if (auctionPaymentLock.current) return
    const lot = auctions.find((item) => item.id === auctionCheckout.id)
    if (!lot) {
      setAuctionPaymentMessage('Aukcija više nije dostupna.')
      return
    }
    const shippingAddress = String(
      new FormData(event.currentTarget).get('shippingAddress') ?? '',
    ).trim()
    if (shippingAddress.length < 5) {
      setAuctionPaymentMessage('Unesi valjanu adresu dostave.')
      return
    }

    if (auctionPaymentOutcome === 'declined') {
      setAuctionPaymentMessage(
        'Plaćanje je odbijeno. Aukcija ostaje otvorena; možeš pokušati ponovno.',
      )
      return
    }
    if (auctionPaymentOutcome === 'timeout') {
      setAuctionPaymentMessage(
        'Zahtjev je istekao bez potvrde. Kupnja nije dovršena; možeš pokušati ponovno.',
      )
      return
    }

    auctionPaymentLock.current = true
    setAuctionPaymentProcessing(true)
    setAuctionPaymentMessage('Obrađujemo simuliranu uplatu…')
    try {
      const input = {
        shippingAddress,
        idempotencyKey: auctionPaymentAttemptKey.current ??= crypto.randomUUID(),
      }
      const apiOrder = auctionCheckout.mode === 'buy-now'
        ? await buyAuctionNow(auctionCheckout.id, input)
        : await checkoutAuctionWinner(auctionCheckout.id, input)
      const savedOrder = mapApiOrder(apiOrder)
      setOrders((current) => [
        savedOrder,
        ...current.filter((order) => order.id !== savedOrder.id),
      ])
      setAuctionCheckout(null)
      auctionPaymentAttemptKey.current = null
      setPage('orders')
      setToast('Aukcijska kupnja je uspješno potvrđena.')
      void reloadAuctions()
      void refreshProducts(user)
      try {
        const notifications = await getNotifications()
        if (noticeOwnerId.current === user.id) {
          setNotices(notifications.map(mapApiNotification))
        }
      } catch (error) {
        setToast(error instanceof Error ? `Kupnja je spremljena, ali obavijesti nisu osvježene: ${error.message}` : 'Kupnja je spremljena, ali obavijesti nisu osvježene.')
      }
    } catch (error) {
      setAuctionPaymentMessage(
        error instanceof Error ? error.message : 'Kupnja nije dovršena.',
      )
      void reloadAuctions()
    } finally {
      setAuctionPaymentProcessing(false)
      auctionPaymentLock.current = false
    }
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
      const returnToCheckout = authReturnToCheckout
      setAuthReturnToCheckout(false)
      void initializeProfile(nextUser, cartRef.current).then((cartReady) => {
        addNotice(
          `Prijavljeni ste kao ${labelForRole[nextUser.role].toLocaleLowerCase('hr')}.`,
          nextUser,
        )
        if (returnToCheckout) {
          if (nextUser.role === 'buyer' && cartReady) {
            setCheckoutOpen(true)
          } else if (nextUser.role !== 'buyer') {
            setToast('Za kupnju potreban je račun Kupac.')
          }
        }
      })

      if (pendingAuctionId !== null) {
        const id = pendingAuctionId
        setPendingAuctionId(null)
        if (nextUser.role === 'buyer') {
          const lot = auctions.find((item) => item.id === id)
          if (lot && lot.status === 'ACTIVE' && new Date(lot.end_time).getTime() > now) {
            setBidAuctionId(id)
            const minimumBid = lot.bids > 0
              ? lot.bid + (lot.minimumIncrement ?? Math.max(0.01, Math.ceil(lot.bid * 5) / 100))
              : lot.startingPrice ?? 0.01
            setAuctionBidAmount(minimumBid.toFixed(2))
          } else {
            setToast('Aukcija je završena; ponude više nisu moguće.')
          }
        } else {
          setToast('Za ponudu je potreban račun Kupac.')
        }
      }
      if (pendingAuctionCheckout) {
        const pending = pendingAuctionCheckout
        setPendingAuctionCheckout(null)
        if (nextUser.role === 'buyer') {
          showAuctionCheckout(pending.id, pending.mode, Number(nextUser.id))
        } else {
          setToast('Za dovršetak aukcijske kupnje potreban je račun Kupac.')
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
      await cartSaveQueue.current
      await logout()
      setToast('Odjavljeni ste.')
    } catch (error) {
      setToast(error instanceof Error ? `Odjavljeni ste lokalno: ${error.message}` : 'Odjavljeni ste lokalno.')
    } finally {
      clearAccessToken()
      profileLoadId.current += 1
      profileLoads.current.clear()
      initializedProfileTokens.current.clear()
      noticeOwnerId.current = null
      setUser(null)
      setFavorites(storage.read<number[]>('favorites', []))
      setCartOwnerId(null)
      setCartLoading(false)
      const guestCart = storage.read<CartLine[]>('cart', [])
      persistedCartRef.current = guestCart
      setCartState(guestCart)
      setOrders([])
      setNotices([])
      setProfileDataReady(true)
      setPage('shop')
      void refreshProducts(null)
    }
  }

  async function toggleFavorite(productId: number) {
    if (!user) {
      setFavorites((current) => current.includes(productId)
        ? current.filter((item) => item !== productId)
        : [...current, productId])
      return
    }

    const alreadyFavorite = favorites.includes(productId)
    try {
      if (alreadyFavorite) {
        await removeFavorite(productId)
        setFavorites((current) => current.filter((item) => item !== productId))
      } else {
        await addFavorite(productId)
        setFavorites((current) => current.includes(productId) ? current : [...current, productId])
      }
    } catch (error) {
      setToast(error instanceof Error ? `Favorit nije spremljen: ${error.message}` : 'Favorit nije spremljen.')
    }
  }

  async function completePayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!user) { setCheckoutOpen(false); setAuthMode('login'); setAuthReturnToCheckout(true); setAuthOpen(true); return }
    if (user.role !== 'buyer') { setPaymentMessage('Za predaju narudžbe prijavi se s demo ulogom Kupac.'); return }
    if (cartLoading || cartOwnerId !== user.id) { setPaymentMessage('Košarica računa još se učitava. Pokušaj ponovno.'); return }
    if (paymentLock.current) return
    const formData = new FormData(event.currentTarget)
    const shippingAddress = String(formData.get('shippingAddress') ?? '').trim()
    if (!shippingAddress) {
      setPaymentMessage('Unesi adresu dostave.')
      return
    }

    paymentLock.current = true
    setPaymentProcessing(true)
    setPaymentMessage('Obrađujemo simuliranu uplatu…')
    try {
      await new Promise<void>((resolve) => window.setTimeout(resolve, 650))
      if (paymentOutcome === 'declined') {
        setPaymentMessage('Plaćanje je odbijeno. Zaliha nije promijenjena; možete pokušati ponovno.')
        return
      }
      if (paymentOutcome === 'timeout') {
        setPaymentMessage('Zahtjev je istekao bez potvrde. Narudžba nije stvorena i zaliha nije smanjena. Ako simulirana potvrda stigne kasnije, ignorira se.')
        return
      }

      await cartSaveQueue.current
      if (cartRef.current !== persistedCartRef.current) {
        throw new Error('Košarica još nije sinkronizirana. Pokušaj ponovno.')
      }
      const order = await checkoutApi({
        shippingAddress,
        idempotencyKey: paymentAttemptKey.current ??= crypto.randomUUID(),
      })
      const savedOrder = mapApiOrder(order)
      setOrders((current) => [savedOrder, ...current.filter((item) => item.id !== savedOrder.id)])
      setCheckoutOpen(false)
      setPage('orders')
      paymentAttemptKey.current = null
      addNotice(`Narudžba #${savedOrder.id} je potvrđena. Plaćanje je simulirano.`)
      setToast('Narudžba je uspješno stvorena.')
      try {
        const remainingCart = await getCart()
        persistedCartRef.current = remainingCart
        setCartState(remainingCart)
      } catch (error) {
        persistedCartRef.current = []
        setCartState([])
        setToast(
          error instanceof Error
            ? `Narudžba je spremljena, ali košarica se nije osvježila: ${error.message}`
            : 'Narudžba je spremljena, ali košarica se nije osvježila.',
        )
      }
      void refreshProducts(user)
    } catch (error) {
      setPaymentMessage(
        error instanceof Error
          ? error.message
          : 'Narudžba nije spremljena. Pokušaj ponovno.',
      )
      void refreshProducts(user)
    } finally {
      setPaymentProcessing(false)
      paymentLock.current = false
    }
  }

  async function cancelOrder(order: Order) {
    if (orderStatus(order, now) !== 'U pripremi' || order.cancelledAt) return
    try {
      const cancelled = mapApiOrder(await cancelApiOrder(order.id))
      setOrders((current) =>
        current.map((item) => (item.id === order.id ? cancelled : item)),
      )
      addNotice(`Narudžba #${order.id} je otkazana; zaliha je vraćena.`)
      setToast('Narudžba je otkazana, a zaliha vraćena.')
      if (user) void refreshProducts(user)
    } catch (error) {
      setToast(
        error instanceof Error
          ? error.message
          : 'Narudžbu nije moguće otkazati.',
      )
    }
  }

  function leaveReview(order: Order) {
    const draft = reviewDrafts[order.id]
    if (!draft || draft.text.trim().length < 4) return
    setOrders((current) => current.map((item) => item.id === order.id ? { ...item, review: draft } : item))
    if (user) {
      const reviews = storage.read<Record<string, Review>>(
        `reviews-${user.id}`,
        {},
      )
      storage.write(`reviews-${user.id}`, {
        ...reviews,
        [order.id]: draft,
      })
    }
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

  async function addAuction(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!user || user.role !== 'seller') return
    const data = new FormData(event.currentTarget)
    const categoryId = Number(data.get('categoryId'))
    const durationValue = Number(data.get('durationDays'))
    if (!categoryOptions.some((category) => category.id === categoryId)) {
      setToast('Odaberi valjanu kategoriju aukcije.')
      return
    }
    if (durationValue !== 1 && durationValue !== 3 && durationValue !== 7) {
      setToast('Odaberi trajanje od 1, 3 ili 7 dana.')
      return
    }
    const startingPriceText = String(data.get('startingPrice') ?? '').trim()
    const buyNowPriceText = String(data.get('buyNowPrice') ?? '').trim()
    const startingPrice = startingPriceText ? Number(startingPriceText) : undefined
    const buyNowPrice = buyNowPriceText ? Number(buyNowPriceText) : undefined
    if (
      startingPrice !== undefined &&
      buyNowPrice !== undefined &&
      buyNowPrice < startingPrice
    ) {
      setToast('Cijena „Kupi odmah” ne može biti niža od početne cijene.')
      return
    }

    const imageUrl = String(data.get('imageUrl') ?? '').trim()
    const input: NewAuction = {
      title: String(data.get('title') ?? '').trim(),
      description: String(data.get('description') ?? '').trim(),
      categoryId,
      location: String(data.get('location') ?? '').trim(),
      condition: String(data.get('condition') ?? '').trim(),
      durationDays: durationValue,
      ...(imageUrl && { imageUrl }),
      ...(startingPrice !== undefined && { startingPrice }),
      ...(buyNowPrice !== undefined && { buyNowPrice }),
    }
    try {
      const created = await createAuctionApi(input)
      const auction = mapApiAuction(created)
      setAuctions((current) => [
        auction,
        ...current.filter((item) => item.id !== auction.id),
      ])
      setShowNewAuction(false)
      setToast('Aukcija je objavljena.')
      addNotice(`Aukcija „${auction.title}” je objavljena.`)
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'Aukcija nije objavljena.')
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
            ? {
                ...item,
                status: updated.status,
                active: updated.status === 'ACTIVE',
              }
            : item,
        ),
      )
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'Status oglasa nije spremljen.')
    }
  }

  async function updateProduct(
    productId: number,
    input: ProductUpdateInput,
  ): Promise<void> {
    try {
      const updated = await updateListing(productId, {
        title: input.title,
        description: input.description,
        price: input.price,
        categoryId: input.categoryId,
        location: input.location,
        stockQuantity: input.stockQuantity,
        condition: input.condition,
        imageUrl: input.imageUrl,
        status: input.status,
      })
      const product = mapApiListing(updated)
      setProducts((current) =>
        current.map((item) => (item.id === product.id ? product : item)),
      )
      setToast('Promjene oglasa su spremljene.')
    } catch (error) {
      setToast(
        error instanceof Error
          ? error.message
          : 'Promjene oglasa nisu spremljene.',
      )
      throw error
    }
  }

  async function markAllRead() {
    if (!user || !notices.some((notice) => !notice.read)) return
    const userId = user.id
    try {
      const updated = await markAllNotificationsRead()
      if (noticeOwnerId.current !== userId) return
      const readById = new Map(
        updated.map((notification) => [
          String(notification.id),
          mapApiNotification(notification),
        ]),
      )
      setNotices((current) =>
        current.map((notice) => readById.get(notice.id) ?? notice),
      )
    } catch (error) {
      if (noticeOwnerId.current !== userId) return
      setToast(
        error instanceof Error
          ? `Obavijesti nisu ažurirane: ${error.message}`
          : 'Obavijesti nisu ažurirane.',
      )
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
    setPendingAuctionCheckout(null)
    setAuthError('')
  }

  const bidLot = auctions.find((lot) => lot.id === bidAuctionId)
  const auctionCheckoutLot = auctionCheckout
    ? auctions.find((lot) => lot.id === auctionCheckout.id)
    : undefined
  const auctionCheckoutPrice = auctionCheckoutLot && auctionCheckout
    ? auctionCheckout.mode === 'buy-now'
      ? auctionCheckoutLot.buyNowPrice ?? 0
      : auctionCheckoutLot.bid
    : 0
  const bidMinimum = bidLot
    ? bidLot.bids > 0
      ? bidLot.bid + (bidLot.minimumIncrement ?? Math.max(0.01, Math.ceil(bidLot.bid * 5) / 100))
      : bidLot.startingPrice ?? 0.01
    : 0.01

  initializeProfileRef.current = initializeProfile
  addNoticeRef.current = addNotice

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
        onMarkAllRead={() => void markAllRead()}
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
          auctions={auctions}
          now={now}
          onOpenProduct={openProduct}
          onToggleFavorite={(id) => void toggleFavorite(id)}
          onAddToCart={addToCart}
          onStartSelling={startSelling}
          onBid={requestAuctionBid}
          onBuyNow={(id) => requestAuctionCheckout(id, 'buy-now')}
          onOpenAuction={openAuction}
        />
      )}

      {page === 'product' && selectedProduct && <ProductPage product={selectedProduct} onBack={() => setPage('shop')} onAddToCart={addToCart} />}

      {page === 'auction' && selectedAuction && <AuctionPage auction={selectedAuction} update={auctionUpdates[selectedAuction.id]} now={now} userId={user ? Number(user.id) : undefined} onBack={() => setPage('shop')} onBid={requestAuctionBid} onBuyNow={(id) => requestAuctionCheckout(id, 'buy-now')} onCheckout={(id) => requestAuctionCheckout(id, 'winning-bid')} />}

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
          showNewAuction={showNewAuction}
          onToggleNewProduct={() => { setShowNewProduct(!showNewProduct); setShowNewAuction(false) }}
          onToggleNewAuction={() => { setShowNewAuction(!showNewAuction); setShowNewProduct(false) }}
          onAddProduct={addProduct}
          onCreateAuction={addAuction}
          onUpdateStock={updateStock}
          onUpdateProduct={updateProduct}
          onToggleActive={(productId) => void toggleProductStatus(productId)}
        />
      )}

      {bidAuctionId !== null && (
        <BidModal
          lot={bidLot}
          minimumBid={bidMinimum}
          amount={auctionBidAmount}
          onAmountChange={setAuctionBidAmount}
          onSubmit={submitAuctionBid}
          onClose={() => setBidAuctionId(null)}
        />
      )}

      {auctionCheckout && auctionCheckoutLot && (
        <AuctionCheckoutModal
          auction={auctionCheckoutLot}
          price={auctionCheckoutPrice}
          mode={auctionCheckout.mode}
          paymentOutcome={auctionPaymentOutcome}
          paymentMessage={auctionPaymentMessage}
          paymentProcessing={auctionPaymentProcessing}
          onPaymentOutcomeChange={setAuctionPaymentOutcome}
          onSubmit={completeAuctionPayment}
          onClose={() => {
            if (!auctionPaymentProcessing) setAuctionCheckout(null)
          }}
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
