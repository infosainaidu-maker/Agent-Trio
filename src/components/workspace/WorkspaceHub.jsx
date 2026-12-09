import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Bot, CheckCircle2, Clock, ShieldAlert } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { EmptyState } from "@/components/common/EmptyState";
import { Button } from "@/components/ui/button";
import { base44 } from "@/api/base44Client";

const items = (page) => (Array.isArray(page) ? page : (page?.items ?? []));

export function WorkspaceHub() {
  const [state, setState] = useState({ loading: true, events: [], runs: [], messages: [] });

  useEffect(() => {
    Promise.all([
      base44.entities.EventPlan.list({ sort: "-created_date", limit: 50 }),
      base44.entities.AgentRun.list({ sort: "-created_date", limit: 60 }),
      base44.entities.AgentMessage.list({ sort: "-created_date", limit: 12 }),
    ])
      .then(([events, runs, messages]) => setState({ loading: false, events: items(events), runs: items(runs), messages: items(messages) }))
      .catch(() => setState({ loading: false, events: [], runs: [], messages: [] }));
  }, []);

  const { events, runs, messages } = state;
  const latestRunFor = (eventId) => runs.find((r) => r.event_id === eventId);
  const approved = runs.filter((r) => r.status === "Approved").length;
  const needsReview = runs.filter((r) => r.status === "Needs Review").length;
  const eventName = (id) => events.find((e) => e.id === id)?.name || "Event";

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Agent workspace"
        title="How the trio is working across your events"
        description="Every run, review and correction is recorded. Nothing here is simulated activity."
        actions={
          <Button asChild className="rounded-xl">
            <Link to="/events/new">
              Plan a new event <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Runs recorded", value: runs.length, icon: Bot, tone: "text-primary" },
          { label: "Approved plans", value: approved, icon: CheckCircle2, tone: "text-emerald-600" },
          { label: "Needs review", value: needsReview, icon: ShieldAlert, tone: "text-rose-600" },
          { label: "Agent messages", value: messages.length, icon: Clock, tone: "text-accent" },
        ].map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-border/70 bg-card/60 p-4">
            <stat.icon className={`h-4 w-4 ${stat.tone}`} />
            <p className="num mt-2 font-heading text-xl font-semibold">{stat.value}</p>
            <p className="text-[11px] text-muted-foreground">{stat.label}</p>
          </div>
        ))}
      </div>

      {events.length === 0 ? (
        <EmptyState
          icon={Bot}
          title="No events to review yet"
          description="Create an event and the agents will start producing the plan — their decisions appear here."
          action={
            <Button asChild className="rounded-xl">
              <Link to="/events/new">Create an event</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
          <section className="rounded-2xl border border-border/70 bg-card/80 p-5 shadow-sm">
            <h2 className="mb-3 font-heading text-base font-semibold">Events</h2>
            <ul className="divide-y divide-border/50">
              {events.map((event) => {
                const run = latestRunFor(event.id);
                return (
                  <li key={event.id} className="flex flex-wrap items-center gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-medium">{event.name}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {run
                          ? `${run.attempts || 0} review round(s) · readiness ${run.readiness_score ?? "—"}`
                          : "No agent run yet"}
                      </p>
                    </div>
                    {run && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                          run.status === "Approved"
                            ? "bg-emerald-50 text-emerald-700"
                            : run.status === "Failed"
                              ? "bg-rose-50 text-rose-700"
                              : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {run.status}
                      </span>
                    )}
                    <Link
                      to="/events/$eventId/agents"
                      params={{ eventId: event.id }}
                      className="text-[11px] font-medium text-primary hover:text-accent"
                    >
                      Open workspace →
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="rounded-2xl border border-border/70 bg-card/80 p-5 shadow-sm">
            <h2 className="mb-3 font-heading text-base font-semibold">Latest agent messages</h2>
            {messages.length === 0 ? (
              <p className="text-sm text-muted-foreground">No messages recorded yet.</p>
            ) : (
              <ul className="space-y-2.5">
                {messages.map((message) => (
                  <li key={message.id}>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-primary">{message.agent}</p>
                    <p className="text-[12px] font-medium">{message.title}</p>
                    <p className="line-clamp-1 text-[11px] text-muted-foreground">{eventName(message.event_id)}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </div>
  );
}