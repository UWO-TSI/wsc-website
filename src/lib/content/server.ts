import 'server-only';

import { createClient } from '@supabase/supabase-js';
import { REVALIDATE_SECONDS, type ContentTag } from './tags';
import type {
  Event,
  EventFormat,
  ExecArea,
  ExecGroup,
  Executive,
  SiteImage,
  SiteStat,
  Sponsor,
} from '@/types/database';

/*
  The public site's reads, run on the server so each page's HTML already
  holds the database values. There is no compiled-in stand-in anywhere: a
  failed read throws. During a build that fails the build; during a
  background regeneration Vercel keeps serving the last good render, which
  is what the admin last published.

  The anon key, as in the browser, so RLS decides exactly what a visitor
  can read. Each request is a tagged fetch cached for REVALIDATE_SECONDS;
  /api/revalidate expires a tag when the editor publishes to its table.

  Each reader mirrors the query its page ran in the browser before: same
  columns, filters and order. The visibility filters are kept even though
  anon RLS already applies them, so the two never drift apart.
*/

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

function reader(tag: ContentTag) {
  if (!URL || !ANON) throw new Error('Missing Supabase environment variables');
  return createClient(URL, ANON, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: {
      fetch: (input, init) =>
        fetch(input, { ...init, next: { tags: [tag], revalidate: REVALIDATE_SECONDS } }),
    },
  });
}

async function rows<T>(
  tag: ContentTag,
  query: PromiseLike<{ data: unknown; error: { message: string } | null }>
): Promise<T[]> {
  const { data, error } = await query;
  if (error) throw new Error(`Could not read ${tag}: ${error.message}`);
  if (!Array.isArray(data)) throw new Error(`Could not read ${tag}: no rows returned`);
  return data as T[];
}

export interface SiteContentRow {
  key: string;
  value: string;
}

export function getSiteContent() {
  return rows<SiteContentRow>(
    'site_content',
    reader('site_content').from('site_content').select('key,value').order('key')
  );
}

export function getSiteImages() {
  return rows<SiteImage>(
    'site_images',
    reader('site_images').from('site_images').select('slot,object_name,alt').order('slot')
  );
}

export function getEvents() {
  return rows<Event>(
    'events',
    reader('events')
      .from('events')
      .select('*')
      .eq('published', true)
      .order('date', { ascending: false })
      .order('created_at', { ascending: false })
  );
}

export function getSponsors() {
  return rows<Sponsor>(
    'sponsors',
    reader('sponsors').from('sponsors').select('*').eq('active', true).order('display_order')
  );
}

export function getExecutives() {
  return rows<Executive>(
    'executives',
    reader('executives').from('executives').select('*').eq('visible', true).order('display_order')
  );
}

export function getExecGroups() {
  return rows<ExecGroup>(
    'exec_groups',
    reader('exec_groups').from('exec_groups').select('*').order('display_order')
  );
}

export function getExecAreas() {
  return rows<ExecArea>(
    'exec_areas',
    reader('exec_areas').from('exec_areas').select('*').order('display_order')
  );
}

export function getSiteStats() {
  return rows<SiteStat>(
    'site_stats',
    reader('site_stats').from('site_stats').select('*').order('display_order')
  );
}

export function getEventFormats() {
  return rows<EventFormat>(
    'event_formats',
    reader('event_formats').from('event_formats').select('*').eq('visible', true).order('display_order')
  );
}
