import { ShieldAlert } from "lucide-react";

const SEVERITY_TONE = {
  High: "border-destructive/40 bg-destructive/5",
  Medium: "border-amber-400/40 bg-amber-400/5",
  Low: "border-border/70 bg-card/40",
};

export function RiskRadar({ risks }) {
  const counts = {
    High: risks.filter((r) => r.severity === "High").length,
    Medium: risks.filter((r) => r.severity === "Medium").length,
    Low: risks.filter((r) => r.severity === "Low").length,
  };

  return (
    <section className="rounded-2xl border border-border/70 bg-card/80 p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-2 font-heading text-sm font-semibold">
            <ShieldAlert className="h-4 w-4 text-rose-600" /> Risk radar
          </h3>
          <p className="mt-1 text-[12px] text-muted-foreground">
            Derived from your live budget, timetable, tasks, guests and the last agent review.
          </p>
        </div>
        <div className="flex gap-2 text-[10px] font-semibold uppercase tracking-[0.1em]">
          <span className="rounded-full bg-destructive/15 px-2 py-0.5 text-destructive">{counts.High} high</span>
          <span className="rounded-full bg-amber-50 px-2 py-0.5 text-amber-700">{counts.Medium} medium</span>
          <span className="rounded-full bg-secondary px-2 py-0.5 text-muted-foreground">{counts.Low} low</span>
        </div>
      </div>

      {risks.length === 0 ? (
        <p className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-[12px] text-emerald-800">
          No risks detected right now. Budget, timetable, tasks and guests are all consistent.
        </p>
      ) : (
        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
          {risks.map((risk, index) => (
            <li key={index} className={`rounded-xl border p-3 ${SEVERITY_TONE[risk.severity] || SEVERITY_TONE.Low}`}>
              <div className="flex items-center justify-between gap-2">
                <p className="text-[12px] font-semibold">{risk.title}</p>
                <span className="shrink-0 text-[9.5px] font-bold uppercase tracking-[0.1em] text-muted-foreground">{risk.severity}</span>
              </div>
              <p className="mt-1 text-[11.5px] text-muted-foreground">{risk.impact}</p>
              <p className="mt-1.5 text-[11px] text-foreground/80">→ {risk.action}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}