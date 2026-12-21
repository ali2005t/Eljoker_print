import { useCallback, useEffect, useState } from 'react';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { MarqueeStrip } from './components/MarqueeStrip';
import { Products } from './components/Products';
import { ProductPage } from './components/ProductPage';
import { WorkshopBanner } from './components/WorkshopBanner';
import { SafetyVests } from './components/SafetyVests';
import { SectionDivider } from './components/SectionDivider';
import { Stamps } from './components/Stamps';
import { WhyUs } from './components/WhyUs';
import { BrandShowcase } from './components/BrandShowcase';
import { Contact } from './components/Contact';
import { Footer } from './components/Footer';
import { FloatingWhatsApp } from './components/FloatingWhatsApp';
import { ScrollProgress } from './components/ScrollProgress';
import { IntroMotion } from './components/IntroMotion';
import { getProductById } from './data/catalog';

const DEFAULT_TITLE =
  'الجوكر برنت | طباعة ودروع تكريم وأختام وفيستات أمن صناعي';

function parseProductFromHash(): string | null {
  if (typeof window === 'undefined') return null;
  const match = window.location.hash.match(/^#\/product\/([a-z0-9-]+)$/i);
  if (!match) return null;
  return getProductById(match[1]) ? match[1] : null;
}

export default function App() {
  const [activeProductId, setActiveProductId] = useState<string | null>(() =>
    parseProductFromHash()
  );
  const [showIntro, setShowIntro] = useState<boolean>(
    () => parseProductFromHash() === null
  );

  useEffect(() => {
    const onHashChange = () => {
      const nextProduct = parseProductFromHash();
      setActiveProductId(nextProduct);
      if (nextProduct) {
        setShowIntro(false);
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    };

    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const activeProduct = activeProductId
    ? getProductById(activeProductId) ?? null
    : null;

  useEffect(() => {
    document.title = activeProduct
      ? `${activeProduct.name} | الجوكر برنت`
      : DEFAULT_TITLE;
  }, [activeProduct]);

  const handleSelectProduct = useCallback((productId: string) => {
    window.location.hash = `/product/${productId}`;
    setActiveProductId(productId);
    setShowIntro(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleNavigateHome = useCallback((sectionId?: string) => {
    if (window.location.hash.startsWith('#/product/')) {
      window.history.pushState(null, '', window.location.pathname);
    }
    setActiveProductId(null);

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

  return (
    <div className="min-h-screen bg-[#0B0B0D] text-white flex flex-col">
      {showIntro && <IntroMotion onFinish={handleIntroFinish} />}
      <ScrollProgress />
      <Header
        onNavigateHome={handleNavigateHome}
        isProductPage={Boolean(activeProduct)}
      />
      <main className="flex-1">
        {activeProduct ? (
          <ProductPage
            product={activeProduct}
            onNavigateProduct={handleSelectProduct}
            onBackHome={handleNavigateHome}
          />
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
      <Footer onNavigateHome={handleNavigateHome} />
      <FloatingWhatsApp />
    </div>
  );
}
