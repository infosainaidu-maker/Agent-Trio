import { BellRing } from "lucide-react";

const PRESETS = [
  { label: "At start", minutes: 0 },
  { label: "10 min", minutes: 10 },
  { label: "30 min", minutes: 30 },
  { label: "1 hour", minutes: 60 },
  { label: "1 day", minutes: 1440 },
];

export function ReminderPicker({ value, onChange, disabled }) {
  return (
    <div>
      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        <BellRing className="h-3.5 w-3.5 text-primary" /> Remind me before
      </p>
      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {PRESETS.map((preset) => {
          const active = value === preset.minutes;
          return (
            <button
              key={preset.minutes}
              type="button"
              disabled={disabled}
              onClick={() => onChange(preset.minutes)}
              className={`rounded-full border px-3 py-1.5 text-[11.5px] font-medium transition-all duration-300 disabled:opacity-50 ${
                active
                  ? "border-primary bg-primary text-primary-foreground shadow-[0_10px_24px_-14px] shadow-primary"
                  : "border-border/70 bg-card/60 text-muted-foreground hover:border-primary/40 hover:text-foreground"
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}