import { useState } from "react";
import { useParams } from "@tanstack/react-router";
import { Plus, Trash2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useEventData } from "@/hooks/useEventData";
import { base44 } from "@/api/base44Client";

const ROLES = [
  { name: "Administrator", blurb: "Full access: event settings, budget approval, team and data." },
  { name: "Event Organizer", blurb: "Runs the plan: schedule, budget, tasks and guests." },
  { name: "Team Leader", blurb: "Owns a workstream and the tasks assigned to it." },
  { name: "Volunteer", blurb: "Sees assigned tasks and check-in duties on event day." },
];

export function TeamPage() {
  const { eventId } = useParams({ from: "/_authed/events/$eventId" });
  const { tasks, team, loading, reload } = useEventData(eventId);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", phone: "", role: "Team Leader", status: "Active" });
  const [saving, setSaving] = useState(false);

  if (loading) return <div className="h-72 animate-pulse rounded-2xl border border-border/60 bg-card/40" />;

  const save = async () => {
    if (!form.name.trim()) return;
    setSaving(true);
    await base44.entities.TeamMember.create({ ...form, event_id: eventId });
    setSaving(false);
    setForm({ name: "", email: "", phone: "", role: "Team Leader", status: "Active" });
    setOpen(false);
    reload();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-heading text-lg font-semibold">Team & responsibilities</h2>
          <p className="text-xs text-muted-foreground">Role-based crew list with live task load per person.</p>
        </div>
        <Button size="sm" className="rounded-lg" onClick={() => setOpen(true)}>
          <Plus className="mr-1.5 h-3.5 w-3.5" /> Add member
        </Button>
      </div>

      {team.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border/70 p-10 text-center text-sm text-muted-foreground">
          No crew added yet. Add your organisers, team leaders and volunteers to assign work.
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {team.map((member) => {
            const assigned = tasks.filter((t) => t.assignee === member.name);
            const done = assigned.filter((t) => t.status === "Completed").length;
            return (
              <div key={member.id} className="rounded-2xl border border-border/70 bg-card/60 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-heading text-sm font-semibold">{member.name}</p>
                    <p className="truncate text-[11px] text-muted-foreground">{member.email || member.phone || "No contact"}</p>
                  </div>
                  <button
                    type="button"
                    className="text-muted-foreground hover:text-destructive"
                    onClick={() => base44.entities.TeamMember.delete(member.id).then(reload)}
                    aria-label="Remove member"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <span className="mt-2 inline-block rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-primary">
                  {member.role}
                </span>
                <div className="mt-3 flex items-center justify-between text-[11px] text-muted-foreground">
                  <span>
                    {assigned.length} task{assigned.length === 1 ? "" : "s"} assigned
                  </span>
                  <span>{done} done</span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-secondary">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-primary to-accent"
                    style={{ width: `${assigned.length ? (done / assigned.length) * 100 : 0}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      <section className="rounded-2xl border border-border/70 bg-card/60 p-5">
        <h3 className="flex items-center gap-2 font-heading text-sm font-semibold">
          <Users className="h-4 w-4 text-accent" /> Roles in Agent Trio
        </h3>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {ROLES.map((role) => (
            <li key={role.name} className="rounded-xl border border-border/60 bg-secondary/25 p-3">
              <p className="text-[12px] font-semibold">{role.name}</p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">{role.blurb}</p>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[11px] text-muted-foreground">
          Team records belong to the event owner. Sign-in accounts are managed by the workspace admin from App Users.
        </p>
      </section>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md border-border/70 bg-popover/95">
          <DialogHeader>
            <DialogTitle className="font-heading text-base">Add a team member</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label htmlFor="t-name">Name</Label>
              <Input id="t-name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className="mt-1.5 rounded-xl" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="t-email">Email</Label>
                <Input id="t-email" type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} className="mt-1.5 rounded-xl" />
              </div>
              <div>
                <Label htmlFor="t-phone">Phone</Label>
                <Input id="t-phone" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} className="mt-1.5 rounded-xl" />
              </div>
            </div>
            <div>
              <Label>Role</Label>
              <select
                value={form.role}
                onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
                className="mt-1.5 h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
              >
                {ROLES.map((role) => (
                  <option key={role.name}>{role.name}</option>
                ))}
              </select>
            </div>
            <Button className="w-full rounded-xl" onClick={save} disabled={saving || !form.name.trim()}>
              {saving ? "Saving…" : "Add member"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}