import { getSponsors } from '@/lib/content/server';
import SponsorsView from './view';

/* Read on the server so the page arrives with the active partners
   (src/lib/content/server.ts). The page itself is view.tsx. */
export default async function SponsorsPage() {
  return <SponsorsView sponsors={await getSponsors()} />;
}
