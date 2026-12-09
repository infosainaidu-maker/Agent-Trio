import { cn } from "@/lib/utils";

const TONES = {
  primary: "from-primary/20 to-primary/0 text-primary",
  accent: "from-accent/20 to-accent/0 text-accent",
  amber: "from-amber-400/20 to-amber-400/0 text-amber-600",
  rose: "from-rose-400/20 to-rose-400/0 text-rose-600",
  emerald: "from-emerald-400/20 to-emerald-400/0 text-emerald-600",
};

export function StatTile({ label, value, hint, icon: Icon, tone = "primary" }) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-border/70 bg-card/80 p-4 shadow-sm transition-all duration-300 hover:border-primary/40 hover:bg-card/80">
      <div className={cn("pointer-events-none absolute -right-8 -top-10 h-24 w-24 rounded-full bg-gradient-to-br blur-2xl", TONES[tone])} />
      <div className="flex items-start justify-between gap-2">
        <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">{label}</p>
        {Icon && (
          <span className={cn("grid h-8 w-8 place-items-center rounded-lg bg-secondary/60", TONES[tone].split(" ").pop())}>
            <Icon className="h-4 w-4" />
          </span>
        )}
      </div>
      <p className="num mt-2 font-heading text-2xl font-semibold leading-none">{value}</p>
      {hint && <p className="mt-1.5 text-[11px] text-muted-foreground">{hint}</p>}
    </div>
  );
}