'use client';

import { supabase } from '@/lib/supabase/client';
import type { ContentTag } from './tags';

/**
 * Tells the server that `tables` changed, so every cached public page that
 * reads them is rebuilt from the database (src/app/api/revalidate/route.ts).
 * Then requests each of those pages once, which starts the rebuild, so
 * the next visitor gets the new HTML rather than the previous one.
 *
 * Resolves false when the rebuild could not be requested. The write
 * itself has already landed, and the cache then catches up on its own
 * within REVALIDATE_SECONDS.
 */
export async function requestRevalidate(tables: Iterable<ContentTag>): Promise<boolean> {
  const list = [...new Set(tables)];
  if (list.length === 0) return true;
  try {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) return false;

    const res = await fetch('/api/revalidate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ tables: list }),
    });
    if (!res.ok) return false;

    const { paths } = (await res.json()) as { paths: string[] };
    await Promise.allSettled(paths.map((path) => fetch(path, { cache: 'no-store' })));
    return true;
  } catch {
    return false;
  }
}
