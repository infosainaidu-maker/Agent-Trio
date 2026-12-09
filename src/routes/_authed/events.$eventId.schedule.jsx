import { createFileRoute } from "@tanstack/react-router";
import { SchedulePage } from "@/components/schedule/SchedulePage";

export const Route = createFileRoute("/_authed/events/$eventId/schedule")({
  head: () => ({ meta: [{ title: "Schedule · Agent Trio" }] }),
  component: SchedulePage,
});