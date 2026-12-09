import { forwardRef } from "react";
import { parseISO, format } from "date-fns";
import { eventWindow } from "@/lib/eventTime";
import { getTheme } from "@/lib/posterStyles";

const prettyDate = (iso) => {
  if (!iso) return "";
  try {
    return format(parseISO(iso), "EEEE, d MMMM yyyy");
  } catch {
    return String(iso);
  }
};

export const EventPoster = forwardRef(function EventPoster({ event, styleId }, ref) {
  const artwork = styleId === "artwork" && event?.poster_url;
  const theme = getTheme(artwork ? "artwork" : styleId);

  return (
    <div
      ref={ref}
      className="relative flex aspect-[210/297] w-full max-w-[420px] flex-col overflow-hidden rounded-[18px]"
      style={{ background: theme.background, color: theme.ink }}
    >
      {artwork && (
        <>
          <img src={event.poster_url} alt="" className="absolute inset-0 h-full w-full object-cover" />
          <div
            className="absolute inset-0"
            style={{ background: "linear-gradient(180deg, rgba(6,6,16,0.35) 0%, rgba(6,6,16,0.88) 72%)" }}
          />
        </>
      )}

      <div className="relative flex h-full flex-col justify-between p-7">
        <div className="flex items-center justify-between gap-3">
          <span
            className="rounded-full border px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.28em]"
            style={{ borderColor: theme.chip, color: theme.accent }}
          >
            {event.category || "Event"}
          </span>
          <span className="text-[9px] font-semibold uppercase tracking-[0.28em]" style={{ color: theme.muted }}>
            {event.setting || event.status || ""}
          </span>
        </div>

        <div className="min-h-0">
          <h3 className="font-heading text-[34px] font-semibold leading-[1.03] tracking-tight">{event.name}</h3>
          <div className="mt-5 h-[2px] w-14" style={{ background: theme.accent }} />
          <p className="mt-5 text-[13px] font-medium tracking-[0.02em]">{prettyDate(event.event_date)}</p>
          <p className="mt-1 text-[12px]" style={{ color: theme.muted }}>
            {eventWindow(event)}
          </p>
          <p className="mt-4 text-[13px] font-medium">{event.venue || "Venue to be announced"}</p>
          {event.location && (
            <p className="mt-0.5 text-[11px]" style={{ color: theme.muted }}>
              {event.location}
            </p>
          )}
          {event.description && (
            <p className="mt-4 line-clamp-3 text-[11px] leading-relaxed" style={{ color: theme.muted }}>
              {event.description}
            </p>
          )}
        </div>

        <div className="flex items-end justify-between gap-3 border-t pt-4" style={{ borderColor: theme.chip }}>
          <div>
            <p className="text-[9px] font-semibold uppercase tracking-[0.26em]" style={{ color: theme.muted }}>
              Guests
            </p>
            <p className="mt-1 font-heading text-[15px] font-semibold">{event.guest_count || "—"}</p>
          </div>
          <p className="text-[9px] font-semibold uppercase tracking-[0.26em]" style={{ color: theme.muted }}>
            Agent Trio
          </p>
        </div>
      </div>
    </div>
  );
});