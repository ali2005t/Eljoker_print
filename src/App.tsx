import { useCallback, useEffect, useState } from 'react';
import { AdminDashboard, type AdminTab } from './components/AdminDashboard';
import { BrandShowcase } from './components/BrandShowcase';
import { Contact } from './components/Contact';
import { DeveloperDashboard, type DevTab } from './components/DeveloperDashboard';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FloatingWhatsApp } from './components/FloatingWhatsApp';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { IntroMotion } from './components/IntroMotion';
import { MaintenanceScreen } from './components/MaintenanceScreen';
import { MarqueeStrip } from './components/MarqueeStrip';
import { OrderTrackingPage } from './components/OrderTrackingPage';
import { ProductPage } from './components/ProductPage';
import { Products } from './components/Products';
import { SafetyVests } from './components/SafetyVests';
import { ScrollProgress } from './components/ScrollProgress';
import { SectionDivider } from './components/SectionDivider';
import { Stamps } from './components/Stamps';
import { WhyUs } from './components/WhyUs';
import { WorkshopBanner } from './components/WorkshopBanner';
import { StoreProvider, useStore } from './context/StoreContext';
import { getSubscriptionStatus } from './types/store';

const DEFAULT_TITLE =
  'الجوكر برنت | طباعة ودروع تكريم وأختام وفيستات أمن صناعي';

type RouteState =
  | { view: 'home' }
  | { view: 'admin'; tab: AdminTab; settingsView?: 'payments' | 'admins' }
  | { view: 'dev'; tab: DevTab }
  | { view: 'track'; code?: string }
  | { view: 'product'; productId: string };

function normalizeAdminRoute(raw?: string): {
  tab: AdminTab;
  settingsView?: 'payments' | 'admins';
} {
  switch ((raw || '').toLowerCase()) {
    case 'products':
      return { tab: 'products' };
    case 'shipping':
      return { tab: 'shipping' };
    case 'profits':
      return { tab: 'profits' };
    case 'payments':
      return { tab: 'settings', settingsView: 'payments' };
    case 'admins':
      return { tab: 'settings', settingsView: 'admins' };
    case 'settings':
      return { tab: 'settings', settingsView: 'payments' };
    default:
      return { tab: 'orders' };
  }
}

function normalizeDevTab(raw?: string): DevTab {
  switch ((raw || '').toLowerCase()) {
    case 'site':
      return 'site';
    case 'features':
      return 'features';
    case 'stats':
      return 'stats';
    case 'logs':
      return 'logs';
    case 'access':
      return 'access';
    default:
      return 'status';
  }
}

function parseRouteFromHash(): RouteState {
  if (typeof window === 'undefined') return { view: 'home' };
  const hash = window.location.hash;
  const devMatch = hash.match(/^#\/dev(?:\/([a-z]+))?\/?$/i);
  if (devMatch) {
    return { view: 'dev', tab: normalizeDevTab(devMatch[1]) };
  }
  const adminMatch = hash.match(/^#\/admin(?:\/([a-z]+))?\/?$/i);
  if (adminMatch) {
    const parsed = normalizeAdminRoute(adminMatch[1]);
    return { view: 'admin', tab: parsed.tab, settingsView: parsed.settingsView };
  }
  const trackMatch = hash.match(/^#\/track(?:\/([A-Za-z0-9-]+))?\/?$/i);
  if (trackMatch) {
    return { view: 'track', code: trackMatch[1]?.toUpperCase() };
  }
  const match = hash.match(/^#\/product\/([a-zA-Z0-9_-]+)$/);
  if (match) {
    return { view: 'product', productId: match[1] };
  }
  return { view: 'home' };
}

function AppShell() {
  const { products, catalogLoading, siteConfig } = useStore();
  const [route, setRoute] = useState<RouteState>(() => parseRouteFromHash());
  const [showIntro, setShowIntro] = useState<boolean>(
    () => parseRouteFromHash().view === 'home' && !siteConfig.maintenanceMode
  );

  useEffect(() => {
    const onHashChange = () => {
      const next = parseRouteFromHash();
      setRoute(next);
      if (next.view !== 'home') {
        setShowIntro(false);
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    };

    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const activeProduct =
    route.view === 'product'
      ? products.find((p) => p.id === route.productId) ?? null
      : null;

  const subStatus = getSubscriptionStatus(siteConfig);
  const isExpiredLocked = siteConfig.subscriptionAutoLock && subStatus.isExpired;
  const isSiteLocked = siteConfig.maintenanceMode || isExpiredLocked;

  useEffect(() => {
    if (route.view === 'dev') {
      document.title = `لوحة المطوّر | ${siteConfig.brandName}`;
      return;
    }
    if (isSiteLocked) {
      document.title = `صيانة وتحديث | ${siteConfig.brandName}`;
      return;
    }
    if (route.view === 'admin') {
      document.title = `لوحة التحكم | ${siteConfig.brandName}`;
      return;
    }
    if (route.view === 'track' && siteConfig.featureOrderTracking !== false) {
      document.title = `تتبع الطلب | ${siteConfig.brandName}`;
      return;
    }
    document.title = activeProduct
      ? `${activeProduct.name} | ${siteConfig.brandName}`
      : DEFAULT_TITLE;
  }, [
    activeProduct,
    route.view,
    siteConfig.brandName,
    siteConfig.featureOrderTracking,
    isSiteLocked,
  ]);

  const handleSelectProduct = useCallback((productId: string) => {
    window.location.hash = `/product/${productId}`;
    setRoute({ view: 'product', productId });
    setShowIntro(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleNavigateTrack = useCallback((orderCode?: string) => {
    const clean = orderCode?.trim().toUpperCase();
    window.location.hash = clean ? `/track/${clean}` : '/track';
    setRoute({ view: 'track', code: clean });
    setShowIntro(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleNavigateAdmin = useCallback((tab: AdminTab = 'orders') => {
    window.location.hash = tab === 'orders' ? '/admin' : `/admin/${tab}`;
    setRoute({ view: 'admin', tab });
    setShowIntro(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleNavigateDev = useCallback((tab: DevTab = 'status') => {
    window.location.hash = tab === 'status' ? '/dev' : `/dev/${tab}`;
    setRoute({ view: 'dev', tab });
    setShowIntro(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleNavigateHome = useCallback((sectionId?: string) => {
    if (
      window.location.hash.startsWith('#/product/') ||
      window.location.hash.startsWith('#/admin') ||
      window.location.hash.startsWith('#/dev') ||
      window.location.hash.startsWith('#/track')
    ) {
      window.history.pushState(null, '', window.location.pathname);
    }
    setRoute({ view: 'home' });

    if (sectionId) {
      window.setTimeout(() => {
        const target = document.getElementById(sectionId);
        if (target) {
          target.scrollIntoView({ behavior: 'smooth' });
        }
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleIntroFinish = useCallback(() => {
    setShowIntro(false);
  }, []);

  // Hidden external developer panel — stays accessible even when site is closed
  if (route.view === 'dev') {
    return (
      <DeveloperDashboard
        activeTab={route.tab}
        onTabChange={handleNavigateDev}
        onOpenClientAdmin={() => handleNavigateAdmin('orders')}
        onBackHome={() => handleNavigateHome()}
      />
    );
  }

  // Maintenance / Closed-site / Subscription-expired gate for public visitors and client admin
  if (isSiteLocked) {
    return (
      <MaintenanceScreen
        config={siteConfig}
        isSubscriptionLocked={isExpiredLocked && !siteConfig.maintenanceMode}
        onOpenDev={() => handleNavigateDev('status')}
      />
    );
  }

  if (route.view === 'admin') {
    return (
      <AdminDashboard
        activeTab={route.tab}
        initialSettingsView={route.settingsView}
        onTabChange={handleNavigateAdmin}
        onOpenTrack={() => handleNavigateTrack()}
        onBackHome={() => handleNavigateHome()}
      />
    );
  }

  const showAnnouncement =
    siteConfig.announcementEnabled && siteConfig.announcementText.trim().length > 0;

  return (
    <div className="min-h-screen bg-[#0B0B0D] text-white flex flex-col">
      {showIntro && <IntroMotion onFinish={handleIntroFinish} />}
      <ScrollProgress />
      <Header
        onNavigateHome={handleNavigateHome}
        onNavigateTrack={() => handleNavigateTrack()}
        isProductPage={Boolean(activeProduct)}
        isTrackPage={route.view === 'track'}
      />
      {showAnnouncement && (
        <div className="relative z-40 mt-[76px] bg-[#FF6A13] text-white text-center px-4 py-2 text-xs sm:text-sm font-extrabold">
          {siteConfig.announcementText}
        </div>
      )}
      <main className="flex-1">
        {route.view === 'track' && siteConfig.featureOrderTracking !== false ? (
          <OrderTrackingPage
            initialCode={route.code}
            onBackHome={handleNavigateHome}
          />
        ) : route.view === 'track' ? (
          <section className="min-h-[65vh] flex flex-col items-center justify-center px-4 pt-24 pb-16 text-center">
            <div className="max-w-md rounded-2xl bg-[#141417] border border-white/10 p-7 space-y-4">
              <h1 className="text-xl font-extrabold text-white">
                خدمة تتبع الطلبات غير مفعّلة حاليًا
              </h1>
              <p className="text-sm text-white/65 leading-relaxed">
                يمكنك متابعة حالة طلبك مباشرة بالتواصل معنا عبر واتساب وسنرد عليك فورًا.
              </p>
              <button
                type="button"
                onClick={() => handleNavigateHome()}
                className="min-h-[44px] px-6 py-2 rounded-xl bg-[#FF6A13] hover:bg-[#E55A0A] text-white text-sm font-bold transition-colors"
              >
                العودة للرئيسية
              </button>
            </div>
          </section>
        ) : route.view === 'product' && activeProduct ? (
          <ProductPage
            product={activeProduct}
            onNavigateProduct={handleSelectProduct}
            onBackHome={handleNavigateHome}
            onTrackOrder={handleNavigateTrack}
          />
        ) : route.view === 'product' && catalogLoading ? (
          <div className="min-h-[60vh] flex items-center justify-center text-white/60 text-sm font-bold">
            جاري تحميل المنتج...
          </div>
        ) : (
          <>
            <Hero heroReady={!showIntro} />
            <MarqueeStrip />
            <Products onSelectProduct={handleSelectProduct} />
            <WorkshopBanner />
            <SafetyVests />
            <SectionDivider />
            <Stamps />
            <SectionDivider />
            <WhyUs />
            <BrandShowcase />
            <SectionDivider />
            <Contact />
          </>
        )}
      </main>
      <Footer
        onNavigateHome={handleNavigateHome}
        onNavigateTrack={() => handleNavigateTrack()}
        onNavigateAdmin={handleNavigateAdmin}
        onOpenDev={() => handleNavigateDev('status')}
      />
      <FloatingWhatsApp />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StoreProvider>
        <AppShell />
      </StoreProvider>
    </ErrorBoundary>
  );
}

