import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { BrowserRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AtWorkSection } from './components/AtWorkSection';
import { CursorGlow } from './components/CursorGlow';
import { DebugViewportBadge } from './components/DebugViewportBadge';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FeaturedWorkSection } from './components/FeaturedWorkSection';
import { FinalCtaSection } from './components/FinalCtaSection';
import { Footer } from './components/Footer';
import { HeroSection } from './components/HeroSection';
import { MissionSection } from './components/MissionSection';
import { Navbar } from './components/Navbar';
import { PageLoader } from './components/PageLoader';
import { ScrollProgress } from './components/ScrollProgress';
import { ServicesSection } from './components/ServicesSection';
import { StatsSection } from './components/StatsSection';
import { DEFAULT_PROJECTS } from './data/portfolioData';
import { usePrefersReducedMotion } from './hooks/usePrefersReducedMotion';
import type { ProjectItem } from './types/portfolio';
import { normalizeProject } from './utils/projectHelpers';

const AdminPanelModal = lazy(() =>
  import('./components/AdminPanelModal').then((m) => ({ default: m.AdminPanelModal }))
);
const ProjectDetailPage = lazy(() =>
  import('./pages/ProjectDetailPage').then((m) => ({ default: m.ProjectDetailPage }))
);

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

function syncViewportHeightVar(): number {
  const vh = Math.round(window.visualViewport?.height || window.innerHeight || 900);
  document.documentElement.style.setProperty('--vh', `${vh}px`);
  return vh;
}

if (typeof window !== 'undefined') {
  syncViewportHeightVar();
}

function PortfolioHomePage({
  projects,
  onOpenAdmin,
  pendingTargetRef,
  onRegisterScroller,
}: {
  projects: ProjectItem[];
  onOpenAdmin: () => void;
  pendingTargetRef: React.MutableRefObject<string | null>;
  onRegisterScroller: (fn: (target: string) => void) => void;
}) {
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    syncViewportHeightVar();

    let lastW = window.innerWidth;
    let lastH = window.visualViewport?.height || window.innerHeight;
    let refreshTimer: number | null = null;
    let fallbackReadyTimer: number | null = null;
    let didInitialRefresh = false;

    const runInitialRefresh = () => {
      if (didInitialRefresh) return;
      didInitialRefresh = true;
      syncViewportHeightVar();
      ScrollTrigger.refresh();
    };

    const onMediaReady = () => {
      runInitialRefresh();
    };
    window.addEventListener('portfolio:media-ready', onMediaReady);

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        runInitialRefresh();
      });
    } else {
      runInitialRefresh();
    }

    fallbackReadyTimer = window.setTimeout(() => {
      runInitialRefresh();
    }, 650);

    const scheduleResizeRefresh = () => {
      const nextW = window.innerWidth;
      const nextH = window.visualViewport?.height || window.innerHeight;
      const widthChanged = Math.abs(nextW - lastW) > 1;
      const largeHeightChange = Math.abs(nextH - lastH) > 120;

      // Ignore minor mobile URL-bar height shifts during scroll so touch scrolling never hitches
      if (!widthChanged && !largeHeightChange) {
        return;
      }

      lastW = nextW;
      lastH = nextH;
      syncViewportHeightVar();

      if (refreshTimer !== null) {
        window.clearTimeout(refreshTimer);
      }
      refreshTimer = window.setTimeout(() => {
        syncViewportHeightVar();
        ScrollTrigger.refresh();
      }, 180);
    };

    const handleOrientation = () => {
      lastW = window.innerWidth;
      lastH = window.visualViewport?.height || window.innerHeight;
      syncViewportHeightVar();
      if (refreshTimer !== null) {
        window.clearTimeout(refreshTimer);
      }
      refreshTimer = window.setTimeout(() => {
        syncViewportHeightVar();
        ScrollTrigger.refresh();
      }, 220);
    };

    window.addEventListener('resize', scheduleResizeRefresh, { passive: true });
    window.addEventListener('orientationchange', handleOrientation, { passive: true });
    window.visualViewport?.addEventListener('resize', scheduleResizeRefresh, { passive: true });

    return () => {
      if (refreshTimer !== null) window.clearTimeout(refreshTimer);
      if (fallbackReadyTimer !== null) window.clearTimeout(fallbackReadyTimer);
      window.removeEventListener('portfolio:media-ready', onMediaReady);
      window.removeEventListener('resize', scheduleResizeRefresh);
      window.removeEventListener('orientationchange', handleOrientation);
      window.visualViewport?.removeEventListener('resize', scheduleResizeRefresh);
    };
  }, []);

  const scrollToTarget = useCallback(
    (target: string) => {
      if (target === '#hero') {
        window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
        return;
      }

      if (target === '#contact') {
        window.dispatchEvent(new CustomEvent('portfolio:prepare-contact'));
      }

      const el = document.querySelector<HTMLElement>(target);
      if (!el) return;
      const headerEl = document.querySelector<HTMLElement>('header.site-header');
      const navH = headerEl ? Math.round(headerEl.getBoundingClientRect().height) : 68;
      const top = Math.max(0, Math.round(window.scrollY + el.getBoundingClientRect().top - navH));
      window.scrollTo({ top, behavior: reducedMotion ? 'auto' : 'smooth' });
    },
    [reducedMotion]
  );

  useEffect(() => {
    onRegisterScroller(scrollToTarget);
  }, [onRegisterScroller, scrollToTarget]);

  useEffect(() => {
    const pending = pendingTargetRef.current;
    if (!pending) return;

    const timer = window.setTimeout(() => {
      ScrollTrigger.refresh();
      scrollToTarget(pending);
      pendingTargetRef.current = null;
    }, 100);

    return () => window.clearTimeout(timer);
  }, [pendingTargetRef, scrollToTarget]);

  return (
    <div className="relative bg-[#07050d] text-white">
      <div
        aria-hidden="true"
        className="film-grain pointer-events-none fixed inset-0 z-[60] opacity-55"
      />

      <ScrollProgress />
      <CursorGlow />

      <main>
        <HeroSection onNavigate={scrollToTarget} />
        <StatsSection />
        <MissionSection />
        <AtWorkSection />
        <ErrorBoundary fallbackMessage="This project is unavailable right now.">
          <FeaturedWorkSection projects={projects} />
        </ErrorBoundary>
        <ServicesSection />
        <FinalCtaSection />
      </main>

      <Footer
        onBackToTop={() => scrollToTarget('#hero')}
        onOpenAdmin={onOpenAdmin}
      />
    </div>
  );
}

function AppContent({
  projects,
  adminOpen,
  onOpenAdmin,
  onCloseAdmin,
  onProjectsChange,
}: {
  projects: ProjectItem[];
  adminOpen: boolean;
  onOpenAdmin: () => void;
  onCloseAdmin: () => void;
  onProjectsChange: (nextProjects: ProjectItem[]) => void;
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const pendingTargetRef = useRef<string | null>(null);
  const homeScrollerRef = useRef<(target: string) => void>(() => {});

  const handleRegisterScroller = useCallback((fn: (target: string) => void) => {
    homeScrollerRef.current = fn;
  }, []);

  const handleRootNavigate = useCallback(
    (target: string) => {
      const isHome = location.pathname === '/' || location.pathname === '/admin';
      if (isHome) {
        homeScrollerRef.current(target);
        return;
      }

      if (target === '#hero') {
        pendingTargetRef.current = null;
        navigate('/');
        window.scrollTo({ top: 0, behavior: 'auto' });
        return;
      }

      pendingTargetRef.current = target;
      navigate('/');
    },
    [location.pathname, navigate]
  );

  return (
    <>
      <PageLoader />
      <Navbar onNavigate={handleRootNavigate} />

      <Suspense
        fallback={
          <div className="min-h-[100svh] bg-[#07050d]" aria-busy="true" />
        }
      >
        <Routes>
          <Route
            path="/"
            element={
              <PortfolioHomePage
                projects={projects}
                onOpenAdmin={onOpenAdmin}
                pendingTargetRef={pendingTargetRef}
                onRegisterScroller={handleRegisterScroller}
              />
            }
          />
          <Route
            path="/admin"
            element={
              <PortfolioHomePage
                projects={projects}
                onOpenAdmin={onOpenAdmin}
                pendingTargetRef={pendingTargetRef}
                onRegisterScroller={handleRegisterScroller}
              />
            }
          />
          <Route
            path="/project/:id"
            element={
              <ErrorBoundary fallbackMessage="This project is unavailable right now.">
                <ProjectDetailPage
                  projects={projects}
                  onOpenAdmin={onOpenAdmin}
                  onBackToPortfolio={() => handleRootNavigate('#work')}
                />
              </ErrorBoundary>
            }
          />
          <Route
            path="*"
            element={
              <ErrorBoundary fallbackMessage="This project is unavailable right now.">
                <ProjectDetailPage
                  projects={projects}
                  onOpenAdmin={onOpenAdmin}
                  onBackToPortfolio={() => handleRootNavigate('#work')}
                />
              </ErrorBoundary>
            }
          />
        </Routes>
      </Suspense>

      <DebugViewportBadge />

      {adminOpen && (
        <Suspense fallback={null}>
          <AdminPanelModal
            open={adminOpen}
            projects={projects}
            onClose={onCloseAdmin}
            onProjectsChange={onProjectsChange}
          />
        </Suspense>
      )}
    </>
  );
}

export default function App() {
  const [projects, setProjects] = useState<ProjectItem[]>(() => {
    try {
      const cached = localStorage.getItem('talha_local_projects');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((p, idx) => normalizeProject(p, idx));
        }
      }
    } catch {
      // Ignore storage errors
    }
    return DEFAULT_PROJECTS;
  });

  const [adminOpen, setAdminOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.location.pathname === '/admin'
  );

  // Sync projects from backend API when available, gracefully keeping fallback data if offline
  useEffect(() => {
    let active = true;
    fetch('/api/projects')
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('offline'))))
      .then((data: { projects?: Array<Partial<ProjectItem>> }) => {
        if (active && Array.isArray(data.projects) && data.projects.length > 0) {
          const normalized = data.projects.map((p, idx) => normalizeProject(p, idx));
          setProjects(normalized);
        }
      })
      .catch(() => {
        // Offline / static deployment fallback already loaded
      });
    return () => {
      active = false;
    };
  }, []);

  const handleCloseAdmin = () => {
    setAdminOpen(false);
    if (window.location.pathname === '/admin') {
      window.history.replaceState(null, '', '/');
    }
  };

  return (
    <BrowserRouter>
      <AppContent
        projects={projects}
        adminOpen={adminOpen}
        onOpenAdmin={() => setAdminOpen(true)}
        onCloseAdmin={handleCloseAdmin}
        onProjectsChange={(nextProjects) =>
          setProjects(nextProjects.length > 0 ? nextProjects : DEFAULT_PROJECTS)
        }
      />
    </BrowserRouter>
  );
}
