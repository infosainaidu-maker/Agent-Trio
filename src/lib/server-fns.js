import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { BUDGET_CATEGORIES, computeReadiness, findConflicts } from "@/lib/readiness";

const MAX_CORRECTIONS = 1;

const app = (context) => context.getBase44();
const ai = (context) => context.getBase44().asServiceRole;

async function loadOwnedEvent(context, eventId) {
  const event = await app(context).entities.EventPlan.get(eventId);
  if (!event) throw Object.assign(new Error("Event not found"), { status: 404 });
  if (event.created_by_id !== context.user.id && context.user.role !== "admin") {
    throw Object.assign(new Error("You don't have access to this event"), { status: 403 });
  }
  return event;
}

const normalizeTime = (value, fallback) => {
  const match = String(value || "").match(/^(\d{1,2}):(\d{2})/);
  if (!match) return fallback;
  const h = Math.min(23, Number(match[1]));
  const m = Math.min(59, Number(match[2]));
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
};

const shiftDate = (dateStr, days) => {
  const base = dateStr ? new Date(`${dateStr}T00:00:00`) : new Date();
  if (Number.isNaN(base.getTime())) return dateStr;
  base.setDate(base.getDate() - days);
  return base.toISOString().slice(0, 10);
};

function eventBrief(event) {
  return [
    `Event name: ${event.name}`,
    `Category: ${event.category}`,
    `Date: ${event.event_date}, starting at ${event.start_time || "10:00"}`,
    `Duration: ${event.duration_hours || 4} hours`,
    `Expected guests: ${event.guest_count || 50}`,
    `Available budget: ${event.budget || 0} ${event.currency || "INR"}`,
    `Venue: ${event.venue || "not fixed yet"} · ${event.location || "location not fixed"} · ${event.setting || "Indoor"}`,
    `Description: ${event.description || "not provided"}`,
    `Special requirements: ${event.special_requirements || "none"}`,
  ].join("\n");
}

async function askJson(context, prompt, schema) {
  const result = await ai(context).integrations.Core.InvokeLLM({ prompt, response_json_schema: schema });
  if (!result || typeof result !== "object") throw new Error("The agent returned an unreadable response. Please run the plan again.");
  return result;
}

const MASTER_SCHEMA = {
  type: "object",
  properties: {
    understanding: { type: "string" },
    phases: {
      type: "array",
      items: {
        type: "object",
        properties: { name: { type: "string" }, focus: { type: "string" }, window: { type: "string" } },
        required: ["name", "focus", "window"],
      },
    },
    workstreams: {
      type: "array",
      items: {
        type: "object",
        properties: { name: { type: "string" }, goal: { type: "string" } },
        required: ["name", "goal"],
      },
    },
    resources: { type: "array", items: { type: "string" } },
    constraints: { type: "array", items: { type: "string" } },
  },
  required: ["understanding", "phases", "workstreams", "resources", "constraints"],
};

const PLAN_SCHEMA = {
  type: "object",
  properties: {
    schedule: {
      type: "array",
      items: {
        type: "object",
        properties: {
          title: { type: "string" },
          start_time: { type: "string" },
          end_time: { type: "string" },
          owner: { type: "string" },
          resources: { type: "string" },
          dependencies: { type: "string" },
          type: { type: "string", enum: ["Session", "Break", "Transition", "Setup", "Teardown"] },
        },
        required: ["title", "start_time", "end_time", "owner", "resources", "dependencies", "type"],
      },
    },
    budget: {
      type: "array",
      items: {
        type: "object",
        properties: {
          category: { type: "string", enum: BUDGET_CATEGORIES },
          estimated: { type: "number" },
          notes: { type: "string" },
        },
        required: ["category", "estimated", "notes"],
      },
    },
    tasks: {
      type: "array",
      items: {
        type: "object",
        properties: {
          title: { type: "string" },
          description: { type: "string" },
          priority: { type: "string", enum: ["High", "Medium", "Low"] },
          due_in_days: { type: "number" },
          assignee_role: { type: "string" },
          activity: { type: "string" },
        },
        required: ["title", "description", "priority", "due_in_days", "assignee_role", "activity"],
      },
    },
    responsibilities: {
      type: "array",
      items: {
        type: "object",
        properties: { role: { type: "string" }, duties: { type: "string" } },
        required: ["role", "duties"],
      },
    },
  },
  required: ["schedule", "budget", "tasks", "responsibilities"],
};

const REVIEW_SCHEMA = {
  type: "object",
  properties: {
    approved: { type: "boolean" },
    verdict: { type: "string" },
    issues: {
      type: "array",
      items: {
        type: "object",
        properties: {
          severity: { type: "string", enum: ["High", "Medium", "Low"] },
          category: { type: "string" },
          message: { type: "string" },
          fix: { type: "string" },
        },
        required: ["severity", "category", "message", "fix"],
      },
    },
  },
  required: ["approved", "verdict", "issues"],
};

const ADVISORY_SCHEMA = {
  type: "object",
  properties: {
    title: { type: "string" },
    summary: { type: "string" },
    points: {
      type: "array",
      items: {
        type: "object",
        properties: { label: { type: "string" }, detail: { type: "string" } },
        required: ["label", "detail"],
      },
    },
    actions: {
      type: "array",
      items: {
        type: "object",
        properties: { action: { type: "string" }, owner: { type: "string" }, when: { type: "string" } },
        required: ["action", "owner", "when"],
      },
    },
  },
  required: ["title", "summary", "points", "actions"],
};

function normalizePlan(event, raw) {
  const start = event.start_time || "10:00";
  const duration = Number(event.duration_hours) || 4;
  const [sh, sm] = start.split(":").map(Number);
  const eventStart = sh * 60 + (sm || 0);
  const eventEnd = eventStart + duration * 60;

  const schedule = (raw.schedule || [])
    .map((item, index) => {
      const s = normalizeTime(item.start_time, normalizeTime(start, "10:00"));
      const e = normalizeTime(item.end_time, s);
      return {
        title: String(item.title || `Activity ${index + 1}`).slice(0, 120),
        start_time: s,
        end_time: e,
        owner: String(item.owner || "").slice(0, 80),
        resources: String(item.resources || "").slice(0, 200),
        dependencies: String(item.dependencies || "").slice(0, 160),
        type: ["Session", "Break", "Transition", "Setup", "Teardown"].includes(item.type) ? item.type : "Session",
      };
    })
    .filter((item) => item.start_time && item.end_time)
    .sort((a, b) => a.start_time.localeCompare(b.start_time));

  const budget = (raw.budget || [])
    .filter((line) => BUDGET_CATEGORIES.includes(line.category))
    .map((line) => ({
      category: line.category,
      estimated: Math.max(0, Math.round(Number(line.estimated) || 0)),
      notes: String(line.notes || "").slice(0, 240),
    }));

  const tasks = (raw.tasks || []).map((task) => ({
    title: String(task.title || "Untitled task").slice(0, 140),
    description: String(task.description || "").slice(0, 600),
    priority: ["High", "Medium", "Low"].includes(task.priority) ? task.priority : "Medium",
    due_date: shiftDate(event.event_date, Math.max(0, Math.round(Number(task.due_in_days) || 0))),
    assignee: "",
    suggested_role: String(task.assignee_role || "Team Leader").slice(0, 60),
    status: "Pending",
    activity: String(task.activity || "").slice(0, 120),
  }));

  return { schedule, budget, tasks, responsibilities: raw.responsibilities || [], bounds: { eventStart, eventEnd } };
}

function deterministicIssues(event, plan) {
  const issues = [];
  const total = plan.budget.reduce((sum, line) => sum + line.estimated, 0);
  const budget = Number(event.budget) || 0;
  if (budget > 0 && total > budget) {
    issues.push({
      severity: "High",
      category: "Budget",
      message: `Planned spend of ${Math.round(total)} exceeds the available budget of ${Math.round(budget)}.`,
      fix: "Cut or renegotiate the largest categories, or raise the budget with the organiser's approval.",
    });
  }
  findConflicts(plan.schedule).forEach(([a, b]) => {
    issues.push({
      severity: "High",
      category: "Schedule",
      message: `"${a.title}" (${a.start_time}–${a.end_time}) overlaps "${b.title}" (${b.start_time}–${b.end_time}).`,
      fix: "Stagger the two activities or shorten one of them.",
    });
  });
  if (plan.schedule.length && !plan.schedule.some((s) => s.type === "Break" || s.type === "Transition")) {
    issues.push({
      severity: "Medium",
      category: "Schedule",
      message: "The timetable has no breaks or transitions between activities.",
      fix: "Insert at least one transition block so guests and crew can move between activities.",
    });
  }
  if (plan.schedule.some((s) => !s.resources)) {
    const missing = plan.schedule.filter((s) => !s.resources).length;
    issues.push({
      severity: "Medium",
      category: "Resources",
      message: `${missing} activit${missing === 1 ? "y has" : "ies have"} no resources assigned.`,
      fix: "List the equipment, crew and material each activity needs.",
    });
  }
  return issues;
}

export const runAgentPipeline = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ eventId: z.string(), trigger: z.string().max(80).optional() }))
  .handler(async ({ data, context }) => {
    const event = await loadOwnedEvent(context, data.eventId);
    const db = app(context);
    const brief = eventBrief(event);

    const run = await db.entities.AgentRun.create({
      event_id: event.id,
      status: "Running",
      attempts: 0,
      approval: "Pending",
      trigger: data.trigger || "manual",
      started_at: new Date().toISOString(),
    });

    const log = (agent, phase, title, content, extra = {}) =>
      db.entities.AgentMessage.create({
        event_id: event.id,
        run_id: run.id,
        agent,
        phase,
        title,
        content: String(content || "").slice(0, 4000),
        payload_json: extra.payload ? JSON.stringify(extra.payload).slice(0, 20000) : "",
        attempt: extra.attempt || 1,
      });

    try {
      await db.entities.EventPlan.update(event.id, { last_run_id: run.id, approval_status: "In Review" });

      // 1 — Mastermind
      const master = await askJson(
        context,
        `You are Mastermind, the planning and coordination agent of an event-planning trio. You do not write the schedule or the budget — you structure the work.

Event brief:
${brief}

Produce: your understanding of the event and its success criteria; the preparation phases (from today to the event day, each with a time window such as "12 weeks before" or "event week"); the workstreams the event breaks into; the resources that will be needed; and the constraints that must be respected. Be specific to this event, not generic.`,
        MASTER_SCHEMA,
      );
      await log(
        "Mastermind",
        "planning",
        "Roadmap and workstreams",
        `${master.understanding}\n\nPhases: ${(master.phases || []).map((p) => `${p.name} (${p.window}) — ${p.focus}`).join("; ")}\nWorkstreams: ${(master.workstreams || []).map((w) => `${w.name} — ${w.goal}`).join("; ")}\nConstraints: ${(master.constraints || []).join("; ")}`,
        { payload: master },
      );

      // 2 — Workhorse (first pass)
      const buildPlan = async (corrections, attempt) => {
        const correctionBlock = corrections?.length
          ? `\nThe Devil's Advocate rejected the previous version. Fix every one of these issues and keep everything else that already worked:\n${corrections
              .map((issue, i) => `${i + 1}. [${issue.severity}] ${issue.message} → ${issue.fix}`)
              .join("\n")}\n`
          : "";
        const raw = await askJson(
          context,
          `You are Workhorse, the execution agent of an event-planning trio. You turn Mastermind's roadmap into concrete outputs.

Event brief:
${brief}

Mastermind's plan:
${JSON.stringify(master).slice(0, 6000)}
${correctionBlock}
Produce:
1. schedule — a single-day timetable from ${event.start_time || "10:00"} covering the full ${event.duration_hours || 4} hours, including setup, sessions, breaks, transitions and teardown. Times must be 24-hour "HH:MM", must not overlap, and must stay inside the event window. Every activity needs an owner role and its resources.
2. budget — one line for each of these categories: ${BUDGET_CATEGORIES.join(", ")}. The estimated amounts must add up to no more than ${event.budget || 0} ${event.currency || "INR"} for ${event.guest_count || 50} guests. Keep an emergency reserve of roughly 8%.
3. tasks — the preparation checklist (at least 12 items) with priority, how many days before the event each is due, the role responsible, and the related activity.
4. responsibilities — who owns what across the event crew.
Use realistic amounts and timings for this event type and guest count.`,
          PLAN_SCHEMA,
        );
        const plan = normalizePlan(event, raw);
        await log(
          "Workhorse",
          corrections?.length ? "correction" : "build",
          corrections?.length ? `Corrected plan (round ${attempt})` : "Schedule, budget and checklist",
          `Timetable: ${plan.schedule.length} blocks. Budget: ${plan.budget.length} categories totalling ${plan.budget.reduce((s, l) => s + l.estimated, 0)}. Checklist: ${plan.tasks.length} tasks. ${corrections?.length ? `Addressed ${corrections.length} review issue(s).` : ""}`,
          { payload: { plan: raw }, attempt },
        );
        return plan;
      };

      const review = async (plan, attempt) => {
        const total = plan.budget.reduce((s, l) => s + l.estimated, 0);
        const raw = await askJson(
          context,
          `You are the Devil's Advocate, the validation agent of an event-planning trio. You are not polite and you do not rubber-stamp. Your job is to find what will actually go wrong.

Event brief:
${brief}

Proposed plan:
Timetable: ${JSON.stringify(plan.schedule).slice(0, 4000)}
Budget lines: ${JSON.stringify(plan.budget).slice(0, 2500)}
Total planned spend: ${total} against an available budget of ${event.budget || 0}
Checklist: ${plan.tasks.length} tasks.

Check rigorously: does the total spend exceed the budget? Do any activities overlap or run past the event window? Is there missing transition time? Are guests, catering and staffing sized for ${event.guest_count || 50} people? Are critical tasks, resources or owners missing? Is any part of the schedule unrealistic? List every issue with a specific, actionable fix. Approve only if the plan would genuinely survive event day.`,
          REVIEW_SCHEMA,
        );
        await log(
          "Devil's Advocate",
          "review",
          raw.approved ? `Review ${attempt}: approved` : `Review ${attempt}: rejected`,
          `${raw.verdict}\n${(raw.issues || []).map((i) => `• [${i.severity}] ${i.message} → ${i.fix}`).join("\n")}`,
          { payload: raw, attempt },
        );
        return raw;
      };

      let attempt = 1;
      let plan = await buildPlan(null, attempt);
      let verdict = await review(plan, attempt);
      let det = deterministicIssues(event, plan);
      const hardDet = det.filter((i) => i.severity === "High");
      if (hardDet.length) verdict = { ...verdict, approved: false, issues: [...(verdict.issues || []), ...hardDet] };

      while (!verdict.approved && attempt <= MAX_CORRECTIONS) {
        attempt += 1;
        plan = await buildPlan(verdict.issues || [], attempt);
        verdict = await review(plan, attempt);
        det = deterministicIssues(event, plan);
        const stillHard = det.filter((i) => i.severity === "High");
        if (stillHard.length) verdict = { ...verdict, approved: false, issues: [...(verdict.issues || []), ...stillHard] };
      }

      // 3 — Mastermind consolidation (assembled from the reviewed plan, no extra model call)
      const totalPlanned = plan.budget.reduce((sum, line) => sum + line.estimated, 0);
      const final = {
        summary: `A ${event.duration_hours || 4}-hour ${String(event.category || "event").toLowerCase()} for ${event.guest_count || 50} guests at ${event.venue || "the chosen venue"}, planned across ${plan.schedule.length} timetable blocks and ${plan.budget.length} budget categories. Planned spend is ${Math.round(totalPlanned)} ${event.currency || "INR"} of the ${Math.round(Number(event.budget) || 0)} available, with ${plan.tasks.length} preparation tasks on the checklist.`,
        key_decisions: [
          master.understanding,
          ...(master.phases || []).slice(0, 3).map((phase) => `${phase.name} (${phase.window}): ${phase.focus}`),
        ].filter(Boolean),
        watchouts: [
          ...(verdict.issues || []).slice(0, 4).map((issue) => `${issue.message} → ${issue.fix}`),
          ...(master.constraints || []).slice(0, 2),
        ].filter(Boolean),
      };
      await log(
        "Mastermind",
        "consolidation",
        "Consolidated plan",
        `${final.summary}\nKey decisions: ${final.key_decisions.join("; ")}\nWatch-outs: ${final.watchouts.join("; ")}`,
        { payload: final, attempt },
      );

      // Persist the plan
      await db.entities.BudgetLine.deleteMany({ event_id: event.id });
      await db.entities.ScheduleItem.deleteMany({ event_id: event.id });
      await db.entities.TaskItem.deleteMany({ event_id: event.id });
      await db.entities.ValidationIssue.deleteMany({ event_id: event.id });

      const createdBudget = plan.budget.length
        ? await db.entities.BudgetLine.bulkCreate(plan.budget.map((line) => ({ ...line, event_id: event.id, actual: 0 })))
        : [];
      const createdSchedule = plan.schedule.length
        ? await db.entities.ScheduleItem.bulkCreate(plan.schedule.map((item) => ({ ...item, event_id: event.id })))
        : [];
      const createdTasks = plan.tasks.length
        ? await db.entities.TaskItem.bulkCreate(
            plan.tasks.map((task) => ({
              event_id: event.id,
              title: task.title,
              description: `${task.description}${task.suggested_role ? `\n\nSuggested owner: ${task.suggested_role}` : ""}`,
              priority: task.priority,
              due_date: task.due_date,
              assignee: task.assignee,
              status: task.status,
              activity: task.activity,
              phase: task.activity,
            })),
          )
        : [];

      const finalIssues = (verdict.issues || []).map((issue) => ({
        event_id: event.id,
        run_id: run.id,
        severity: issue.severity,
        category: issue.category,
        message: issue.message,
        fix: issue.fix,
        resolved: false,
        attempt,
      }));
      if (finalIssues.length) await db.entities.ValidationIssue.bulkCreate(finalIssues);

      const readiness = computeReadiness({
        event,
        budgetLines: createdBudget,
        schedule: createdSchedule,
        tasks: createdTasks,
        issues: finalIssues,
        team: [],
      });

      await db.entities.EventPlan.update(event.id, {
        readiness_score: readiness.score,
        plan_summary: `${final.summary}\n\nWatch-outs: ${(final.watchouts || []).join(" · ")}`,
        approval_status: verdict.approved ? "Approved" : "Needs Work",
        status: event.status === "Planning" ? "Active" : event.status,
      });

      await db.entities.AgentRun.update(run.id, {
        status: verdict.approved ? "Approved" : "Needs Review",
        attempts: attempt,
        approval: verdict.approved ? "Approved" : "Rejected",
        summary: final.summary,
        readiness_score: readiness.score,
        completed_at: new Date().toISOString(),
      });

      await db.entities.AppNotification.create({
        title: verdict.approved ? `Plan approved: ${event.name}` : `Plan needs work: ${event.name}`,
        body: `Devil's Advocate ${verdict.approved ? "approved" : "rejected"} the plan after ${attempt} review round(s). Readiness ${readiness.score}/100.`,
        type: "Agent",
        event_id: event.id,
        read: false,
      });

      return {
        ok: true,
        runId: run.id,
        approved: verdict.approved,
        attempts: attempt,
        readiness: readiness.score,
        issues: finalIssues.length,
        summary: final.summary,
      };
    } catch (error) {
      await db.entities.AgentRun.update(run.id, {
        status: "Failed",
        error: String(error?.message || "The agent run failed").slice(0, 500),
        completed_at: new Date().toISOString(),
      });
      await log("System", "error", "Run failed", String(error?.message || "Unknown error"));
      return {
        ok: false,
        runId: run.id,
        error: `The agents could not finish this run: ${error?.message || "unknown error"}. Your event details are unchanged — you can run the plan again.`,
      };
    }
  });

const ADVISORY_PROMPTS = {
  whatif: (brief, planText, input) =>
    `You are Mastermind running a what-if simulation for this event.\n\n${brief}\n\nCurrent plan:\n${planText}\n\nScenario the organiser wants to test: ${input}\n\nWork out the concrete impact of this change on budget, schedule, staffing, guests and risk, and describe the alternative plan that makes it work. Be numeric where you can.`,
  chaos: (brief, planText, input) =>
    `You are the Devil's Advocate running a crisis simulation for this event.\n\n${brief}\n\nCurrent plan:\n${planText}\n\nCrisis that just happened: ${input}\n\nIdentify which activities, tasks and resources are affected, what breaks first, and the recovery plan the crew should follow. Be specific about order of operations.`,
  rescue: (brief, planText, input) =>
    `You are Workhorse running Budget Rescue for this event.\n\n${brief}\n\nCurrent plan:\n${planText}\n\n${input}\n\nFind realistic ways to reduce cost without wrecking the guest experience. Prioritise the largest savings with the least damage, and say what each saving costs in experience.`,
  green: (brief, planText, input) =>
    `You are Mastermind advising on sustainability for this event.\n\n${brief}\n\nCurrent plan:\n${planText}\n\n${input}\n\nSuggest concrete ways to cut food waste, disposable materials, unnecessary spend and transport impact, sized to this guest count.`,
};

export const runAdvisory = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      eventId: z.string(),
      mode: z.enum(["whatif", "chaos", "rescue", "green"]),
      input: z.string().max(600).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const event = await loadOwnedEvent(context, data.eventId);
    const db = app(context);
    const [budgetPage, schedulePage, taskPage, issuePage] = await Promise.all([
      db.entities.BudgetLine.filter({ event_id: event.id }, { limit: 40 }),
      db.entities.ScheduleItem.filter({ event_id: event.id }, { sort: "start_time", limit: 60 }),
      db.entities.TaskItem.filter({ event_id: event.id }, { limit: 80 }),
      db.entities.ValidationIssue.filter({ event_id: event.id }, { limit: 40 }),
    ]);
    const asItems = (page) => (Array.isArray(page) ? page : (page?.items ?? []));
    const budgetLines = asItems(budgetPage);
    const schedule = asItems(schedulePage);
    const tasks = asItems(taskPage);
    const issues = asItems(issuePage);

    const total = budgetLines.reduce((sum, l) => sum + (Number(l.estimated) || 0), 0);
    const planText = [
      `Budget lines: ${budgetLines.map((l) => `${l.category} ${Math.round(l.estimated)}`).join(", ") || "none"} (total ${total})`,
      `Timetable: ${schedule.map((s) => `${s.start_time}-${s.end_time} ${s.title} [${s.owner || "no owner"}]`).join("; ") || "none"}`,
      `Tasks: ${tasks.length} (${tasks.filter((t) => t.status === "Completed").length} done)`,
      `Open issues: ${issues.filter((i) => !i.resolved).map((i) => i.message).join(" | ") || "none"}`,
    ].join("\n");

    const mode = data.mode;
    const defaultInput =
      mode === "rescue"
        ? `The estimated spend is ${total} against a budget of ${event.budget || 0}. Find savings.`
        : mode === "green"
          ? `Guest count is ${event.guest_count || 50}. Advise on sustainability.`
          : "No scenario text supplied.";

    const result = await askJson(
      context,
      ADVISORY_PROMPTS[mode](eventBrief(event), planText, data.input?.trim() || defaultInput),
      ADVISORY_SCHEMA,
    );

    const agentMap = { whatif: "Mastermind", chaos: "Devil's Advocate", rescue: "Workhorse", green: "Mastermind" };
    await db.entities.AgentMessage.create({
      event_id: event.id,
      run_id: event.last_run_id || "",
      agent: agentMap[mode],
      phase: `advisory:${mode}`,
      title: result.title || mode,
      content: result.summary || "",
      payload_json: JSON.stringify(result).slice(0, 20000),
      attempt: 1,
    });

    return result;
  });

const CREATIVE_KINDS = {
  invitation: "a warm, specific invitation message with a clear call to action",
  description: "a polished public event description for a registration page",
  social: "three short social media announcements (one launch, one countdown, one last-call) with light hashtags",
  stage_script: "a stage announcement script a host can read aloud, including a welcome and a handover between segments",
  thank_you: "a thank-you message to guests and volunteers that names the effort and invites feedback",
  certificate: "certificate wording for participants: a title, a line of recognition and a signature block",
};

export const generateCreative = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      eventId: z.string(),
      kind: z.enum(["invitation", "description", "social", "stage_script", "thank_you", "certificate"]),
      tone: z.string().max(40).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const event = await loadOwnedEvent(context, data.eventId);
    const text = await ai(context).integrations.Core.InvokeLLM({
      prompt: `You are the creative writer of an event-planning team. Write ${CREATIVE_KINDS[data.kind]} for this event. Tone: ${data.tone || "confident and warm"}. Use the real details below, keep it usable as-is, and return only the final copy with no commentary.

${eventBrief(event)}`,
    });

    await app(context).entities.AgentMessage.create({
      event_id: event.id,
      run_id: event.last_run_id || "",
      agent: "Workhorse",
      phase: `creative:${data.kind}`,
      title: `Creative copy — ${data.kind.replace("_", " ")}`,
      content: String(text).slice(0, 4000),
      attempt: 1,
    });

    return { text: String(text) };
  });

export const generatePoster = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ eventId: z.string(), style: z.string().max(60).optional() }))
  .handler(async ({ data, context }) => {
    const event = await loadOwnedEvent(context, data.eventId);
    const prompt = `Event poster artwork for "${event.name}", a ${event.category} on ${event.event_date} at ${event.venue || event.location || "a modern venue"}. ${event.description || ""} Style: ${data.style || "bold modern editorial poster, deep navy background, purple and cyan gradient light, geometric shapes, premium typography space"}. High contrast, print-ready composition, no watermark.`;
    const result = await ai(context).integrations.Core.GenerateImage({ prompt });
    const url = result?.url || "";
    if (url) await app(context).entities.EventPlan.update(event.id, { poster_url: url });
    return { url };
  });

export const deleteEventCascade = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ eventId: z.string() }))
  .handler(async ({ data, context }) => {
    const event = await loadOwnedEvent(context, data.eventId);
    const db = app(context);
    const scope = { event_id: event.id };
    await Promise.all([
      db.entities.BudgetLine.deleteMany(scope),
      db.entities.Expense.deleteMany(scope),
      db.entities.ScheduleItem.deleteMany(scope),
      db.entities.TaskItem.deleteMany(scope),
      db.entities.TeamMember.deleteMany(scope),
      db.entities.Guest.deleteMany(scope),
      db.entities.AgentRun.deleteMany(scope),
      db.entities.AgentMessage.deleteMany(scope),
      db.entities.ValidationIssue.deleteMany(scope),
      db.entities.VenueOption.deleteMany(scope),
      db.entities.AppNotification.deleteMany(scope),
    ]);
    await db.entities.EventPlan.delete(event.id);
    return { ok: true };
  });

// ---------------------------------------------------------------------------
// Google Calendar sync
// ---------------------------------------------------------------------------

const GCAL_BASE = "https://www.googleapis.com/calendar/v3";
const pageItems = (page) => (Array.isArray(page) ? page : (page?.items ?? []));

async function googleCalendar(context) {
  return context
    .getBase44()
    .asServiceRole.connectors.getConnection("googlecalendar")
    .catch(() => null);
}

async function gcalFetch(connection, path, init = {}) {
  const response = await fetch(`${GCAL_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${connection.accessToken}`,
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
  });
  if (response.status === 204) return null;
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(body?.error?.message || `Google Calendar error ${response.status}`);
    error.status = response.status;
    throw error;
  }
  return body;
}

const localDateTime = (date, time) => (date ? `${date}T${normalizeTime(time, "09:00")}:00` : null);

const addMinutesToTime = (time, minutes) => {
  const [h, m] = normalizeTime(time, "09:00").split(":").map(Number);
  const total = Math.min(24 * 60 - 1, h * 60 + m + Math.max(0, Math.round(minutes || 0)));
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
};

const nextDay = (dateStr) => {
  const [year, month, day] = String(dateStr || "").split("-").map(Number);
  if (!year || !month || !day) return dateStr;
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
};

async function primaryCalendar(connection) {
  try {
    const calendar = await gcalFetch(connection, "/calendars/primary");
    return { timeZone: calendar?.timeZone || "UTC", summary: calendar?.summary || "Primary calendar" };
  } catch {
    return { timeZone: "UTC", summary: "Primary calendar" };
  }
}

async function upsertGoogleEvent(connection, existingId, body) {
  if (existingId) {
    const updated = await gcalFetch(connection, `/calendars/primary/events/${encodeURIComponent(existingId)}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }).catch((error) => {
      if (error.status === 404 || error.status === 410) return null;
      throw error;
    });
    if (updated?.id) return updated.id;
  }
  const created = await gcalFetch(connection, "/calendars/primary/events", {
    method: "POST",
    body: JSON.stringify(body),
  });
  return created?.id || null;
}

export const getCalendarConnection = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const connection = await googleCalendar(context);
    if (!connection) return { connected: false };
    try {
      const calendar = await gcalFetch(connection, "/calendars/primary");
      return {
        connected: true,
        calendar: calendar?.summary || "Primary calendar",
        timeZone: calendar?.timeZone || "UTC",
      };
    } catch (error) {
      return { connected: true, calendar: "Primary calendar", timeZone: "UTC", error: error.message };
    }
  });

export const syncEventToCalendar = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ eventId: z.string(), reminderMinutes: z.number().min(0).max(20160).optional() }))
  .handler(async ({ data, context }) => {
    const event = await loadOwnedEvent(context, data.eventId);
    const connection = await googleCalendar(context);
    if (!connection) return { connected: false, synced: 0, failed: [], total: 0 };

    const db = app(context);
    const [schedulePage, taskPage] = await Promise.all([
      db.entities.ScheduleItem.filter({ event_id: event.id }, { sort: "start_time", limit: 100 }),
      db.entities.TaskItem.filter({ event_id: event.id }, { limit: 200 }),
    ]);
    const schedule = pageItems(schedulePage);
    const tasks = pageItems(taskPage).filter((task) => task.status !== "Completed");
    const reminder = data.reminderMinutes ?? (Number(event.calendar_reminder_minutes) || 60);
    const { timeZone } = await primaryCalendar(connection);
    const reminders = {
      useDefault: false,
      overrides: [
        { method: "popup", minutes: reminder },
        { method: "email", minutes: reminder },
      ],
    };

    const failed = [];
    let synced = 0;
    const date = event.event_date || new Date().toISOString().slice(0, 10);
    const startTime = normalizeTime(event.start_time, "10:00");
    const endTime = normalizeTime(
      event.end_time,
      addMinutesToTime(startTime, (Number(event.duration_hours) || 4) * 60),
    );
    const location = [event.venue, event.location].filter(Boolean).join(" · ");

    try {
      const calendarEventId = await upsertGoogleEvent(connection, event.calendar_event_id, {
        summary: event.name,
        location,
        description: [
          event.plan_summary || event.description || "",
          `Category: ${event.category}`,
          `Guests: ${event.guest_count || "—"}`,
          "Planned in Agent Trio",
        ]
          .filter(Boolean)
          .join("\n\n"),
        start: { dateTime: localDateTime(date, startTime), timeZone },
        end: { dateTime: localDateTime(date, endTime), timeZone },
        reminders,
      });
      await db.entities.EventPlan.update(event.id, {
        calendar_event_id: calendarEventId || "",
        calendar_synced_at: new Date().toISOString(),
        calendar_reminder_minutes: reminder,
        calendar_sync_error: "",
      });
      if (calendarEventId) synced += 1;
    } catch (error) {
      failed.push({ label: event.name, message: error.message });
      await db.entities.EventPlan.update(event.id, { calendar_sync_error: error.message });
    }

    const scheduleUpdates = [];
    for (const item of schedule) {
      try {
        const start = normalizeTime(item.start_time, startTime);
        const end = normalizeTime(item.end_time, addMinutesToTime(start, 30));
        const overnight = end <= start;
        const calendarEventId = await upsertGoogleEvent(connection, item.calendar_event_id, {
          summary: `${event.name} · ${item.title}`,
          location,
          description: [
            item.type,
            item.owner ? `Owner: ${item.owner}` : "",
            item.resources ? `Resources: ${item.resources}` : "",
            item.notes || "",
          ]
            .filter(Boolean)
            .join("\n"),
          start: { dateTime: localDateTime(date, start), timeZone },
          end: { dateTime: localDateTime(overnight ? nextDay(date) : date, end), timeZone },
          reminders,
        });
        if (calendarEventId) {
          scheduleUpdates.push({ id: item.id, calendar_event_id: calendarEventId });
          synced += 1;
        }
      } catch (error) {
        failed.push({ label: item.title, message: error.message });
      }
    }
    if (scheduleUpdates.length) await db.entities.ScheduleItem.bulkUpdate(scheduleUpdates);

    const taskUpdates = [];
    for (const task of tasks) {
      try {
        const due = task.due_date || date;
        const calendarEventId = await upsertGoogleEvent(connection, task.calendar_event_id, {
          summary: `Task · ${task.title}`,
          description: [
            task.description || "",
            `Priority: ${task.priority || "Medium"}`,
            task.assignee ? `Owner: ${task.assignee}` : "",
            `Event: ${event.name}`,
          ]
            .filter(Boolean)
            .join("\n"),
          start: { date: due },
          end: { date: nextDay(due) },
          reminders,
        });
        if (calendarEventId) {
          taskUpdates.push({ id: task.id, calendar_event_id: calendarEventId });
          synced += 1;
        }
      } catch (error) {
        failed.push({ label: task.title, message: error.message });
      }
    }
    if (taskUpdates.length) await db.entities.TaskItem.bulkUpdate(taskUpdates);

    return {
      connected: true,
      synced,
      failed,
      reminder,
      timeZone,
      total: 1 + schedule.length + tasks.length,
      syncedAt: new Date().toISOString(),
    };
  });

export const clearCalendarSync = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ eventId: z.string() }))
  .handler(async ({ data, context }) => {
    const event = await loadOwnedEvent(context, data.eventId);
    const db = app(context);
    const [schedulePage, taskPage] = await Promise.all([
      db.entities.ScheduleItem.filter({ event_id: event.id }, { limit: 100 }),
      db.entities.TaskItem.filter({ event_id: event.id }, { limit: 200 }),
    ]);
    const ids = [
      event.calendar_event_id,
      ...pageItems(schedulePage).map((item) => item.calendar_event_id),
      ...pageItems(taskPage).map((task) => task.calendar_event_id),
    ].filter(Boolean);

    const connection = await googleCalendar(context);
    if (connection) {
      for (const id of ids) {
        await gcalFetch(connection, `/calendars/primary/events/${encodeURIComponent(id)}`, {
          method: "DELETE",
        }).catch(() => null);
      }
    }

    await db.entities.EventPlan.update(event.id, {
      calendar_event_id: "",
      calendar_synced_at: "",
      calendar_sync_error: "",
    });
    await db.entities.ScheduleItem.updateMany({ event_id: event.id }, { $set: { calendar_event_id: "" } });
    await db.entities.TaskItem.updateMany({ event_id: event.id }, { $set: { calendar_event_id: "" } });

    return { ok: true, removed: ids.length };
  });

export const deleteCalendarEntry = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ calendarEventId: z.string() }))
  .handler(async ({ data, context }) => {
    const connection = await googleCalendar(context);
    if (!connection) return { ok: true, removed: false };
    await gcalFetch(connection, `/calendars/primary/events/${encodeURIComponent(data.calendarEventId)}`, {
      method: "DELETE",
    }).catch(() => null);
    return { ok: true, removed: true };
  });