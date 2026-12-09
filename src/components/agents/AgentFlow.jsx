import { Sparkles, Bot, ShieldAlert, ArrowRight, CornerDownLeft } from "lucide-react";

export const AGENT_META = {
  Mastermind: {
    role: "Planning & coordination",
    icon: Sparkles,
    accent: "text-primary",
    ring: "border-primary/40",
    bg: "bg-primary/10",
  },
  Workhorse: {
    role: "Execution & preparation",
    icon: Bot,
    accent: "text-accent",
    ring: "border-accent/40",
    bg: "bg-accent/10",
  },
  "Devil's Advocate": {
    role: "Validation & risk",
    icon: ShieldAlert,
    accent: "text-rose-600",
    ring: "border-rose-400/40",
    bg: "bg-rose-400/10",
  },
};

export function AgentFlow({ rejected }) {
  return (
    <div className="rounded-2xl border border-border/70 bg-card/80 p-4 shadow-sm">
      <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
        {["Mastermind", "Workhorse", "Devil's Advocate"].map((name, index) => {
          const meta = AGENT_META[name];
          return (
            <div key={name} className="flex flex-1 items-center gap-2">
              <div className={`flex flex-1 items-center gap-2.5 rounded-xl border ${meta.ring} ${meta.bg} px-3 py-2.5`}>
                <meta.icon className={`h-4 w-4 ${meta.accent}`} />
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold">{name}</p>
                  <p className="truncate text-[10px] text-muted-foreground">{meta.role}</p>
                </div>
              </div>
              {index < 2 && <ArrowRight className="hidden h-3.5 w-3.5 shrink-0 text-muted-foreground sm:block" />}
            </div>
          );
        })}
      </div>
      <div className="mt-2.5 flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-border/70 px-3 py-1.5 text-[10px] text-muted-foreground">
        <CornerDownLeft className="h-3 w-3" />
        {rejected
          ? "Corrections routed back to Workhorse until the review passes"
          : "Review passes and Mastermind consolidates the final plan"}
      </div>
    </div>
  );
}