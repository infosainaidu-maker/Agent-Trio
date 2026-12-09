import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { base44 } from "@/api/base44Client";
import { runAgentPipeline } from "@/lib/server-fns";
import { durationBetween, eventEndTime } from "@/lib/eventTime";
import { toast } from "sonner";

export function EditEventDialog({ event, onSaved }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(null);
  const [rerun, setRerun] = useState(true);
  const [saving, setSaving] = useState(false);
  const runPipeline = useServerFn(runAgentPipeline);

  const start = () => {
    setForm({
      name: event.name || "",
      event_date: event.event_date || "",
      start_time: event.start_time || "10:00",
      end_time: eventEndTime(event),
      duration_hours: event.duration_hours || 4,
      guest_count: event.guest_count || 100,
      budget: event.budget || 0,
      venue: event.venue || "",
      location: event.location || "",
      setting: event.setting || "Indoor",
      special_requirements: event.special_requirements || "",
    });
    setOpen(true);
  };

  const save = async () => {
    setSaving(true);
    try {
      await base44.entities.EventPlan.update(event.id, {
        ...form,
        duration_hours: durationBetween(form.start_time, form.end_time),
        guest_count: Number(form.guest_count),
        budget: Number(form.budget),
      });
      if (rerun) {
        toast.info("Details saved — the agents are recalculating the plan");
        const result = await runPipeline({ data: { eventId: event.id, trigger: "requirements_changed" } });
        if (!result?.ok) toast.error(result?.error || "The plan could not be recalculated");
      } else {
        toast.success("Event details saved");
      }
      setOpen(false);
      onSaved();
    } catch (err) {
      toast.error(err?.message || "Could not save the event");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Button size="sm" variant="outline" className="rounded-lg border-border/70" onClick={start}>
        <Pencil className="mr-1.5 h-3.5 w-3.5" /> Edit details
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[85vh] max-w-lg overflow-y-auto border-border/70 bg-popover/95 backdrop-blur-xl">
          <DialogHeader>
            <DialogTitle className="font-heading text-base">Event details</DialogTitle>
          </DialogHeader>
          {form && (
            <div className="space-y-3">
              <div>
                <Label htmlFor="e-name">Event name</Label>
                <Input id="e-name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className="mt-1.5 rounded-xl" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Date</Label>
                  <Input type="date" value={form.event_date} onChange={(e) => setForm((f) => ({ ...f, event_date: e.target.value }))} className="mt-1.5 rounded-xl" />
                </div>
                <div>
                  <Label>Start time</Label>
                  <Input type="time" value={form.start_time} onChange={(e) => setForm((f) => ({ ...f, start_time: e.target.value }))} className="mt-1.5 rounded-xl" />
                </div>
                <div>
                  <Label>Closing time</Label>
                  <Input type="time" value={form.end_time} onChange={(e) => setForm((f) => ({ ...f, end_time: e.target.value }))} className="mt-1.5 rounded-xl" />
                </div>
                <div>
                  <Label>Guests</Label>
                  <Input type="number" value={form.guest_count} onChange={(e) => setForm((f) => ({ ...f, guest_count: e.target.value }))} className="mt-1.5 rounded-xl" />
                </div>
                <div>
                  <Label>Budget</Label>
                  <Input type="number" value={form.budget} onChange={(e) => setForm((f) => ({ ...f, budget: e.target.value }))} className="mt-1.5 rounded-xl" />
                </div>
                <div>
                  <Label>Setting</Label>
                  <select
                    value={form.setting}
                    onChange={(e) => setForm((f) => ({ ...f, setting: e.target.value }))}
                    className="mt-1.5 h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
                  >
                    {["Indoor", "Outdoor", "Hybrid"].map((option) => (
                      <option key={option}>{option}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label>Venue</Label>
                  <Input value={form.venue} onChange={(e) => setForm((f) => ({ ...f, venue: e.target.value }))} className="mt-1.5 rounded-xl" />
                </div>
                <div>
                  <Label>Location</Label>
                  <Input value={form.location} onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))} className="mt-1.5 rounded-xl" />
                </div>
              </div>
              <div>
                <Label>Special requirements</Label>
                <Textarea
                  rows={3}
                  value={form.special_requirements}
                  onChange={(e) => setForm((f) => ({ ...f, special_requirements: e.target.value }))}
                  className="mt-1.5 rounded-xl"
                />
              </div>
              <label className="flex items-start gap-2 rounded-xl border border-primary/25 bg-primary/5 p-3 text-[12px]">
                <input type="checkbox" checked={rerun} onChange={(e) => setRerun(e.target.checked)} className="mt-0.5 h-3.5 w-3.5 accent-[hsl(var(--primary))]" />
                <span>
                  Recalculate the plan with the agents now.
                  <span className="mt-0.5 block text-[11px] text-muted-foreground">
                    This rebuilds the schedule, budget split and checklist from the new requirements.
                  </span>
                </span>
              </label>
              <Button className="w-full rounded-xl" onClick={save} disabled={saving || !form.name.trim()}>
                {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                {saving ? "Saving…" : "Save details"}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}