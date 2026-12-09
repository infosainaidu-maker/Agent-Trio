import { createFileRoute } from "@tanstack/react-router";
import { GalleryPage } from "@/components/gallery/GalleryPage";

export const Route = createFileRoute("/_authed/events/$eventId/gallery")({
  component: GalleryPage,
  head: () => ({ meta: [{ title: "Event gallery — Agent Trio" }] }),
});