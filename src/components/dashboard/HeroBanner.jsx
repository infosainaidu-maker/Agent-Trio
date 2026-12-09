import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { AnimatePresence, motion } from "framer-motion";
import { CalendarClock, CalendarPlus, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

const SLIDES = [
  {
    url: "https://media.base44.com/images/public/6b18e78d91b097ca9c909527/7c1377ee9b49463ea3243dbd9a4f2e82_generated_image.png",
    label: "Gala dinners",
  },
  {
    url: "https://media.base44.com/images/public/6b18e78d91b097ca9c909527/0d225dadf4faba05c95aef4adab84d0f_generated_image.png",
    label: "Conferences",
  },
  {
    url: "https://media.base44.com/images/public/6b18e78d91b097ca9c909527/a5bc273ba99e0eba92d4d8a6c67bb319_generated_image.png",
    label: "Open-air celebrations",
  },
];

export function HeroBanner({ firstName, events = [] }) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setIndex((i) => (i + 1) % SLIDES.length), 6200);
    return () => clearInterval(timer);
  }, []);

  const today = new Date(new Date().toDateString());
  const upcoming = events.filter((e) => e.event_date && new Date(e.event_date) >= today && e.status !== "Cancelled");
  const active = events.filter((e) => e.status === "Active");
  const readiness = events.length
    ? Math.round(events.reduce((sum, e) => sum + (Number(e.readiness_score) || 0), 0) / events.length)
    : 0;

  return (
    <section className="relative overflow-hidden rounded-[26px] border border-border/60 shadow-[0_36px_90px_-60px] shadow-primary">
      <div className="absolute inset-0">
        <AnimatePresence mode="sync" initial={false}>
          <motion.img
            key={index}
            src={SLIDES[index].url}
            alt={SLIDES[index].label}
            initial={{ opacity: 0, scale: 1.02 }}
            animate={{ opacity: 1, scale: 1.14 }}
            exit={{ opacity: 0 }}
            transition={{
              opacity: { duration: 1.5, ease: "easeInOut" },
              scale: { duration: 6.8, ease: "linear" },
            }}
            className="absolute inset-0 h-full w-full object-cover"
          />
        </AnimatePresence>
        <div className="absolute inset-0 bg-gradient-to-r from-background via-background/92 to-background/20" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/10 to-transparent" />
        <div className="pointer-events-none absolute -left-20 top-2 h-52 w-52 rounded-full bg-primary/30 blur-3xl animate-float" />
        <div className="pointer-events-none absolute -bottom-24 right-16 h-64 w-64 rounded-full bg-accent/25 blur-3xl animate-float-slow" />
      </div>

      <div className="relative z-10 flex flex-col gap-7 px-5 py-7 sm:px-8 sm:py-9 lg:flex-row lg:items-end lg:justify-between">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-xl"
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-primary">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full rounded-full bg-primary animate-pulse-ring" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-primary" />
            </span>
            {firstName ? `Welcome back, ${firstName}` : "Agent Trio · live planning"}
          </span>

          <h1 className="mt-3 font-heading text-3xl font-semibold leading-[1.08] sm:text-[2.6rem]">
            Every event,
            <br className="hidden sm:block" /> <span className="text-shimmer">orchestrated</span>.
          </h1>
          <p className="mt-3 max-w-md text-[13px] leading-relaxed text-muted-foreground sm:text-sm">
            Timetables, budgets, tasks and reminders — planned by three agents, and now delivered straight to your
            Google Calendar so nothing slips.
          </p>

          <div className="mt-5 flex flex-wrap gap-2.5">
            <Button asChild className="rounded-xl">
              <Link to="/events/new">
                <CalendarPlus className="mr-2 h-4 w-4" /> New event
              </Link>
            </Button>
            <Button asChild variant="outline" className="rounded-xl border-border/70 bg-card/60 backdrop-blur">
              <Link to="/events">
                <CalendarClock className="mr-2 h-4 w-4" /> Calendar sync
              </Link>
            </Button>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-[280px] rounded-2xl border border-border/60 bg-card/70 p-4 backdrop-blur-xl"
        >
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Command centre</p>
            <Sparkles className="h-3.5 w-3.5 text-accent" />
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <div>
              <p className="num font-heading text-xl font-semibold">{upcoming.length}</p>
              <p className="text-[9.5px] uppercase tracking-[0.1em] text-muted-foreground">Upcoming</p>
            </div>
            <div>
              <p className="num font-heading text-xl font-semibold text-accent">{active.length}</p>
              <p className="text-[9.5px] uppercase tracking-[0.1em] text-muted-foreground">Live</p>
            </div>
            <div>
              <p className="num font-heading text-xl font-semibold text-primary">{readiness}</p>
              <p className="text-[9.5px] uppercase tracking-[0.1em] text-muted-foreground">Readiness</p>
            </div>
          </div>
          <div className="mt-3 h-1 overflow-hidden rounded-full bg-secondary">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-primary to-accent"
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(100, readiness)}%` }}
              transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
          <div className="mt-3 flex items-center justify-between">
            <span className="text-[10px] text-muted-foreground">{SLIDES[index].label}</span>
            <div className="flex gap-1">
              {SLIDES.map((slide, i) => (
                <button
                  key={slide.url}
                  type="button"
                  aria-label={`Show ${slide.label}`}
                  onClick={() => setIndex(i)}
                  className={`h-1 rounded-full transition-all duration-500 ${
                    i === index ? "w-5 bg-primary" : "w-1.5 bg-muted-foreground/30 hover:bg-muted-foreground/60"
                  }`}
                />
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}