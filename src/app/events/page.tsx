import { getEvents } from '@/lib/content/server';
import EventsView from './view';

/* Read on the server so the page arrives with the published events
   (src/lib/content/server.ts). The page itself is view.tsx. */
export default async function EventsPage() {
  return <EventsView events={await getEvents()} />;
}
