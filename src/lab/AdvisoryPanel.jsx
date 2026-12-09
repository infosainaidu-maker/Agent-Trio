import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { runAdvisory } from "@/lib/server-fns";

export function AdvisoryPanel({ eventId, mode, title, description, placeholder, presets = [], cta = "Run" }) {
  const run = useServerFn(runAdvisory);
  const [input, setInput] = useState("");
  const [state, setState] = useState({ loading: false, result: null, error: "" });

  const start = async (scenario) => {
    const text = scenario ?? input;
    setState({ loading: true, result: null, error: "" });
    try {
      const result = await run({ data: { eventId, mode, input: text || undefined } });
      setState({ loading: false, result, error: "" });
    } catch (err) {
      setState({ loading: false, result: null, error: err?.message || "This simulation could not run." });
    }
  };

  return (
    <section className="rounded-2xl border border-border/70 bg-card/80 p-5 shadow-sm">
      <h3 className="font-heading text-sm font-semibold">{title}</h3>
      <p className="mt-1 text-[12px] text-muted-foreground">{description}</p>

      {presets.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {presets.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => {
                setInput(preset);
                start(preset);
              }}
              className="rounded-full border border-border/70 px-2.5 py-1 text-[11px] text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
            >
              {preset}
            </button>
          ))}
        </div>
      )}

      <div className="mt-3 flex gap-2">
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={placeholder}
          className="h-10 rounded-xl border-border/70 bg-secondary/40"
        />
        <Button className="rounded-xl" onClick={() => start()} disabled={state.loading}>
          {state.loading ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Play className="mr-1.5 h-4 w-4" />}
          {cta}
        </Button>
      </div>

      {state.error && <p className="mt-3 rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-[12px] text-destructive">{state.error}</p>}

      {state.loading && <p className="mt-3 text-[12px] text-muted-foreground">The agent is working through the scenario…</p>}

      {state.result && (
        <div className="mt-4 space-y-3">
          <p className="text-sm font-semibold">{state.result.title}</p>
          <p className="text-[12.5px] leading-relaxed text-muted-foreground">{state.result.summary}</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {state.result.points?.map((point, i) => (
              <div key={i} className="rounded-xl border border-border/60 bg-secondary/25 p-3">
                <p className="text-[11.5px] font-medium">{point.label}</p>
                <p className="mt-0.5 text-[11.5px] text-muted-foreground">{point.detail}</p>
              </div>
            ))}
          </div>
          {state.result.actions?.length > 0 && (
            <div className="rounded-xl border border-primary/25 bg-primary/5 p-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-primary">Recommended actions</p>
              <ul className="mt-1.5 space-y-1">
                {state.result.actions.map((action, i) => (
                  <li key={i} className="text-[11.5px] text-muted-foreground">
                    <span className="text-foreground/90">{action.action}</span> — {action.owner}, {action.when}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}