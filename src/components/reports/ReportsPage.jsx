import { useState } from "react";
import { useParams } from "@tanstack/react-router";
import { CalendarDays, Copy, FileDown, FileSpreadsheet, FileText, Layers, Link2, ShieldCheck, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PosterExport } from "@/components/reports/PosterExport";
import { useEventData } from "@/hooks/useEventData";
import { downloadCsv, downloadPdf } from "@/lib/exports";
import { posterDataUrl } from "@/lib/posterRender";
import { formatMoney } from "@/lib/currency";
import { eventWindow } from "@/lib/eventTime";
import { toast } from "sonner";



export function ReportsPage() {
  const { eventId } = useParams({ from: "/_authed/events/$eventId" });
  const { event, budgetLines, expenses, schedule, tasks, issues, runs, messages, guests, team, loading } = useEventData(eventId);
  const [busy, setBusy] = useState("");

  if (loading || !event) return <div className="h-72 animate-pulse rounded-2xl border border-border/60 bg-card/40" />;

  const money = (n) => formatMoney(n, event.currency);
  const header = `${event.name} · ${event.category} · ${event.event_date} ${event.start_time || ""} · ${event.venue || "venue TBD"} · ${event.guest_count} guests`;
  const estimated = budgetLines.reduce((s, l) => s + (Number(l.estimated) || 0), 0);
  const actual = expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);

  const eventDetails = [
    `Category: ${event.category}`,
    `Date: ${event.event_date}`,
    `Time: ${eventWindow(event)}${event.duration_hours ? ` (${event.duration_hours} hours)` : ""}`,
    `Venue: ${event.venue || "To be confirmed"}`,
    `Location: ${event.location || "To be confirmed"}`,
    `Setting: ${event.setting || "—"}`,
    `Guests: ${event.guest_count || "—"}`,
    `Budget: ${money(event.budget)}`,
    `Status: ${event.status || "—"}`,
    `Approval: ${event.approval_status || "Draft"}`,
    `Readiness: ${event.readiness_score || 0}%`,
  ];

  const guestLines = guests.map(
    (g) =>
      `${g.name} · ${g.rsvp || "Pending"}${g.checked_in ? " · checked in" : ""} · ${g.email || g.phone || "no contact"} · seat ${g.seat || "—"}${g.dietary ? ` · ${g.dietary}` : ""}`,
  );

  const teamLines = team.map((m) => `${m.name} · ${m.role} · ${m.email || m.phone || "no contact"}`);

  const exports = [
    {
      label: "Event brief",
      hint: "Every detail of this event on one sheet",
      icon: CalendarDays,
      run: () =>
        downloadPdf({
          filename: `${slug(event.name)}-brief.pdf`,
          title: `${event.name} — Event Brief`,
          subtitle: header,
          sections: [
            { heading: "At a glance", lines: eventDetails },
            { heading: "About the event", lines: (event.description || "No description yet.").split("\n") },
            { heading: "Special requirements", lines: (event.special_requirements || "None recorded.").split("\n") },
            { heading: "Plan summary", lines: (event.plan_summary || "No consolidated plan yet.").split("\n") },
            { heading: "Key contacts", lines: teamLines },
          ],
        }),
    },
    {
      label: "Guest list",
      hint: "RSVP status, contacts, seats and check-in",
      icon: Users,
      run: () =>
        downloadPdf({
          filename: `${slug(event.name)}-guest-list.pdf`,
          title: `${event.name} — Guest List`,
          subtitle: header,
          sections: [
            {
              heading: "RSVP summary",
              lines: [
                `Invited ${guests.length} · confirmed ${guests.filter((g) => g.rsvp === "Confirmed").length} · maybe ${guests.filter((g) => g.rsvp === "Maybe").length} · declined ${guests.filter((g) => g.rsvp === "Declined").length} · checked in ${guests.filter((g) => g.checked_in).length}`,
              ],
            },
            { heading: "Guests", lines: guestLines },
            { heading: "Dietary & accessibility", lines: guests.filter((g) => g.dietary || g.accessibility).map((g) => `${g.name}: ${[g.dietary, g.accessibility].filter(Boolean).join(" · ")}`) },
          ],
        }),
    },
    {
      label: "Complete event pack",
      hint: "Brief, budget, timetable, tasks, guests, risks",
      icon: Layers,
      run: () =>
        downloadPdf({
          filename: `${slug(event.name)}-event-pack.pdf`,
          title: `${event.name} — Complete Event Pack`,
          subtitle: header,
          coverImage: posterDataUrl(event),
          sections: [
            { heading: "At a glance", lines: eventDetails },
            { heading: "About the event", lines: (event.description || "No description yet.").split("\n") },
            { heading: "Plan summary", lines: (event.plan_summary || "No consolidated plan yet.").split("\n") },
            {
              heading: "Budget",
              lines: [
                `Available: ${money(event.budget)} · Estimated: ${money(estimated)} · Actual: ${money(actual)}`,
                ...budgetLines.map((l) => `${l.category}: estimated ${money(l.estimated)} — ${l.notes || ""}`),
              ],
            },
            { heading: "Timetable", lines: schedule.map((s) => `${s.start_time}–${s.end_time} · ${s.title} · ${s.owner || "no owner"}`) },
            { heading: "Checklist", lines: tasks.map((t) => `[${t.status}] ${t.title} · ${t.priority} · ${t.assignee || "unassigned"} · due ${t.due_date || "—"}`) },
            { heading: "Guests", lines: guestLines },
            { heading: "Team", lines: teamLines },
            { heading: "Risks & open issues", lines: issues.filter((i) => !i.resolved).map((i) => `[${i.severity}] ${i.message} → ${i.fix}`) },
          ],
        }),
    },
    {
      label: "Complete event plan",
      hint: "Summary, budget, timetable, checklist, risks",
      icon: FileText,
      run: () =>
        downloadPdf({
          filename: `${slug(event.name)}-plan.pdf`,
          title: `${event.name} — Event Plan`,
          subtitle: header,
          sections: [
            { heading: "Plan summary", lines: (event.plan_summary || "No consolidated plan yet.").split("\n") },
            {
              heading: "Budget",
              lines: [
                `Available: ${money(event.budget)} · Estimated: ${money(estimated)} · Actual: ${money(actual)}`,
                ...budgetLines.map((l) => `${l.category}: estimated ${money(l.estimated)} — ${l.notes || ""}`),
              ],
            },
            { heading: "Timetable", lines: schedule.map((s) => `${s.start_time}–${s.end_time} · ${s.title} · ${s.owner || "no owner"} · ${s.resources || "no resources"}`) },
            { heading: "Checklist", lines: tasks.map((t) => `[${t.status}] ${t.title} · ${t.priority} · ${t.assignee || "unassigned"} · due ${t.due_date || "—"}`) },
            { heading: "Risks & open issues", lines: issues.filter((i) => !i.resolved).map((i) => `[${i.severity}] ${i.message} → ${i.fix}`) },
            { heading: "Team", lines: team.map((m) => `${m.name} · ${m.role} · ${m.email || m.phone || "no contact"}`) },
          ],
        }),
    },
    {
      label: "Budget report",
      hint: "Lines, actuals and remaining balance",
      icon: FileText,
      run: () =>
        downloadPdf({
          filename: `${slug(event.name)}-budget.pdf`,
          title: `${event.name} — Budget Report`,
          subtitle: `${header} · Approved: ${event.budget_approved ? "yes" : "no"}`,
          sections: [
            { heading: "Totals", lines: [`Available ${money(event.budget)}`, `Estimated ${money(estimated)}`, `Actual ${money(actual)}`, `Remaining ${money(Number(event.budget) - actual)}`] },
            { heading: "Lines", lines: budgetLines.map((l) => `${l.category}: ${money(l.estimated)} — ${l.notes || ""}`) },
            { heading: "Expenses", lines: expenses.map((e) => `${e.spent_on || "—"} · ${e.category} · ${money(e.amount)} · ${e.description || ""} · ${e.paid_by || ""}`) },
          ],
        }),
    },
    {
      label: "Timetable",
      hint: "Every block with owner and resources",
      icon: FileText,
      run: () =>
        downloadPdf({
          filename: `${slug(event.name)}-timetable.pdf`,
          title: `${event.name} — Timetable`,
          subtitle: header,
          sections: [{ heading: "Schedule", lines: schedule.map((s) => `${s.start_time}–${s.end_time} · ${s.title} (${s.type}) · ${s.owner || "no owner"} · ${s.resources || "no resources"}`) }],
        }),
    },
    {
      label: "Task checklist",
      hint: "Status, owner and deadline",
      icon: FileText,
      run: () =>
        downloadPdf({
          filename: `${slug(event.name)}-checklist.pdf`,
          title: `${event.name} — Task Checklist`,
          subtitle: header,
          sections: [{ heading: "Tasks", lines: tasks.map((t) => `[${t.status}] ${t.title} · ${t.priority} · ${t.assignee || "unassigned"} · due ${t.due_date || "—"}`) }],
        }),
    },
    {
      label: "Risk assessment",
      hint: "Open issues and recommended fixes",
      icon: ShieldCheck,
      run: () =>
        downloadPdf({
          filename: `${slug(event.name)}-risks.pdf`,
          title: `${event.name} — Risk Assessment`,
          subtitle: header,
          sections: [{ heading: "Open issues", lines: issues.filter((i) => !i.resolved).map((i) => `[${i.severity}] ${i.category}: ${i.message} → ${i.fix}`) }],
        }),
    },
    {
      label: "Agent review report",
      hint: "Full decision trail and verdicts",
      icon: FileText,
      run: () => {
        const run = runs[0];
        const runMessages = run ? messages.filter((m) => m.run_id === run.id).slice().reverse() : [];
        downloadPdf({
          filename: `${slug(event.name)}-agent-review.pdf`,
          title: `${event.name} — Agent Review`,
          subtitle: run ? `Run ${new Date(run.started_at || run.created_date).toLocaleString("en-IN")} · ${run.attempts || 0} review rounds · ${run.status}` : "No run recorded",
          sections: [
            { heading: "Verdict", lines: [run?.summary || "No summary."] },
            { heading: "Decision trail", lines: runMessages.map((m) => `${m.agent} · ${m.title} — ${m.content}`) },
            { heading: "Issues", lines: issues.map((i) => `[${i.severity}] ${i.message} → ${i.fix}`) },
          ],
        });
      },
    },
    {
      label: "Final event report",
      hint: "Guests, feedback and delivery",
      icon: FileText,
      run: () =>
        downloadPdf({
          filename: `${slug(event.name)}-final-report.pdf`,
          title: `${event.name} — Final Report`,
          subtitle: header,
          sections: [
            { heading: "Guests", lines: [`Invited ${guests.length} · confirmed ${guests.filter((g) => g.rsvp === "Confirmed").length} · checked in ${guests.filter((g) => g.checked_in).length}`] },
            { heading: "Feedback", lines: guests.filter((g) => g.feedback_rating).map((g) => `${g.name}: ${g.feedback_rating}/5 ${g.feedback_text || ""}`) },
            { heading: "Delivery", lines: tasks.map((t) => `[${t.status}] ${t.title}`) },
            { heading: "Spend", lines: [`Estimated ${money(estimated)} · actual ${money(actual)}`] },
          ],
        }),
    },
  ];

  const runExport = async (item) => {
    setBusy(item.label);
    try {
      const url = await item.run();
      toast.success(`${item.label} downloaded`, {
        action: url ? { label: "Open", onClick: () => window.open(url, "_blank", "noopener") } : undefined,
      });
    } catch (err) {
      toast.error(err?.message || "Export failed");
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-heading text-lg font-semibold">Reports & exports</h2>
        <p className="text-xs text-muted-foreground">Everything below is built from this event&apos;s live records.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {exports.map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={() => runExport(item)}
            disabled={!!busy}
            className="flex items-start gap-3 rounded-2xl border border-border/70 bg-card/60 p-4 text-left transition-all hover:-translate-y-0.5 hover:border-primary/40 disabled:opacity-60"
          >
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
              <item.icon className="h-4 w-4" />
            </span>
            <span>
              <span className="block text-[12.5px] font-semibold">{item.label}</span>
              <span className="block text-[11px] text-muted-foreground">{item.hint}</span>
            </span>
          </button>
        ))}
      </div>

      <PosterExport event={event} />

      <section className="rounded-2xl border border-border/70 bg-card/60 p-5">
        <h3 className="flex items-center gap-2 font-heading text-sm font-semibold">
          <FileSpreadsheet className="h-4 w-4 text-emerald-400" /> Spreadsheet exports
        </h3>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            className="rounded-lg border-border/70"
            onClick={() =>
              downloadCsv(
                `${slug(event.name)}-expenses.csv`,
                expenses.map((e) => ({ date: e.spent_on || "", category: e.category, description: e.description || "", amount: e.amount, paid_by: e.paid_by || "" })),
              )
            }
          >
            <FileDown className="mr-1.5 h-3.5 w-3.5" /> Expenses CSV
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="rounded-lg border-border/70"
            onClick={() =>
              downloadCsv(
                `${slug(event.name)}-tasks.csv`,
                tasks.map((t) => ({ task: t.title, status: t.status, priority: t.priority, assignee: t.assignee || "", due_date: t.due_date || "", activity: t.activity || "" })),
              )
            }
          >
            <FileDown className="mr-1.5 h-3.5 w-3.5" /> Tasks CSV
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="rounded-lg border-border/70"
            onClick={() =>
              downloadCsv(
                `${slug(event.name)}-guests.csv`,
                guests.map((g) => ({ name: g.name, email: g.email || "", phone: g.phone || "", rsvp: g.rsvp, seat: g.seat || "", checked_in: g.checked_in ? "yes" : "no", dietary: g.dietary || "" })),
              )
            }
          >
            <FileDown className="mr-1.5 h-3.5 w-3.5" /> Guests CSV
          </Button>
        </div>
        <p className="mt-2 text-[11px] text-muted-foreground">CSV files open directly in Excel and Google Sheets.</p>
      </section>

      <section className="rounded-2xl border border-border/70 bg-card/60 p-5">
        <h3 className="flex items-center gap-2 font-heading text-sm font-semibold">
          <Link2 className="h-4 w-4 text-accent" /> Share the plan
        </h3>
        <p className="mt-1 text-[12px] text-muted-foreground">
          Anyone you share this link with must sign in, and only you and your workspace admins can open this event&apos;s data.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            className="rounded-lg border-border/70"
            onClick={() => {
              navigator.clipboard.writeText(`${window.location.origin}/events/${eventId}`);
              toast.success("Event link copied");
            }}
          >
            <Copy className="mr-1.5 h-3.5 w-3.5" /> Copy event link
          </Button>
        </div>
      </section>
    </div>
  );
}

function slug(value) {
  return String(value || "event").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}