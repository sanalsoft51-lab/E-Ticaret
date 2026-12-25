import { StoreProvider, useStore } from './context/StoreContext.tsx';
import { Header } from './components/Header.tsx';
import { Footer } from './components/Footer.tsx';
import { HomeView } from './components/HomeView.tsx';
import { CatalogView } from './components/CatalogView.tsx';
import { ProductDetailView } from './components/ProductDetailView.tsx';
import { CoutureView } from './components/CoutureView.tsx';
import { CartDrawer } from './components/CartDrawer.tsx';
import { CheckoutView } from './components/CheckoutView.tsx';
import { PaymentLinkView } from './components/PaymentLinkView.tsx';
import { AccountView } from './components/AccountView.tsx';
import { JournalView, LegalView } from './components/LegalAndJournalView.tsx';
import { AdminView } from './components/AdminView.tsx';
import { InstagramView } from './components/InstagramView.tsx';

function AppShell() {
  const { loading, error, reloadBootstrap, route, toast } = useStore();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF6F0] flex flex-col items-center justify-center p-6">
        <div className="font-display text-[28px] tracking-[0.2em] text-[#231C16]">
          HALİME KESKİN
        </div>
        <p className="mt-3 text-[12px] text-[#6B5D50]">Yükleniyor...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#FAF6F0] flex flex-col items-center justify-center p-6 text-center">
        <h1 className="font-display text-[28px] text-[#231C16]">HALİME KESKİN</h1>
        <p className="mt-3 text-[14px] text-[#6B5D50] max-w-md">{error}</p>
        <button
          onClick={reloadBootstrap}
          className="mt-6 min-h-[44px] px-6 bg-[#231C16] text-[#FAF6F0] text-[13px] hover:bg-[#5B4636]"
        >
          Tekrar Dene
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF6F0] text-[#231C16]">
      <Header />
      <main className="flex-1">
        {route.view === 'home' && <HomeView />}
        {route.view === 'catalog' && <CatalogView />}
        {route.view === 'product' && <ProductDetailView />}
        {route.view === 'couture' && <CoutureView />}
        {route.view === 'checkout' && <CheckoutView />}
        {route.view === 'account' && <AccountView />}
        {route.view === 'admin' && <AdminView />}
        {route.view === 'legal' && <LegalView />}
        {route.view === 'journal' && <JournalView />}
        {route.view === 'instagram' && <InstagramView />}
        {route.view === 'pay' && <PaymentLinkView />}
      </main>
      <Footer />
      <CartDrawer />

      {/* Quiet Toast Feedback */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-3 text-[13px] shadow-lg whitespace-nowrap max-w-[92vw] truncate ${
            toast.type === 'error'
              ? 'bg-[#7F1D1D] text-white'
              : 'bg-[#231C16] text-[#FAF6F0]'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <AppShell />
    </StoreProvider>
  );
}
