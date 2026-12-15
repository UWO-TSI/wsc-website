'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useEditMode } from '@/edit/edit-mode';

/**
 * Whether the Curtain has lifted.
 *
 * Motion law 2: one orchestrated moment per page, and it belongs to the hero.
 * The hero's sequence has to start as the curtain leaves rather than play
 * underneath it, so the hero reads `complete` and holds its reveal until then.
 * Everything below the fold ignores this and uses the observer as usual.
 *
 * The curtain lifts when its rail has filled AND every hold is released. The
 * page's copy is already in the HTML (src/lib/content/server.ts); a hold is
 * for bytes that are not, such as the hero photo (useCurtainHold), so the
 * curtain never lifts onto an empty frame. CURTAIN_MAX_MS caps the wait, so a
 * stalled image can never keep a visitor out.
 *
 * On any route without a preloader, `complete` is true from the first render.
 * In edit mode it is true too, so the preloader never shows while editing.
 * Edit mode marks it complete for the rest of the visit: edit mode can load
 * before the curtain's timer fires, the curtain then unmounts with its timer,
 * and without the mark the first switch to Preview would play the curtain.
 */
interface PreloaderContextValue {
  complete: boolean;
  /** The curtain's rail has filled. */
  markRailDone: () => void;
  /** Registers a hold; the returned function releases it, once. */
  hold: () => () => void;
}

const CURTAIN_MAX_MS = 3000;

const PreloaderContext = createContext<PreloaderContextValue>({
  complete: true,
  markRailDone: () => {},
  hold: () => () => {},
});

export function PreloaderProvider({ children }: { children: React.ReactNode }) {
  const [complete, setComplete] = useState(false);
  const [railDone, setRailDone] = useState(false);
  const [holds, setHolds] = useState(0);
  const [capped, setCapped] = useState(false);
  const markRailDone = useCallback(() => setRailDone(true), []);
  const hold = useCallback(() => {
    setHolds((n) => n + 1);
    let held = true;
    return () => {
      if (!held) return;
      held = false;
      setHolds((n) => n - 1);
    };
  }, []);
  const { editing } = useEditMode();

  useEffect(() => {
    const timer = setTimeout(() => setCapped(true), CURTAIN_MAX_MS);
    return () => clearTimeout(timer);
  }, []);

  // Derived during render rather than in an effect: react-hooks/set-state-in-effect.
  // Latched: once lifted, a later hold never brings the curtain back.
  if (!complete && (editing || (railDone && (holds === 0 || capped)))) setComplete(true);

  return (
    <PreloaderContext.Provider value={{ complete: complete || editing, markRailDone, hold }}>
      {children}
    </PreloaderContext.Provider>
  );
}

export function usePreloader() {
  return useContext(PreloaderContext);
}

/**
 * Keeps the curtain down until the returned `release` is called (or the
 * cap passes). Call release when the bytes have settled, loaded or failed.
 * A release that comes before the hold registers (an empty image slot
 * reports from its own effect, which runs before its parent's) means the
 * hold is never taken.
 */
export function useCurtainHold(): () => void {
  const { hold } = usePreloader();
  const state = useRef<{ settled: boolean; release: (() => void) | null }>({ settled: false, release: null });

  useEffect(() => {
    const current = state.current;
    if (current.settled) return;
    const release = hold();
    current.release = release;
    return () => {
      release();
      current.release = null;
    };
  }, [hold]);

  return useCallback(() => {
    state.current.settled = true;
    state.current.release?.();
  }, []);
}
