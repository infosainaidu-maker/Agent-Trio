import { useCallback, useEffect, useState } from "react";
import { useParams } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { CalendarPlus, Loader2, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useEventData } from "@/hooks/useEventData";
import { clearCalendarSync, getCalendarConnection, syncEventToCalendar } from "@/lib/server-fns";
import { isAutoSyncEnabled, setAutoSyncEnabled } from "@/lib/calendarSync";
import { CalendarConnectionCard } from "@/components/calendar/CalendarConnectionCard";
import { ReminderPicker } from "@/components/calendar/ReminderPicker";
import { SyncStatusList } from "@/components/calendar/SyncStatusList";
import { EventCountdown } from "@/components/common/EventCountdown";

export function CalendarSyncPage() {
  const { eventId } = useParams({ from: "/_authed/events/$eventId" });
  const { event, schedule, tasks, loading, reload } = useEventData(eventId);
  const [connection, setConnection] = useState({ loading: true, connected: false });
  const [reminder, setReminder] = useState(60);
  const [autoSync, setAutoSync] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const checkConnection = useCallback(async () => {
    setConnection((prev) => ({ ...prev, loading: true }));
    try {
      const res = await getCalendarConnection();
      setConnection({ loading: false, ...res });
    } catch (err) {
      setConnection({ loading: false, connected: false, error: err?.message || "Could not reach Google Calendar" });
    }
  }, []);

  useEffect(() => {
    checkConnection();
  }, [checkConnection]);

  useEffect(() => {
    setAutoSync(isAutoSyncEnabled());
  }, []);

  useEffect(() => {
    if (event?.calendar_reminder_minutes != null) setReminder(Number(event.calendar_reminder_minutes));
  }, [event?.calendar_reminder_minutes]);

  if (loading || !event) {
    return <div className="h-72 animate-pulse rounded-2xl border border-border/60 bg-card/40" />;
  }

  const handleSync = async () => {
    setSyncing(true);
    setError("");
    setResult(null);
    try {
      const res = await syncEventToCalendar({ data: { eventId, reminderMinutes: reminder } });
      if (!res?.connected) {
        setConnection((prev) => ({ ...prev, connected: false }));
        setError("Google Calendar is not connected yet. Approve the connection, then sync again.");
      } else {
        setResult(res);
        await reload();
        toast.success(
          res.failed?.length
            ? `${res.synced} item(s) synced · ${res.failed.length} could not be added`
            : `${res.synced} item(s) synced to Google Calendar`,
        );
      }
    } catch (err) {
      setError(err?.message || "The sync failed. Your plan is unchanged.");
      toast.error(err?.message || "The sync failed");
    } finally {
      setSyncing(false);
    }
  };

  const handleClear = async () => {
    setClearing(true);
    try {
      const res = await clearCalendarSync({ data: { eventId } });
      setConfirmOpen(false);
      setResult(null);
      await reload();
      toast.success(`${res?.removed || 0} calendar entr${res?.removed === 1 ? "y" : "ies"} removed`);
    } catch (err) {
      toast.error(err?.message || "Could not remove the calendar entries");
    } finally {
      setClearing(false);
    }
  };

  const toggleAutoSync = (value) => {
    setAutoSync(value);
    setAutoSyncEnabled(value);
    toast.success(value ? "Auto-sync is on — changes follow to your calendar" : "Auto-sync is off");
  };

  const lastSync = event.calendar_synced_at
    ? new Date(event.calendar_synced_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })
    : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-heading text-lg font-semibold">Google Calendar sync</h2>
          <p className="text-xs text-muted-foreground">
            The event, every timetable block and every task deadline — mirrored into your calendar with reminders.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            className="rounded-lg border-border/70"
            onClick={() => setConfirmOpen(true)}
            disabled={clearing || !event.calendar_event_id}
          >
            <Trash2 className="mr-1.5 h-3.5 w-3.5" /> Remove
          </Button>
          <Button size="sm" className="rounded-lg" onClick={handleSync} disabled={syncing}>
            {syncing ? (
              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
            ) : (
              <CalendarPlus className="mr-1.5 h-3.5 w-3.5" />
            )}
            {syncing ? "Syncing…" : "Sync now"}
          </Button>
        </div>
      </div>

      {error && (
        <p className="rounded-xl border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-[12px] text-destructive">
          {error}
        </p>
      )}

      {result && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-[12px] text-emerald-800"
        >
          <p className="font-medium">
            {result.synced} of {result.total} items are in Google Calendar · reminders {formatReminder(result.reminder)} before.
          </p>
          {result.failed?.length > 0 && (
            <p className="mt-1 text-[11px] text-emerald-900/80">
              {result.failed.length} item(s) could not be added: {result.failed[0].label} — {result.failed[0].message}
            </p>
          )}
        </motion.div>
      )}

      <div className="grid gap-4 xl:grid-cols-[1.45fr_1fr]">
        <div className="space-y-4">
          <CalendarConnectionCard connection={connection} onRefresh={checkConnection} />

          <section className="rounded-2xl border border-border/70 bg-card/80 p-5">
            <ReminderPicker value={reminder} onChange={setReminder} disabled={syncing} />
            <div className="mt-4 flex items-start justify-between gap-4 rounded-xl border border-border/60 bg-secondary/30 p-3">
              <div>
                <p className="text-[12.5px] font-medium">Auto-sync on every change</p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
                  Saving a timetable block or a task pushes the change to Google Calendar immediately.
                </p>
              </div>
              <Switch checked={autoSync} onCheckedChange={toggleAutoSync} />
            </div>
            <p className="mt-3 text-[11px] text-muted-foreground">
              {lastSync ? `Last synced ${lastSync}` : "Never synced yet."}
              {event.calendar_sync_error ? ` · Last error: ${event.calendar_sync_error}` : ""}
            </p>
          </section>

          <SyncStatusList event={event} schedule={schedule} tasks={tasks} />
        </div>

        <div className="space-y-4">
          <section className="relative overflow-hidden rounded-2xl border border-border/70 bg-card/80 p-5">
            <div className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-accent/20 blur-2xl animate-glow" />
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Countdown</p>
            <div className="mt-3">
              <EventCountdown date={event.event_date} time={event.start_time} />
            </div>
          </section>

          <section className="rounded-2xl border border-border/70 bg-card/80 p-5">
            <h3 className="flex items-center gap-1.5 font-heading text-sm font-semibold">
              <Sparkles className="h-3.5 w-3.5 text-primary" /> How the sync behaves
            </h3>
            <ul className="mt-3 space-y-2.5 text-[11.5px] leading-relaxed text-muted-foreground">
              <li className="flex gap-2">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-primary" />
                The event becomes one calendar entry with the venue and the consolidated plan in the notes.
              </li>
              <li className="flex gap-2">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-accent" />
                Every timetable block is its own entry, so transitions and teardown get their own alerts.
              </li>
              <li className="flex gap-2">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-primary" />
                Each open task becomes an all-day reminder on its due date.
              </li>
              <li className="flex gap-2">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-accent" />
                Syncing again updates the same entries — nothing is duplicated.
              </li>
            </ul>
          </section>
        </div>
      </div>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="max-w-sm border-border/70 bg-popover/95 backdrop-blur-xl">
          <DialogHeader>
            <DialogTitle className="font-heading text-base">Remove from Google Calendar?</DialogTitle>
            <DialogDescription className="text-xs">
              Every entry this event created in your calendar will be deleted. Your plan stays exactly as it is.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" className="rounded-lg" onClick={() => setConfirmOpen(false)}>
              Keep them
            </Button>
            <Button variant="destructive" className="rounded-lg" onClick={handleClear} disabled={clearing}>
              {clearing ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Trash2 className="mr-1.5 h-3.5 w-3.5" />}
              Remove
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function formatReminder(minutes) {
  if (minutes == null) return "1 hour";
  if (minutes === 0) return "at the start";
  if (minutes < 60) return `${minutes} minutes`;
  if (minutes < 1440) return `${Math.round(minutes / 60)} hour${minutes === 60 ? "" : "s"}`;
  return `${Math.round(minutes / 1440)} day${minutes === 1440 ? "" : "s"}`;
}