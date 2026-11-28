import { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Outlet, useLocation } from 'react-router-dom';
import { LazyMotion } from 'framer-motion';

const loadMotionFeatures = () => import('./lib/motionFeatures').then((res) => res.default);

import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ScrollToTop from './components/ScrollToTop';
import LoadingSpinner from './components/LoadingSpinner';
import Home from './pages/Home';

// ─── Lazy-loaded secondary pages & admin auth (route-level code splitting) ───
const About = lazy(() => import('./pages/About'));
const Portfolio = lazy(() => import('./pages/Portfolio'));
const News = lazy(() => import('./pages/News'));
const Procedure = lazy(() => import('./pages/Procedure'));
const Contact = lazy(() => import('./pages/Contact'));
const AdminLogin = lazy(() => import('./pages/AdminLogin'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const ProtectedRoute = lazy(() => import('./components/ProtectedRoute'));
const AdminAuthLayout = lazy(() =>
  import('./context/AuthContext').then((mod) => ({
    default: () => (
      <mod.AuthProvider>
        <Outlet />
      </mod.AuthProvider>
    ),
  }))
);

import SmoothScroll from './components/SmoothScroll';
import ContentProtection from './components/ContentProtection';
import FadeUp from './components/FadeUp';
import ClientLogos from './components/ClientLogos';
import OptimizedImage from './components/OptimizedImage';

// ─── Public layout wrapper (Navbar + Footer) ─────────────────────────────────
// Uses <Outlet /> so nested public routes render inside it automatically.
// Admin routes are declared OUTSIDE this layout so they never get Navbar/Footer.
import { useMediaQuery } from './lib/hooks';

const PublicLayout = () => {
  const location = useLocation();
  const isHome = location.pathname === '/';
  const isAbout = location.pathname === '/about';
  const isMobile = useMediaQuery('(max-width: 768px)');

  return (
    <>
      <Navbar />
      <main>
        <Outlet />
      </main>
      
      {isHome && (
        <div style={{ marginTop: isMobile ? '20px' : '80px' }}>
          <ClientLogos variant="marquee" title="OUR CLIENTS" />
        </div>
      )}

      {isAbout && (
        <div style={{ marginTop: isMobile ? '20px' : '80px' }}>
          <ClientLogos variant="wave" title="OUR CLIENTS" />
        </div>
      )}

      {isHome && (
        <FadeUp>
          <div className="landscape-banner">
            <OptimizedImage
              src="assets/home-images/imgland.webp"
              alt="Landscape Architecture"
              className="full-width-img"
              noBg={true}
            />
            <div className="landscape-banner-overlay">
              <h2 className="landscape-banner-title">
                Let's Celebrate<br />Landscape
              </h2>
            </div>
          </div>
        </FadeUp>
      )}

      <Footer />
    </>
  );
};
// ─── App ─────────────────────────────────────────────────────────────────────
function App() {
  return (
    <LazyMotion features={loadMotionFeatures}>
      <SmoothScroll>
        <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <ScrollToTop />
          <ContentProtection />

          <Suspense fallback={<LoadingSpinner />}>
            <Routes>

              {/* ── Public pages (share Navbar + Footer via PublicLayout, zero firebase/auth load) ── */}
              <Route element={<PublicLayout />}>
                <Route path="/" element={<Home />} />
                <Route path="/about" element={<About />} />
                <Route path="/portfolio" element={<Portfolio />} />
                <Route path="/news" element={<News />} />
                <Route path="/procedure" element={<Procedure />} />
                <Route path="/contact" element={<Contact />} />
              </Route>

              {/* ── Admin routes (AuthProvider & firebase/auth loaded only when visiting admin) ── */}
              <Route element={<AdminAuthLayout />}>
                <Route path="/admin" element={<AdminLogin />} />
                <Route path="/control-panel-9x7k2-hidden" element={<AdminLogin />} />
                <Route
                  path="/dashboard"
                  element={
                    <ProtectedRoute>
                      <AdminDashboard />
                    </ProtectedRoute>
                  }
                />
              </Route>

            </Routes>
          </Suspense>
        </Router>
      </SmoothScroll>
    </LazyMotion>
  );
}

export default App;
