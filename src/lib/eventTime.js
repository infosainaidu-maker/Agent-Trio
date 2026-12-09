export const toMinutes = (value) => {
  const match = String(value || "").match(/^(\d{1,2}):(\d{2})/);
  if (!match) return null;
  return Math.min(23, Number(match[1])) * 60 + Math.min(59, Number(match[2]));
};

export const clockLabel = (value) => {
  const minutes = toMinutes(value);
  if (minutes === null) return value || "—";
  const hour = Math.floor(minutes / 60);
  const suffix = hour >= 12 ? "PM" : "AM";
  const display = hour % 12 === 0 ? 12 : hour % 12;
  return `${display}:${String(minutes % 60).padStart(2, "0")} ${suffix}`;
};

const fromMinutes = (minutes) => {
  const wrapped = ((minutes % 1440) + 1440) % 1440;
  return `${String(Math.floor(wrapped / 60)).padStart(2, "0")}:${String(wrapped % 60).padStart(2, "0")}`;
};

/** Closing time: the stored end time, or start + duration for older events. */
export const eventEndTime = (event) => {
  if (!event) return "";
  if (event.end_time) return event.end_time;
  const start = toMinutes(event.start_time || "10:00") ?? 600;
  return fromMinutes(start + (Number(event.duration_hours) || 4) * 60);
};

/** Hours between two clock times; an end before the start counts as the next day. */
export const durationBetween = (start, end) => {
  const from = toMinutes(start);
  const to = toMinutes(end);
  if (from === null || to === null) return 4;
  const diff = to > from ? to - from : to + 1440 - from;
  return Math.round((diff / 60) * 10) / 10;
};

export const eventWindow = (event) =>
  `${clockLabel(event?.start_time || "10:00")} – ${clockLabel(eventEndTime(event))}`;