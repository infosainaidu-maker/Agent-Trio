import { createFileRoute } from "@tanstack/react-router";
import { CalendarSyncPage } from "@/components/calendar/CalendarSyncPage";

export const Route = createFileRoute("/_authed/events/$eventId/calendar")({
  head: () => ({ meta: [{ title: "Calendar · Agent Trio" }] }),
  component: CalendarSyncPage,
});