import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { AGENT_META } from "@/components/agents/AgentFlow";

export function ActivityFeed({ messages }) {
  const [openId, setOpenId] = useState(null);

  if (!messages.length) {
    return (
      <p className="rounded-xl border border-dashed border-border/70 px-4 py-8 text-center text-sm text-muted-foreground">
        No agent activity recorded for this run yet.
      </p>
    );
  }

  return (
    <ol className="relative space-y-2 border-l border-border/60 pl-4">
      {messages.map((message) => {
        const meta = AGENT_META[message.agent] || AGENT_META.Mastermind;
        const open = openId === message.id;
        return (
          <li key={message.id} className="relative">
            <span className={`absolute -left-[21px] top-2 h-2 w-2 rounded-full ${meta.accent.replace("text-", "bg-")}`} />
            <button
              type="button"
              onClick={() => setOpenId(open ? null : message.id)}
              className="w-full rounded-xl border border-border/60 bg-card/50 px-3 py-2 text-left transition-colors hover:border-primary/30"
            >
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-secondary/70 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider">
                  {message.agent}
                </span>
                <span className="min-w-0 flex-1 truncate text-[12px] font-medium">{message.title}</span>
                {message.attempt > 1 && (
                  <span className="rounded-full bg-amber-50 px-1.5 py-0.5 text-[9px] font-semibold text-amber-700">
                    R{message.attempt}
                  </span>
                )}
                <ChevronDown className={`h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} />
              </div>
              {open && (
                <p className="mt-2 whitespace-pre-line text-[11.5px] leading-relaxed text-muted-foreground">{message.content}</p>
              )}
            </button>
          </li>
        );
      })}
    </ol>
  );
}