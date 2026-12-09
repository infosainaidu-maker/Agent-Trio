import { createFileRoute } from "@tanstack/react-router";
import { TeamPage } from "@/components/team/TeamPage";

export const Route = createFileRoute("/_authed/events/$eventId/team")({
  head: () => ({ meta: [{ title: "Team · Agent Trio" }] }),
  component: TeamPage,
});