import { createFileRoute } from "@tanstack/react-router";
import { AgentWorkspace } from "@/components/agents/AgentWorkspace";

export const Route = createFileRoute("/_authed/events/$eventId/agents")({
  head: () => ({ meta: [{ title: "Agent workspace · Agent Trio" }] }),
  component: AgentWorkspace,
});