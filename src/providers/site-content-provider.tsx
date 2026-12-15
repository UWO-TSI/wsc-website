'use client';

import { createContext, useContext, useMemo, useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';
import { useSupabaseQuery } from '@/lib/supabase/hooks/use-supabase-query';
import { getPublicUrl } from '@/lib/supabase/storage';
import type { SiteContentKey } from '@/lib/site-content-defaults';
import { IMAGE_SLOTS, SITE_IMAGES_BUCKET, type ImageSlotKey } from '@/lib/image-slots';
import { useEditSnapshot } from '@/edit/edit-mode';
import EditGate from '@/edit/edit-gate';
import type { SiteImage } from '@/types/database';

export interface SiteContentRow {
  key: string;
  value: string;
}

export interface SlotImage {
  /**
   * Public URL, or null for an empty slot. Undefined only while an edit
   * mode read is in flight, so a frame keeps loading rather than revealing
   * empty and then popping its photo in.
   */
  src: string | null | undefined;
  alt: string;
}

interface SiteContentValue {
  /**
   * Resolve an editable string: the database value, verbatim, including
   * when it is empty (that is what makes the "leave empty to hide" fields
   * work). There is no compiled-in stand-in. A key with no row renders
   * nothing, because every key is seeded and admins can only UPDATE, so a
   * missing row is a seed gap to fix, not something to paper over.
   */
  text: (key: SiteContentKey) => string;
  /**
   * Resolve a photo slot. An unfilled slot has `src: null`, and
   * RevealImage renders a still placeholder at the frame's size, so the
   * page never shifts whether or not a photo exists.
   */
  image: (slot: ImageSlotKey) => SlotImage;
  /**
   * The published values, without drafts. Equal to `text` and `image`
   * outside edit mode. The edit engine compares drafts against these.
   */
  published: Pick<SiteContentValue, 'text' | 'image'>;
}

const SiteContentContext = createContext<SiteContentValue | null>(null);

/* The day the cached page was rendered, in the club's time zone, as
   YYYY-MM-DD. See useToday. */
const RenderedOnContext = createContext<string | null>(null);

const emptySlot = (slot: ImageSlotKey): SlotImage => ({ src: null, alt: IMAGE_SLOTS[slot].alt });

const warned = new Set<string>();

/**
 * Serves `site_content` and `site_images` to the whole public site.
 *
 * The rows are read on the server by the root layout
 * (src/lib/content/server.ts), so the first HTML already holds the values
 * the admin published and a visitor never sees anything else first. In
 * edit mode the same hook reads live and refetches after Publish.
 *
 * Also mounts EditGate, which loads the edit engine for a signed-in admin
 * who asked for edit mode, and renders nothing for anyone else.
 */
export function SiteContentProvider({
  content,
  images: initialImages,
  renderedOn,
  children,
}: {
  content: SiteContentRow[];
  images: SiteImage[];
  renderedOn: string;
  children: ReactNode;
}) {
  const { data: rows } = useSupabaseQuery<SiteContentRow>('site_content', {
    select: 'key,value',
    orderBy: 'key',
    initialData: content,
  });
  const { data: images, loading: imagesLoading } = useSupabaseQuery<SiteImage>('site_images', {
    select: 'slot,object_name,alt',
    orderBy: 'slot',
    initialData: initialImages,
  });

  const published = useMemo<SiteContentValue['published']>(() => {
    const text = new Map<string, string>();
    for (const row of rows) {
      if (row?.key != null) text.set(row.key, row.value ?? '');
    }

    const slots = new Map<string, SiteImage>();
    for (const row of images) {
      if (row?.slot) slots.set(row.slot, row);
    }

    return {
      text: (key) => {
        const value = text.get(key);
        if (value === undefined) {
          if (process.env.NODE_ENV !== 'production' && !warned.has(key)) {
            warned.add(key);
            console.warn(`site_content has no row for "${key}"; it renders empty until one is seeded.`);
          }
          return '';
        }
        return value;
      },
      image: (slot) => {
        if (imagesLoading) return { src: undefined, alt: IMAGE_SLOTS[slot].alt };
        const row = slots.get(slot);
        if (!row) return emptySlot(slot);
        return {
          src: getPublicUrl(SITE_IMAGES_BUCKET, row.object_name),
          alt: row.alt || IMAGE_SLOTS[slot].alt,
        };
      },
    };
  }, [rows, images, imagesLoading]);

  /* In edit mode the engine lays drafts over the published values, so a
     drafted string or photo shows wherever the published one would. `rev`
     changes on every draft edit. */
  const { engine, rev } = useEditSnapshot();
  const value = useMemo<SiteContentValue>(
    () => ({
      text: engine ? (key) => engine.text(key, published.text(key)) : published.text,
      image: engine ? (slot) => engine.image(slot, published.image(slot)) : published.image,
      published,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [published, engine, rev]
  );

  return (
    <RenderedOnContext.Provider value={renderedOn}>
      <SiteContentContext.Provider value={value}>
        {children}
        <EditGate />
      </SiteContentContext.Provider>
    </RenderedOnContext.Provider>
  );
}

/**
 * Editable site copy and photos. Public routes only: the root layout reads
 * the rows and ClientLayout mounts the provider around every public page.
 */
export function useSiteContent(): SiteContentValue {
  const ctx = useContext(SiteContentContext);
  if (!ctx) throw new Error('useSiteContent needs SiteContentProvider (public routes only).');
  return ctx;
}

const noSubscribe = () => () => {};

function localToday(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/**
 * Today as YYYY-MM-DD. During hydration it is the day the cached page was
 * rendered, so a page cached before midnight and opened after it hydrates
 * without a mismatch; right after, it is the visitor's own date.
 */
export function useToday(): string {
  const renderedOn = useContext(RenderedOnContext);
  return useSyncExternalStore(noSubscribe, localToday, () => renderedOn ?? localToday());
}
