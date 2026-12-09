import { useParams } from "@tanstack/react-router";
import { useEventData } from "@/hooks/useEventData";
import { computeReadiness, deriveRisks } from "@/lib/readiness";
import { ReadinessRing } from "@/components/common/ReadinessRing";
import { RiskRadar } from "@/components/lab/RiskRadar";
import { AdvisoryPanel } from "@/components/lab/AdvisoryPanel";
import { VenueComparison } from "@/components/lab/VenueComparison";

export function LabPage() {
  const { eventId } = useParams({ from: "/_authed/events/$eventId" });
  const { event, budgetLines, schedule, tasks, guests, team, issues, venues, loading, reload } = useEventData(eventId);

  if (loading || !event) return <div className="h-72 animate-pulse rounded-2xl border border-border/60 bg-card/40" />;

  const readiness = computeReadiness({ event, budgetLines, schedule, tasks, issues, team });
  const risks = deriveRisks({ event, budgetLines, schedule, tasks, issues, guests });

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-heading text-lg font-semibold">Innovation Lab</h2>
        <p className="text-xs text-muted-foreground">
          Test changes, break the plan on purpose and see exactly where it stands — every result comes from your real data.
        </p>
      </div>

      <section className="grid gap-4 lg:grid-cols-[auto_1fr]">
        <div className="flex flex-col items-center justify-center rounded-2xl border border-border/70 bg-card/60 p-5">
          <ReadinessRing score={readiness.score} size={132} />
          <p className="mt-2 text-[11px] text-muted-foreground">Event readiness score</p>
        </div>
        <div className="rounded-2xl border border-border/70 bg-card/60 p-5">
          <h3 className="font-heading text-sm font-semibold">Why this score</h3>
          <ul className="mt-3 space-y-2.5">
            {readiness.parts.map((part) => (
              <li key={part.key}>
                <div className="flex items-baseline justify-between gap-2 text-[11.5px]">
                  <span className="font-medium">{part.label}</span>
                  <span className="num text-muted-foreground">
                    {part.earned}/{part.max}
                  </span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-secondary">
                  <div className="h-full rounded-full bg-gradient-to-r from-primary to-accent" style={{ width: `${(part.earned / part.max) * 100}%` }} />
                </div>
                <p className="mt-1 text-[11px] text-muted-foreground">{part.reason}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <RiskRadar risks={risks} />

      <div className="grid gap-4 xl:grid-cols-2">
        <AdvisoryPanel
          eventId={eventId}
          mode="whatif"
          title="What-if simulator"
          description="Change one thing and see how the plan has to adapt."
          placeholder="e.g. Guest count rises from 200 to 350"
          presets={[
            `Guests increase to ${Math.round((Number(event.guest_count) || 100) * 1.5)}`,
            `Budget drops to ${Math.round((Number(event.budget) || 50000) * 0.7)}`,
            "The opening ceremony runs 45 minutes longer",
            "The venue becomes unavailable",
          ]}
          cta="Simulate"
        />
        <AdvisoryPanel
          eventId={eventId}
          mode="chaos"
          title="Chaos mode"
          description="Break something on purpose. The agents map the fallout and the recovery plan."
          placeholder="Describe the crisis…"
          presets={["The keynote speaker cancels 24 hours before", "The sound system fails", "The venue cancels the booking", "Twice as many guests arrive", "Budget is cut by 25%"]}
          cta="Run chaos"
        />
      </div>

      <AdvisoryPanel
        eventId={eventId}
        mode="green"
        title="Green event advisor"
        description="Reduce waste, disposables and transport impact without losing the experience."
        placeholder="Any sustainability constraint? e.g. no single-use plastic"
        presets={["Cut food waste", "Reduce disposable materials", "Lower transport impact"]}
        cta="Advise"
      />

      <VenueComparison eventId={eventId} venues={venues} guestCount={Number(event.guest_count) || 0} onChanged={reload} />
    </div>
  );
}