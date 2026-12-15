import { revalidateTag } from 'next/cache';
import { createClient } from '@supabase/supabase-js';
import { CONTENT_TAGS, TAG_PATHS, isContentTag } from '@/lib/content/tags';

/*
  POST /api/revalidate { tables: string[] }, Authorization: Bearer <token>

  Called by Publish after it writes (src/lib/content/revalidate.ts). Marks
  the cached render of every public page that reads one of `tables` as
  stale, so the next request rebuilds it from the database. Returns the
  affected paths so the caller can request them and start that rebuild.

  Only an admin at aal2 may call it, the same bar as writing the content:
  the token's signature and expiry are verified, its aal must be aal2, and
  is_admin() (the only admin check) is asked as that user. Everything about
  the body is checked before any network call.

  revalidateTag with the 'max' profile marks the tag stale rather than
  expiring it. A rebuild that fails while Supabase is down then keeps
  serving the last good page instead of an error.
*/

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const deny = (status: number) => Response.json({ error: 'Not allowed' }, { status });

export async function POST(request: Request) {
  const token = request.headers.get('authorization')?.match(/^Bearer (\S+)$/)?.[1];
  if (!token) return deny(401);

  let tables: unknown;
  try {
    tables = ((await request.json()) as { tables?: unknown })?.tables;
  } catch {
    return Response.json({ error: 'Bad request' }, { status: 400 });
  }
  if (
    !Array.isArray(tables) ||
    tables.length === 0 ||
    tables.length > CONTENT_TAGS.length ||
    !tables.every(isContentTag)
  ) {
    return Response.json({ error: 'Bad request' }, { status: 400 });
  }

  if (!URL || !ANON) return Response.json({ error: 'Not configured' }, { status: 500 });
  const supabase = createClient(URL, ANON, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: {
      headers: { Authorization: `Bearer ${token}` },
      fetch: (input, init) => fetch(input, { ...init, cache: 'no-store' }),
    },
  });

  /* getClaims throws, rather than returning an error, on a token it
     cannot parse (no exp, bad segments). Either way it is not a session. */
  const claims = await supabase.auth
    .getClaims(token)
    .then(({ data, error }) => (error ? null : (data?.claims ?? null)))
    .catch(() => null);
  if (!claims?.sub) return deny(401);
  if (claims.aal !== 'aal2') return deny(403);

  const { data: isAdmin, error: adminError } = await supabase.rpc('is_admin');
  if (adminError || isAdmin !== true) return deny(403);

  const paths = new Set<string>();
  for (const table of tables) {
    revalidateTag(table, 'max');
    for (const path of TAG_PATHS[table]) paths.add(path);
  }
  return Response.json({ paths: [...paths] });
}
