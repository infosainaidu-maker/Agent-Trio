import { createFileRoute } from "@tanstack/react-router";
import { EventsList } from "@/components/events/EventsList";

export const Route = createFileRoute("/_authed/events/")({
  head: () => ({ meta: [{ title: "Events · Agent Trio" }] }),
  component: EventsList,
});