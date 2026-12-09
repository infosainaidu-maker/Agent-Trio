import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";

const items = (page) => (Array.isArray(page) ? page : (page?.items ?? []));

const INITIAL = {
  loading: true,
  error: null,
  event: null,
  budgetLines: [],
  schedule: [],
  tasks: [],
  expenses: [],
  guests: [],
  team: [],
  issues: [],
  runs: [],
  messages: [],
  venues: [],
};

const EventDataContext = createContext(null);

// Last known payload per event: revisiting an event paints instantly, then refreshes in the background.
const CACHE = new Map();

/**
 * Loads everything an event page needs in one parallel batch.
 * Only the event layout uses this — every child reads the shared value.
 */
export function useEventDataLoader(eventId) {
  const [state, setState] = useState(() => (eventId && CACHE.get(eventId)) || INITIAL);

  const load = useCallback(async () => {
    if (!eventId) return;
    try {
      const [event, budgetLines, schedule, tasks, expenses, guests, team, issues, runs, messages, venues] = await Promise.all([
        base44.entities.EventPlan.get(eventId),
        base44.entities.BudgetLine.filter({ event_id: eventId }, { limit: 50 }),
        base44.entities.ScheduleItem.filter({ event_id: eventId }, { sort: "start_time", limit: 100 }),
        base44.entities.TaskItem.filter({ event_id: eventId }, { sort: "due_date", limit: 200 }),
        base44.entities.Expense.filter({ event_id: eventId }, { sort: "-spent_on", limit: 200 }),
        base44.entities.Guest.filter({ event_id: eventId }, { sort: "-created_date", limit: 300 }),
        base44.entities.TeamMember.filter({ event_id: eventId }, { limit: 100 }),
        base44.entities.ValidationIssue.filter({ event_id: eventId }, { sort: "-created_date", limit: 100 }),
        base44.entities.AgentRun.filter({ event_id: eventId }, { sort: "-created_date", limit: 10 }),
        base44.entities.AgentMessage.filter({ event_id: eventId }, { sort: "-created_date", limit: 40 }),
        base44.entities.VenueOption.filter({ event_id: eventId }, { limit: 20 }),
      ]);
      const next = {
        loading: false,
        error: null,
        event,
        budgetLines: items(budgetLines),
        schedule: items(schedule),
        tasks: items(tasks),
        expenses: items(expenses),
        guests: items(guests),
        team: items(team),
        issues: items(issues),
        runs: items(runs),
        messages: items(messages),
        venues: items(venues),
      };
      CACHE.set(eventId, next);
      setState(next);
    } catch (error) {
      setState((prev) => ({ ...prev, loading: false, error: error?.message || "Could not load this event" }));
    }
  }, [eventId]);

  useEffect(() => {
    if (!eventId) return;
    load();
  }, [load, eventId]);

  return { ...state, reload: load };
}

export function EventDataProvider({ value, children }) {
  return <EventDataContext.Provider value={value}>{children}</EventDataContext.Provider>;
}

/**
 * Reads the shared event data provided by the event layout.
 * Falls back to its own fetch when used outside an event layout.
 */
export function useEventData(eventId) {
  const shared = useContext(EventDataContext);
  const local = useEventDataLoader(shared ? null : eventId);
  return shared || local;
}