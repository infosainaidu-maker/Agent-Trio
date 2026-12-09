import { useMemo, useState } from "react";
import { useParams } from "@tanstack/react-router";
import { CheckCircle2, Plus, QrCode, Search, Star, Trash2, UserCheck, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { StatTile } from "@/components/common/StatTile";
import { useEventData } from "@/hooks/useEventData";
import { base44 } from "@/api/base44Client";

const RSVP_TONE = {
  Confirmed: "bg-emerald-50 text-emerald-700",
  Pending: "bg-amber-50 text-amber-700",
  Declined: "bg-destructive/15 text-destructive",
  Maybe: "bg-accent/15 text-accent",
};

export function GuestsPage() {
  const { eventId } = useParams({ from: "/_authed/events/$eventId" });
  const { event, guests, loading, reload } = useEventData(eventId);
  const [addOpen, setAddOpen] = useState(false);
  const [qrGuest, setQrGuest] = useState(null);
  const [feedbackGuest, setFeedbackGuest] = useState(null);
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return guests;
    return guests.filter((g) => [g.name, g.email, g.phone, g.seat].filter(Boolean).some((v) => String(v).toLowerCase().includes(term)));
  }, [guests, search]);

  if (loading || !event) return <div className="h-72 animate-pulse rounded-2xl border border-border/60 bg-card/40" />;

  const confirmed = guests.filter((g) => g.rsvp === "Confirmed").length;
  const checkedIn = guests.filter((g) => g.checked_in).length;

  const toggleCheckIn = async (guest) => {
    await base44.entities.Guest.update(guest.id, {
      checked_in: !guest.checked_in,
      check_in_time: !guest.checked_in ? new Date().toISOString() : "",
    });
    reload();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-heading text-lg font-semibold">Guest management</h2>
          <p className="text-xs text-muted-foreground">
            Guest details are private to you and your admins — never shown publicly.
          </p>
        </div>
        <Button size="sm" className="rounded-lg" onClick={() => setAddOpen(true)}>
          <Plus className="mr-1.5 h-3.5 w-3.5" /> Add guest
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="On the list" value={guests.length} icon={Users} />
        <StatTile label="Confirmed" value={confirmed} icon={CheckCircle2} tone="emerald" />
        <StatTile label="Checked in" value={checkedIn} icon={UserCheck} tone="accent" />
        <StatTile label="Expected" value={event.guest_count} icon={Users} tone="amber" hint="from the event brief" />
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search a guest to check them in…"
            className="h-10 rounded-xl border-border/70 bg-secondary/40 pl-9"
          />
        </div>
      </div>

      <section className="overflow-hidden rounded-2xl border border-border/70 bg-card/80 shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-[12px]">
            <thead className="border-b border-border/60 text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Guest</th>
                <th className="px-4 py-3 font-medium">RSVP</th>
                <th className="px-4 py-3 font-medium">Seat</th>
                <th className="px-4 py-3 font-medium">Dietary / access</th>
                <th className="px-4 py-3 font-medium">Check-in</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40">
              {filtered.map((guest) => (
                <tr key={guest.id}>
                  <td className="px-4 py-3">
                    <p className="font-medium">{guest.name}</p>
                    <p className="text-[11px] text-muted-foreground">{guest.email || guest.phone || "—"}</p>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={guest.rsvp || "Pending"}
                      onChange={async (e) => {
                        await base44.entities.Guest.update(guest.id, { rsvp: e.target.value });
                        reload();
                      }}
                      className={`rounded-md px-2 py-1 text-[10.5px] font-semibold ${RSVP_TONE[guest.rsvp] || RSVP_TONE.Pending}`}
                    >
                      {["Pending", "Confirmed", "Maybe", "Declined"].map((r) => (
                        <option key={r} className="bg-popover text-foreground">
                          {r}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{guest.seat || "—"}</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {[guest.dietary, guest.accessibility].filter(Boolean).join(" · ") || "—"}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleCheckIn(guest)}
                      className={`rounded-full px-2 py-1 text-[10.5px] font-semibold ${
                        guest.checked_in ? "bg-emerald-50 text-emerald-700" : "bg-secondary text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {guest.checked_in ? "Checked in" : "Check in"}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-2">
                      <button type="button" onClick={() => setQrGuest(guest)} className="text-muted-foreground hover:text-primary" aria-label="Show QR ticket">
                        <QrCode className="h-3.5 w-3.5" />
                      </button>
                      <button type="button" onClick={() => setFeedbackGuest(guest)} className="text-muted-foreground hover:text-accent" aria-label="Guest feedback">
                        <Star className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => base44.entities.Guest.delete(guest.id).then(reload)}
                        className="text-muted-foreground hover:text-destructive"
                        aria-label="Remove guest"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">
                    {guests.length ? "No guest matches that search." : "No guests yet — add the first one."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <AddGuestDialog eventId={eventId} open={addOpen} onOpenChange={setAddOpen} onSaved={reload} />

      <Dialog open={!!qrGuest} onOpenChange={(v) => !v && setQrGuest(null)}>
        <DialogContent className="max-w-sm border-border/70 bg-popover/95 text-center backdrop-blur-xl">
          <DialogHeader>
            <DialogTitle className="font-heading text-base">{qrGuest?.name}</DialogTitle>
          </DialogHeader>
          {qrGuest && (
            <div className="space-y-3">
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(qrGuest.qr_token || qrGuest.id)}`}
                alt={`Entry QR for ${qrGuest.name}`}
                className="mx-auto rounded-xl bg-white p-2"
                width={200}
                height={200}
              />
              <p className="text-[11px] text-muted-foreground">
                Ticket code <span className="font-mono">{qrGuest.qr_token || qrGuest.id}</span>
              </p>
              <p className="text-[11px] text-muted-foreground">
                Show this at the entrance, then mark the guest as checked in from the list.
              </p>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <FeedbackDialog guest={feedbackGuest} onClose={() => setFeedbackGuest(null)} onSaved={reload} />
    </div>
  );
}

function AddGuestDialog({ eventId, open, onOpenChange, onSaved }) {
  const [form, setForm] = useState({ name: "", email: "", phone: "", rsvp: "Pending", dietary: "", accessibility: "", seat: "" });
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!form.name.trim()) return;
    setSaving(true);
    await base44.entities.Guest.create({
      ...form,
      event_id: eventId,
      qr_token: `AT-${Math.random().toString(36).slice(2, 8).toUpperCase()}-${Date.now().toString(36).slice(-4).toUpperCase()}`,
      checked_in: false,
    });
    setSaving(false);
    setForm({ name: "", email: "", phone: "", rsvp: "Pending", dietary: "", accessibility: "", seat: "" });
    onOpenChange(false);
    onSaved();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md border-border/70 bg-popover/95 backdrop-blur-xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-base">Add a guest</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label htmlFor="g-name">Name</Label>
            <Input id="g-name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className="mt-1.5 rounded-xl" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="g-email">Email</Label>
              <Input id="g-email" type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} className="mt-1.5 rounded-xl" />
            </div>
            <div>
              <Label htmlFor="g-phone">Phone</Label>
              <Input id="g-phone" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} className="mt-1.5 rounded-xl" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>RSVP</Label>
              <select
                value={form.rsvp}
                onChange={(e) => setForm((f) => ({ ...f, rsvp: e.target.value }))}
                className="mt-1.5 h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
              >
                {["Pending", "Confirmed", "Maybe", "Declined"].map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="g-seat">Seat</Label>
              <Input id="g-seat" value={form.seat} onChange={(e) => setForm((f) => ({ ...f, seat: e.target.value }))} className="mt-1.5 rounded-xl" />
            </div>
          </div>
          <div>
            <Label htmlFor="g-diet">Dietary preference</Label>
            <Input id="g-diet" value={form.dietary} onChange={(e) => setForm((f) => ({ ...f, dietary: e.target.value }))} className="mt-1.5 rounded-xl" />
          </div>
          <div>
            <Label htmlFor="g-access">Accessibility requirement</Label>
            <Input id="g-access" value={form.accessibility} onChange={(e) => setForm((f) => ({ ...f, accessibility: e.target.value }))} className="mt-1.5 rounded-xl" />
          </div>
          <Button className="w-full rounded-xl" onClick={save} disabled={saving || !form.name.trim()}>
            {saving ? "Saving…" : "Add guest"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function FeedbackDialog({ guest, onClose, onSaved }) {
  const [rating, setRating] = useState(5);
  const [text, setText] = useState("");
  const [loadedId, setLoadedId] = useState(null);

  if (guest && guest.id !== loadedId) {
    setLoadedId(guest.id);
    setRating(guest.feedback_rating || 5);
    setText(guest.feedback_text || "");
  }

  const save = async () => {
    await base44.entities.Guest.update(guest.id, { feedback_rating: rating, feedback_text: text });
    onClose();
    onSaved();
  };

  return (
    <Dialog open={!!guest} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-sm border-border/70 bg-popover/95 backdrop-blur-xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-base">Feedback — {guest?.name}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="flex gap-1.5">
            {[1, 2, 3, 4, 5].map((value) => (
              <button key={value} type="button" onClick={() => setRating(value)} aria-label={`${value} stars`}>
                <Star className={`h-5 w-5 ${value <= rating ? "fill-amber-400 text-amber-400" : "text-muted-foreground"}`} />
              </button>
            ))}
          </div>
          <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="What did they say?" className="rounded-xl" />
          <Button className="w-full rounded-xl" onClick={save}>
            Save feedback
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}