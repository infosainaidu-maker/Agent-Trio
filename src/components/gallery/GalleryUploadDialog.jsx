import { useState } from "react";
import { Loader2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { base44 } from "@/api/base44Client";
import { toast } from "sonner";

const EMPTY = { title: "", taken_at: "", tag: "", caption: "" };

export function GalleryUploadDialog({ open, onOpenChange, eventId, onUploaded }) {
  const [file, setFile] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const pick = (picked) => {
    setFile(picked || null);
    if (picked && !form.title) set("title", picked.name.replace(/\.[^.]+$/, ""));
  };

  const submit = async () => {
    if (!file) return;
    setSaving(true);
    setError("");
    try {
      const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
      await base44.entities.GalleryItem.create({
        event_id: eventId,
        title: form.title.trim() || file.name,
        media_type: file.type.startsWith("video") ? "Video" : "Photo",
        file_uri,
        taken_at: form.taken_at,
        tag: form.tag.trim(),
        caption: form.caption.trim(),
      });
      toast.success("Added to the event gallery");
      setFile(null);
      setForm(EMPTY);
      onOpenChange(false);
      onUploaded();
    } catch (err) {
      setError(err?.message || "Could not upload this file. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md border-border/70 bg-popover/95 backdrop-blur-xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-base">Add a moment</DialogTitle>
          <DialogDescription className="text-xs">
            Photos and videos are stored privately — only people with access to this event can open them.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <label className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed border-border/70 bg-secondary/30 px-4 py-6 text-center transition-colors hover:border-primary/50">
            <Upload className="h-4 w-4 text-primary" />
            <span className="text-[12px] font-medium">{file ? file.name : "Choose a photo or video"}</span>
            <span className="text-[11px] text-muted-foreground">JPG, PNG, MP4 — one file at a time</span>
            <input
              type="file"
              accept="image/*,video/*"
              className="hidden"
              onChange={(e) => pick(e.target.files?.[0])}
            />
          </label>
          <div>
            <Label htmlFor="g-title">Title</Label>
            <Input id="g-title" value={form.title} onChange={(e) => set("title", e.target.value)} className="mt-1.5 rounded-xl" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="g-time">Time of day</Label>
              <Input id="g-time" type="time" value={form.taken_at} onChange={(e) => set("taken_at", e.target.value)} className="mt-1.5 rounded-xl" />
            </div>
            <div>
              <Label htmlFor="g-tag">Moment</Label>
              <Input id="g-tag" value={form.tag} onChange={(e) => set("tag", e.target.value)} placeholder="Opening ceremony" className="mt-1.5 rounded-xl" />
            </div>
          </div>
          <div>
            <Label htmlFor="g-caption">Caption</Label>
            <Textarea id="g-caption" rows={2} value={form.caption} onChange={(e) => set("caption", e.target.value)} className="mt-1.5 rounded-xl" />
          </div>
          {error && <p className="rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">{error}</p>}
          <Button className="w-full rounded-xl" onClick={submit} disabled={!file || saving}>
            {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
            {saving ? "Uploading…" : "Add to gallery"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}