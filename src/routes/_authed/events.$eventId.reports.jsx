import { createFileRoute } from "@tanstack/react-router";
import { ReportsPage } from "@/components/reports/ReportsPage";

export const Route = createFileRoute("/_authed/events/$eventId/reports")({
  head: () => ({ meta: [{ title: "Reports · Agent Trio" }] }),
  component: ReportsPage,
});