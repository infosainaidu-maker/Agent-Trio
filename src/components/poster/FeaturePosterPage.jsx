import { useRef, useState } from "react";
import { Download, FileDown, Loader2 } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { Button } from "@/components/ui/button";
import { FeaturePoster } from "@/components/poster/FeaturePoster";
import { downloadImagePagePdf, downloadPng } from "@/lib/exports";
import { toast } from "sonner";

export function FeaturePosterPage() {
  const posterRef = useRef(null);
  const [busy, setBusy] = useState("");

  const capture = async () => {
    if (document.fonts?.ready) await document.fonts.ready;
    const html2canvas = (await import("html2canvas")).default;
    const canvas = await html2canvas(posterRef.current, {
      scale: 3,
      useCORS: true,
      backgroundColor: "#FBFAFE",
      logging: false,
      imageTimeout: 8000,
    });
    return { dataUrl: canvas.toDataURL("image/png"), width: canvas.width, height: canvas.height };
  };

  const save = async (kind) => {
    setBusy(kind);
    try {
      const shot = await capture();
      const base = "agent-trio-feature-poster";
      if (kind === "pdf") {
        const url = downloadImagePagePdf({
          filename: `${base}.pdf`,
          dataUrl: shot.dataUrl,
          width: shot.width,
          height: shot.height,
          background: "#FBFAFE",
        });
        toast.success("Single-page poster PDF downloaded", {
          action: url ? { label: "Open", onClick: () => window.open(url, "_blank", "noopener") } : undefined,
        });
      } else {
        downloadPng(`${base}.png`, shot.dataUrl);
        toast.success("Poster image downloaded");
      }
    } catch (err) {
      toast.error(err?.message || "The poster could not be exported");
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        eyebrow="Admins only"
        title="Feature poster"
        description="One poster that walks through everything the app does, feature by feature. Download it as a single-page A4 PDF or as an image."
      />

      <div className="mb-5 flex flex-wrap gap-2">
        <Button onClick={() => save("pdf")} disabled={!!busy} className="rounded-xl">
          {busy === "pdf" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileDown className="mr-2 h-4 w-4" />}
          Download PDF
        </Button>
        <Button onClick={() => save("png")} disabled={!!busy} variant="outline" className="rounded-xl">
          {busy === "png" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
          Download image
        </Button>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border/70 bg-card/60 p-4 sm:p-6">
        <div className="mx-auto w-[600px] overflow-hidden rounded-[18px]">
          <FeaturePoster ref={posterRef} />
        </div>
      </div>
    </div>
  );
}