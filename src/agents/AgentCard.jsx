import { AGENT_META } from "@/components/agents/AgentFlow";

export function AgentCard({ name, status, stats, approval }) {
  const meta = AGENT_META[name];
  const Icon = meta.icon;

  return (
    <div className="flex h-full flex-col rounded-2xl border border-border/70 bg-card/80 p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div className={`grid h-9 w-9 place-items-center rounded-xl ${meta.bg} ${meta.accent}`}>
          <Icon className="h-4 w-4" />
        </div>
        <span
          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] ${
            status === "Completed"
              ? "bg-emerald-50 text-emerald-700"
              : status === "Working"
                ? "bg-primary/15 text-primary"
                : "bg-secondary text-muted-foreground"
          }`}
        >
          {status}
        </span>
      </div>
      <p className="mt-3 font-heading text-sm font-semibold">{name}</p>
      <p className="text-[11px] text-muted-foreground">{meta.role}</p>

      <dl className="mt-3 space-y-1.5 text-[11px]">
        {stats.map((stat) => (
          <div key={stat.label} className="flex items-baseline justify-between gap-2">
            <dt className="text-muted-foreground">{stat.label}</dt>
            <dd className="num font-medium">{stat.value}</dd>
          </div>
        ))}
      </dl>

      {approval && (
        <p
          className={`mt-3 rounded-lg px-2 py-1.5 text-center text-[10px] font-semibold uppercase tracking-[0.1em] ${
            approval === "Approved" ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
          }`}
        >
          {approval === "Approved" ? "Plan approved" : "Plan rejected"}
        </p>
      )}
    </div>
  );
}