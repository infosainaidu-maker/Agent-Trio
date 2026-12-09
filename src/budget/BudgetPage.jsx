import { useEffect, useMemo, useState } from "react";
import { useParams } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { AlertTriangle, Check, Loader2, Lock, Plus, Sparkles, Trash2, Unlock, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { StatTile } from "@/components/common/StatTile";
import { useEventData } from "@/hooks/useEventData";
import { BUDGET_CATEGORIES } from "@/lib/readiness";
import { formatMoney } from "@/lib/currency";
import { base44 } from "@/api/base44Client";
import { runAdvisory } from "@/lib/server-fns";
import { toast } from "sonner";

const COLORS = ["hsl(var(--chart-1))", "hsl(var(--chart-2))", "hsl(var(--chart-3))", "hsl(var(--chart-4))", "hsl(var(--chart-5))", "#8b5cf6", "#22d3ee", "#f472b6", "#34d399"];


export function BudgetPage() {
  const { eventId } = useParams({ from: "/_authed/events/$eventId" });
  const { event, budgetLines, expenses, loading, reload } = useEventData(eventId);
  const rescue = useServerFn(runAdvisory);
  const [editLine, setEditLine] = useState(null);
  const [expenseOpen, setExpenseOpen] = useState(false);
  const [rescueState, setRescueState] = useState({ loading: false, result: null, error: "" });

  const actualByCategory = useMemo(() => {
    const map = {};
    expenses.forEach((expense) => {
      map[expense.category] = (map[expense.category] || 0) + (Number(expense.amount) || 0);
    });
    return map;
  }, [expenses]);

  if (loading || !event) return <div className="h-72 animate-pulse rounded-2xl border border-border/60 bg-card/40" />;

  const money = (n) => formatMoney(n, event.currency);
  const budget = Number(event.budget) || 0;
  const estimated = budgetLines.reduce((sum, l) => sum + (Number(l.estimated) || 0), 0);
  const actual = expenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  const remaining = budget - actual;
  const usedPct = budget ? Math.round((actual / budget) * 100) : 0;
  const perPerson = Math.round(budget / Math.max(1, Number(event.guest_count) || 1));
  const overBudget = estimated > budget;
  const chartData = budgetLines.map((line) => ({ name: line.category, value: Number(line.estimated) || 0 }));

  const setApproval = async (approved) => {
    await base44.entities.EventPlan.update(event.id, { budget_approved: approved });
    toast.success(approved ? "Budget locked as approved" : "Budget unlocked for editing");
    reload();
  };

  const runRescue = async () => {
    setRescueState({ loading: true, result: null, error: "" });
    try {
      const result = await rescue({ data: { eventId, mode: "rescue" } });
      setRescueState({ loading: false, result, error: "" });
    } catch (err) {
      setRescueState({ loading: false, result: null, error: err?.message || "Budget Rescue could not run." });
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-heading text-lg font-semibold">Budget management</h2>
          <p className="text-xs text-muted-foreground">Estimated from the agent plan · actual from the expenses you record.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" className="rounded-lg border-border/70" onClick={() => setExpenseOpen(true)}>
            <Plus className="mr-1.5 h-3.5 w-3.5" /> Expense
          </Button>
          <Button variant="outline" size="sm" className="rounded-lg border-border/70" onClick={runRescue} disabled={rescueState.loading}>
            {rescueState.loading ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Sparkles className="mr-1.5 h-3.5 w-3.5" />}
            Budget Rescue
          </Button>
          {event.budget_approved ? (
            <Button size="sm" variant="secondary" className="rounded-lg" onClick={() => setApproval(false)}>
              <Unlock className="mr-1.5 h-3.5 w-3.5" /> Unlock budget
            </Button>
          ) : (
            <Button size="sm" className="rounded-lg" onClick={() => setApproval(true)}>
              <Lock className="mr-1.5 h-3.5 w-3.5" /> Approve budget
            </Button>
          )}
        </div>
      </div>

      {event.budget_approved && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-[12px] text-emerald-800">
          <Check className="h-3.5 w-3.5" /> This budget is approved and locked. Editing a line will ask you to unlock it first.
        </div>
      )}
      {overBudget && (
        <div className="flex items-start gap-2 rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-[12px] text-destructive">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          The plan estimates {money(estimated)} against a budget of {money(budget)} — over by {money(estimated - budget)}. Run Budget Rescue for realistic cuts.
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatTile label="Available" value={money(budget)} icon={Wallet} />
        <StatTile label="Estimated" value={money(estimated)} tone={overBudget ? "rose" : "accent"} icon={Wallet} />
        <StatTile label="Actual spend" value={money(actual)} tone="amber" icon={Wallet} />
        <StatTile label="Remaining" value={money(remaining)} tone={remaining < 0 ? "rose" : "emerald"} icon={Wallet} />
        <StatTile label="Per guest" value={money(perPerson)} hint={`${usedPct}% of budget used`} icon={Wallet} tone="primary" />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_1.4fr]">
        <section className="rounded-2xl border border-border/70 bg-card/80 p-5 shadow-sm">
          <h3 className="font-heading text-sm font-semibold">Estimated split</h3>
          {chartData.length === 0 ? (
            <p className="mt-6 text-sm text-muted-foreground">No budget lines yet. Run the agents to generate the split.</p>
          ) : (
            <>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={chartData} dataKey="value" nameKey="name" innerRadius={58} outerRadius={90} paddingAngle={2} stroke="none">
                      {chartData.map((entry, index) => (
                        <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        background: "hsl(var(--popover))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: 12,
                        fontSize: 12,
                      }}
                      formatter={(value) => money(value)}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="mt-2 space-y-1">
                {chartData.map((entry, index) => (
                  <li key={entry.name} className="flex items-center gap-2 text-[11.5px]">
                    <span className="h-2 w-2 rounded-full" style={{ background: COLORS[index % COLORS.length] }} />
                    <span className="flex-1 truncate text-muted-foreground">{entry.name}</span>
                    <span className="num font-medium">{money(entry.value)}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <section className="rounded-2xl border border-border/70 bg-card/80 p-5 shadow-sm">
          <h3 className="font-heading text-sm font-semibold">Budget lines</h3>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-[12px]">
              <thead className="text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
                <tr>
                  <th className="pb-2 font-medium">Category</th>
                  <th className="pb-2 text-right font-medium">Estimated</th>
                  <th className="pb-2 text-right font-medium">Actual</th>
                  <th className="pb-2 text-right font-medium">Left</th>
                  <th className="pb-2" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {budgetLines.map((line) => {
                  const actualValue = actualByCategory[line.category] || 0;
                  const left = (Number(line.estimated) || 0) - actualValue;
                  return (
                    <tr key={line.id}>
                      <td className="py-2 pr-2">
                        <p className="font-medium">{line.category}</p>
                        {line.notes && <p className="line-clamp-1 text-[10.5px] text-muted-foreground">{line.notes}</p>}
                      </td>
                      <td className="num py-2 text-right">{money(line.estimated)}</td>
                      <td className="num py-2 text-right">{money(actualValue)}</td>
                      <td className={`num py-2 text-right ${left < 0 ? "text-destructive" : "text-muted-foreground"}`}>{money(left)}</td>
                      <td className="py-2 pl-2 text-right">
                        <Button size="sm" variant="ghost" className="h-7 px-2 text-[11px]" onClick={() => setEditLine(line)}>
                          Edit
                        </Button>
                      </td>
                    </tr>
                  );
                })}
                {budgetLines.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-muted-foreground">
                      No budget lines yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <section className="rounded-2xl border border-border/70 bg-card/80 p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <h3 className="font-heading text-sm font-semibold">Expense records</h3>
          <span className="text-[11px] text-muted-foreground">{expenses.length} recorded</span>
        </div>
        {expenses.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">No spending recorded yet. Add an expense to track actuals.</p>
        ) : (
          <ul className="mt-3 divide-y divide-border/50">
            {expenses.map((expense) => (
              <li key={expense.id} className="flex items-center gap-3 py-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12.5px] font-medium">{expense.description || expense.category}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {expense.category} · {expense.spent_on || "no date"} {expense.paid_by ? `· ${expense.paid_by}` : ""}
                  </p>
                </div>
                <span className="num text-[12.5px] font-semibold">{money(expense.amount)}</span>
                <button
                  type="button"
                  onClick={() => base44.entities.Expense.delete(expense.id).then(reload)}
                  className="text-muted-foreground hover:text-destructive"
                  aria-label="Delete expense"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h3 className="mb-3 font-heading text-sm font-semibold">Budget suggestions</h3>
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { name: "Economy", factor: 0.8, note: "Cuts decoration and giveaways, simpler catering." },
            { name: "Standard", factor: 1, note: "The plan as approved by the agents." },
            { name: "Premium", factor: 1.3, note: "Adds production value, better food and staging." },
          ].map((tier) => (
            <div key={tier.name} className="rounded-2xl border border-border/70 bg-card/50 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-primary">{tier.name}</p>
              <p className="num mt-1.5 font-heading text-lg font-semibold">{money(budget * tier.factor)}</p>
              <p className="text-[11px] text-muted-foreground">
                ≈ {money((budget * tier.factor) / Math.max(1, Number(event.guest_count) || 1))} per guest
              </p>
              <p className="mt-2 text-[11.5px] leading-relaxed text-muted-foreground">{tier.note}</p>
            </div>
          ))}
        </div>
      </section>

      {(rescueState.loading || rescueState.result || rescueState.error) && (
        <section className="rounded-2xl border border-primary/30 bg-primary/5 p-5">
          <h3 className="font-heading text-sm font-semibold">Budget Rescue</h3>
          {rescueState.loading && <p className="mt-2 text-sm text-muted-foreground">Workhorse is looking for realistic savings…</p>}
          {rescueState.error && <p className="mt-2 text-sm text-destructive">{rescueState.error}</p>}
          {rescueState.result && (
            <div className="mt-2 space-y-3">
              <p className="text-sm font-medium">{rescueState.result.title}</p>
              <p className="text-[12.5px] leading-relaxed text-muted-foreground">{rescueState.result.summary}</p>
              <ul className="space-y-2">
                {rescueState.result.points?.map((point, i) => (
                  <li key={i} className="rounded-xl border border-border/60 bg-card/60 p-3">
                    <p className="text-[12px] font-medium">{point.label}</p>
                    <p className="text-[11.5px] text-muted-foreground">{point.detail}</p>
                  </li>
                ))}
              </ul>
              {rescueState.result.actions?.length > 0 && (
                <ul className="space-y-1 text-[11.5px] text-muted-foreground">
                  {rescueState.result.actions.map((action, i) => (
                    <li key={i}>
                      → {action.action} <span className="text-foreground/70">({action.owner}, {action.when})</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </section>
      )}

      <EditLineDialog
        line={editLine}
        approved={event.budget_approved}
        onClose={() => setEditLine(null)}
        onSaved={() => {
          setEditLine(null);
          reload();
        }}
        onUnlock={() => setApproval(false)}
      />
      <ExpenseDialog eventId={eventId} open={expenseOpen} onOpenChange={setExpenseOpen} onSaved={reload} />
    </div>
  );
}

function EditLineDialog({ line, approved, onClose, onSaved, onUnlock }) {
  const [values, setValues] = useState({ estimated: "", notes: "" });
  const [saving, setSaving] = useState(false);

  const open = !!line;
  useEffect(() => {
    if (line) setValues({ estimated: String(line.estimated ?? ""), notes: line.notes || "" });
  }, [line]);
  const current = line ? { estimated: values.estimated, notes: values.notes } : null;

  const save = async () => {
    setSaving(true);
    await base44.entities.BudgetLine.update(line.id, {
      estimated: Number(current.estimated) || 0,
      notes: current.notes,
    });
    setSaving(false);
    onSaved();
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-md border-border/70 bg-popover/95 backdrop-blur-xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-base">{line?.category}</DialogTitle>
        </DialogHeader>
        {approved ? (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              This budget is approved. Unlocking it lets you change the numbers, but the approval will need to be given again.
            </p>
            <Button
              className="w-full rounded-xl"
              onClick={async () => {
                await onUnlock();
                onClose();
                toast.info("Budget unlocked — open the line again to edit it");
              }}
            >
              <Unlock className="mr-2 h-4 w-4" /> Unlock & edit
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            <div>
              <Label htmlFor="estimated">Estimated amount</Label>
              <Input
                id="estimated"
                type="number"
                value={current?.estimated ?? ""}
                onChange={(e) => setValues((v) => ({ ...v, estimated: e.target.value }))}
                className="mt-1.5 rounded-xl"
              />
            </div>
            <div>
              <Label htmlFor="notes">Notes</Label>
              <Input
                id="notes"
                value={current?.notes ?? ""}
                onChange={(e) => setValues((v) => ({ ...v, notes: e.target.value }))}
                className="mt-1.5 rounded-xl"
              />
            </div>
            <Button className="w-full rounded-xl" onClick={save} disabled={saving}>
              {saving ? "Saving…" : "Save line"}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function ExpenseDialog({ eventId, open, onOpenChange, onSaved }) {
  const [form, setForm] = useState({ category: BUDGET_CATEGORIES[0], description: "", amount: "", spent_on: "", paid_by: "" });
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!Number(form.amount)) return;
    setSaving(true);
    await base44.entities.Expense.create({ ...form, event_id: eventId, amount: Number(form.amount) });
    setSaving(false);
    setForm({ category: BUDGET_CATEGORIES[0], description: "", amount: "", spent_on: "", paid_by: "" });
    onOpenChange(false);
    onSaved();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md border-border/70 bg-popover/95 backdrop-blur-xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-base">Record an expense</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>Category</Label>
            <select
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              className="mt-1.5 h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
            >
              {BUDGET_CATEGORIES.map((category) => (
                <option key={category}>{category}</option>
              ))}
            </select>
          </div>
          <div>
            <Label htmlFor="exp-desc">What was it for?</Label>
            <Input id="exp-desc" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} className="mt-1.5 rounded-xl" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="exp-amount">Amount</Label>
              <Input id="exp-amount" type="number" value={form.amount} onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))} className="mt-1.5 rounded-xl" />
            </div>
            <div>
              <Label htmlFor="exp-date">Date</Label>
              <Input id="exp-date" type="date" value={form.spent_on} onChange={(e) => setForm((f) => ({ ...f, spent_on: e.target.value }))} className="mt-1.5 rounded-xl" />
            </div>
          </div>
          <div>
            <Label htmlFor="exp-paid">Paid by</Label>
            <Input id="exp-paid" value={form.paid_by} onChange={(e) => setForm((f) => ({ ...f, paid_by: e.target.value }))} className="mt-1.5 rounded-xl" />
          </div>
          <Button className="w-full rounded-xl" onClick={save} disabled={saving || !Number(form.amount)}>
            {saving ? "Saving…" : "Add expense"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}