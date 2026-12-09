import { Link, useRouterState } from "@tanstack/react-router";
import { CalendarDays, LayoutDashboard, Sparkles, Bot, FolderDown, ImageIcon, PanelLeftClose, PanelLeftOpen, ArrowUpRight } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { cn } from "@/lib/utils";

const NAV = [
  { label: "Dashboard", to: "/", icon: LayoutDashboard },
  { label: "Events", to: "/events", icon: CalendarDays },
  { label: "Agent Workspace", to: "/workspace", icon: Bot },
  { label: "Feature poster", to: "/app-poster", icon: ImageIcon, adminOnly: true },
  { label: "Download project", to: "/export-project", icon: FolderDown, adminOnly: true },
];

export function SidebarNav({ collapsed = false, onToggle, onNavigate }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const isActive = (to) => (to === "/" ? pathname === "/" : pathname.startsWith(to));

  return (
    <div className="flex h-full flex-col">
      <div className={cn("flex items-center gap-3 px-5 pb-6 pt-6", collapsed && "justify-center px-0")}>
        <Link to="/" onClick={onNavigate} className="flex items-center gap-3">
          <span className="relative grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-primary via-primary to-accent shadow-md shadow-primary/30">
            <Sparkles className="h-5 w-5 text-primary-foreground" />
          </span>
          {!collapsed && (
            <span className="min-w-0">
              <span className="block truncate font-heading text-[15px] font-semibold leading-tight">Agent Trio</span>
              <span className="block truncate text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                Three minds · one event
              </span>
            </span>
          )}
        </Link>
      </div>

      <nav className="flex flex-1 flex-col gap-1 px-3">
        {NAV.filter((item) => !item.adminOnly || isAdmin).map((item) => {
          const active = isActive(item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={onNavigate}
              title={collapsed ? item.label : undefined}
              className={cn(
                "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200",
                active
                  ? "bg-primary/15 text-foreground shadow-[inset_0_0_0_1px] shadow-primary/30"
                  : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground",
                collapsed && "justify-center px-0",
              )}
            >
              <item.icon className={cn("h-[18px] w-[18px] shrink-0 transition-colors", active && "text-primary")} />
              {!collapsed && <span className="truncate">{item.label}</span>}
              {!collapsed && active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-primary" />}
            </Link>
          );
        })}
      </nav>

      {!collapsed && (
        <div className="mx-3 mb-3 rounded-2xl border border-primary/25 bg-gradient-to-br from-primary/15 via-transparent to-accent/10 p-4">
          <p className="font-heading text-[13px] font-semibold">Three agents, one plan</p>
          <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
            Mastermind plans, Workhorse prepares, Devil&apos;s Advocate reviews — until the plan holds up.
          </p>
          <Link
            to="/events/new"
            onClick={onNavigate}
            className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:text-accent"
          >
            Plan a new event <ArrowUpRight className="h-3 w-3" />
          </Link>
        </div>
      )}

      {onToggle && (
        <button
          type="button"
          onClick={onToggle}
          className={cn(
            "mx-3 mb-4 flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-secondary/60 hover:text-foreground",
            collapsed && "justify-center px-0",
          )}
        >
          {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          {!collapsed && "Collapse"}
        </button>
      )}
    </div>
  );
}