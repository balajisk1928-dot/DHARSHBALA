import React, { useMemo, useState } from 'react';
import { Calendar, MapPin, Users } from 'lucide-react';
import { ClubData, Event, EventData } from '../models/ClubModels';

interface EventsShowcaseProps {
  clubs: ClubData[];
  events: EventData[];
  onRsvpEvent: (eventId: string) => Promise<void>;
}

export const EventsShowcase: React.FC<EventsShowcaseProps> = ({
  clubs,
  events,
  onRsvpEvent,
}) => {
  const [clubFilter, setClubFilter] = useState<string>('all');
  const [busyEventId, setBusyEventId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const clubMap = useMemo(() => new Map(clubs.map((c) => [c.id, c])), [clubs]);

  const eventInstances = useMemo(() => {
    return events
      .filter((e) => clubFilter === 'all' || e.clubId === clubFilter)
      .map((e) => new Event(e));
  }, [events, clubFilter]);

  const handleRsvp = async (evt: Event) => {
    setBusyEventId(evt.id);
    setFeedback(null);
    try {
      await onRsvpEvent(evt.id);
      setFeedback(`Seat reserved for "${evt.title}".`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to reserve seat.');
    } finally {
      setBusyEventId(null);
    }
  };

  return (
    <section className="max-w-[1280px] mx-auto px-6 py-10 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-slate-500 mb-2">
            Upcoming Schedule · Layered CSS Backgrounds & Shadows · Event Class Instances
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Club Events & Workshops
          </h1>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto max-w-full">
          <button
            type="button"
            onClick={() => setClubFilter('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer border-0 ${
              clubFilter === 'all'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900 bg-transparent'
            }`}
          >
            All Events ({events.length})
          </button>
          {clubs.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setClubFilter(c.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer border-0 ${
                clubFilter === c.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 bg-transparent'
              }`}
            >
              {c.name.split(' ')[0]}
            </button>
          ))}
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className="px-4 py-3 rounded-xl bg-blue-50 border border-blue-200 text-sm text-blue-900"
        >
          {feedback}
        </div>
      )}

      {eventInstances.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
          <p className="text-base font-medium text-slate-900 mb-1">
            No scheduled events for this club yet
          </p>
          <p className="text-sm text-slate-500">
            Propose and merge a club activity pull request in the Workflows tab to publish one.
          </p>
        </div>
      ) : (
        <div className="events-cards-grid">
          {eventInstances.map((evt) => {
            const club = clubMap.get(evt.clubId);
            const spots = evt.spotsRemaining();
            const showImg = evt.imageUrl && !failedImages[evt.id];

            return (
              /* EX2: .club-event-card with CSS shadows, rounded corners, and multiple backgrounds */
              <article key={evt.id} className="club-event-card flex flex-col justify-between">
                <div>
                  {showImg ? (
                    <div className="h-44 w-full overflow-hidden bg-slate-100 border-b border-slate-200/70">
                      <img
                        src={evt.imageUrl}
                        alt={evt.title}
                        referrerPolicy="no-referrer"
                        onError={() => setFailedImages((prev) => ({ ...prev, [evt.id]: true }))}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="h-32 w-full bg-gradient-to-br from-slate-100 to-slate-200 border-b border-slate-200/70 p-5 flex items-end">
                      <span className="text-xs font-mono-tabular text-slate-600">
                        {club?.branchName ?? evt.clubId}
                      </span>
                    </div>
                  )}

                  <div className="p-6">
                    <div className="flex items-center gap-2 text-xs text-slate-500 mb-2">
                      <span className="font-medium text-slate-700">{club?.name ?? evt.clubId}</span>
                      <span aria-hidden="true">·</span>
                      <span>{evt.category}</span>
                    </div>

                    <h2 className="text-xl font-bold text-slate-900 mb-2">{evt.title}</h2>
                    <p className="text-sm text-slate-600 leading-relaxed mb-4">{evt.description}</p>

                    <div className="space-y-1.5 text-xs text-slate-600 pt-3 border-t border-slate-200/70">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="font-mono-tabular">
                          {evt.date} · {evt.time}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{evt.venue}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="tabular-nums">
                          {evt.registeredCount} / {evt.capacity} seats filled ({spots} remaining)
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-6 py-4 bg-white/80 border-t border-slate-200/70 flex items-center justify-between gap-3">
                  <span className="text-xs font-mono-tabular text-slate-500">
                    {evt.isUpcoming() ? 'Registration Open' : 'Completed'}
                  </span>
                  <button
                    type="button"
                    disabled={!evt.hasCapacity() || busyEventId === evt.id}
                    onClick={() => handleRsvp(evt)}
                    className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 border-0 ${
                      evt.hasCapacity()
                        ? 'bg-blue-700 hover:bg-blue-800 text-white cursor-pointer'
                        : 'bg-slate-200 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {busyEventId === evt.id
                      ? 'Confirming...'
                      : evt.hasCapacity()
                        ? 'RSVP Seat'
                        : 'Full'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
