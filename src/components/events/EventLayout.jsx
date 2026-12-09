import { Link, Outlet, useParams, useRouterState } from "@tanstack/react-router";
import { ArrowLeft, CalendarDays, MapPin, Users, Wallet } from "lucide-react";
import { EventDataProvider, useEventDataLoader } from "@/hooks/useEventData";
import { ReadinessRing } from "@/components/common/ReadinessRing";
import { EditEventDialog } from "@/components/events/EditEventDialog";
import { formatMoney } from "@/lib/currency";
import { eventWindow } from "@/lib/eventTime";

const TABS = [
  { label: "Overview", path: "" },
  { label: "Agent Workspace", path: "/agents" },
  { label: "Budget", path: "/budget" },
  { label: "Schedule", path: "/schedule" },
  { label: "Tasks", path: "/tasks" },
  { label: "Resources", path: "/resources" },
  { label: "Calendar", path: "/calendar" },
  { label: "Gallery", path: "/gallery" },
  { label: "Guests", path: "/guests" },
  { label: "Team", path: "/team" },
  { label: "Innovation Lab", path: "/lab" },
  { label: "Creative Studio", path: "/studio" },
  { label: "Reports", path: "/reports" },
];

export function EventLayout() {
  const { eventId } = useParams({ from: "/_authed/events/$eventId" });
  const data = useEventDataLoader(eventId);
  const { event, loading, reload } = data;
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const base = `/events/${eventId}`;

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-52 animate-pulse rounded-lg bg-secondary/60" />
        <div className="h-32 animate-pulse rounded-2xl border border-border/60 bg-card/40" />
        <div className="h-10 animate-pulse rounded-xl bg-secondary/40" />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="rounded-2xl border border-border/70 bg-card/60 p-10 text-center">
        <p className="font-heading text-lg font-semibold">This event could not be loaded</p>
        <p className="mt-1 text-sm text-muted-foreground">It may have been deleted, or it isn&apos;t yours.</p>
        <Link to="/events" className="mt-4 inline-block text-sm font-medium text-primary">
          Back to events
        </Link>
      </div>
    );
  }

  const active = (path) => (path === "" ? pathname === base || pathname === `${base}/` : pathname === `${base}${path}`);

  return (
    <div>
      <Link to="/events" className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-3.5 w-3.5" /> All events
      </Link>

      <div className="relative overflow-hidden rounded-3xl border border-border/70 bg-card/80 p-5 shadow-sm sm:p-6">
        <div className="pointer-events-none absolute inset-0 aurora opacity-60" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-primary">
                {event.category}
              </span>
              <span className="rounded-full border border-border/70 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                {event.status}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] ${
                  event.approval_status === "Approved"
                    ? "bg-emerald-50 text-emerald-700"
                    : event.approval_status === "Needs Work"
                      ? "bg-rose-50 text-rose-700"
                      : "bg-amber-50 text-amber-700"
                }`}
              >
                {event.approval_status || "Draft"}
              </span>
            </div>
            <h1 className="mt-2 font-heading text-2xl font-semibold sm:text-3xl">{event.name}</h1>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <CalendarDays className="h-3.5 w-3.5 text-primary" /> {event.event_date} · {eventWindow(event)}
              </span>
              <span className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-accent" /> {event.venue || "Venue not set"}
              </span>
              <span className="flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-primary" /> {event.guest_count} guests
              </span>
              <span className="flex items-center gap-1.5">
                <Wallet className="h-3.5 w-3.5 text-emerald-600" /> {formatMoney(event.budget, event.currency)}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {event.poster_url && (
              <Link
                to={`${base}/studio`}
                title="Open the saved poster in Creative Studio"
                className="group hidden overflow-hidden rounded-xl border border-border/70 shadow-sm transition-transform duration-300 hover:-translate-y-0.5 sm:block"
              >
                <img
                  src={event.poster_url}
                  alt={`${event.name} poster`}
                  className="h-24 w-[68px] object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </Link>
            )}
            <EditEventDialog event={event} onSaved={reload} />
            <ReadinessRing score={event.readiness_score || 0} size={96} stroke={8} />
          </div>
        </div>
      </div>

      <div className="no-scrollbar mt-4 flex gap-1 overflow-x-auto border-b border-border/60 pb-1">
        {TABS.map((tab) => (
          <Link
            key={tab.label}
            to={`${base}${tab.path}`}
            className={`whitespace-nowrap rounded-t-lg px-3.5 py-2 text-[13px] font-medium transition-colors ${
              active(tab.path)
                ? "border-b-2 border-primary bg-card/70 text-foreground"
                : "border-b-2 border-transparent text-muted-foreground hover:bg-card/40 hover:text-foreground"
            }`}
          >
            {tab.label}
          </Link>
        ))}
      </div>

      <div key={pathname} className="animate-fade-up pt-6">
        <EventDataProvider value={data}>
          <Outlet />
        </EventDataProvider>
      </div>
    </div>
  );
}