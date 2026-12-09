import { Film, ImageIcon, Trash2 } from "lucide-react";
import { clockLabel } from "@/lib/eventTime";

export default function GalleryTile({ item, url, index, onOpen, onDelete }) {
  return (
    <div
      className="group relative overflow-hidden rounded-2xl border border-border/70 bg-card/70 shadow-sm transition-all duration-500 hover:-translate-y-1 hover:border-primary/40 hover:shadow-[0_26px_60px_-40px] hover:shadow-primary animate-fade-up"
      style={{ animationDelay: `${Math.min(index, 8) * 60}ms` }}
    >
      <button type="button" onClick={onOpen} className="block w-full text-left">
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-secondary">
          {!url ? (
            <div className="h-full w-full animate-pulse bg-secondary" />
          ) : item.media_type === "Video" ? (
            <video src={url} muted playsInline preload="metadata" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
          ) : (
            <img
              src={url}
              alt={item.title}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
          )}
          <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-white backdrop-blur">
            {item.media_type === "Video" ? <Film className="h-3 w-3" /> : <ImageIcon className="h-3 w-3" />}
            {item.media_type || "Photo"}
          </span>
          {item.taken_at && (
            <span className="num absolute bottom-2 right-2 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur">
              {clockLabel(item.taken_at)}
            </span>
          )}
        </div>
        <div className="p-3">
          <p className="truncate text-[13px] font-medium">{item.title}</p>
          <p className="truncate text-[11px] text-muted-foreground">{item.tag || item.caption || "No moment label"}</p>
        </div>
      </button>
      <button
        type="button"
        onClick={onDelete}
        aria-label="Remove from gallery"
        className="absolute right-2 top-2 rounded-full bg-black/60 p-1.5 text-white opacity-0 backdrop-blur transition-opacity hover:bg-destructive group-hover:opacity-100"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}