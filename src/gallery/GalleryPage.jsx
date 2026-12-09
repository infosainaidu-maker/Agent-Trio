import { useCallback, useEffect, useState } from "react";
import { useParams } from "@tanstack/react-router";
import { Images, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { base44 } from "@/api/base44Client";
import { useEventData } from "@/hooks/useEventData";
import { useSignedMedia } from "@/lib/useSignedMedia";
import GalleryTile from "@/components/gallery/GalleryTile";
import GalleryLightbox from "@/components/gallery/GalleryLightbox";
import { GalleryUploadDialog } from "@/components/gallery/GalleryUploadDialog";

const items = (page) => (Array.isArray(page) ? page : (page?.items ?? []));
const FILTERS = ["All", "Photos", "Videos"];

export function GalleryPage() {
  const { eventId } = useParams({ from: "/_authed/events/$eventId" });
  const { event } = useEventData(eventId);
  const [media, setMedia] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("All");
  const [uploadOpen, setUploadOpen] = useState(false);
  const [active, setActive] = useState(-1);

  const load = useCallback(async () => {
    const page = await base44.entities.GalleryItem.filter({ event_id: eventId }, { sort: "taken_at", limit: 100 });
    setMedia(items(page));
    setLoading(false);
  }, [eventId]);

  useEffect(() => {
    load();
  }, [load]);

  const urls = useSignedMedia(media);
  const shown = media.filter((item) =>
    filter === "Photos" ? item.media_type !== "Video" : filter === "Videos" ? item.media_type === "Video" : true,
  );

  const remove = async (item) => {
    setActive(-1);
    await base44.entities.GalleryItem.delete(item.id);
    load();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-heading text-lg font-semibold">Event gallery</h2>
          <p className="text-xs text-muted-foreground">
            Photos and videos of {event?.name || "this event"}, each pinned to the moment it happened.
          </p>
        </div>
        <Button size="sm" className="rounded-lg" onClick={() => setUploadOpen(true)}>
          <Plus className="mr-1.5 h-3.5 w-3.5" /> Add photo or video
        </Button>
      </div>

      {media.length > 0 && (
        <div className="flex gap-1.5">
          {FILTERS.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setFilter(option)}
              className={`rounded-full border px-3 py-1 text-[11px] font-medium transition-all ${
                filter === option
                  ? "border-primary/50 bg-primary/15 text-foreground"
                  : "border-border/70 text-muted-foreground hover:border-primary/30 hover:text-foreground"
              }`}
            >
              {option}
            </button>
          ))}
          <span className="num ml-auto self-center text-[11px] text-muted-foreground">
            {shown.length} moment{shown.length === 1 ? "" : "s"}
          </span>
        </div>
      )}

      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((key) => (
            <div key={key} className="h-52 animate-pulse rounded-2xl border border-border/60 bg-card/40" />
          ))}
        </div>
      ) : shown.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border/70 p-12 text-center">
          <Images className="mx-auto h-6 w-6 text-primary" />
          <p className="mt-3 font-heading text-sm font-semibold">No moments here yet</p>
          <p className="mx-auto mt-1 max-w-sm text-xs text-muted-foreground">
            Upload the decor, the stage, the crowd — the gallery keeps the story of the event in one place.
          </p>
          <Button size="sm" variant="outline" className="mt-4 rounded-lg" onClick={() => setUploadOpen(true)}>
            <Plus className="mr-1.5 h-3.5 w-3.5" /> Add the first moment
          </Button>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((item, index) => (
            <GalleryTile
              key={item.id}
              item={item}
              url={urls[item.id]}
              index={index}
              onOpen={() => setActive(index)}
              onDelete={() => remove(item)}
            />
          ))}
        </div>
      )}

      <GalleryUploadDialog open={uploadOpen} onOpenChange={setUploadOpen} eventId={eventId} onUploaded={load} />
      {active >= 0 && (
        <GalleryLightbox
          items={shown}
          index={active}
          urls={urls}
          eventId={eventId}
          onClose={() => setActive(-1)}
          onNavigate={setActive}
        />
      )}
    </div>
  );
}