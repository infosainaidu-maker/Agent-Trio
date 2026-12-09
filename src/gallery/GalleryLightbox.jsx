import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Clock } from "lucide-react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { clockLabel } from "@/lib/eventTime";

export default function GalleryLightbox({ items, index, urls, eventId, onClose, onNavigate }) {
  const item = items[index];
  if (!item) return null;
  const url = urls[item.id];

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-3xl border-border/70 bg-popover/95 p-3 backdrop-blur-xl sm:p-4">
        <div className="relative overflow-hidden rounded-xl bg-black/90">
          {!url ? (
            <div className="grid h-[45vh] place-items-center text-xs text-white/70">Preparing this moment…</div>
          ) : item.media_type === "Video" ? (
            <video src={url} controls autoPlay playsInline className="max-h-[68vh] w-full" />
          ) : (
            <img src={url} alt={item.title} className="max-h-[68vh] w-full object-contain" />
          )}
          {items.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous"
                onClick={() => onNavigate((index - 1 + items.length) % items.length)}
                className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-black/55 p-2 text-white backdrop-blur transition-transform hover:scale-110"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Next"
                onClick={() => onNavigate((index + 1) % items.length)}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-black/55 p-2 text-white backdrop-blur transition-transform hover:scale-110"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </>
          )}
        </div>
        <div className="flex flex-wrap items-start justify-between gap-3 px-1 pb-1">
          <div className="min-w-0">
            <p className="font-heading text-sm font-semibold">{item.title}</p>
            <p className="mt-0.5 text-[12px] text-muted-foreground">{item.caption || item.tag || "Event moment"}</p>
          </div>
          <div className="flex items-center gap-2">
            {item.taken_at && (
              <span className="num inline-flex items-center gap-1 rounded-full border border-border/70 bg-secondary/40 px-2 py-1 text-[11px]">
                <Clock className="h-3 w-3 text-primary" /> {clockLabel(item.taken_at)}
              </span>
            )}
            <Link
              to="/events/$eventId/schedule"
              params={{ eventId }}
              onClick={onClose}
              className="rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-[11px] font-medium text-primary transition-colors hover:bg-primary/20"
            >
              See the timetable →
            </Link>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}