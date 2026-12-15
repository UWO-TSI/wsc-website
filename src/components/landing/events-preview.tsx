'use client';

import { format, parseISO } from 'date-fns';

import type { Event, QueryError } from '@/types/database';
import SectionHead from '@/components/ui/section-head';
import { EditableButton, EditableImage, EditableText } from '@/edit';
import RowSkeleton from '@/components/ui/row-skeleton';
import { useReveal } from '@/lib/reveal';
import { formatTime, registerHref } from '@/lib/event-display';
import Chip from '@/components/ui/chip';
import { useToday } from '@/providers/site-content-provider';

/*
  NextEvent: what is coming up, with the soonest event given the space.

  A left-aligned head, then a photo beside a raised panel. The section is
  scanned, not sold, so the head starts from the same edge as the panel. The panel holds the
  next upcoming event: date, time and room in .meta, the title, the
  description, and Register as the section's one primary button when the
  event has a registration link. Up to two more upcoming events follow as
  plain rows under it. See all events is the secondary button.

  Upcoming means today or later, derived from `date` because `events` has no
  status column (design-system/adoption.md). Upcoming events are shown
  soonest first.

  With nothing upcoming, the three most recent past events take the same
  places, newest first: the panel carries a neutral Past chip and the year
  in its date, never Register, and the rows are muted, as past rows are on
  the Events page. Only with no published events at all does the panel show
  the empty message. Either way See all events stays.

  Nothing here imports from the full timeline in src/components/events/.
  What the two must show the same way, the time and whether there is a
  Register link, is in src/lib/event-display.ts.
  design-system/components.md, NextEvent.
*/

const MORE_COUNT = 2;

interface EventsPreviewProps {
  events: Event[];
  loading: boolean;
  error: QueryError | null;
}

/* Both sides are bare 'YYYY-MM-DD' strings, which compare as dates. `today`
   comes from useToday, so a cached page hydrates with the day it was
   rendered on. */
function isUpcoming(date: string, today: string) {
  return date.slice(0, 10) >= today;
}

function whenOf(event: Event, past = false) {
  const day = format(parseISO(event.date), past ? 'EEE MMM d, yyyy' : 'EEE MMM d');
  const parts = [day, event.time && formatTime(event.time), event.location];
  return parts.filter(Boolean).join(' · ');
}

export default function EventsPreview({ events, loading, error }: EventsPreviewProps) {
  const ref = useReveal<HTMLDivElement>();
  const today = useToday();

  const published = events.filter((event) => event.published);
  const upcoming = published
    .filter((event) => isUpcoming(event.date, today))
    .sort((a, b) => a.date.localeCompare(b.date));
  const recent = published
    .filter((event) => !isUpcoming(event.date, today))
    .sort((a, b) => b.date.localeCompare(a.date));
  /* Past events stand in only when nothing is upcoming. */
  const past = upcoming.length === 0 && recent.length > 0;
  const [next, ...rest] = past ? recent : upcoming;
  const more = rest.slice(0, MORE_COUNT);
  /* The time and the Register check are the Events page's (src/lib/event-display.ts).
     A past event never offers Register. */
  const register = past ? null : registerHref(next?.register_url);

  return (
    <section className="px-[var(--gut)] py-24 sm:py-32" aria-labelledby="events-heading">
      <div className="mx-auto flex max-w-[1100px] flex-col gap-12">
        <SectionHead
          id="events-heading"
          titleKeys={['home.events.title_line1', 'home.events.title_line2']}
        />

        {/*
          The photo takes the narrower column and the event the wider one.
          Below 900px the photo drops under the panel.
        */}
        <div
          ref={ref}
          className="grid grid-cols-1 items-start gap-6 min-[900px]:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
        >
          <EditableImage
            slot="home.events.image1"
            sizes="(max-width: 900px) 100vw, 460px"
            className="order-2 aspect-[3/4] w-full rounded-lg min-[900px]:order-1"
          />

          <div className="arrive order-1 flex flex-col gap-2 min-[900px]:order-2">
            {loading ? (
              <RowSkeleton count={3} />
            ) : (
              <>
                <article className="flex flex-col gap-4 rounded-lg bg-raised p-[clamp(1.5rem,3vw,2rem)]">
                  {error ? (
                    <p className="body m-0">We could not load the calendar. The Events page has the full list.</p>
                  ) : next ? (
                    <>
                      {past ? (
                        <div className="flex flex-wrap items-center gap-3">
                          <Chip>Past</Chip>
                          <p className="meta m-0">{whenOf(next, true)}</p>
                        </div>
                      ) : (
                        <p className="meta m-0">{whenOf(next)}</p>
                      )}
                      <h3 className="title m-0">{next.title}</h3>
                      {next.description && <p className="body measure m-0 text-ink-muted">{next.description}</p>}
                    </>
                  ) : (
                    <EditableText k="home.events.empty" as="p" className="body m-0" />
                  )}

                  <div className="flex flex-wrap gap-3 pt-2">
                    {register && <EditableButton labelKey="events.ledger.register_label" href={register} />}
                    <EditableButton
                      labelKey="home.events.link_label"
                      hrefKey="home.events.link_href"
                      variant="secondary"
                      arrow
                    />
                  </div>
                </article>

                {more.map((event) => (
                  <div
                    key={event.id}
                    className="flex flex-wrap items-baseline gap-x-6 gap-y-1 rounded-md bg-raised px-5 py-4"
                  >
                    <span className="meta w-14 shrink-0">{format(parseISO(event.date), 'MMM d').toUpperCase()}</span>
                    <span className={`title-sm flex-1 ${past ? 'text-ink-muted' : ''}`.trim()}>{event.title}</span>
                    {event.location && <span className="body-sm shrink-0">{event.location}</span>}
                  </div>
                ))}
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
