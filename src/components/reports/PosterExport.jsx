import { useRef, useState } from "react";
import { Download, FileImage, Image as ImageIcon, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EventPoster } from "@/components/reports/EventPoster";
import { POSTER_STYLES } from "@/lib/posterStyles";
import { renderPosterCanvas } from "@/lib/posterRender";
import { downloadImagePdf, downloadPng, fileSlug } from "@/lib/exports";
import { toast } from "sonner";

export function PosterExport({ event }) {
  const posterRef = useRef(null);
  const [styleId, setStyleId] = useState("midnight");
  const [busy, setBusy] = useState("");
  const [preview, setPreview] = useState("");

  const styles = event?.poster_url ? [...POSTER_STYLES, { id: "artwork", label: "Artwork" }] : POSTER_STYLES;

  // Capture the live poster; if the browser refuses, draw it on a canvas instead
  // so a download always comes out.
  const toImage = async () => {
    const node = posterRef.current;
    try {
      if (document.fonts?.ready) await document.fonts.ready;
      if (!node) throw new Error("no node");
      // Loaded on demand so the reports page stays light.
      const html2canvas = (await import("html2canvas")).default;
      const canvas = await html2canvas(node, {
        scale: 2,
        useCORS: true,
        backgroundColor: null,
        logging: false,
        imageTimeout: 8000,
      });
      return canvas.toDataURL("image/png");
    } catch {
      return renderPosterCanvas(event, styleId).toDataURL("image/png");
    }
  };

  const save = async (kind) => {
    setBusy(kind);
    try {
      const dataUrl = await toImage();
      setPreview(dataUrl);
      const base = `${fileSlug(event.name)}-poster`;
      const url = kind === "pdf" ? downloadImagePdf({ filename: `${base}.pdf`, dataUrl }) : null;
      if (kind !== "pdf") downloadPng(`${base}.png`, dataUrl);
      toast.success(kind === "pdf" ? "Poster PDF downloaded" : "Poster image downloaded", {
        action: url ? { label: "Open", onClick: () => window.open(url, "_blank", "noopener") } : undefined,
      });
    } catch (err) {
      toast.error(err?.message || "The poster could not be exported. Try another style.");
    } finally {
      setBusy("");
    }
  };

  return (
    <section className="rounded-2xl border border-border/70 bg-card/60 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 font-heading text-sm font-semibold">
            <ImageIcon className="h-4 w-4 text-accent" /> Event poster
          </h3>
          <p className="mt-1 max-w-md text-[12px] text-muted-foreground">
            A print-ready A4 poster built from this event&apos;s live details. Generate artwork in Creative Studio to unlock the artwork style.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {styles.map((style) => (
            <button
              key={style.id}
              type="button"
              onClick={() => setStyleId(style.id)}
              className={`rounded-full border px-3 py-1 text-[11px] font-medium transition-all duration-200 ${
                styleId === style.id
                  ? "border-primary/50 bg-primary/10 text-primary shadow-sm"
                  : "border-border/70 text-muted-foreground hover:-translate-y-0.5 hover:text-foreground"
              }`}
            >
              {style.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 grid gap-5 sm:grid-cols-[minmax(0,260px)_1fr]">
        <div className="flex justify-center">
          <div className="w-full max-w-[260px] transition-transform duration-500 hover:-translate-y-1">
            <EventPoster ref={posterRef} event={event} styleId={styleId} />
          </div>
        </div>
        <div className="space-y-2 self-start">
          <Button onClick={() => save("pdf")} disabled={!!busy} className="w-full justify-start rounded-xl sm:w-auto">
            {busy === "pdf" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
            Download poster PDF
          </Button>
          <Button
            variant="outline"
            onClick={() => save("png")}
            disabled={!!busy}
            className="w-full justify-start rounded-xl border-border/70 sm:w-auto"
          >
            {busy === "png" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileImage className="mr-2 h-4 w-4" />}
            Download poster image
          </Button>
          <p className="pt-1 text-[11px] text-muted-foreground">PDF is full-bleed A4, ready to print or share on WhatsApp.</p>
          {preview && (
            <div className="mt-2 flex items-center gap-3 rounded-xl border border-emerald-300/60 bg-emerald-50/70 p-2">
              <img src={preview} alt="Exported poster" className="h-16 w-auto rounded-md border border-emerald-200 object-cover" />
              <div className="text-[11px] leading-snug text-emerald-800">
                <p className="font-semibold">Your poster is ready</p>
                <p>Saved to your downloads — this is the exact file.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}