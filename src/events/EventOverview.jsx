import { useState } from "react";
import { Link, useParams } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  AlertTriangle,
  Bot,
  Boxes,
  CalendarCheck2,
  CalendarClock,
  ClipboardList,
  Images,
  Loader2,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ReadinessRing } from "@/components/common/ReadinessRing";
import { ContactsCard } from "@/components/events/ContactsCard";
import { useEventData } from "@/hooks/useEventData";
import { computeReadiness } from "@/lib/readiness";
import { formatMoney } from "@/lib/currency";
import { runAgentPipeline } from "@/lib/server-fns";

const MODULES = [
  { label: "Agent Workspace", path: "/agents", icon: Bot, hint: "Watch the trio work" },
  { label: "Budget", path: "/budget", icon: Wallet, hint: "Split, track, rescue" },
  { label: "Schedule", path: "/schedule", icon: CalendarClock, hint: "Timetable & timeline" },
  { label: "Tasks", path: "/tasks", icon: ClipboardList, hint: "Checklist & owners" },
  { label: "Resources", path: "/resources", icon: Boxes, hint: "Live logistics" },
  { label: "Calendar", path: "/calendar", icon: CalendarCheck2, hint: "Sync & reminders" },
  { label: "Gallery", path: "/gallery", icon: Images, hint: "Photos & videos" },
  { label: "Guests", path: "/guests", icon: Users, hint: "RSVP & QR check-in" },
  { label: "Risk Radar", path: "/lab", icon: ShieldAlert, hint: "Risks & simulations" },
];

export function EventOverview() {
  const { eventId } = useParams({ from: "/_authed/events/$eventId" });
  const { event, budgetLines, schedule, tasks, issues, runs, team, loading, reload } = useEventData(eventId);
  const run = useServerFn(runAgentPipeline);
  const [running, setRunning] = useState(false);
  const [runError, setRunError] = useState("");

  const startRun = async (trigger) => {
    setRunning(true);
    setRunError("");
    try {
      const result = await run({ data: { eventId, trigger } });
      if (!result?.ok) setRunError(result?.error || "The agent run failed.");
      await reload();
    } catch (err) {
      setRunError(err?.message || "The agent run failed. Your event details are unchanged.");
    } finally {
      setRunning(false);
    }
  };

  if (loading || !event) {
    return <div className="h-64 animate-pulse rounded-2xl border border-border/60 bg-card/40" />;
  }

  const readiness = computeReadiness({ event, budgetLines, schedule, tasks, issues, team });
  const estimated = budgetLines.reduce((sum, l) => sum + (Number(l.estimated) || 0), 0);
  const latestRun = runs[0];
  const openIssues = issues.filter((i) => !i.resolved);
  const nextTasks = tasks.filter((t) => t.status !== "Completed").slice(0, 5);

  return (
    <div className="stagger space-y-5">
      {running && (
        <div className="flex items-center gap-3 rounded-2xl border border-primary/30 bg-primary/10 px-4 py-3">
          <Loader2 className="h-4 w-4 animate-spin text-primary" />
          <div>
            <p className="text-sm font-medium">The trio is working on your plan…</p>
            <p className="text-xs text-muted-foreground">
              Mastermind is structuring the work, Workhorse is building the outputs, Devil&apos;s Advocate will review them.
            </p>
          </div>
        </div>
      )}
      {runError && (
        <div className="rounded-2xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {runError}
        </div>
      )}

      {!event.last_run_id && !running && (
        <section className="rounded-2xl border border-primary/30 bg-primary/5 p-6 text-center">
          <Sparkles className="mx-auto h-5 w-5 text-primary" />
          <p className="mt-2 font-heading text-sm font-semibold">The agents haven&apos;t run on this event yet</p>
          <p className="mx-auto mt-1 max-w-md text-xs text-muted-foreground">
            They will produce the roadmap, schedule, budget split, checklist and a review report — and keep correcting
            until the plan passes or needs your decision.
          </p>
          <Button className="mt-4 rounded-xl" onClick={() => startRun("manual")} disabled={running}>
            Start the agents
          </Button>
        </section>
      )}

      <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <section className="rounded-2xl border border-border/70 bg-card/80 p-5 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-heading text-base font-semibold">Consolidated plan</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Written by Mastermind after {latestRun?.attempts || 0} review round(s).
              </p>
            </div>
            <Button
              size="sm"
              variant="outline"
              className="rounded-lg border-border/70"
              disabled={running}
              onClick={() => startRun("manual")}
            >
              {running ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="mr-1.5 h-3.5 w-3.5" />}
              {event.last_run_id ? "Re-run plan" : "Run agents"}
            </Button>
          </div>
          {event.plan_summary ? (
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{event.plan_summary}</p>
          ) : (
            <p className="mt-3 text-sm text-muted-foreground">
              No consolidated plan yet. Run the agents to generate the schedule, budget and checklist.
            </p>
          )}
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <MiniStat label="Review rounds" value={latestRun?.attempts ?? 0} />
            <MiniStat label="Open issues" value={openIssues.length} tone={openIssues.length ? "text-rose-600" : undefined} />
            <MiniStat label="Timetable blocks" value={schedule.length} />
            <MiniStat label="Tasks" value={tasks.length} />
          </div>
        </section>

        <section className="rounded-2xl border border-border/70 bg-card/80 p-5 shadow-sm">
          <div className="flex items-center gap-4">
            <ReadinessRing score={readiness.score} size={104} stroke={8} />
            <div>
              <h2 className="font-heading text-sm font-semibold">Event readiness</h2>
              <p className="mt-1 text-xs text-muted-foreground">Calculated live from your data — every point has a reason.</p>
            </div>
          </div>
          <div className="mt-4 space-y-2.5">
            {readiness.parts.map((part) => (
              <div key={part.key}>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-muted-foreground">{part.label}</span>
                  <span className="num font-medium">
                    {part.earned}/{part.max}
                  </span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-secondary">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-primary to-accent transition-all duration-700"
                    style={{ width: `${(part.earned / part.max) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <section className="rounded-2xl border border-border/70 bg-card/80 p-5 shadow-sm">
          <h2 className="font-heading text-base font-semibold">Budget snapshot</h2>
          <p className="mt-3 text-2xl font-semibold num">{formatMoney(estimated, event.currency)}</p>
          <p className="text-xs text-muted-foreground">
            estimated of {Number(event.budget || 0).toLocaleString("en-IN")} available
          </p>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-secondary">
            <div
              className={`h-full rounded-full ${estimated > Number(event.budget || 0) ? "bg-destructive" : "bg-emerald-400"}`}
              style={{ width: `${Math.min(100, (estimated / Math.max(1, Number(event.budget) || 1)) * 100)}%` }}
            />
          </div>
          <Link to="/events/$eventId/budget" params={{ eventId }} className="mt-4 inline-block text-xs font-medium text-primary hover:text-accent">
            Open budget →
          </Link>
        </section>

        <section className="rounded-2xl border border-border/70 bg-card/80 p-5 shadow-sm">
          <h2 className="font-heading text-base font-semibold">Next tasks</h2>
          {nextTasks.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">Nothing pending. Run the agents to generate a checklist.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {nextTasks.map((task) => (
                <li key={task.id} className="flex items-start gap-2">
                  <span className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${task.priority === "High" ? "bg-destructive" : "bg-accent"}`} />
                  <div className="min-w-0">
                    <p className="truncate text-[13px]">{task.title}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {task.assignee || "Unassigned"} · due {task.due_date || "—"}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-border/70 bg-card/80 p-5 shadow-sm">
          <h2 className="font-heading text-base font-semibold">Open issues</h2>
          {openIssues.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">
              {event.last_run_id ? "The reviewer found nothing outstanding." : "No review has run yet."}
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {openIssues.slice(0, 4).map((issue) => (
                <li key={issue.id} className="flex items-start gap-2">
                  <AlertTriangle
                    className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                      issue.severity === "High" ? "text-destructive" : issue.severity === "Medium" ? "text-amber-400" : "text-muted-foreground"
                    }`}
                  />
                  <p className="line-clamp-2 text-[12px] text-muted-foreground">{issue.message}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <ContactsCard eventId={eventId} />

      <section>
        <h2 className="mb-3 font-heading text-base font-semibold">Jump back in</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {MODULES.map((module) => (
            <Link
              key={module.path}
              to={`/events/$eventId${module.path}`}
              params={{ eventId }}
              className="card-lift group flex items-center gap-3 rounded-2xl border border-border/70 bg-card/80 p-4 shadow-sm hover:border-primary/40"
            >
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary/20">
                <module.icon className="h-4 w-4" />
              </span>
              <span>
                <span className="block text-sm font-medium">{module.label}</span>
                <span className="block text-[11px] text-muted-foreground">{module.hint}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

    </div>
  );
}

function MiniStat({ label, value, tone }) {
  return (
    <div className="rounded-xl border border-border/60 bg-secondary/30 px-3 py-2">
      <p className="text-[10px] uppercase tracking-[0.1em] text-muted-foreground">{label}</p>
      <p className={`num text-sm font-semibold ${tone || ""}`}>{value}</p>
    </div>
  );
}