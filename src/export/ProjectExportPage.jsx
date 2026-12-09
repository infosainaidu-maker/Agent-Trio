import { useEffect, useMemo, useState } from "react";
import { Download, FolderDown, Loader2, Search } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { Button } from "@/components/ui/button";
import { ProjectFileList } from "@/components/export/ProjectFileList";
import { toast } from "sonner";

export function ProjectExportPage() {
  const [mod, setMod] = useState(null);
  const [files, setFiles] = useState([]);
  const [query, setQuery] = useState("");
  const [stamp, setStamp] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    import("@/lib/projectFiles").then((m) => {
      if (!alive) return;
      setMod(m);
      setFiles(m.projectFiles());
      setStamp(new Date().toLocaleString("en-IN", { timeZone: "Asia/Calcutta" }));
    });
    return () => {
      alive = false;
    };
  }, []);

  const stats = useMemo(() => (mod ? mod.fileStats(files) : { count: 0, bytes: 0 }), [mod, files]);

  const groups = useMemo(() => {
    if (!mod) return [];
    const term = query.trim().toLowerCase();
    const visible = term ? files.filter((file) => file.path.toLowerCase().includes(term)) : files;
    return mod.groupFiles(visible);
  }, [mod, files, query]);

  const download = async () => {
    setBusy(true);
    try {
      const { createZipBlob, downloadBlob } = await import("@/lib/zip");
      const now = new Date();
      const name = `agent-trio-source-${now.toISOString().slice(0, 10)}.zip`;
      downloadBlob(name, createZipBlob(mod.archiveFiles(files, now)));
      toast.success("Project ZIP downloaded");
    } catch (err) {
      toast.error(err?.message || "The ZIP could not be built");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        eyebrow="Source code"
        title="Download the project"
        description="Every component, route, style, schema and server function in this app, packaged as a ZIP with a file manifest."
      />

      <section className="rounded-2xl border border-border/70 bg-card/60 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 font-heading text-sm font-semibold">
              <FolderDown className="h-4 w-4 text-primary" /> Project files
            </h2>
            <p className="mt-1 text-[12px] text-muted-foreground">
              {files.length ? `${stats.count} files · ${mod.formatBytes(stats.bytes)}` : "Reading the project files…"}
              {stamp && <span className="block text-[11px] text-muted-foreground/80">Packed from your latest code · {stamp}</span>}
            </p>
          </div>
          <Button onClick={download} disabled={busy || !files.length} className="rounded-xl">
            {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
            Download ZIP
          </Button>
        </div>

        <div className="relative mt-4">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Find a file, e.g. poster, budget, server"
            className="h-9 w-full rounded-xl border border-border/70 bg-background/60 pl-9 pr-3 text-[12.5px] outline-none transition-colors placeholder:text-muted-foreground focus:border-primary/50"
          />
        </div>

        <div className="mt-3">
          {mod ? <ProjectFileList groups={groups} /> : <div className="h-40 animate-pulse rounded-xl bg-secondary/40" />}
        </div>

        <p className="mt-3 border-t border-border/60 pt-3 text-[11px] text-muted-foreground">
          The ZIP holds the whole project: every folder and subfolder of the app&apos;s code, the database schemas, build
          configuration and a PROJECT-MANIFEST.md listing every file. Saved records and uploaded media stay in your Base44 app.
        </p>
      </section>
    </div>
  );
}