import { Suspense, lazy, type ReactNode, useEffect, useRef, useState } from 'react';
import HeroSection from './HeroSection';
import FooterSection from './FooterSection';

const SECTION_NAV_EVENT = 'litebites:section-request';
const SECTION_ORDER = ['#hero', '#recipes', '#science', '#calculator', '#about'];

const RecipesSection = lazy(() => import('./RecipesSection'));
const ScienceSection = lazy(() => import('./ScienceSection'));
const CalculatorSection = lazy(() => import('./CalculatorSection'));
const AboutSection = lazy(() => import('./AboutSection'));

interface ILazyHomeSectionProps {
  id: string;
  label: string;
  minHeight: string;
  activeHash: string;
  children: ReactNode;
}

function getHeaderOffset() {
  return window.innerWidth < 768 ? 76 : 72;
}

function getSectionIndex(hash: string) {
  const index = SECTION_ORDER.indexOf(hash);
  return index === -1 ? 0 : index;
}

function isHashTarget(id: string) {
  return typeof window !== 'undefined' && window.location.hash === `#${id}`;
}

function scrollToCurrentHash(behavior: ScrollBehavior = 'auto') {
  const hash = window.location.hash;
  if (!hash) return;

  const el = document.querySelector(hash);
  if (!el) return;

  const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - getHeaderOffset());
  window.scrollTo({ top, behavior });
}

function SectionPlaceholder({ label, minHeight }: { label: string; minHeight: string }) {
  return (
    <div
      className="w-full"
      style={{ minHeight }}
      aria-label={`${label}静默占位`}
    />
  );
}

function LazyHomeSection({ id, label, minHeight, activeHash, children }: ILazyHomeSectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [mounted, setMounted] = useState(() => isHashTarget(id));

  const hash = `#${id}`;
  const isActiveTarget = activeHash === hash;
  const shouldCollapseAboveTarget = getSectionIndex(activeHash) > getSectionIndex(hash);

  useEffect(() => {
    if (isActiveTarget) {
      setMounted(true);
    }
  }, [isActiveTarget]);

  useEffect(() => {
    if (mounted || shouldCollapseAboveTarget) return;

    const node = sectionRef.current;
    if (!node) return;

    let observer: IntersectionObserver | undefined;
    const observerDelay = id === 'recipes' ? 120 : 1400;
    const timer = window.setTimeout(() => {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries[0]?.isIntersecting) {
            setMounted(true);
          }
        },
        { rootMargin: '360px 0px' },
      );

      observer.observe(node);
    }, observerDelay);

    return () => {
      window.clearTimeout(timer);
      observer?.disconnect();
    };
  }, [activeHash, id, mounted, shouldCollapseAboveTarget]);

  if (shouldCollapseAboveTarget && !isActiveTarget) {
    return (
      <section
        id={id}
        ref={sectionRef}
        className="w-full scroll-mt-20"
        style={{ minHeight: 1, height: 1, overflow: 'hidden' }}
        aria-label={`${label}静默锚点`}
      />
    );
  }

  if (mounted) {
    return (
      <Suspense
        fallback={
          <section
            id={id}
            className="w-full scroll-mt-20 bg-[hsl(40_30%_97%)]"
            style={{ minHeight }}
            aria-label={`${label}载入中`}
          />
        }
      >
        {children}
      </Suspense>
    );
  }

  return (
    <section
      id={id}
      ref={sectionRef}
      className="w-full scroll-mt-20 bg-[hsl(40_30%_97%)]"
      style={{ minHeight }}
      aria-label={`${label}加载占位`}
    >
      <SectionPlaceholder label={label} minHeight={minHeight} />
    </section>
  );
}

export default function HomePage() {
  const [activeHash, setActiveHash] = useState(() => {
    if (typeof window === 'undefined') return '#hero';
    return window.location.hash || '#hero';
  });

  useEffect(() => {
    const applyHash = (hash: string) => {
      setActiveHash(hash || '#hero');
    };

    const handleSectionRequest = (event: Event) => {
      const hash = (event as CustomEvent<{ hash?: string }>).detail?.hash;
      if (hash) {
        applyHash(hash);
      }
    };

    const handleHashChange = () => applyHash(window.location.hash || '#hero');
    const handlePopState = () => applyHash(window.location.hash || '#hero');

    window.addEventListener(SECTION_NAV_EVENT, handleSectionRequest);
    window.addEventListener('hashchange', handleHashChange);
    window.addEventListener('popstate', handlePopState);

    if (window.location.hash) {
      applyHash(window.location.hash);
    }

    return () => {
      window.removeEventListener(SECTION_NAV_EVENT, handleSectionRequest);
      window.removeEventListener('hashchange', handleHashChange);
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  useEffect(() => {
    if (!activeHash || activeHash === '#hero') return;

    let frame = 0;
    const run = () => scrollToCurrentHash();

    frame = window.requestAnimationFrame(run);
    [80, 180, 360, 620].forEach((delay) => {
      window.setTimeout(run, delay);
    });

    return () => window.cancelAnimationFrame(frame);
  }, [activeHash]);

  return (
    <div className="w-full space-y-0">
      <HeroSection />
      <LazyHomeSection id="recipes" label="食谱分类" minHeight="220px" activeHash={activeHash}>
        <RecipesSection />
      </LazyHomeSection>
      <LazyHomeSection id="science" label="营养科普" minHeight="220px" activeHash={activeHash}>
        <ScienceSection />
      </LazyHomeSection>
      <LazyHomeSection id="calculator" label="食材热量查询" minHeight="180px" activeHash={activeHash}>
        <CalculatorSection />
      </LazyHomeSection>
      <LazyHomeSection id="about" label="关于" minHeight="160px" activeHash={activeHash}>
        <AboutSection />
      </LazyHomeSection>
      <FooterSection />
    </div>
  );
}
