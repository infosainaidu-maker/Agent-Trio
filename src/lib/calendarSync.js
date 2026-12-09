import { syncEventToCalendar } from "@/lib/server-fns";

const STORAGE_KEY = "agenttrio:autosync";

export const isAutoSyncEnabled = () => {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(STORAGE_KEY) === "1";
};

export const setAutoSyncEnabled = (value) => {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, value ? "1" : "0");
};

/**
 * Keeps the event, its timetable and its task deadlines in sync with Google
 * Calendar. Silently does nothing when the calendar is not connected.
 */
export const syncEventCalendar = (eventId, reminderMinutes) =>
  syncEventToCalendar({
    data: reminderMinutes == null ? { eventId } : { eventId, reminderMinutes },
  });