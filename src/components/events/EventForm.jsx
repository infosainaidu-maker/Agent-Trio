import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { base44 } from "@/api/base44Client";
import { CURRENCIES, formatMoney } from "@/lib/currency";
import { clockLabel, durationBetween } from "@/lib/eventTime";
import { toast } from "sonner";

const CATEGORIES = [
  "College Festival",
  "Hackathon",
  "Birthday",
  "Wedding",
  "Workshop",
  "Seminar",
  "Corporate Event",
  "Sports Event",
  "Concert",
  "Custom",
];

const STEPS = ["Basics", "Logistics", "Numbers & needs"];

const EMPTY = {
  name: "",
  category: "College Festival",
  event_date: "",
  start_time: "10:00",
  end_time: "16:00",
  duration_hours: 6,
  guest_count: 100,
  budget: 50000,
  currency: "INR",
  venue: "",
  location: "",
  setting: "Indoor",
  description: "",
  special_requirements: "",
};

export function EventForm() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const canContinue =
    step === 0
      ? form.name.trim().length > 2 && form.category
      : step === 1
        ? !!form.event_date && !!form.start_time && !!form.end_time
        : Number(form.guest_count) > 0 && Number(form.budget) > 0;

  const submit = async () => {
    setSaving(true);
    setError("");
    try {
      const event = await base44.entities.EventPlan.create({
        ...form,
        name: form.name.trim(),
        duration_hours: durationBetween(form.start_time, form.end_time),
        guest_count: Number(form.guest_count),
        budget: Number(form.budget),
        currency: form.currency,
        status: "Planning",
        approval_status: "Draft",
        readiness_score: 0,
        budget_approved: false,
      });
      toast.success("Event created — start the agents when you're ready");
      navigate({ to: "/events/$eventId", params: { eventId: event.id } });
    } catch (err) {
      setError(err?.message || "Could not create the event. Please try again.");
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-7 flex items-center gap-2">
        {STEPS.map((label, index) => (
          <div key={label} className="flex flex-1 items-center gap-2">
            <span
              className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-[11px] font-semibold transition-colors ${
                index < step
                  ? "bg-emerald-50 text-emerald-700"
                  : index === step
                    ? "bg-primary text-primary-foreground"
                    : "bg-secondary text-muted-foreground"
              }`}
            >
              {index < step ? <Check className="h-3.5 w-3.5" /> : index + 1}
            </span>
            <span className={`hidden text-xs font-medium sm:block ${index === step ? "text-foreground" : "text-muted-foreground"}`}>
              {label}
            </span>
            {index < STEPS.length - 1 && <span className="h-px flex-1 bg-border" />}
          </div>
        ))}
      </div>

      <div className="rounded-3xl border border-border/70 bg-card/80 p-6 shadow-sm sm:p-8">
        {step === 0 && (
          <div className="space-y-5">
            <div>
              <Label htmlFor="name">Event name</Label>
              <Input
                id="name"
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                placeholder="e.g. TechnoVerse 2026 — Annual College Fest"
                className="mt-1.5 h-11 rounded-xl"
              />
            </div>
            <div>
              <Label>Event category</Label>
              <div className="mt-2 flex flex-wrap gap-2">
                {CATEGORIES.map((category) => (
                  <button
                    key={category}
                    type="button"
                    onClick={() => set("category", category)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                      form.category === category
                        ? "border-primary/50 bg-primary/15 text-foreground"
                        : "border-border/70 text-muted-foreground hover:border-primary/30 hover:text-foreground"
                    }`}
                  >
                    {category}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <Label htmlFor="description">What is this event about?</Label>
              <Textarea
                id="description"
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
                rows={4}
                placeholder="Purpose, audience, tone, anything the agents should know."
                className="mt-1.5 rounded-xl"
              />
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <Label htmlFor="date">Event date</Label>
              <Input
                id="date"
                type="date"
                value={form.event_date}
                onChange={(e) => set("event_date", e.target.value)}
                className="mt-1.5 h-11 rounded-xl"
              />
            </div>
            <div>
              <Label htmlFor="time">Start time</Label>
              <Input
                id="time"
                type="time"
                value={form.start_time}
                onChange={(e) => set("start_time", e.target.value)}
                className="mt-1.5 h-11 rounded-xl"
              />
            </div>
            <div>
              <Label htmlFor="end-time">Closing time</Label>
              <Input
                id="end-time"
                type="time"
                value={form.end_time}
                onChange={(e) => set("end_time", e.target.value)}
                className="mt-1.5 h-11 rounded-xl"
              />
              <p className="mt-1 text-[11px] text-muted-foreground">
                {clockLabel(form.start_time)} – {clockLabel(form.end_time)} · {durationBetween(form.start_time, form.end_time)}h
              </p>
            </div>
            <div>
              <Label>Setting</Label>
              <div className="mt-2 flex gap-2">
                {["Indoor", "Outdoor", "Hybrid"].map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => set("setting", option)}
                    className={`flex-1 rounded-xl border px-3 py-2.5 text-xs font-medium transition-colors ${
                      form.setting === option
                        ? "border-primary/50 bg-primary/15 text-foreground"
                        : "border-border/70 text-muted-foreground hover:border-primary/30"
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <Label htmlFor="venue">Venue</Label>
              <Input
                id="venue"
                value={form.venue}
                onChange={(e) => set("venue", e.target.value)}
                placeholder="Auditorium, hall or address"
                className="mt-1.5 h-11 rounded-xl"
              />
            </div>
            <div>
              <Label htmlFor="location">City / location</Label>
              <Input
                id="location"
                value={form.location}
                onChange={(e) => set("location", e.target.value)}
                placeholder="e.g. Visakhapatnam"
                className="mt-1.5 h-11 rounded-xl"
              />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <Label htmlFor="guests">Expected guests</Label>
                <Input
                  id="guests"
                  type="number"
                  min={1}
                  value={form.guest_count}
                  onChange={(e) => set("guest_count", e.target.value)}
                  className="mt-1.5 h-11 rounded-xl"
                />
              </div>
              <div>
                <Label htmlFor="budget">Available budget</Label>
                <div className="mt-1.5 flex gap-2">
                  <select
                    value={form.currency}
                    onChange={(e) => set("currency", e.target.value)}
                    className="h-11 w-[104px] rounded-xl border border-input bg-background px-2 text-sm"
                  >
                    {CURRENCIES.map((currency) => (
                      <option key={currency.code} value={currency.code}>
                        {currency.code}
                      </option>
                    ))}
                  </select>
                  <Input
                    id="budget"
                    type="number"
                    min={1}
                    value={form.budget}
                    onChange={(e) => set("budget", e.target.value)}
                    className="h-11 flex-1 rounded-xl"
                  />
                </div>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  ≈ {formatMoney(Number(form.budget || 0) / Math.max(1, Number(form.guest_count || 1)), form.currency)} per guest
                </p>
              </div>
            </div>
            <div>
              <Label htmlFor="requirements">Special requirements</Label>
              <Textarea
                id="requirements"
                value={form.special_requirements}
                onChange={(e) => set("special_requirements", e.target.value)}
                rows={4}
                placeholder="Accessibility needs, VIP guests, dietary constraints, sponsor obligations…"
                className="mt-1.5 rounded-xl"
              />
            </div>
            <div className="rounded-2xl border border-primary/25 bg-primary/5 p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-primary">Ready to hand over</p>
              <p className="mt-1.5 text-sm text-muted-foreground">
                Mastermind will structure the work, Workhorse will build the schedule, budget and checklist, and the
                Devil&apos;s Advocate will review it. Corrections happen automatically until the plan holds up.
              </p>
            </div>
            {error && <p className="rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
          </div>
        )}

        <div className="mt-8 flex items-center justify-between">
          <Button
            type="button"
            variant="ghost"
            className="rounded-xl"
            onClick={() => (step === 0 ? navigate({ to: "/events" }) : setStep(step - 1))}
          >
            <ArrowLeft className="mr-2 h-4 w-4" /> {step === 0 ? "Cancel" : "Back"}
          </Button>
          {step < 2 ? (
            <Button type="button" disabled={!canContinue} onClick={() => setStep(step + 1)} className="rounded-xl">
              Continue <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          ) : (
            <Button type="button" disabled={!canContinue || saving} onClick={submit} className="rounded-xl">
              {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              {saving ? "Creating event…" : "Create event"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}