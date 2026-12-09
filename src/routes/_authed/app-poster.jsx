import { createFileRoute } from "@tanstack/react-router";
import { AdminOnly } from "@/components/common/AdminOnly";
import { FeaturePosterPage } from "@/components/poster/FeaturePosterPage";

export const Route = createFileRoute("/_authed/app-poster")({
  head: () => ({ meta: [{ title: "Feature poster · Agent Trio" }] }),
  component: PosterRoute,
});

function PosterRoute() {
  return (
    <AdminOnly>
      <FeaturePosterPage />
    </AdminOnly>
  );
}