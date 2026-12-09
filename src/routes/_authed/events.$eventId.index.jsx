import { createFileRoute } from "@tanstack/react-router";
import { EventOverview } from "@/components/events/EventOverview";

export const Route = createFileRoute("/_authed/events/$eventId/")({
  head: () => ({ meta: [{ title: "Event overview · Agent Trio" }] }),
  component: EventOverview,
});