import { getEventFormats, getEvents, getSiteStats, getSponsors } from '@/lib/content/server';
import LandingView from './view';

/* Read on the server so the page arrives with the published rows
   (src/lib/content/server.ts). The page itself is view.tsx. */
export default async function LandingPage() {
  const [events, sponsors, stats, formats] = await Promise.all([
    getEvents(),
    getSponsors(),
    getSiteStats(),
    getEventFormats(),
  ]);
  return <LandingView events={events} sponsors={sponsors} stats={stats} formats={formats} />;
}
