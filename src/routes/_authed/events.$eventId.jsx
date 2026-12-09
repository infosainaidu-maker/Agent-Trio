import { createFileRoute } from "@tanstack/react-router";
import { EventLayout } from "@/components/events/EventLayout";

export const Route = createFileRoute("/_authed/events/$eventId")({
  head: () => ({ meta: [{ title: "Event · Agent Trio" }] }),
  component: EventLayout,
});