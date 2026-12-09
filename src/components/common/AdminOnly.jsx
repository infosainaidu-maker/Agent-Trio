import { Link } from "@tanstack/react-router";
import { Lock } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";

export function AdminOnly({ children }) {
  const { user, isLoadingAuth } = useAuth();

  if (isLoadingAuth) {
    return <div className="h-72 animate-pulse rounded-2xl border border-border/60 bg-card/40" />;
  }

  if (user?.role !== "admin") {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-border/70 bg-card/60 p-8 text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-secondary/70 text-muted-foreground">
          <Lock className="h-5 w-5" />
        </span>
        <p className="mt-4 font-heading text-lg font-semibold">Admins only</p>
        <p className="mt-1 text-sm text-muted-foreground">
          This area is limited to workspace admins. Ask an admin if you need access.
        </p>
        <Link to="/" className="mt-5 inline-block text-sm font-medium text-primary hover:text-accent">
          Back to dashboard
        </Link>
      </div>
    );
  }

  return children;
}