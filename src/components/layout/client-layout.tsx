'use client';

import { useSyncExternalStore } from 'react';
import { usePathname } from 'next/navigation';
import { AnimatePresence } from 'framer-motion';
import { PreloaderProvider, usePreloader } from '@/providers/preloader-provider';
import { CursorProvider } from '@/providers/cursor-provider';
import { LenisProvider } from '@/providers/lenis-provider';
import { SiteContentProvider, type SiteContentRow } from '@/providers/site-content-provider';
import type { SiteImage } from '@/types/database';
import { CustomCursor } from '@/components/cursor/custom-cursor';
import Preloader from '@/components/layout/preloader';
import Nav from '@/components/layout/nav';
import Footer from '@/components/layout/footer';

/*
  While the curtain covers the page, the page under it is inert, so Tab
  cannot reach the skip link or the nav behind it. Only when motion is
  allowed: under reduced motion the curtain never paints. The server
  snapshot is false, so the server HTML is never inert and the first
  client render matches it.
*/
const MOTION_OK = '(prefers-reduced-motion: no-preference)';

function subscribeMotion(onChange: () => void) {
  const query = window.matchMedia(MOTION_OK);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

interface ContentProps {
  content: SiteContentRow[];
  images: SiteImage[];
  renderedOn: string;
}

function Shell({ children, content, images, renderedOn }: ContentProps & { children: React.ReactNode }) {
  const { complete, markRailDone } = usePreloader();
  const motionAllowed = useSyncExternalStore(
    subscribeMotion,
    () => window.matchMedia(MOTION_OK).matches,
    () => false
  );
  const behindCurtain = !complete && motionAllowed;

  return (
    <SiteContentProvider content={content} images={images} renderedOn={renderedOn}>
      <CursorProvider>
        <LenisProvider>
          <CustomCursor />

          <AnimatePresence mode="wait">
            {!complete && <Preloader key="preloader" onRailDone={markRailDone} />}
          </AnimatePresence>

          <a href="#main-content" className="skip" inert={behindCurtain}>
            Skip to content
          </a>

          <Nav inert={behindCurtain} />
          {/* One stack, so the last section of every page meets the footer
              2px apart like every other join. */}
          <div className="stack" inert={behindCurtain}>
            <main id="main-content">{children}</main>
            <Footer />
          </div>
        </LenisProvider>
      </CursorProvider>
    </SiteContentProvider>
  );
}

export default function ClientLayout({
  children,
  ...data
}: ContentProps & { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith('/admin') || pathname?.startsWith('/auth');

  /* The preloader is for the public site only, so /admin gets the default
     `complete: true`. */
  if (isAdmin) {
    return <>{children}</>;
  }

  return (
    <PreloaderProvider>
      <Shell {...data}>{children}</Shell>
    </PreloaderProvider>
  );
}
