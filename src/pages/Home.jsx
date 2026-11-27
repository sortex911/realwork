import React, { useRef, useState, useEffect, lazy, Suspense } from 'react';
import { Helmet } from 'react-helmet-async';
import FadeUp from '../components/FadeUp';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { COL_NEWS, NEWS_CAT_RECENT } from '../services/adminService';
import { Typewriter } from '../components/Typewriter';
import ServiceCard from '../components/ServiceCard';
import OptimizedImage from '../components/OptimizedImage';
import LazyVideo from '../components/LazyVideo';
import '../styles/home.css';

import { useMediaQuery } from '../lib/hooks';

const ClientStories = lazy(() => import('../components/ClientStories'));

const Home = () => {
  const containerRef = useRef(null);
  const [news, setNews] = useState([]);
  const [services, setServices] = useState([]);
  const [firstComplete, setFirstComplete] = useState(true);
  const isMobile = useMediaQuery('(max-width: 768px)');

  // Fetch recent news
  useEffect(() => {
    if (!db) return;
    const q = query(
      collection(db, COL_NEWS),
      where('category', '==', NEWS_CAT_RECENT)
    );
    const unsub = onSnapshot(q, (snap) => {
      const fetched = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      const sorted = fetched.sort((a, b) => {
        const orderA = a.order ?? 999;
        const orderB = b.order ?? 999;
        if (orderA !== orderB) return orderA - orderB;
        const timeA = a.createdAt?.seconds ?? 0;
        const timeB = b.createdAt?.seconds ?? 0;
        return timeB - timeA;
      });
      setNews(sorted);
    });
    return () => unsub();
  }, []);

  // Fetch services
  useEffect(() => {
    if (!db) return;
    const q = query(collection(db, 'services'));
    const unsub = onSnapshot(q, (snap) => {
      const fetched = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      const sorted = fetched.sort((a, b) => {
        const orderA = a.order ?? 999;
        const orderB = b.order ?? 999;
        if (orderA !== orderB) return orderA - orderB;
        const timeA = a.createdAt?.seconds ?? 0;
        const timeB = b.createdAt?.seconds ?? 0;
        return timeB - timeA;
      });
      setServices(sorted);
    });
    return () => unsub();
  }, []);

  const defaultIcon = (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22v-6" /><path d="m8 16 4-6 4 6" /><path d="m5 12 7-8 7 8" /><path d="M12 22a8 8 0 0 0-8-8v-2a10 10 0 0 1 20 0v2a8 8 0 0 0-8 8Z" />
    </svg>
  );

  return (
    <>
      <Helmet>
        <title>Best Landscape Architects & Designers in Kerala | Green Realm</title>
        <meta name="description" content="Green Realm Landscape is the best landscape firm in Kerala. We specialize in tropical landscaping, butterfly gardens, and Miyawaki forests. Hire the best landscape consultants today." />
        <meta name="keywords" content="best landscaping website, best Landscape Architects in kerala, Landscape Architects Kerala, Best Landscape Firm in Kerala, Tropical Landscaper kerala, Best Tropical Consultant in Kerala, Best Landscaper, Butterfly garden Kerala, Miyawaki Kerala, best Landscape consultant kerala, Best Landscape Designers kerala" />
        <link rel="canonical" href="https://www.greenrealmlandscape.com/" />
        <meta property="og:title" content="Best Landscape Architects & Designers in Kerala | Green Realm" />
        <meta property="og:description" content="Green Realm Landscape — Kerala's premier landscape architecture firm. Tropical gardens, butterfly gardens, Miyawaki forests and sustainable outdoor spaces." />
        <meta property="og:url" content="https://www.greenrealmlandscape.com/" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Green Realm Landscape" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Best Landscape Architects & Designers in Kerala | Green Realm" />
        <meta name="twitter:description" content="Kerala's premier landscape architecture firm — tropical gardens, butterfly gardens, and Miyawaki forests." />
        <script type="application/ld+json">{`
          {
            "@context": "https://schema.org",
            "@type": "LocalBusiness",
            "name": "Green Realm Landscape",
            "description": "Kerala's premier landscape architecture firm specializing in tropical landscaping, butterfly gardens, and Miyawaki forests.",
            "url": "https://www.greenrealmlandscape.com",
            "telephone": "+919072047272",
            "email": "greenrealmlandscape@gmail.com",
            "address": {
              "@type": "PostalAddress",
              "addressLocality": "Kochi",
              "addressRegion": "Kerala",
              "addressCountry": "IN"
            },
            "areaServed": ["Kochi", "Thrissur", "Bangalore"],
            "serviceType": ["Landscape Architecture", "Butterfly Garden", "Miyawaki Forest", "Terrace Garden", "Tropical Landscaping"]
          }
        `}</script>
      </Helmet>
      <div className="hero home-hero" style={{ background: 'transparent' }}>
        <LazyVideo
          src="https://res.cloudinary.com/daivsnmcc/video/upload/q_auto,f_auto/v1778673236/Videoo_27.m4v_1_vqkyfp.mp4"
          mobileSrc="https://res.cloudinary.com/daivsnmcc/video/upload/q_auto,f_auto/v1778670424/mobilehero_r0yhwd.mp4"
          poster="https://res.cloudinary.com/daivsnmcc/video/upload/q_auto,f_auto,w_1280,so_0/v1778673236/Videoo_27.m4v_1_vqkyfp.jpg"
          mobilePoster="https://res.cloudinary.com/daivsnmcc/video/upload/q_auto,f_auto,w_828,so_0/v1778670424/mobilehero_r0yhwd.jpg"
          className="hero-bg"
          autoPlay={true}
          muted={true}
          loop={true}
          playsInline={true}
        />
        <FadeUp className="hero-content" ref={containerRef} style={{ position: 'relative', background: 'transparent' }}>
          <h1 className="hero-title" style={{ color: '#ffffff', textAlign: 'left', width: '100%' }}>{!isMobile && firstComplete ? (
              <Typewriter
                words={['Let’s celebrate landscape']}
                speed={100}
                delayBetweenWords={1000}
                loop={false}
                cursor={true}
                cursorChar="_"
                mode="typewriter"
              />
            ) : (<span>Let's celebrate landscape</span>)}</h1>
        </FadeUp>
      </div>

      <section id="news" className="news-section">
        <FadeUp>
          <div className="section-header">
            <span className="line"></span>
            <h2 className="section-title-small">RECENT NEWS</h2>
            <span className="line"></span>
          </div>
        </FadeUp>
        <div className="news-grid-new">
          {news.map((item) => (
            <div key={item.id} className="news-card-minimal" style={{ opacity: 1, padding: '0 20px' }}>
              <div style={{ fontFamily: 'var(--font-serif)', fontSize: '4rem', fontStyle: 'italic', opacity: 0.1, marginBottom: '5px', color: 'var(--color-text)', lineHeight: 1 }}>{item.title}</div>
              <div style={{ color: 'var(--color-accent)', fontSize: '0.75rem', fontWeight: '600', marginBottom: '1.5rem', letterSpacing: '3px', opacity: 0.7, textTransform: 'uppercase' }}>{item.date}</div>
              <p style={{ fontSize: '1rem', lineHeight: '1.7', color: 'var(--color-text)', opacity: 0.9, margin: '0 auto' }}>{item.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="family-photo-section">
        <FadeUp>
          <div className="family-photo-wrapper">
            <div className="family-photo-container">
              <OptimizedImage
                src="/assets/photos/family.png"
                alt="Green Realm Family"
                width="100%"
                quality={95}
                objectFit="cover"
                noBg={true}
              />
            </div>
            <div className="family-photo-content">
              <h2 className="family-story-title">Our Story</h2>
              <div className="family-story-text">
                <p>
                  Our story did not begin with a company. It began with a family that grew up believing that nature deserves to be understood, respected, and cared for.
                </p>
                <p>
                  Our connection with landscapes comes from three different disciplines united by one shared value. My father, a Landscape Engineer, brought an understanding of how landscapes are built and sustained. My mother, with her background in horticulture, taught us the importance of understanding plants as living systems. I pursued Architecture and later specialized in Landscape Architecture, learning to bring together nature, people, and the built environment.
                </p>
                <p>
                  Over the years, these different perspectives naturally came together. What started as a family’s love for plants gradually became a professional responsibility.
                </p>
                <p>
                  Today, our multidisciplinary practice carries forward the same values that shaped our family: a genuine love for plants, respect for nature, responsibility towards the environment, and the belief that good landscapes should become more meaningful with time.
                </p>
                <p className="family-story-highlight">
                  For us, landscape is more than a profession.<br />
                  It is a responsibility we inherited, a passion we chose, and a legacy we hope to continue.
                </p>
              </div>
            </div>
          </div>
        </FadeUp>
      </section>

      <section className="concept-section-new">
        <FadeUp>
          <div className="concept-container">
            <OptimizedImage
              src="/assets/home-images/CONCEPT.webp"
              alt="Landscape Concept"
              width="100%"
              quality={90}
              objectFit={isMobile ? "cover" : "contain"}
              noBg={true}
            />
          </div>
        </FadeUp>
      </section>

      <section id="services" style={{ marginTop: '8rem' }}>
        <FadeUp><h2 className="section-title">Services</h2></FadeUp>
        <div className="services-grid-new">
          {services.map((service, index) => (
            <ServiceCard
              key={index}
              title={service.title}
              description={service.desc}
              icon={service.icon && typeof service.icon === 'string' ? <span style={{ fontSize: '1.5rem' }}>{service.icon}</span> : defaultIcon}
              images={service.images}
            />
          ))}
        </div>
      </section>

      <div style={{ marginTop: '100px' }}>
        <Suspense fallback={null}>
          <ClientStories />
        </Suspense>
      </div>
    </>
  );
};

export default Home;
