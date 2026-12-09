import { useEffect, useState } from "react";
import { Bell, CheckCheck } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { base44 } from "@/api/base44Client";

export function NotificationsMenu() {
  const [items, setItems] = useState([]);

  const load = () =>
    base44.entities.AppNotification.list({ sort: "-created_date", limit: 20 })
      .then((page) => setItems(page.items ?? []))
      .catch(() => setItems([]));

  useEffect(() => {
    load();
  }, []);

  const unread = items.filter((n) => !n.read).length;

  const markAll = async () => {
    const unreadItems = items.filter((n) => !n.read);
    setItems((prev) => prev.map((n) => ({ ...n, read: true })));
    await Promise.all(unreadItems.map((n) => base44.entities.AppNotification.update(n.id, { read: true }).catch(() => null)));
  };

  return (
    <DropdownMenu onOpenChange={(open) => open && load()}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative text-muted-foreground hover:text-foreground" aria-label="Notifications">
          <Bell className="h-[18px] w-[18px]" />
          {unread > 0 && (
            <span className="absolute right-2 top-2 grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[340px] border-border/70 bg-popover/95 p-0 backdrop-blur-xl">
        <div className="flex items-center justify-between border-b border-border/60 px-4 py-3">
          <p className="text-sm font-semibold">Notifications</p>
          {unread > 0 && (
            <button type="button" onClick={markAll} className="flex items-center gap-1 text-[11px] font-medium text-primary hover:text-accent">
              <CheckCheck className="h-3 w-3" /> Mark all read
            </button>
          )}
        </div>
        <div className="max-h-[360px] overflow-y-auto">
          {items.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-muted-foreground">Nothing yet — agent updates land here.</p>
          ) : (
            items.map((n) => (
              <div key={n.id} className="flex gap-3 border-b border-border/40 px-4 py-3 last:border-0">
                <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${n.read ? "bg-border" : "bg-accent"}`} />
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-medium">{n.title}</p>
                  <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{n.body}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}