import { useState } from "react";
import { useParams } from "@tanstack/react-router";
import { CheckCircle2, ClipboardList, Clock, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useEventData } from "@/hooks/useEventData";
import { base44 } from "@/api/base44Client";
import { toast } from "sonner";
import { deleteCalendarEntry } from "@/lib/server-fns";
import { isAutoSyncEnabled, syncEventCalendar } from "@/lib/calendarSync";

const PRIORITY_TONE = {
  High: "bg-destructive/15 text-destructive",
  Medium: "bg-amber-50 text-amber-700",
  Low: "bg-emerald-50 text-emerald-700",
};

const SECTIONS = [
  { key: "Pending", label: "Pending" },
  { key: "In Progress", label: "In progress" },
  { key: "Overdue", label: "Overdue" },
  { key: "Completed", label: "Completed" },
];

export function TasksPage() {
  const { eventId } = useParams({ from: "/_authed/events/$eventId" });
  const { event, tasks, team, loading, reload } = useEventData(eventId);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  if (loading || !event) return <div className="h-72 animate-pulse rounded-2xl border border-border/60 bg-card/40" />;

  const today = new Date(new Date().toDateString());
  const grouped = {
    Pending: tasks.filter((t) => t.status === "Pending" && !(t.due_date && new Date(t.due_date) < today)),
    "In Progress": tasks.filter((t) => t.status === "In Progress" && !(t.due_date && new Date(t.due_date) < today)),
    Overdue: tasks.filter((t) => t.status !== "Completed" && t.due_date && new Date(t.due_date) < today),
    Completed: tasks.filter((t) => t.status === "Completed"),
  };
  const donePct = tasks.length ? Math.round((grouped.Completed.length / tasks.length) * 100) : 0;

  const setStatus = async (task, status) => {
    await base44.entities.TaskItem.update(task.id, { status });
    reload();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-heading text-lg font-semibold">Task checklist</h2>
          <p className="text-xs text-muted-foreground">
            {grouped.Completed.length} of {tasks.length} complete · {donePct}% done
          </p>
        </div>
        <Button
          size="sm"
          className="rounded-lg"
          onClick={() => {
            setEditing(null);
            setOpen(true);
          }}
        >
          <Plus className="mr-1.5 h-3.5 w-3.5" /> Add task
        </Button>
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-secondary">
        <div className="h-full rounded-full bg-gradient-to-r from-primary to-accent transition-all duration-700" style={{ width: `${donePct}%` }} />
      </div>

      {tasks.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border/70 p-10 text-center text-sm text-muted-foreground">
          No tasks yet. Run the agents to generate the preparation checklist, or add one yourself.
        </p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {SECTIONS.map((section) => (
            <section key={section.key} className="rounded-2xl border border-border/70 bg-card/80 p-4 shadow-sm">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="flex items-center gap-2 font-heading text-sm font-semibold">
                  {section.key === "Completed" ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" /> : <Clock className="h-3.5 w-3.5 text-muted-foreground" />}
                  {section.label}
                </h3>
                <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] text-muted-foreground">{grouped[section.key].length}</span>
              </div>
              {grouped[section.key].length === 0 ? (
                <p className="py-4 text-center text-[11.5px] text-muted-foreground">Nothing here.</p>
              ) : (
                <ul className="space-y-2">
                  {grouped[section.key].map((task) => (
                    <li key={task.id} className="rounded-xl border border-border/60 bg-secondary/25 p-3">
                      <div className="flex items-start gap-2">
                        <input
                          type="checkbox"
                          checked={task.status === "Completed"}
                          onChange={(e) => setStatus(task, e.target.checked ? "Completed" : "Pending")}
                          className="mt-1 h-3.5 w-3.5 accent-[hsl(var(--primary))]"
                          aria-label="Mark complete"
                        />
                        <div className="min-w-0 flex-1">
                          <p className={`text-[12.5px] font-medium ${task.status === "Completed" ? "text-muted-foreground line-through" : ""}`}>
                            {task.title}
                          </p>
                          {task.description && <p className="mt-0.5 line-clamp-2 text-[11px] text-muted-foreground">{task.description}</p>}
                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                            <span className={`rounded-full px-1.5 py-0.5 text-[9.5px] font-semibold uppercase ${PRIORITY_TONE[task.priority] || PRIORITY_TONE.Medium}`}>
                              {task.priority || "Medium"}
                            </span>
                            <span className="text-[10px] text-muted-foreground">{task.assignee || "Unassigned"}</span>
                            <span className="text-[10px] text-muted-foreground">· due {task.due_date || "—"}</span>
                            {task.activity && <span className="text-[10px] text-muted-foreground">· {task.activity}</span>}
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <select
                            value={task.status || "Pending"}
                            onChange={(e) => setStatus(task, e.target.value)}
                            className="h-7 rounded-md border border-input bg-background px-1.5 text-[10px]"
                          >
                            {["Pending", "In Progress", "Completed"].map((status) => (
                              <option key={status}>{status}</option>
                            ))}
                          </select>
                          <button
                            type="button"
                            className="text-[10px] text-primary hover:text-accent"
                            onClick={() => {
                              setEditing(task);
                              setOpen(true);
                            }}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="text-muted-foreground hover:text-destructive"
                            onClick={async () => {
                              if (isAutoSyncEnabled() && task.calendar_event_id) {
                                await deleteCalendarEntry({ data: { calendarEventId: task.calendar_event_id } }).catch(() => null);
                              }
                              await base44.entities.TaskItem.delete(task.id);
                              reload();
                            }}
                            aria-label="Delete task"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      )}

      <TaskDialog
        eventId={eventId}
        task={editing}
        team={team}
        open={open}
        onOpenChange={setOpen}
        onSaved={() => {
          setOpen(false);
          reload();
          if (isAutoSyncEnabled()) {
            syncEventCalendar(eventId)
              .then((res) => {
                if (res?.connected && res.synced) toast.success("Tasks synced to Google Calendar");
              })
              .catch(() => null);
          }
        }}
      />
    </div>
  );
}

function TaskDialog({ eventId, task, team, open, onOpenChange, onSaved }) {
  const [form, setForm] = useState({ title: "", description: "", priority: "Medium", assignee: "", due_date: "", activity: "" });
  const [saving, setSaving] = useState(false);
  const [loadedId, setLoadedId] = useState(null);

  if (open && (task?.id || null) !== loadedId) {
    setLoadedId(task?.id || null);
    setForm({
      title: task?.title || "",
      description: task?.description || "",
      priority: task?.priority || "Medium",
      assignee: task?.assignee || "",
      due_date: task?.due_date || "",
      activity: task?.activity || "",
    });
  }

  const save = async () => {
    if (!form.title.trim()) return;
    setSaving(true);
    if (task) await base44.entities.TaskItem.update(task.id, form);
    else await base44.entities.TaskItem.create({ ...form, event_id: eventId, status: "Pending" });
    setSaving(false);
    onSaved();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md border-border/70 bg-popover/95 backdrop-blur-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-heading text-base">
            <ClipboardList className="h-4 w-4 text-primary" /> {task ? "Edit task" : "New task"}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label htmlFor="task-title">Task</Label>
            <Input id="task-title" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} className="mt-1.5 rounded-xl" />
          </div>
          <div>
            <Label htmlFor="task-desc">Description</Label>
            <Textarea id="task-desc" rows={3} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} className="mt-1.5 rounded-xl" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Priority</Label>
              <select
                value={form.priority}
                onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))}
                className="mt-1.5 h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
              >
                {["High", "Medium", "Low"].map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </div>
            <div>
              <Label>Due date</Label>
              <Input type="date" value={form.due_date} onChange={(e) => setForm((f) => ({ ...f, due_date: e.target.value }))} className="mt-1.5 rounded-xl" />
            </div>
          </div>
          <div>
            <Label>Assigned to</Label>
            {team.length > 0 ? (
              <select
                value={form.assignee}
                onChange={(e) => setForm((f) => ({ ...f, assignee: e.target.value }))}
                className="mt-1.5 h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
              >
                <option value="">Unassigned</option>
                {team.map((member) => (
                  <option key={member.id} value={member.name}>
                    {member.name} — {member.role}
                  </option>
                ))}
              </select>
            ) : (
              <Input
                value={form.assignee}
                onChange={(e) => setForm((f) => ({ ...f, assignee: e.target.value }))}
                placeholder="Type a name, or add team members first"
                className="mt-1.5 rounded-xl"
              />
            )}
          </div>
          <div>
            <Label>Related activity</Label>
            <Input value={form.activity} onChange={(e) => setForm((f) => ({ ...f, activity: e.target.value }))} className="mt-1.5 rounded-xl" />
          </div>
          <Button className="w-full rounded-xl" onClick={save} disabled={saving || !form.title.trim()}>
            {saving ? "Saving…" : task ? "Save task" : "Add task"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}