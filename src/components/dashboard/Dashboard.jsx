import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { CalendarPlus, Sparkles, ArrowRight, ListChecks, Bot, ShieldAlert, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { HeroBanner } from "@/components/dashboard/HeroBanner";
import { CalendarConnectPrompt } from "@/components/calendar/CalendarConnectPrompt";
import { StatTile } from "@/components/common/StatTile";
import { ReadinessRing } from "@/components/common/ReadinessRing";
import { EventCard } from "@/components/events/EventCard";
import { EmptyState } from "@/components/common/EmptyState";
import { useAuth } from "@/lib/AuthContext";
import { base44 } from "@/api/base44Client";

const items = (page) => (Array.isArray(page) ? page : (page?.items ?? []));

export function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState({ loading: true, events: [], tasks: [], activity: [], alerts: [] });

  useEffect(() => {
    let alive = true;
    Promise.all([
      base44.entities.EventPlan.list({ sort: "-created_date", limit: 50 }),
      base44.entities.TaskItem.list({ sort: "due_date", limit: 300 }),
      base44.entities.AgentMessage.list({ sort: "-created_date", limit: 6 }),
      base44.entities.AppNotification.list({ sort: "-created_date", limit: 4 }),
    ])
      .then(([events, tasks, activity, alerts]) => {
        if (!alive) return;
        setData({ loading: false, events: items(events), tasks: items(tasks), activity: items(activity), alerts: items(alerts) });
      })
      .catch(() => alive && setData({ loading: false, events: [], tasks: [], activity: [], alerts: [] }));
    return () => {
      alive = false;
    };
  }, []);

  const { events, tasks, activity, alerts } = data;
  const today = new Date(new Date().toDateString());
  const upcoming = events.filter((e) => e.event_date && new Date(e.event_date) >= today && e.status !== "Cancelled");
  const active = events.filter((e) => e.status === "Active");
  const completed = events.filter((e) => e.status === "Completed");
  const totalBudget = events.reduce((sum, e) => sum + (Number(e.budget) || 0), 0);
  const pending = tasks.filter((t) => t.status !== "Completed");
  const done = tasks.filter((t) => t.status === "Completed");
  const focus = upcoming[0] || events[0];
  const avgReadiness = events.length
    ? Math.round(events.reduce((sum, e) => sum + (Number(e.readiness_score) || 0), 0) / events.length)
    : 0;
  const firstName = (user?.full_name || "").split(" ")[0];

  return (
    <div className="space-y-7">
      <HeroBanner firstName={firstName} events={events} />
      <CalendarConnectPrompt />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-8">
        <StatTile label="Total events" value={events.length} icon={CalendarPlus} />
        <StatTile label="Upcoming" value={upcoming.length} icon={CalendarPlus} tone="accent" />
        <StatTile label="Active" value={active.length} icon={Bot} tone="emerald" />
        <StatTile label="Completed" value={completed.length} icon={ListChecks} tone="emerald" />
        <StatTile
          label="Est. budget"
          value={`${totalBudget >= 100000 ? `${(totalBudget / 100000).toFixed(1)}L` : totalBudget.toLocaleString("en-IN")}`}
          icon={Wallet}
          tone="amber"
        />
        <StatTile label="Pending tasks" value={pending.length} icon={ListChecks} tone="amber" />
        <StatTile label="Completed tasks" value={done.length} icon={ListChecks} tone="emerald" />
        <StatTile label="Avg readiness" value={avgReadiness} icon={ShieldAlert} tone="rose" />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.65fr_1fr]">
        <section className="rounded-2xl border border-border/70 bg-card/80 p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-heading text-base font-semibold">Upcoming events</h2>
            <Link to="/events" className="text-xs font-medium text-primary hover:text-accent">
              View all <ArrowRight className="ml-1 inline h-3 w-3" />
            </Link>
          </div>
          {events.length === 0 ? (
            <EmptyState
              icon={Sparkles}
              title="No events yet"
              description="Create your first event and the three agents will build the plan, challenge it and hand you something you can run."
              action={
                <Button asChild className="rounded-xl">
                  <Link to="/events/new">Plan your first event</Link>
                </Button>
              }
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {(upcoming.length ? upcoming : events).slice(0, 4).map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          )}
        </section>

        <div className="space-y-4">
          {focus && (
            <section className="rounded-2xl border border-border/70 bg-card/80 p-5 shadow-sm">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Readiness focus</p>
              <div className="mt-4 flex items-center gap-4">
                <ReadinessRing score={focus.readiness_score || 0} size={104} stroke={8} />
                <div className="min-w-0">
                  <p className="truncate font-heading text-sm font-semibold">{focus.name}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{focus.approval_status || "Draft"}</p>
                  <Link
                    to="/events/$eventId"
                    params={{ eventId: focus.id }}
                    className="mt-2 inline-block text-xs font-medium text-primary hover:text-accent"
                  >
                    Open plan →
                  </Link>
                </div>
              </div>
            </section>
          )}

          <section className="rounded-2xl border border-border/70 bg-card/80 p-5 shadow-sm">
            <h2 className="mb-3 font-heading text-base font-semibold">Important alerts</h2>
            {alerts.length === 0 ? (
              <p className="text-sm text-muted-foreground">No alerts. Agent reviews and budget warnings land here.</p>
            ) : (
              <ul className="space-y-2.5">
                {alerts.map((alert) => (
                  <li key={alert.id} className="flex gap-2.5">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-medium">{alert.title}</p>
                      <p className="line-clamp-2 text-[11px] text-muted-foreground">{alert.body}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      <section className="rounded-2xl border border-border/70 bg-card/80 p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-heading text-base font-semibold">Recent agent activity</h2>
          <Link to="/workspace" className="text-xs font-medium text-primary hover:text-accent">
            Agent workspace <ArrowRight className="ml-1 inline h-3 w-3" />
          </Link>
        </div>
        {activity.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No agent runs yet. Every decision the trio makes is recorded here — nothing simulated.
          </p>
        ) : (
          <ul className="divide-y divide-border/50">
            {activity.map((message) => (
              <li key={message.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 py-2.5">
                <span className="rounded-md bg-secondary/70 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-foreground/80">
                  {message.agent}
                </span>
                <span className="text-[13px] font-medium">{message.title}</span>
                <span className="text-[11px] text-muted-foreground">{message.phase}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}