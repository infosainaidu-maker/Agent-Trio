import { createFileRoute } from "@tanstack/react-router";
import { WorkspaceHub } from "@/components/workspace/WorkspaceHub";

export const Route = createFileRoute("/_authed/workspace")({
  head: () => ({ meta: [{ title: "Agent workspace · Agent Trio" }] }),
  component: WorkspaceHub,
});