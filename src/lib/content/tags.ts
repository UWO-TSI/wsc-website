/*
  The public site's cache, one tag per table.

  Public pages are rendered on the server with the database values already
  in the HTML (src/lib/content/server.ts), and Vercel keeps that render.
  Publish in the editor posts the tables it wrote to /api/revalidate, which
  marks every cached page that read them as stale. An edit made anywhere
  else (the Supabase dashboard) reaches the site within REVALIDATE_SECONDS.

  Client-safe: the editor imports the table names and paths from here.
*/

export const CONTENT_TAGS = [
  'site_content',
  'site_images',
  'events',
  'sponsors',
  'executives',
  'exec_groups',
  'exec_areas',
  'site_stats',
  'event_formats',
] as const;

export type ContentTag = (typeof CONTENT_TAGS)[number];

export function isContentTag(value: unknown): value is ContentTag {
  return typeof value === 'string' && (CONTENT_TAGS as readonly string[]).includes(value);
}

/* Every public route reads site_content and site_images: the root layout
   fetches them for the provider. */
const PUBLIC_PATHS = [
  '/',
  '/about',
  '/events',
  '/executive-team',
  '/sponsors',
  '/contact-us',
  '/privacy-policy',
  '/terms-of-service',
];

/** The routes whose cached render reads each table. */
export const TAG_PATHS: Record<ContentTag, string[]> = {
  site_content: PUBLIC_PATHS,
  site_images: PUBLIC_PATHS,
  events: ['/', '/events'],
  sponsors: ['/', '/sponsors'],
  executives: ['/executive-team'],
  exec_groups: ['/executive-team'],
  exec_areas: ['/executive-team'],
  site_stats: ['/'],
  event_formats: ['/'],
};

/** The longest a cached page can lag an edit made outside the editor. */
export const REVALIDATE_SECONDS = 300;
