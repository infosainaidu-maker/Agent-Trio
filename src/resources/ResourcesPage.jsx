import { useCallback, useEffect, useState } from "react";
import { useParams } from "@tanstack/react-router";
import { Boxes, Pencil, Phone, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { base44 } from "@/api/base44Client";
import { useEventData } from "@/hooks/useEventData";
import { clockLabel } from "@/lib/eventTime";
import { formatMoney } from "@/lib/currency";
import { ResourceDialog, STATUSES } from "@/components/resources/ResourceDialog";

const items = (page) => (Array.isArray(page) ? page : (page?.items ?? []));

const STATUS_STYLE = {
  Requested: "bg-secondary text-muted-foreground",
  Reserved: "bg-amber-500/15 text-amber-600",
  "In Transit": "bg-blue-500/15 text-blue-600",
  "On Site": "bg-emerald-500/15 text-emerald-600",
  Returned: "bg-secondary text-muted-foreground",
};

export function ResourcesPage() {
  const { eventId } = useParams({ from: "/_authed/events/$eventId" });
  const { event } = useEventData(eventId);
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const load = useCallback(async () => {
    const page = await base44.entities.EventResource.filter({ event_id: eventId }, { sort: "needed_at", limit: 100 });
    setResources(items(page));
    setLoading(false);
  }, [eventId]);

  useEffect(() => {
    load();
    const unsubscribe = base44.entities.EventResource.subscribe(() => load());
    return unsubscribe;
  }, [load]);

  const openNew = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const openEdit = (resource) => {
    setEditing(resource);
    setDialogOpen(true);
  };

  const remove = async (resource) => {
    await base44.entities.EventResource.delete(resource.id);
    load();
  };

  const setStatus = async (resource, status) => {
    setResources((prev) => prev.map((item) => (item.id === resource.id ? { ...item, status } : item)));
    await base44.entities.EventResource.update(resource.id, { status });
  };

  const committed = resources.reduce((sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.unit_cost) || 0), 0);
  const onSite = resources.filter((item) => item.status === "On Site").length;
  const outstanding = resources.filter((item) => item.status === "Requested" || item.status === "Reserved").length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-heading text-lg font-semibold">Resources & logistics</h2>
          <p className="text-xs text-muted-foreground">Everything the event needs on the ground, updated live as it moves.</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-emerald-600">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
            </span>
            Live
          </span>
          <Button size="sm" className="rounded-lg" onClick={openNew}>
            <Plus className="mr-1.5 h-3.5 w-3.5" /> Add resource
          </Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Tile label="Resources" value={resources.length} hint="tracked items" />
        <Tile label="Committed cost" value={formatMoney(committed, event?.currency)} hint="quantity × unit cost" />
        <Tile label="On site" value={onSite} hint="delivered and ready" tone="text-emerald-600" />
        <Tile label="Still to arrive" value={outstanding} hint="requested or reserved" tone="text-amber-600" />
      </div>

      {loading ? (
        <div className="h-56 animate-pulse rounded-2xl border border-border/60 bg-card/40" />
      ) : resources.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border/70 p-12 text-center">
          <Boxes className="mx-auto h-6 w-6 text-primary" />
          <p className="mt-3 font-heading text-sm font-semibold">No resources tracked yet</p>
          <p className="mx-auto mt-1 max-w-sm text-xs text-muted-foreground">
            Add the mics, the chairs, the caterer and the crew — then move each one from requested to on site as the day gets closer.
          </p>
          <Button size="sm" variant="outline" className="mt-4 rounded-lg" onClick={openNew}>
            <Plus className="mr-1.5 h-3.5 w-3.5" /> Add the first resource
          </Button>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {resources.map((resource, index) => (
            <div
              key={resource.id}
              className="group rounded-2xl border border-border/70 bg-card/70 p-4 shadow-sm transition-all duration-500 hover:-translate-y-0.5 hover:border-primary/40 animate-fade-up"
              style={{ animationDelay: `${Math.min(index, 8) * 50}ms` }}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-heading text-sm font-semibold">{resource.name}</p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {resource.category} · {resource.quantity || 0} × {formatMoney(resource.unit_cost || 0, event?.currency)}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                  <button type="button" onClick={() => openEdit(resource)} aria-label="Edit resource" className="text-muted-foreground hover:text-primary">
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button type="button" onClick={() => remove(resource)} aria-label="Delete resource" className="text-muted-foreground hover:text-destructive">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                <select
                  value={resource.status || "Requested"}
                  onChange={(e) => setStatus(resource, e.target.value)}
                  className={`rounded-full border-0 px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] outline-none ${
                    STATUS_STYLE[resource.status] || STATUS_STYLE.Requested
                  }`}
                >
                  {STATUSES.map((status) => (
                    <option key={status}>{status}</option>
                  ))}
                </select>
                {resource.needed_at && (
                  <span className="num rounded-full border border-border/70 px-2 py-1 text-[10px] text-muted-foreground">
                    by {clockLabel(resource.needed_at)}
                  </span>
                )}
              </div>

              <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                <span className="truncate">{resource.supplier || "No supplier"}</span>
                {resource.supplier_phone && (
                  <a
                    href={`tel:${resource.supplier_phone.replace(/\s+/g, "")}`}
                    className="inline-flex shrink-0 items-center gap-1 font-medium text-primary hover:text-accent"
                  >
                    <Phone className="h-3 w-3" /> Call
                  </a>
                )}
              </div>
              {resource.notes && <p className="mt-2 line-clamp-2 text-[11px] text-muted-foreground">{resource.notes}</p>}
            </div>
          ))}
        </div>
      )}

      <ResourceDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        eventId={eventId}
        resource={editing}
        onSaved={load}
      />
    </div>
  );
}

function Tile({ label, value, hint, tone }) {
  return (
    <div className="rounded-2xl border border-border/70 bg-card/70 p-4 shadow-sm">
      <p className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground">{label}</p>
      <p className={`num mt-1 font-heading text-xl font-semibold ${tone || ""}`}>{value}</p>
      <p className="text-[11px] text-muted-foreground">{hint}</p>
    </div>
  );
}