import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Toaster } from 'sonner'
import { StoreProvider, useStore } from './context/StoreContext'
import { LanguageProvider, useLang } from './context/LanguageContext'
import { CartProvider } from './context/CartContext'
import { AuthProvider } from './context/AuthContext'
import { isSupabaseConfigured } from './lib/supabase'
import Layout from './components/layout/Layout'
import { PageLoader } from './components/ui/Feedback'
import Home from './pages/Home'

const Shop = lazy(() => import('./pages/Shop'))
const ProductPage = lazy(() => import('./pages/ProductPage'))
const Packages = lazy(() => import('./pages/Packages'))
const PackagePage = lazy(() => import('./pages/PackagePage'))
const HammamRitual = lazy(() => import('./pages/HammamRitual'))
const Returns = lazy(() => import('./pages/Returns'))
const Cart = lazy(() => import('./pages/Cart'))
const Checkout = lazy(() => import('./pages/Checkout'))
const OrderSuccess = lazy(() => import('./pages/OrderSuccess'))
const NotFound = lazy(() => import('./pages/NotFound'))

// Admin is a separate chunk — customers never download it.
const AdminLayout = lazy(() => import('./components/admin/AdminLayout'))
const AdminLogin = lazy(() => import('./pages/admin/Login'))
const Dashboard = lazy(() => import('./pages/admin/Dashboard'))
const Orders = lazy(() => import('./pages/admin/Orders'))
const OrderDetail = lazy(() => import('./pages/admin/OrderDetail'))
const Products = lazy(() => import('./pages/admin/Products'))
const AdminPackages = lazy(() => import('./pages/admin/Packages'))
const PackageForm = lazy(() => import('./pages/admin/PackageForm'))
const AdminResults = lazy(() => import('./pages/admin/Results'))
const ProductForm = lazy(() => import('./pages/admin/ProductForm'))
const Categories = lazy(() => import('./pages/admin/Categories'))
const Settings = lazy(() => import('./pages/admin/Settings'))

function SetupNotice() {
  const { t } = useLang()
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-cream-100 p-6 text-center">
      <img src="/logo.png" alt="Dalaa Beauty" className="size-32" />
      <h1 className="font-display text-2xl font-semibold text-plum-800">{t('setup.title')}</h1>
      <p className="max-w-md text-plum-500">{t('setup.text')}</p>
    </div>
  )
}

function Toasts() {
  const { dir, lang } = useLang()
  return (
    <Toaster
      position={dir === 'rtl' ? 'top-left' : 'top-right'}
      dir={dir}
      richColors
      closeButton
      toastOptions={{
        style: { fontFamily: lang === 'ar' ? 'Tajawal, sans-serif' : 'Jost, sans-serif', borderRadius: '1rem' },
      }}
      mobileOffset={{ top: 12 }}
    />
  )
}

function Routed() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="shop" element={<Shop />} />
          <Route path="product/:slug" element={<ProductPage />} />
          <Route path="packages" element={<Packages />} />
          <Route path="package/:slug" element={<PackagePage />} />
          <Route path="hammam-ritual" element={<HammamRitual />} />
          <Route path="returns" element={<Returns />} />
          <Route path="cart" element={<Cart />} />
          <Route path="checkout" element={<Checkout />} />
          <Route path="order-success" element={<OrderSuccess />} />
          <Route path="*" element={<NotFound />} />
        </Route>
        <Route path="admin/login" element={<AdminLogin />} />
        <Route path="admin" element={<AdminLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="orders" element={<Orders />} />
          <Route path="orders/:id" element={<OrderDetail />} />
          <Route path="products" element={<Products />} />
          <Route path="products/new" element={<ProductForm />} />
          <Route path="products/:id" element={<ProductForm />} />
          <Route path="packages" element={<AdminPackages />} />
          <Route path="packages/new" element={<PackageForm />} />
          <Route path="packages/:id" element={<PackageForm />} />
          <Route path="results" element={<AdminResults />} />
          <Route path="categories" element={<Categories />} />
          <Route path="settings" element={<Settings />} />
        </Route>
      </Routes>
    </Suspense>
  )
}

function WithLanguage({ children }) {
  const { settings } = useStore()
  return <LanguageProvider defaultLang={settings?.default_language || 'ar'}>{children}</LanguageProvider>
}

export default function App() {
  if (!isSupabaseConfigured) {
    return (
      <LanguageProvider>
        <SetupNotice />
      </LanguageProvider>
    )
  }
  return (
    <BrowserRouter>
      <StoreProvider>
        <WithLanguage>
          <AuthProvider>
            <CartProvider>
              <Routed />
              <Toasts />
            </CartProvider>
          </AuthProvider>
        </WithLanguage>
      </StoreProvider>
    </BrowserRouter>
  )
}
