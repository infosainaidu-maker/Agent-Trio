import { Link } from "@tanstack/react-router";
import { CalendarDays, MapPin, Users, Wallet } from "lucide-react";
import { ReadinessRing } from "@/components/common/ReadinessRing";
import { formatMoney } from "@/lib/currency";
import { eventWindow } from "@/lib/eventTime";

const STATUS_TONE = {
  Planning: "bg-amber-50 text-amber-700 border-amber-200",
  Active: "bg-accent/15 text-accent border-accent/30",
  Completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Cancelled: "bg-muted text-muted-foreground border-border",
};

export function EventCard({ event }) {
  return (
    <Link
      to="/events/$eventId"
      params={{ eventId: event.id }}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-border/70 bg-card/80 p-5 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-[0_20px_60px_-30px] hover:shadow-primary/40"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <span
            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] ${
              STATUS_TONE[event.status] || STATUS_TONE.Planning
            }`}
          >
            {event.status || "Planning"}
          </span>
          <h3 className="mt-2 truncate font-heading text-lg font-semibold">{event.name}</h3>
          <p className="truncate text-xs text-muted-foreground">{event.category}</p>
        </div>
        <ReadinessRing score={event.readiness_score || 0} size={64} stroke={6} label="score" />
      </div>

      <div className="mt-4 space-y-1.5 text-xs text-muted-foreground">
        <p className="flex items-center gap-2">
          <CalendarDays className="h-3.5 w-3.5 text-primary" /> {event.event_date || "No date"}
          {event.start_time ? ` · ${eventWindow(event)}` : ""}
        </p>
        <p className="flex items-center gap-2 truncate">
          <MapPin className="h-3.5 w-3.5 text-accent" /> {event.venue || "Venue not set"}
        </p>
        <p className="flex items-center gap-2">
          <Users className="h-3.5 w-3.5 text-primary" /> {event.guest_count || 0} guests
        </p>
        <p className="flex items-center gap-2">
          <Wallet className="h-3.5 w-3.5 text-emerald-400" /> {formatMoney(event.budget, event.currency)}
        </p>
      </div>
    </Link>
  );
}