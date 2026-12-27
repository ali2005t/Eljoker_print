import { useCallback, useEffect, useState } from 'react';
import { AdminDashboard, type AdminTab } from './components/AdminDashboard';
import { BrandShowcase } from './components/BrandShowcase';
import { Contact } from './components/Contact';
import { CustomerReviews } from './components/CustomerReviews';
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
import { PromoBannerStrip } from './components/PromoBannerStrip';
import { SafetyVests } from './components/SafetyVests';
import { ScrollProgress } from './components/ScrollProgress';
import { SectionDivider } from './components/SectionDivider';
import { Stamps } from './components/Stamps';
import { WhyUs } from './components/WhyUs';
import { WorkshopBanner } from './components/WorkshopBanner';
import { StoreProvider, useStore } from './context/StoreContext';
import { applyDefaultSeo, applyProductSeo } from './lib/seo';
import {
  getSubscriptionStatus,
  isAdminMaintenanceActive,
  parseMaintenanceEndMs,
} from './types/store';

const DEFAULT_TITLE =
  'الجوكر برنت | طباعة ودروع تكريم وأختام وفيستات أمن صناعي';

type RouteState =
  | { view: 'home' }
  | { view: 'admin'; tab: AdminTab; settingsView?: 'payments' | 'admins' | 'maintenance' }
  | { view: 'dev'; tab: DevTab }
  | { view: 'track'; code?: string }
  | { view: 'product'; productId: string };

function normalizeAdminRoute(raw?: string): {
  tab: AdminTab;
  settingsView?: 'payments' | 'admins' | 'maintenance';
} {
  switch ((raw || '').toLowerCase()) {
    case 'products':
      return { tab: 'products' };
    case 'promos':
    case 'offers':
    case 'ads':
    case 'coupons':
    case 'discounts':
      return { tab: 'promos' };
    case 'reviews':
    case 'ratings':
      return { tab: 'reviews' };
    case 'branding':
    case 'brand':
    case 'identity':
    case 'design':
    case 'hero':
      return { tab: 'branding' };
    case 'shipping':
      return { tab: 'shipping' };
    case 'profits':
      return { tab: 'profits' };
    case 'payments':
      return { tab: 'settings', settingsView: 'payments' };
    case 'maintenance':
      return { tab: 'settings', settingsView: 'maintenance' };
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

function normalizePathString(rawPath: string): string {
  let decoded = rawPath;
  try {
    decoded = decodeURIComponent(rawPath);
  } catch {
    decoded = rawPath;
  }
  const cleaned = decoded
    .split('/')
    .map((segment) => segment.trim())
    .filter(Boolean)
    .join('/');
  return cleaned ? `/${cleaned}` : '/';
}

function parsePath(rawPath: string): RouteState {
  const path = normalizePathString(rawPath);
  const devMatch = path.match(/^\/(?:dev|developer)(?:\/([a-z]+))?$/i);
  if (devMatch) {
    return { view: 'dev', tab: normalizeDevTab(devMatch[1]) };
  }
  const adminMatch = path.match(/^\/admin(?:\/([a-z]+))?$/i);
  if (adminMatch) {
    const parsed = normalizeAdminRoute(adminMatch[1]);
    return { view: 'admin', tab: parsed.tab, settingsView: parsed.settingsView };
  }
  const trackMatch = path.match(/^\/track(?:\/([A-Za-z0-9-]+))?$/i);
  if (trackMatch) {
    return { view: 'track', code: trackMatch[1]?.toUpperCase() };
  }
  const productMatch = path.match(/^\/product\/([a-zA-Z0-9_-]+)$/);
  if (productMatch) {
    return { view: 'product', productId: productMatch[1] };
  }
  return { view: 'home' };
}

function getLegacyHashRedirectPath(): string | null {
  if (typeof window === 'undefined') return null;
  const hash = window.location.hash;
  if (!hash) return null;
  const cleanedHash = hash.trim().toLowerCase();
  if (cleanedHash === '#dev' || cleanedHash === '#developer') return '/dev';
  if (cleanedHash === '#admin') return '/admin';
  if (cleanedHash === '#track') return '/track';
  if (!hash.startsWith('#/')) return null;
  const candidate = normalizePathString(hash.slice(1));
  if (/^\/(dev|developer|admin|track|product)(\/|$)/i.test(candidate)) {
    return candidate;
  }
  return null;
}

function parseRouteFromLocation(): RouteState {
  if (typeof window === 'undefined') return { view: 'home' };
  const normalizedPath = normalizePathString(window.location.pathname);
  if (normalizedPath !== '/') {
    return parsePath(normalizedPath);
  }
  const legacy = getLegacyHashRedirectPath();
  if (legacy) {
    return parsePath(legacy);
  }
  return parsePath(normalizedPath);
}

const ANNOUNCEMENT_TONE_CLASSES: Record<string, string> = {
  orange: 'bg-[#FF6A13] text-white',
  emerald: 'bg-emerald-600 text-white',
  rose: 'bg-rose-600 text-white',
  sky: 'bg-sky-600 text-white',
};

function AppShell() {
  const {
    products,
    promoBanners,
    adminMaintenance,
    catalogLoading,
    siteConfig,
    isDeveloper,
  } = useStore();
  const [route, setRoute] = useState<RouteState>(() => parseRouteFromLocation());
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [showIntro, setShowIntro] = useState<boolean>(
    () =>
      parseRouteFromLocation().view === 'home' &&
      !siteConfig.maintenanceMode &&
      !isAdminMaintenanceActive(adminMaintenance) &&
      siteConfig.showIntroAnimation !== false
  );

  // Re-check timer every 15s when admin maintenance has a scheduled end time
  useEffect(() => {
    const endMs = parseMaintenanceEndMs(adminMaintenance.endsAt);
    if (!adminMaintenance.enabled || endMs === null || endMs <= Date.now()) {
      return;
    }
    const timer = window.setInterval(() => setNowMs(Date.now()), 15000);
    return () => window.clearInterval(timer);
  }, [adminMaintenance.enabled, adminMaintenance.endsAt]);

  useEffect(() => {
    const syncCleanUrl = () => {
      const normalized = normalizePathString(window.location.pathname);
      const legacy = getLegacyHashRedirectPath();
      if (normalized === '/' && legacy) {
        window.history.replaceState(null, '', legacy);
      } else if (normalized !== '/' && legacy) {
        // Drop stale route hash so it can never hijack a clean path like /dev
        window.history.replaceState(null, '', `${normalized}${window.location.search}`);
      } else if (window.location.pathname !== normalized) {
        window.history.replaceState(
          null,
          '',
          `${normalized}${window.location.search}${window.location.hash}`
        );
      }
    };

    syncCleanUrl();

    const syncRoute = () => {
      syncCleanUrl();
      const next = parseRouteFromLocation();
      setRoute(next);
      if (next.view !== 'home') {
        setShowIntro(false);
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    };

    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  useEffect(() => {
    if (siteConfig.showIntroAnimation === false && showIntro) {
      setShowIntro(false);
    }
  }, [siteConfig.showIntroAnimation, showIntro]);

  const activeProduct =
    route.view === 'product'
      ? products.find((p) => p.id === route.productId) ?? null
      : null;

  const subStatus = getSubscriptionStatus(siteConfig);
  const isExpiredLocked = siteConfig.subscriptionAutoLock && subStatus.isExpired;
  const isDevLocked = siteConfig.maintenanceMode || isExpiredLocked;
  const isAdminMaintLocked = isAdminMaintenanceActive(adminMaintenance, nowMs);
  const isSiteLocked = isDevLocked || isAdminMaintLocked;

const DEFAULT_SEO_DESCRIPTION =
  'دروع تكريم، أختام، بانرات، فيستات أمن صناعي ويونيفورم وطباعة لوجو بجودة عالية وألوان ثابتة مع توصيل لجميع محافظات مصر.';

  useEffect(() => {
    if (route.view === 'dev') {
      applyDefaultSeo(`لوحة المطوّر | ${siteConfig.brandName}`, DEFAULT_SEO_DESCRIPTION, '/dev');
      return;
    }
    if (isSiteLocked) {
      applyDefaultSeo(`صيانة وتحديث | ${siteConfig.brandName}`, DEFAULT_SEO_DESCRIPTION, '/');
      return;
    }
    if (route.view === 'admin') {
      applyDefaultSeo(`لوحة التحكم | ${siteConfig.brandName}`, DEFAULT_SEO_DESCRIPTION, '/admin');
      return;
    }
    if (route.view === 'track' && siteConfig.featureOrderTracking !== false) {
      applyDefaultSeo(`تتبع الطلب | ${siteConfig.brandName}`, 'تتبع حالة طلبك وموعد التسليم في الجوكر برنت.', '/track');
      return;
    }
    if (activeProduct) {
      applyProductSeo(activeProduct, siteConfig.brandName);
      return;
    }
    applyDefaultSeo(
      `${siteConfig.brandName} | طباعة ودروع تكريم وأختام وفيستات أمن صناعي`,
      DEFAULT_SEO_DESCRIPTION,
      '/'
    );
  }, [
    activeProduct,
    route.view,
    siteConfig.brandName,
    siteConfig.featureOrderTracking,
    isSiteLocked,
  ]);

  const pushPath = useCallback((nextPath: string) => {
    if (typeof window === 'undefined') return;
    if (window.location.pathname !== nextPath || window.location.hash) {
      window.history.pushState(null, '', nextPath);
    }
  }, []);

  const handleSelectProduct = useCallback(
    (productId: string) => {
      pushPath(`/product/${productId}`);
      setRoute({ view: 'product', productId });
      setShowIntro(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [pushPath]
  );

  const handleNavigateTrack = useCallback(
    (orderCode?: string) => {
      const clean = orderCode?.trim().toUpperCase();
      pushPath(clean ? `/track/${clean}` : '/track');
      setRoute({ view: 'track', code: clean });
      setShowIntro(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [pushPath]
  );

  const handleNavigateAdmin = useCallback(
    (tab: AdminTab = 'orders') => {
      pushPath(tab === 'orders' ? '/admin' : `/admin/${tab}`);
      setRoute({ view: 'admin', tab });
      setShowIntro(false);
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [pushPath]
  );

  const handleNavigateDev = useCallback(
    (tab: DevTab = 'status') => {
      pushPath(tab === 'status' ? '/dev' : `/dev/${tab}`);
      setRoute({ view: 'dev', tab });
      setShowIntro(false);
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [pushPath]
  );

  const handleNavigateHome = useCallback(
    (sectionId?: string) => {
      pushPath('/');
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
    },
    [pushPath]
  );

  const handleIntroFinish = useCallback(() => {
    setShowIntro(false);
  }, []);

  // Hidden external developer panel — ALWAYS independent from maintenance / 404 lock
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

  // Developers can still inspect the client admin panel even when the public site is locked
  if (route.view === 'admin' && isDeveloper) {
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

  // Developer maintenance / subscription-expired gate locks public site AND client admin
  if (isDevLocked) {
    return (
      <MaintenanceScreen
        config={siteConfig}
        isSubscriptionLocked={isExpiredLocked && !siteConfig.maintenanceMode}
      />
    );
  }

  // Client admin maintenance locks ONLY public visitors so /admin stays open to manage or unlock
  if (isAdminMaintLocked && route.view !== 'admin') {
    return (
      <MaintenanceScreen
        config={siteConfig}
        endsAt={adminMaintenance.endsAt}
        customMessage={adminMaintenance.message}
        customReturnNote={adminMaintenance.returnNote}
        onExpire={() => setNowMs(Date.now())}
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
  const announcementToneClass =
    ANNOUNCEMENT_TONE_CLASSES[siteConfig.announcementTone] ||
    ANNOUNCEMENT_TONE_CLASSES.orange;
  const announcementLink = (siteConfig.announcementUrl || '').trim();
  const isExternalAnnouncement =
    announcementLink.startsWith('https://') || announcementLink.startsWith('http://');

  return (
    <div className="min-h-screen bg-[#0B0B0D] text-white flex flex-col">
      {showIntro && siteConfig.showIntroAnimation !== false && (
        <IntroMotion onFinish={handleIntroFinish} />
      )}
      <ScrollProgress />
      <Header
        onNavigateHome={handleNavigateHome}
        onNavigateTrack={() => handleNavigateTrack()}
        isProductPage={Boolean(activeProduct)}
        isTrackPage={route.view === 'track'}
      />
      {showAnnouncement && (
        <div
          className={`relative z-40 mt-[76px] text-center px-4 py-2 text-xs sm:text-sm font-extrabold ${announcementToneClass}`}
        >
          {announcementLink ? (
            isExternalAnnouncement ? (
              <a
                href={announcementLink}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-4 hover:opacity-90"
              >
                {siteConfig.announcementText}
              </a>
            ) : (
              <a
                href={announcementLink}
                onClick={(e) => {
                  e.preventDefault();
                  const next = parsePath(announcementLink);
                  if (next.view === 'track') {
                    handleNavigateTrack(next.code);
                  } else if (next.view === 'product') {
                    handleSelectProduct(next.productId);
                  } else if (next.view === 'admin') {
                    handleNavigateAdmin(next.tab);
                  } else {
                    handleNavigateHome();
                  }
                }}
                className="underline underline-offset-4 hover:opacity-90"
              >
                {siteConfig.announcementText}
              </a>
            )
          ) : (
            siteConfig.announcementText
          )}
        </div>
      )}
      {!showAnnouncement && (
        <PromoBannerStrip
          banners={promoBanners}
          placement="top"
          onInternalNavigate={(url) => {
            const next = parsePath(url);
            if (next.view === 'track') {
              handleNavigateTrack(next.code);
            } else if (next.view === 'product') {
              handleSelectProduct(next.productId);
            } else if (next.view === 'admin') {
              handleNavigateAdmin(next.tab);
            } else {
              handleNavigateHome('products');
            }
          }}
        />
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
            {siteConfig.showMarqueeStrip !== false && <MarqueeStrip />}
            <PromoBannerStrip
              banners={promoBanners}
              placement="hero"
              onInternalNavigate={(url) => {
                const next = parsePath(url);
                if (next.view === 'track') {
                  handleNavigateTrack(next.code);
                } else if (next.view === 'product') {
                  handleSelectProduct(next.productId);
                } else if (next.view === 'admin') {
                  handleNavigateAdmin(next.tab);
                } else {
                  handleNavigateHome('products');
                }
              }}
            />
            <Products onSelectProduct={handleSelectProduct} />
            {siteConfig.showWorkshopBanner !== false && <WorkshopBanner />}
            {siteConfig.showSafetyVests !== false && <SafetyVests />}
            {(siteConfig.showSafetyVests !== false || siteConfig.showStamps !== false) && (
              <SectionDivider />
            )}
            {siteConfig.showStamps !== false && <Stamps />}
            {siteConfig.showStamps !== false && <SectionDivider />}
            {siteConfig.showWhyUs !== false && <WhyUs />}
            {siteConfig.showBrandShowcase !== false && <BrandShowcase />}
            <SectionDivider />
            <CustomerReviews />
            <SectionDivider />
            <Contact />
          </>
        )}
      </main>
      <Footer
        onNavigateHome={handleNavigateHome}
        onNavigateTrack={() => handleNavigateTrack()}
        onNavigateAdmin={handleNavigateAdmin}
      />
      {siteConfig.showFloatingWhatsApp !== false && <FloatingWhatsApp />}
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

