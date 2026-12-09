export const BUDGET_CATEGORIES = [
  "Venue",
  "Food & Refreshments",
  "Decoration",
  "Sound & Lighting",
  "Transportation",
  "Equipment",
  "Printing & Invitations",
  "Staff & Volunteers",
  "Emergency Reserve",
];

export const toMinutes = (hhmm) => {
  if (!hhmm || typeof hhmm !== "string") return null;
  const [h, m] = hhmm.split(":").map(Number);
  if (Number.isNaN(h)) return null;
  return h * 60 + (Number.isNaN(m) ? 0 : m);
};

export const overlaps = (a, b) => {
  const a1 = toMinutes(a.start_time);
  const a2 = toMinutes(a.end_time);
  const b1 = toMinutes(b.start_time);
  const b2 = toMinutes(b.end_time);
  if ([a1, a2, b1, b2].some((v) => v === null)) return false;
  return a1 < b2 && b1 < a2;
};

export function findConflicts(items) {
  const conflicts = [];
  for (let i = 0; i < items.length; i += 1) {
    for (let j = i + 1; j < items.length; j += 1) {
      if (overlaps(items[i], items[j])) conflicts.push([items[i], items[j]]);
    }
  }
  return conflicts;
}

const round = (n) => Math.round(n * 10) / 10;

export function computeReadiness({ event, budgetLines = [], schedule = [], tasks = [], issues = [], team = [] }) {
  const parts = [];
  const budget = Number(event?.budget) || 0;
  const estimated = budgetLines.reduce((sum, l) => sum + (Number(l.estimated) || 0), 0);

  // Budget validation — 25
  if (!budgetLines.length || budget <= 0) {
    parts.push({ key: "budget", label: "Budget validation", earned: 0, max: 25, reason: "No budget breakdown has been generated yet." });
  } else if (estimated <= budget) {
    parts.push({
      key: "budget",
      label: "Budget validation",
      earned: 25,
      max: 25,
      reason: `Estimated ${Math.round(estimated)} fits inside the ${Math.round(budget)} budget.`,
    });
  } else {
    const ratio = Math.max(0, budget / estimated);
    parts.push({
      key: "budget",
      label: "Budget validation",
      earned: round(25 * ratio),
      max: 25,
      reason: `Estimated ${Math.round(estimated)} exceeds the budget by ${Math.round(estimated - budget)}.`,
    });
  }

  // Schedule completeness — 20
  if (!schedule.length) {
    parts.push({ key: "schedule", label: "Schedule completeness", earned: 0, max: 20, reason: "No timetable exists yet." });
  } else {
    const plannedMinutes = schedule.reduce((sum, s) => {
      const a = toMinutes(s.start_time);
      const b = toMinutes(s.end_time);
      return sum + (a !== null && b !== null && b > a ? b - a : 0);
    }, 0);
    const targetMinutes = (Number(event?.duration_hours) || 4) * 60;
    const coverage = Math.min(1, plannedMinutes / targetMinutes);
    const hasBreak = schedule.some((s) => s.type === "Break" || s.type === "Transition");
    const conflictCount = findConflicts(schedule).length;
    const earned = round(coverage * 12 + (hasBreak ? 4 : 0) + (conflictCount === 0 ? 4 : 0));
    parts.push({
      key: "schedule",
      label: "Schedule completeness",
      earned,
      max: 20,
      reason: `${Math.round(coverage * 100)}% of the ${targetMinutes / 60}h duration is covered, ${hasBreak ? "breaks are included" : "no breaks are scheduled"}, ${conflictCount} overlap${conflictCount === 1 ? "" : "s"}.`,
    });
  }

  // Task completion — 15
  if (!tasks.length) {
    parts.push({ key: "tasks", label: "Task completion", earned: 0, max: 15, reason: "No checklist has been generated yet." });
  } else {
    const done = tasks.filter((t) => t.status === "Completed").length;
    parts.push({
      key: "tasks",
      label: "Task completion",
      earned: round((done / tasks.length) * 15),
      max: 15,
      reason: `${done} of ${tasks.length} tasks completed.`,
    });
  }

  // Resource availability — 15
  if (!schedule.length) {
    parts.push({ key: "resources", label: "Resource availability", earned: 0, max: 15, reason: "No activities to check resources against." });
  } else {
    const withResources = schedule.filter((s) => s.resources && s.resources.trim()).length;
    parts.push({
      key: "resources",
      label: "Resource availability",
      earned: round((withResources / schedule.length) * 15),
      max: 15,
      reason: `${withResources} of ${schedule.length} activities have resources assigned.`,
    });
  }

  // Risk assessment — 15
  const openIssues = issues.filter((i) => !i.resolved);
  const reviewed = !!event?.last_run_id || issues.length > 0;
  if (!openIssues.length) {
    parts.push({
      key: "risk",
      label: "Risk assessment",
      earned: reviewed ? 15 : 0,
      max: 15,
      reason: reviewed ? "No open validation issues from the review." : "The agents have not reviewed this plan yet.",
    });
  } else {
    const penalty =
      openIssues.filter((i) => i.severity === "High").length * 6 +
      openIssues.filter((i) => i.severity === "Medium").length * 3 +
      openIssues.filter((i) => i.severity === "Low").length * 1;
    parts.push({
      key: "risk",
      label: "Risk assessment",
      earned: round(Math.max(0, 15 - penalty)),
      max: 15,
      reason: `${openIssues.length} open issue${openIssues.length === 1 ? "" : "s"} (${openIssues.filter((i) => i.severity === "High").length} high severity).`,
    });
  }

  // Team responsibilities — 10
  if (!tasks.length) {
    parts.push({ key: "team", label: "Team responsibilities", earned: 0, max: 10, reason: "No tasks to assign yet." });
  } else {
    const assigned = tasks.filter((t) => t.assignee && t.assignee.trim()).length;
    const coverage = assigned / tasks.length;
    parts.push({
      key: "team",
      label: "Team responsibilities",
      earned: round(coverage * 8 + Math.min(2, team.length * 0.5)),
      max: 10,
      reason: `${assigned} of ${tasks.length} tasks have an owner · ${team.length} team member${team.length === 1 ? "" : "s"} on the roster.`,
    });
  }

  const score = Math.round(parts.reduce((sum, p) => sum + p.earned, 0));
  return { score: Math.max(0, Math.min(100, score)), parts };
}

export function deriveRisks({ event, budgetLines = [], schedule = [], tasks = [], issues = [], guests = [] }) {
  const risks = [];
  const budget = Number(event?.budget) || 0;
  const estimated = budgetLines.reduce((sum, l) => sum + (Number(l.estimated) || 0), 0);

  if (budget > 0 && estimated > budget) {
    risks.push({
      title: "Estimated spend exceeds the budget",
      severity: "High",
      impact: `Over by ${Math.round(estimated - budget)} (${Math.round((estimated / budget) * 100)}% of budget).`,
      action: "Run Budget Rescue and cut or renegotiate the largest categories.",
    });
  }
  findConflicts(schedule).forEach(([a, b]) => {
    risks.push({
      title: `Timing overlap: ${a.title} / ${b.title}`,
      severity: "High",
      impact: `${a.start_time}–${a.end_time} collides with ${b.start_time}–${b.end_time}.`,
      action: "Shift one activity or shorten the overlap on the timetable.",
    });
  });
  const overdue = tasks.filter((t) => t.status !== "Completed" && t.due_date && new Date(t.due_date) < new Date(new Date().toDateString()));
  if (overdue.length) {
    risks.push({
      title: `${overdue.length} overdue task${overdue.length === 1 ? "" : "s"}`,
      severity: "Medium",
      impact: "Preparation work is behind schedule.",
      action: "Reassign or reschedule the overdue items on the checklist.",
    });
  }
  const unassigned = tasks.filter((t) => !t.assignee);
  if (unassigned.length) {
    risks.push({
      title: `${unassigned.length} task${unassigned.length === 1 ? "" : "s"} without an owner`,
      severity: "Medium",
      impact: "Unowned work is the most common cause of event-day gaps.",
      action: "Assign a team member to each open task.",
    });
  }
  const pendingRsvp = guests.filter((g) => g.rsvp === "Pending").length;
  if (pendingRsvp) {
    risks.push({
      title: `${pendingRsvp} guest${pendingRsvp === 1 ? "" : "s"} yet to respond`,
      severity: "Low",
      impact: "Final headcount, catering and seating cannot be locked.",
      action: "Send a reminder and set an RSVP deadline.",
    });
  }
  issues
    .filter((i) => !i.resolved)
    .forEach((issue) => {
      risks.push({
        title: issue.message,
        severity: issue.severity || "Medium",
        impact: issue.category || "Flagged by the Devil's Advocate review.",
        action: issue.fix || "Review the issue and correct the plan.",
      });
    });
  return risks;
}