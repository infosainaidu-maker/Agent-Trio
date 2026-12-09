import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { base44 } from "@/api/base44Client";
import { CalendarDays, CornerDownLeft, Search } from "lucide-react";

export function GlobalSearch({ children }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [events, setEvents] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!open) return;
    base44.entities.EventPlan.list({ sort: "-updated_date", limit: 50 })
      .then((page) => setEvents(page.items ?? []))
      .catch(() => setEvents([]));
  }, [open]);

  const term = query.trim().toLowerCase();
  const results = term
    ? events.filter((ev) =>
        [ev.name, ev.category, ev.venue, ev.location].filter(Boolean).some((v) => String(v).toLowerCase().includes(term)),
      )
    : events.slice(0, 5);

  const go = (eventId) => {
    setOpen(false);
    setQuery("");
    navigate({ to: "/events/$eventId", params: { eventId } });
  };

  return (
    <>
      <span onClick={() => setOpen(true)} className="contents">
        {children}
      </span>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="top-[15%] max-w-xl translate-y-0 gap-0 overflow-hidden border-border/70 bg-popover/95 p-0 backdrop-blur-xl">
          <DialogTitle className="sr-only">Search</DialogTitle>
          <div className="flex items-center gap-2 border-b border-border/60 px-4">
            <Search className="h-4 w-4 text-muted-foreground" />
            <Input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search your events by name, category or venue…"
              className="h-12 border-0 bg-transparent px-0 text-sm shadow-none focus-visible:ring-0"
            />
          </div>
          <div className="max-h-80 overflow-y-auto p-2">
            {results.length === 0 ? (
              <p className="px-3 py-8 text-center text-sm text-muted-foreground">No events match “{query}”.</p>
            ) : (
              results.map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => go(ev.id)}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-secondary/70"
                >
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-primary/15 text-primary">
                    <CalendarDays className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{ev.name}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {[ev.category, ev.event_date, ev.venue].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                  <CornerDownLeft className="h-3.5 w-3.5 text-muted-foreground" />
                </button>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}