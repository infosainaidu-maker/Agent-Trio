import { CalendarCheck2, CalendarClock, ListChecks } from "lucide-react";

const iconFor = (kind) => (kind === "event" ? CalendarCheck2 : kind === "block" ? CalendarClock : ListChecks);

export function SyncStatusList({ event, schedule = [], tasks = [] }) {
  const rows = [
    {
      key: `event-${event.id}`,
      kind: "event",
      title: event.name,
      subtitle: `Main event · ${event.event_date || "no date"} ${event.start_time || ""}`,
      synced: Boolean(event.calendar_event_id),
    },
    ...schedule.map((item) => ({
      key: item.id,
      kind: "block",
      title: item.title,
      subtitle: `Timetable · ${item.start_time}–${item.end_time}`,
      synced: Boolean(item.calendar_event_id),
    })),
    ...tasks.map((task) => ({
      key: task.id,
      kind: "task",
      title: task.title,
      subtitle:
        task.status === "Completed"
          ? "Task · completed, not synced"
          : `Task · due ${task.due_date || "no date"}`,
      synced: Boolean(task.calendar_event_id),
    })),
  ];

  const done = rows.filter((row) => row.synced).length;
  const percent = rows.length ? Math.round((done / rows.length) * 100) : 0;

  return (
    <section className="rounded-2xl border border-border/70 bg-card/80 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-heading text-sm font-semibold">What is in your calendar</h3>
        <span className="num text-[11px] text-muted-foreground">
          {done}/{rows.length} synced
        </span>
      </div>

      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-secondary">
        <div
          className="h-full rounded-full bg-gradient-to-r from-primary to-accent transition-[width] duration-700 ease-out"
          style={{ width: `${percent}%` }}
        />
      </div>

      <ul className="mt-3 max-h-[340px] space-y-1.5 overflow-y-auto pr-1">
        {rows.map((row) => {
          const Icon = iconFor(row.kind);
          return (
            <li
              key={row.key}
              className="flex items-center gap-2.5 rounded-xl border border-border/50 bg-background/40 px-3 py-2"
            >
              <Icon className={`h-3.5 w-3.5 shrink-0 ${row.synced ? "text-emerald-600" : "text-muted-foreground"}`} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[12.5px] font-medium">{row.title}</p>
                <p className="truncate text-[10.5px] text-muted-foreground">{row.subtitle}</p>
              </div>
              <span
                className={`shrink-0 rounded-full border px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-[0.08em] ${
                  row.synced
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700"
                    : "border-border/70 bg-secondary/50 text-muted-foreground"
                }`}
              >
                {row.synced ? "Synced" : "Pending"}
              </span>
            </li>
          );
        })}
        {rows.length === 0 && (
          <li className="rounded-xl border border-dashed border-border/70 px-3 py-6 text-center text-xs text-muted-foreground">
            Nothing to sync yet — run the agents to generate the timetable and tasks.
          </li>
        )}
      </ul>
    </section>
  );
}