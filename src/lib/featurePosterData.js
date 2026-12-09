// Content and palette for the admin-only feature poster.
// The poster is a rendered artifact, so its colours live here rather than in app tokens.

export const POSTER_THEME = {
  background: "linear-gradient(165deg, #FFFFFF 0%, #F7F4FE 44%, #FDF6F1 100%)",
  ink: "#1A1433",
  muted: "#5A5473",
  dim: "#8A85A1",
  accent: "#5B3FD6",
  accent2: "#0E9C88",
  accent3: "#D2557C",
  rule: "rgba(26,20,51,0.10)",
  panel: "rgba(255,255,255,0.86)",
  panelBorder: "rgba(26,20,51,0.10)",
  bar: "linear-gradient(90deg, #5B3FD6 0%, #0E9C88 52%, #D2557C 100%)",
  shadow: "0 12px 26px -20px rgba(26,20,51,0.40)",
  glowA: "radial-gradient(circle, rgba(91,63,214,0.14) 0%, rgba(91,63,214,0) 70%)",
  glowB: "radial-gradient(circle, rgba(14,156,136,0.13) 0%, rgba(14,156,136,0) 72%)",
  glowC: "radial-gradient(circle, rgba(210,85,124,0.10) 0%, rgba(210,85,124,0) 70%)",
  gridLine: "rgba(26,20,51,0.045)",
  ring: "rgba(26,20,51,0.06)",
  logoTint: "linear-gradient(150deg, rgba(91,63,214,0.14), rgba(14,156,136,0.10))",
};

export const POSTER_AGENTS = [
  { name: "Mastermind", role: "Plans the roadmap", color: "#5B3FD6" },
  { name: "Workhorse", role: "Builds the details", color: "#0E9C88" },
  { name: "Devil's Advocate", role: "Stress-tests the plan", color: "#D2557C" },
];

export const POSTER_HEADLINE = ["Three AI minds.", "One perfect event."];

export const POSTER_INTRO =
  "An event planning workspace where three agents plan the event, build every detail and keep testing the plan until it survives event day.";

export const POSTER_MESSAGE = {
  eyebrow: "A note from the trio",
  title: "Built so event day feels calm.",
  body: "Every event starts as a brief and a budget. Agent Trio turns that into a plan you can defend: a timetable that fits the clock, a budget that fits the money, and a review that names the risks before they cost you. When something changes, the trio runs the whole plan again, so the version you open on event morning is the one that already survived the argument.",
};

export const FEATURE_COLUMNS = [
  [
    {
      title: "Plan the event",
      features: [
        { name: "Event brief", desc: "Date, time, venue, guest count, budget and status in one record." },
        { name: "Agent Trio", desc: "Mastermind plans, Workhorse prepares, Devil's Advocate reviews until the plan holds." },
        { name: "Consolidated plan", desc: "The agreed summary, decision trail and verdict for every run." },
      ],
    },
    {
      title: "Run the day",
      features: [
        { name: "Budget", desc: "Budget lines, estimated vs actual spend, expenses and savings suggestions." },
        { name: "Budget Rescue", desc: "Rebalances lines and finds savings when spending drifts." },
        { name: "Schedule", desc: "Every block of the day with owner, type and resources attached." },
        { name: "Tasks", desc: "Checklist with status, priority, assignee and deadlines." },
      ],
    },
    {
      title: "Workspace",
      features: [
        { name: "Dashboard", desc: "Upcoming events, readiness, alerts and recent agent activity." },
        { name: "Agent workspace", desc: "Every run, review and correction across all of your events." },
        { name: "Search & alerts", desc: "Jump to any event with ⌘K; notifications keep you posted." },
      ],
    },
  ],
  [
    {
      title: "People",
      features: [
        { name: "Guests", desc: "RSVP, seating, dietary needs, QR tickets, check-in and feedback." },
        { name: "Team", desc: "Members, roles and contact details for everyone on the event." },
      ],
    },
    {
      title: "Logistics",
      features: [
        { name: "Resources", desc: "Equipment and vendors with committed cost and what is still to arrive." },
        { name: "Calendar sync", desc: "Push the timetable to Google Calendar and keep it in step." },
        { name: "Gallery", desc: "Upload event photos and browse them in a lightbox." },
      ],
    },
    {
      title: "Think & test",
      features: [
        { name: "Innovation Lab", desc: "Readiness score, risk radar, venue comparison and advisory." },
        { name: "Risks & issues", desc: "Open problems with severity and the recommended fix." },
      ],
    },
    {
      title: "Create & share",
      features: [
        { name: "Creative Studio", desc: "Invitations, social posts, stage script, thank-yous and certificates." },
        { name: "Poster artwork", desc: "Generate artwork, then export the event poster as PNG or PDF." },
        { name: "Reports & exports", desc: "Event brief, full pack, budget, timetable, agent review and CSVs." },
      ],
    },
  ],
];

export const FEATURE_COUNT = FEATURE_COLUMNS.reduce(
  (total, column) => total + column.reduce((sum, group) => sum + group.features.length, 0),
  0,
);