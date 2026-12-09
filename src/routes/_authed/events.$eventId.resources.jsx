import { createFileRoute } from "@tanstack/react-router";
import { ResourcesPage } from "@/components/resources/ResourcesPage";

export const Route = createFileRoute("/_authed/events/$eventId/resources")({
  component: ResourcesPage,
  head: () => ({ meta: [{ title: "Resources — Agent Trio" }] }),
});