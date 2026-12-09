import { LogOut, Palette, Sparkles, UserRound } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/AuthContext";

export function SettingsPage() {
  const { user, logout } = useAuth();

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader eyebrow="Settings" title="Your account" description="Profile, appearance and session." />

      <div className="space-y-4">
        <section className="rounded-2xl border border-border/70 bg-card/60 p-5">
          <h2 className="flex items-center gap-2 font-heading text-sm font-semibold">
            <UserRound className="h-4 w-4 text-primary" /> Profile
          </h2>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Name</dt>
              <dd className="truncate font-medium">{user?.full_name || "—"}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Email</dt>
              <dd className="truncate font-medium">{user?.email || "—"}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">App role</dt>
              <dd className="truncate font-medium capitalize">{user?.role || "user"}</dd>
            </div>
          </dl>
          <p className="mt-3 text-[11px] text-muted-foreground">
            Your name and email come from your sign-in account. A workspace admin manages users from App Users.
          </p>
        </section>

        <section className="flex items-center justify-between rounded-2xl border border-border/70 bg-card/60 p-5">
          <div>
            <h2 className="flex items-center gap-2 font-heading text-sm font-semibold">
              <Palette className="h-4 w-4 text-accent" /> Appearance
            </h2>
            <p className="mt-1 text-[12px] text-muted-foreground">Switch between the dark navy workspace and light mode.</p>
          </div>
          <ThemeToggle />
        </section>

        <section className="rounded-2xl border border-border/70 bg-card/60 p-5">
          <h2 className="flex items-center gap-2 font-heading text-sm font-semibold">
            <Sparkles className="h-4 w-4 text-primary" /> About Agent Trio
          </h2>
          <p className="mt-2 text-[12.5px] leading-relaxed text-muted-foreground">
            Three agents with separate responsibilities: Mastermind structures the work, Workhorse builds the schedule,
            budget and checklist, and the Devil&apos;s Advocate reviews and sends corrections back until the plan holds
            up. Every run, decision and correction is stored against the event.
          </p>
        </section>

        <Button variant="outline" className="w-full rounded-xl border-border/70" onClick={logout}>
          <LogOut className="mr-2 h-4 w-4" /> Sign out
        </Button>
      </div>
    </div>
  );
}