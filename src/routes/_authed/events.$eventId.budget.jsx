import { createFileRoute } from "@tanstack/react-router";
import { BudgetPage } from "@/components/budget/BudgetPage";

export const Route = createFileRoute("/_authed/events/$eventId/budget")({
  head: () => ({ meta: [{ title: "Budget · Agent Trio" }] }),
  component: BudgetPage,
});