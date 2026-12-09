import { Link } from "@tanstack/react-router";
import { Mail, Phone, UserRound } from "lucide-react";
import { useEventData } from "@/hooks/useEventData";

export function ContactsCard({ eventId }) {
  const { team } = useEventData(eventId);
  const reachable = team.filter((member) => member.phone || member.email).slice(0, 4);

  return (
    <section className="rounded-2xl border border-border/70 bg-card/80 p-5 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-heading text-base font-semibold">Key contacts</h2>
        <Link to="/events/$eventId/team" params={{ eventId }} className="text-[11px] font-medium text-primary hover:text-accent">
          Manage team →
        </Link>
      </div>
      {reachable.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">
          No phone numbers or emails yet. Add your crew in Team to get one-tap call and email links.
        </p>
      ) : (
        <ul className="mt-3 space-y-2">
          {reachable.map((member) => (
            <li
              key={member.id}
              className="flex items-center gap-2.5 rounded-xl border border-border/60 bg-secondary/25 px-3 py-2 transition-colors hover:border-primary/30"
            >
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
                <UserRound className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[12.5px] font-medium">{member.name}</p>
                <p className="truncate text-[10.5px] text-muted-foreground">{member.role}</p>
              </div>
              {member.phone && (
                <a
                  href={`tel:${member.phone.replace(/\s+/g, "")}`}
                  aria-label={`Call ${member.name}`}
                  className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary"
                >
                  <Phone className="h-3.5 w-3.5" />
                </a>
              )}
              {member.email && (
                <a
                  href={`mailto:${member.email}`}
                  aria-label={`Email ${member.name}`}
                  className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary"
                >
                  <Mail className="h-3.5 w-3.5" />
                </a>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}