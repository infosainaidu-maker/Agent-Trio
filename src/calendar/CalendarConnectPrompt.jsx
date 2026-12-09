import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { BellRing, CalendarCheck2, CheckCircle2, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { getCalendarConnection } from "@/lib/server-fns";

const DISMISS_KEY = "agent-trio-calendar-prompt";

const PERKS = [
  { icon: CalendarCheck2, text: "The event day, every timetable block and every task deadline appear in Google Calendar." },
  { icon: BellRing, text: "Popup and email reminders fire before each one, so nothing is missed." },
  { icon: Mail, text: "Edit the plan and the calendar entries update with it." },
];

/**
 * Asks once, after sign-in, whether to turn on Google Calendar reminders.
 */
export function CalendarConnectPrompt() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      if (typeof window === "undefined") return;
      if (window.localStorage.getItem(DISMISS_KEY) === "seen") return;
      try {
        const state = await getCalendarConnection();
        if (!alive || state?.connected) return;
        setOpen(true);
      } catch {
        /* not signed in yet or the check failed — stay quiet */
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const dismiss = () => {
    if (typeof window !== "undefined") window.localStorage.setItem(DISMISS_KEY, "seen");
    setOpen(false);
  };

  const goSetUp = () => {
    dismiss();
    navigate({ to: "/events" });
  };

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? setOpen(true) : dismiss())}>
      <DialogContent className="max-w-md border-border/70 bg-popover/95 backdrop-blur-xl">
        <DialogHeader>
          <span className="mb-1 grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary">
            <CalendarCheck2 className="h-5 w-5" />
          </span>
          <DialogTitle className="font-heading text-base">Never miss an event milestone</DialogTitle>
          <DialogDescription className="text-xs">
            Connect Google Calendar once and Agent Trio keeps your reminders in sync for every event you plan.
          </DialogDescription>
        </DialogHeader>
        <ul className="space-y-2.5">
          {PERKS.map((perk) => (
            <li key={perk.text} className="flex items-start gap-2.5 text-[12px] text-muted-foreground">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
              <span>{perk.text}</span>
            </li>
          ))}
        </ul>
        <div className="flex flex-col gap-2 sm:flex-row-reverse">
          <Button className="rounded-xl sm:flex-1" onClick={goSetUp}>
            Set up reminders
          </Button>
          <Button variant="ghost" className="rounded-xl sm:flex-1" onClick={dismiss}>
            Not now
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}