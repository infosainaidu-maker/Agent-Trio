import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/common/PageHeader";
import { EventForm } from "@/components/events/EventForm";

export const Route = createFileRoute("/_authed/events/new")({
  head: () => ({ meta: [{ title: "New event · Agent Trio" }] }),
  component: NewEventPage,
});

function NewEventPage() {
  return (
    <div>
      <PageHeader
        eyebrow="New event"
        title="Tell the agents what you're planning"
        description="A few details is all they need. You can change any of it later and re-run the plan."
      />
      <EventForm />
    </div>
  );
}