import { createFileRoute } from "@tanstack/react-router";
import { TasksPage } from "@/components/tasks/TasksPage";

export const Route = createFileRoute("/_authed/events/$eventId/tasks")({
  head: () => ({ meta: [{ title: "Tasks · Agent Trio" }] }),
  component: TasksPage,
});