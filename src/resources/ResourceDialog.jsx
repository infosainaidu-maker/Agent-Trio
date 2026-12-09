import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { base44 } from "@/api/base44Client";
import { toast } from "sonner";

export const CATEGORIES = ["Equipment", "AV & Sound", "Catering", "Staffing", "Transport", "Furniture", "Decor", "Other"];
export const STATUSES = ["Requested", "Reserved", "In Transit", "On Site", "Returned"];

const EMPTY = {
  name: "",
  category: "Equipment",
  quantity: 1,
  unit_cost: 0,
  supplier: "",
  supplier_phone: "",
  status: "Requested",
  needed_at: "",
  notes: "",
};

export function ResourceDialog({ open, onOpenChange, eventId, resource, onSaved }) {
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setError("");
    setForm(
      resource
        ? {
            name: resource.name || "",
            category: resource.category || "Equipment",
            quantity: resource.quantity ?? 1,
            unit_cost: resource.unit_cost ?? 0,
            supplier: resource.supplier || "",
            supplier_phone: resource.supplier_phone || "",
            status: resource.status || "Requested",
            needed_at: resource.needed_at || "",
            notes: resource.notes || "",
          }
        : EMPTY,
    );
  }, [open, resource]);

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const save = async () => {
    if (!form.name.trim()) return;
    setSaving(true);
    setError("");
    const payload = {
      ...form,
      name: form.name.trim(),
      quantity: Number(form.quantity) || 0,
      unit_cost: Number(form.unit_cost) || 0,
    };
    try {
      if (resource) await base44.entities.EventResource.update(resource.id, payload);
      else await base44.entities.EventResource.create({ ...payload, event_id: eventId });
      toast.success(resource ? "Resource updated" : "Resource added");
      onOpenChange(false);
      onSaved();
    } catch (err) {
      setError(err?.message || "Could not save this resource.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] max-w-lg overflow-y-auto border-border/70 bg-popover/95 backdrop-blur-xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-base">{resource ? "Edit resource" : "Add a resource"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label htmlFor="r-name">Resource</Label>
            <Input id="r-name" value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Wireless microphones" className="mt-1.5 rounded-xl" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Category</Label>
              <select
                value={form.category}
                onChange={(e) => set("category", e.target.value)}
                className="mt-1.5 h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
              >
                {CATEGORIES.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            </div>
            <div>
              <Label>Status</Label>
              <select
                value={form.status}
                onChange={(e) => set("status", e.target.value)}
                className="mt-1.5 h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
              >
                {STATUSES.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="r-qty">Quantity</Label>
              <Input id="r-qty" type="number" min={0} value={form.quantity} onChange={(e) => set("quantity", e.target.value)} className="mt-1.5 rounded-xl" />
            </div>
            <div>
              <Label htmlFor="r-cost">Unit cost</Label>
              <Input id="r-cost" type="number" min={0} value={form.unit_cost} onChange={(e) => set("unit_cost", e.target.value)} className="mt-1.5 rounded-xl" />
            </div>
            <div>
              <Label htmlFor="r-supplier">Supplier</Label>
              <Input id="r-supplier" value={form.supplier} onChange={(e) => set("supplier", e.target.value)} className="mt-1.5 rounded-xl" />
            </div>
            <div>
              <Label htmlFor="r-phone">Supplier phone</Label>
              <Input id="r-phone" value={form.supplier_phone} onChange={(e) => set("supplier_phone", e.target.value)} className="mt-1.5 rounded-xl" />
            </div>
            <div>
              <Label htmlFor="r-needed">Needed by</Label>
              <Input id="r-needed" type="time" value={form.needed_at} onChange={(e) => set("needed_at", e.target.value)} className="mt-1.5 rounded-xl" />
            </div>
          </div>
          <div>
            <Label htmlFor="r-notes">Notes</Label>
            <Textarea id="r-notes" rows={2} value={form.notes} onChange={(e) => set("notes", e.target.value)} className="mt-1.5 rounded-xl" />
          </div>
          {error && <p className="rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">{error}</p>}
          <Button className="w-full rounded-xl" onClick={save} disabled={saving || !form.name.trim()}>
            {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            {saving ? "Saving…" : resource ? "Save changes" : "Add resource"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}