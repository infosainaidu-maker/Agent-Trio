import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { CalendarPlus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/common/PageHeader";
import { EventCard } from "@/components/events/EventCard";
import { EmptyState } from "@/components/common/EmptyState";
import { base44 } from "@/api/base44Client";

const CATEGORIES = [
  "All",
  "College Festival",
  "Hackathon",
  "Birthday",
  "Wedding",
  "Workshop",
  "Seminar",
  "Corporate Event",
  "Sports Event",
  "Concert",
  "Custom",
];

export function EventsList() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");

  useEffect(() => {
    base44.entities.EventPlan.list({ sort: "-created_date", limit: 100 })
      .then((page) => setEvents(page.items ?? []))
      .catch(() => setEvents([]))
      .finally(() => setLoading(false));
  }, []);

  const term = query.trim().toLowerCase();
  const filtered = events.filter((event) => {
    const matchesCategory = category === "All" || event.category === category;
    const matchesTerm =
      !term ||
      [event.name, event.venue, event.location, event.category].filter(Boolean).some((v) => String(v).toLowerCase().includes(term));
    return matchesCategory && matchesTerm;
  });

  return (
    <div>
      <PageHeader
        eyebrow="Events"
        title="All events"
        description="Every plan the trio has worked on, with its live readiness score."
        actions={
          <Button asChild className="rounded-xl">
            <Link to="/events/new">
              <CalendarPlus className="mr-2 h-4 w-4" /> New event
            </Link>
          </Button>
        }
      />

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, venue or category"
            className="h-10 rounded-xl border-border/70 bg-secondary/40 pl-9"
          />
        </div>
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
          {CATEGORIES.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setCategory(option)}
              className={`whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                category === option
                  ? "border-primary/40 bg-primary/15 text-foreground"
                  : "border-border/70 text-muted-foreground hover:border-primary/30 hover:text-foreground"
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-52 animate-pulse rounded-2xl border border-border/60 bg-card/40" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={CalendarPlus}
          title={events.length ? "No events match that filter" : "No events yet"}
          description={
            events.length
              ? "Try a different search term or category."
              : "Create an event and the three agents will prepare the schedule, budget and checklist for you."
          }
          action={
            <Button asChild className="rounded-xl">
              <Link to="/events/new">Create an event</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      )}
    </div>
  );
}