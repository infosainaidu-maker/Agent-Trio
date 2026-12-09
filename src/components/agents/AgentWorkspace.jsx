import { useState } from "react";
import { useParams } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { AlertTriangle, CheckCircle2, Loader2, Play, RefreshCw, ShieldCheck, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEventData } from "@/hooks/useEventData";
import { runAgentPipeline } from "@/lib/server-fns";
import { AgentFlow } from "@/components/agents/AgentFlow";
import { AgentCard } from "@/components/agents/AgentCard";
import { ActivityFeed } from "@/components/agents/ActivityFeed";
import { EmptyState } from "@/components/common/EmptyState";
import { base44 } from "@/api/base44Client";
import { toast } from "sonner";

export function AgentWorkspace() {
  const { eventId } = useParams({ from: "/_authed/events/$eventId" });
  const { event, runs, messages, issues, loading, reload } = useEventData(eventId);
  const runPipeline = useServerFn(runAgentPipeline);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");

  if (loading || !event) {
    return <div className="h-72 animate-pulse rounded-2xl border border-border/60 bg-card/40" />;
  }

  const latestRun = runs[0];
  const runMessages = latestRun
    ? messages.filter((m) => m.run_id === latestRun.id).slice().sort((a, b) => String(a.created_date).localeCompare(String(b.created_date)))
    : [];
  const runIssues = latestRun ? issues.filter((i) => i.run_id === latestRun.id) : issues;

  const byAgent = (agent) => runMessages.filter((m) => m.agent === agent);
  const reviewCount = byAgent("Devil's Advocate").length;
  const corrections = byAgent("Workhorse").filter((m) => m.phase === "correction").length;

  const approvePlan = async () => {
    await base44.entities.EventPlan.update(event.id, { approval_status: "Approved" });
    await base44.entities.AppNotification.create({
      title: `Plan approved: ${event.name}`,
      body: "You signed off on the plan produced by the trio.",
      type: "Agent",
      event_id: event.id,
      read: false,
    });
    toast.success("Plan approved and signed off");
    reload();
  };

  const start = async () => {
    setRunning(true);
    setError("");
    try {
      const result = await runPipeline({ data: { eventId, trigger: "manual" } });
      if (!result?.ok) setError(result?.error || "The run failed.");
      await reload();
    } catch (err) {
      setError(err?.message || "The run failed. Your event details are unchanged.");
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 rounded-2xl border border-border/70 bg-card/80 p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-heading text-sm font-semibold">Agent workspace</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {latestRun
              ? `Run started ${new Date(latestRun.started_at || latestRun.created_date).toLocaleString("en-IN", { timeZone: "Asia/Calcutta" })} · ${latestRun.attempts || 0} review round(s)`
              : "No run yet — the trio has not been called on this event."}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {latestRun && (
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.1em] ${
                latestRun.status === "Approved"
                  ? "bg-emerald-50 text-emerald-700"
                  : latestRun.status === "Failed"
                    ? "bg-rose-50 text-rose-700"
                    : latestRun.status === "Running"
                      ? "bg-primary/15 text-primary"
                      : "bg-amber-50 text-amber-700"
              }`}
            >
              {latestRun.status === "Approved" ? <CheckCircle2 className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
              {latestRun.status}
            </span>
          )}
          {latestRun?.status === "Approved" && event.approval_status !== "Approved" && (
            <Button
              size="sm"
              variant="outline"
              className="rounded-lg border-emerald-300 text-emerald-700 hover:text-emerald-800"
              onClick={approvePlan}
            >
              <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" /> Approve plan
            </Button>
          )}
          <Button size="sm" className="rounded-lg" onClick={start} disabled={running}>
            {running ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : latestRun ? <RefreshCw className="mr-1.5 h-3.5 w-3.5" /> : <Play className="mr-1.5 h-3.5 w-3.5" />}
            {running ? "Agents working…" : latestRun ? "Run again" : "Run the agents"}
          </Button>
        </div>
      </div>

      {error && <div className="rounded-2xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</div>}

      {!latestRun ? (
        <EmptyState
          icon={ShieldCheck}
          title="Nothing has been run yet"
          description="Mastermind will structure the event, Workhorse will build the schedule, budget and checklist, and Devil's Advocate will review it. Every message they produce is recorded here — nothing is simulated."
          action={
            <Button className="rounded-xl" onClick={start} disabled={running}>
              Start the first run
            </Button>
          }
        />
      ) : (
        <>
          <AgentFlow rejected={!latestRun.approval || latestRun.approval === "Rejected"} />

          <div className="grid gap-3 sm:grid-cols-3">
            <AgentCard
              name="Mastermind"
              status={byAgent("Mastermind").length ? "Completed" : running ? "Working" : "Waiting"}
              stats={[
                { label: "Assigned work", value: `${byAgent("Mastermind").length} outputs` },
                { label: "Roadmap phases", value: parsePhases(byAgent("Mastermind")[0]) },
                { label: "Final consolidation", value: byAgent("Mastermind").some((m) => m.phase === "consolidation") ? "Done" : "Pending" },
              ]}
            />
            <AgentCard
              name="Workhorse"
              status={byAgent("Workhorse").length ? "Completed" : running ? "Working" : "Waiting"}
              stats={[
                { label: "Plan versions", value: byAgent("Workhorse").length },
                { label: "Correction rounds", value: corrections },
                { label: "Outputs built", value: "Schedule · Budget · Tasks" },
              ]}
            />
            <AgentCard
              name="Devil's Advocate"
              status={byAgent("Devil's Advocate").length ? "Completed" : running ? "Working" : "Waiting"}
              stats={[
                { label: "Reviews run", value: reviewCount },
                { label: "Issues raised", value: runIssues.length },
                { label: "High severity", value: runIssues.filter((i) => i.severity === "High").length },
              ]}
              approval={latestRun.approval}
            />
          </div>

          <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
            <section className="rounded-2xl border border-border/70 bg-card/80 p-5 shadow-sm">
              <h2 className="mb-3 font-heading text-base font-semibold">Decision trail</h2>
              <ActivityFeed messages={runMessages} />
            </section>

            <section className="rounded-2xl border border-border/70 bg-card/80 p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-base font-semibold">Validation results</h2>
                <span className="text-[11px] text-muted-foreground">{runIssues.length} issue(s)</span>
              </div>
              {runIssues.length === 0 ? (
                <div className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <p className="text-[12px] text-emerald-800">
                    The review passed with no open issues. The plan is ready for your approval.
                  </p>
                </div>
              ) : (
                <ul className="mt-3 space-y-2.5">
                  {runIssues.map((issue) => (
                    <li key={issue.id} className="rounded-xl border border-border/60 bg-secondary/30 p-3">
                      <div className="flex items-center gap-2">
                        <XCircle
                          className={`h-3.5 w-3.5 shrink-0 ${
                            issue.severity === "High" ? "text-destructive" : issue.severity === "Medium" ? "text-amber-400" : "text-muted-foreground"
                          }`}
                        />
                        <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                          {issue.severity} · {issue.category}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[12px]">{issue.message}</p>
                      {issue.fix && <p className="mt-1 text-[11px] text-muted-foreground">Fix: {issue.fix}</p>}
                    </li>
                  ))}
                </ul>
              )}
              {latestRun.summary && (
                <div className="mt-4 rounded-xl border border-primary/25 bg-primary/5 p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-primary">Mastermind&apos;s summary</p>
                  <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">{latestRun.summary}</p>
                </div>
              )}
            </section>
          </div>

          {runs.length > 1 && (
            <section className="rounded-2xl border border-border/70 bg-card/80 p-5 shadow-sm">
              <h2 className="mb-3 font-heading text-base font-semibold">Run history</h2>
              <ul className="divide-y divide-border/50">
                {runs.map((run) => (
                  <li key={run.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2 text-[12px]">
                    <span className="font-medium">{new Date(run.started_at || run.created_date).toLocaleString("en-IN", { timeZone: "Asia/Calcutta" })}</span>
                    <span className="text-muted-foreground">{run.attempts || 0} review round(s)</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                        run.status === "Approved" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {run.status}
                    </span>
                    {run.readiness_score != null && <span className="num text-muted-foreground">readiness {run.readiness_score}</span>}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}

function parsePhases(message) {
  if (!message?.payload_json) return "—";
  try {
    const payload = JSON.parse(message.payload_json);
    return payload.phases?.length ?? "—";
  } catch {
    return "—";
  }
}