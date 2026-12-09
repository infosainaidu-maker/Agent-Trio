import { createFileRoute } from "@tanstack/react-router";
import { LabPage } from "@/components/lab/LabPage";

export const Route = createFileRoute("/_authed/events/$eventId/lab")({
  head: () => ({ meta: [{ title: "Innovation Lab · Agent Trio" }] }),
  component: LabPage,
});