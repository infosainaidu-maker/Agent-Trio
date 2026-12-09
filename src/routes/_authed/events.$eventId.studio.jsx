import { createFileRoute } from "@tanstack/react-router";
import { StudioPage } from "@/components/studio/StudioPage";

export const Route = createFileRoute("/_authed/events/$eventId/studio")({
  head: () => ({ meta: [{ title: "Creative Studio · Agent Trio" }] }),
  component: StudioPage,
});