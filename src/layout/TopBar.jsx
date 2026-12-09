import { Menu, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { NotificationsMenu } from "@/components/layout/NotificationsMenu";
import { ProfileMenu } from "@/components/layout/ProfileMenu";
import { GlobalSearch } from "@/components/layout/GlobalSearch";

export function TopBar({ onOpenMenu }) {
  return (
    <header className="sticky top-0 z-30 border-b border-border/60 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center gap-3 px-4 sm:px-6 lg:px-10">
        <Button variant="ghost" size="icon" className="lg:hidden" onClick={onOpenMenu} aria-label="Open menu">
          <Menu className="h-5 w-5" />
        </Button>

        <GlobalSearch>
          <button
            type="button"
            className="group flex h-10 w-full max-w-sm items-center gap-2.5 rounded-xl border border-border/70 bg-secondary/40 px-3 text-left text-sm text-muted-foreground transition-colors hover:border-primary/40 hover:bg-secondary/70"
          >
            <Search className="h-4 w-4" />
            <span className="truncate">Search events, tasks, guests…</span>
            <kbd className="ml-auto hidden rounded-md border border-border bg-background/60 px-1.5 py-0.5 text-[10px] font-medium sm:block">
              ⌘K
            </kbd>
          </button>
        </GlobalSearch>

        <div className="ml-auto flex items-center gap-1">
          <ThemeToggle />
          <NotificationsMenu />
          <ProfileMenu />
        </div>
      </div>
    </header>
  );
}