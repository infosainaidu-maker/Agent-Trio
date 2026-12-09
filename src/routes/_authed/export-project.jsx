import { createFileRoute } from "@tanstack/react-router";
import { AdminOnly } from "@/components/common/AdminOnly";
import { ProjectExportPage } from "@/components/export/ProjectExportPage";

export const Route = createFileRoute("/_authed/export-project")({
  head: () => ({ meta: [{ title: "Download project · Agent Trio" }] }),
  component: ExportRoute,
});

function ExportRoute() {
  return (
    <AdminOnly>
      <ProjectExportPage />
    </AdminOnly>
  );
}