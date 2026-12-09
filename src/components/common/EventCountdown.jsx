import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

const KEYS = ["days", "hours", "minutes", "seconds"];

const diff = (target) => {
  const total = Math.max(0, Math.floor((target - Date.now()) / 1000));
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
};

export function EventCountdown({ date, time = "09:00" }) {
  const target = date ? new Date(`${date}T${time || "09:00"}:00`).getTime() : null;
  const [parts, setParts] = useState(null);

  useEffect(() => {
    if (!target || Number.isNaN(target)) return undefined;
    setParts(diff(target));
    const timer = setInterval(() => setParts(diff(target)), 1000);
    return () => clearInterval(timer);
  }, [target]);

  if (!target || Number.isNaN(target)) return null;
  const live = parts || { days: 0, hours: 0, minutes: 0, seconds: 0 };
  const started = target <= Date.now();

  return (
    <div>
      <div className="flex items-end gap-2">
        {KEYS.map((key) => (
          <div key={key} className="flex-1 rounded-xl border border-border/60 bg-secondary/40 px-1.5 py-2 text-center">
            <div className="relative h-6 overflow-hidden">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={`${key}-${parts ? live[key] : "idle"}`}
                  initial={{ y: 15, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -15, opacity: 0 }}
                  transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                  className="num block font-heading text-lg font-semibold"
                >
                  {parts ? String(live[key]).padStart(2, "0") : "--"}
                </motion.span>
              </AnimatePresence>
            </div>
            <span className="mt-0.5 block text-[9px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              {key}
            </span>
          </div>
        ))}
      </div>
      <p className="mt-2 text-[11px] text-muted-foreground">
        {started ? "Doors are open — run the live timetable." : "Until the doors open"}
      </p>
    </div>
  );
}