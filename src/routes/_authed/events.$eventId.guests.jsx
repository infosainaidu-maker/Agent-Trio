import { createFileRoute } from "@tanstack/react-router";
import { GuestsPage } from "@/components/guests/GuestsPage";

export const Route = createFileRoute("/_authed/events/$eventId/guests")({
  head: () => ({ meta: [{ title: "Guests · Agent Trio" }] }),
  component: GuestsPage,
});