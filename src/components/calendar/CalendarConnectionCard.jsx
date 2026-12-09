import { CalendarCheck2, CalendarX2, RefreshCw, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";

export function CalendarConnectionCard({ connection, onRefresh }) {
  if (connection.loading) {
    return <div className="h-[132px] animate-pulse rounded-2xl border border-border/60 bg-card/40" />;
  }

  if (!connection.connected) {
    return (
      <section className="relative overflow-hidden rounded-2xl border border-border/70 bg-card/80 p-5">
        <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-primary/15 blur-2xl animate-glow" />
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border/70 bg-secondary/60">
            <CalendarX2 className="h-4 w-4 text-muted-foreground" />
          </span>
          <div className="min-w-0">
            <h3 className="font-heading text-sm font-semibold">Google Calendar isn&apos;t connected yet</h3>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Approve the calendar connection from the setup card in chat, then check again — every timetable block and
              task deadline will start landing in your calendar with reminders attached.
            </p>
            <Button size="sm" variant="outline" className="mt-3 rounded-lg border-border/70" onClick={onRefresh}>
              <RefreshCw className="mr-1.5 h-3.5 w-3.5" /> Check connection
            </Button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="relative overflow-hidden rounded-2xl border border-emerald-500/30 bg-card/80 p-5">
      <div className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-emerald-500/15 blur-2xl animate-glow" />
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10">
            <CalendarCheck2 className="h-4 w-4 text-emerald-600" />
            <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-card" />
          </span>
          <div className="min-w-0">
            <h3 className="font-heading text-sm font-semibold">Connected to Google Calendar</h3>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">{connection.calendar}</p>
            <p className="mt-1 inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <ShieldCheck className="h-3 w-3 text-emerald-600" />
              Time zone {connection.timeZone}
            </p>
          </div>
        </div>
        <Button size="sm" variant="ghost" className="rounded-lg text-xs" onClick={onRefresh}>
          <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${connection.loading ? "animate-spin" : ""}`} /> Refresh
        </Button>
      </div>
      {connection.error && (
        <p className="mt-3 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-[11.5px] text-destructive">
          {connection.error}
        </p>
      )}
      {!connection.error && (
        <p className="mt-3 text-[11.5px] text-muted-foreground">
          Reminders are delivered by Google Calendar as popup and email alerts.
        </p>
      )}
    </section>
  );
}