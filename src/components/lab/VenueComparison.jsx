import { useState } from "react";
import { Building2, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { base44 } from "@/api/base44Client";

const money = (n) => Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 });

export function VenueComparison({ eventId, venues, guestCount, onChanged }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", capacity: "", cost: "", facilities: "", accessibility: "", location: "", notes: "" });
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!form.name.trim()) return;
    setSaving(true);
    await base44.entities.VenueOption.create({
      ...form,
      event_id: eventId,
      capacity: Number(form.capacity) || 0,
      cost: Number(form.cost) || 0,
    });
    setSaving(false);
    setForm({ name: "", capacity: "", cost: "", facilities: "", accessibility: "", location: "", notes: "" });
    setOpen(false);
    onChanged();
  };

  const eligible = venues.filter((v) => (Number(v.capacity) || 0) >= guestCount);
  const cheapest = eligible.length ? eligible.reduce((best, v) => ((Number(v.cost) || 0) < (Number(best.cost) || 0) ? v : best), eligible[0]) : null;

  return (
    <section className="rounded-2xl border border-border/70 bg-card/80 p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-2 font-heading text-sm font-semibold">
            <Building2 className="h-4 w-4 text-accent" /> Venue comparison
          </h3>
          <p className="mt-1 text-[12px] text-muted-foreground">
            Compared against your {guestCount} expected guests. Capacity shortfalls are flagged automatically.
          </p>
        </div>
        <Button size="sm" variant="outline" className="rounded-lg border-border/70" onClick={() => setOpen(true)}>
          <Plus className="mr-1.5 h-3.5 w-3.5" /> Add venue
        </Button>
      </div>

      {venues.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-border/70 p-6 text-center text-[12px] text-muted-foreground">
          No venues added yet. Add the options you are considering to compare capacity, cost, facilities and access.
        </p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-[12px]">
            <thead className="text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
              <tr>
                <th className="pb-2 font-medium">Venue</th>
                <th className="pb-2 font-medium">Capacity</th>
                <th className="pb-2 font-medium">Cost</th>
                <th className="pb-2 font-medium">Per guest</th>
                <th className="pb-2 font-medium">Facilities / access</th>
                <th className="pb-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40">
              {venues.map((venue) => {
                const fits = (Number(venue.capacity) || 0) >= guestCount;
                const perGuest = guestCount ? Math.round((Number(venue.cost) || 0) / guestCount) : 0;
                return (
                  <tr key={venue.id}>
                    <td className="py-2.5 pr-2">
                      <p className="font-medium">
                        {venue.name}
                        {cheapest?.id === venue.id && (
                          <span className="ml-2 rounded-full bg-emerald-50 px-1.5 py-0.5 text-[9px] font-bold uppercase text-emerald-700">
                            Best value
                          </span>
                        )}
                      </p>
                      <p className="text-[10.5px] text-muted-foreground">{venue.location || "—"}</p>
                    </td>
                    <td className={`num py-2.5 ${fits ? "" : "text-destructive"}`}>
                      {venue.capacity || 0} {fits ? "" : "· too small"}
                    </td>
                    <td className="num py-2.5">{money(venue.cost)}</td>
                    <td className="num py-2.5 text-muted-foreground">{money(perGuest)}</td>
                    <td className="py-2.5 pr-2 text-[11px] text-muted-foreground">
                      {[venue.facilities, venue.accessibility].filter(Boolean).join(" · ") || "—"}
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        className="text-muted-foreground hover:text-destructive"
                        onClick={() => base44.entities.VenueOption.delete(venue.id).then(onChanged)}
                        aria-label="Remove venue"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md border-border/70 bg-popover/95">
          <DialogHeader>
            <DialogTitle className="font-heading text-base">Add a venue option</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label htmlFor="v-name">Venue name</Label>
              <Input id="v-name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className="mt-1.5 rounded-xl" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="v-cap">Capacity</Label>
                <Input id="v-cap" type="number" value={form.capacity} onChange={(e) => setForm((f) => ({ ...f, capacity: e.target.value }))} className="mt-1.5 rounded-xl" />
              </div>
              <div>
                <Label htmlFor="v-cost">Cost</Label>
                <Input id="v-cost" type="number" value={form.cost} onChange={(e) => setForm((f) => ({ ...f, cost: e.target.value }))} className="mt-1.5 rounded-xl" />
              </div>
            </div>
            <div>
              <Label htmlFor="v-loc">Location</Label>
              <Input id="v-loc" value={form.location} onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))} className="mt-1.5 rounded-xl" />
            </div>
            <div>
              <Label htmlFor="v-fac">Facilities</Label>
              <Input id="v-fac" value={form.facilities} onChange={(e) => setForm((f) => ({ ...f, facilities: e.target.value }))} placeholder="Parking, AC, stage, kitchen" className="mt-1.5 rounded-xl" />
            </div>
            <div>
              <Label htmlFor="v-acc">Accessibility</Label>
              <Input id="v-acc" value={form.accessibility} onChange={(e) => setForm((f) => ({ ...f, accessibility: e.target.value }))} placeholder="Ramp, lift, accessible toilets" className="mt-1.5 rounded-xl" />
            </div>
            <Button className="w-full rounded-xl" onClick={save} disabled={saving || !form.name.trim()}>
              {saving ? "Saving…" : "Add venue"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}