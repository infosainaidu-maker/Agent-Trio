// Poster themes shared by the live preview (DOM) and the canvas exporter.

export const POSTER_STYLES = [
  {
    id: "midnight",
    label: "Midnight",
    background: "linear-gradient(160deg, #0b1024 0%, #171d3f 48%, #241a4f 100%)",
    ink: "#f7f5ff",
    muted: "rgba(247,245,255,0.66)",
    accent: "#9b8bff",
    chip: "rgba(247,245,255,0.24)",
    canvas: {
      type: "linear",
      stops: [
        [0, "#0b1024"],
        [0.48, "#171d3f"],
        [1, "#241a4f"],
      ],
    },
  },
  {
    id: "ivory",
    label: "Ivory",
    background: "linear-gradient(170deg, #fcf8f0 0%, #f1e9dc 100%)",
    ink: "#241e17",
    muted: "rgba(36,30,23,0.62)",
    accent: "#b4783b",
    chip: "rgba(36,30,23,0.2)",
    canvas: {
      type: "linear",
      stops: [
        [0, "#fcf8f0"],
        [1, "#f1e9dc"],
      ],
    },
  },
  {
    id: "neon",
    label: "Neon",
    background: "radial-gradient(120% 90% at 8% 0%, #2b1049 0%, #0b0619 55%, #05030c 100%)",
    ink: "#ffffff",
    muted: "rgba(255,255,255,0.66)",
    accent: "#22d3ee",
    chip: "rgba(34,211,238,0.4)",
    canvas: {
      type: "radial",
      stops: [
        [0, "#2b1049"],
        [0.55, "#0b0619"],
        [1, "#05030c"],
      ],
    },
  },
];

export const ARTWORK_THEME = {
  id: "artwork",
  label: "Artwork",
  background: "#0a0a14",
  ink: "#ffffff",
  muted: "rgba(255,255,255,0.74)",
  accent: "#ffffff",
  chip: "rgba(255,255,255,0.32)",
  canvas: {
    type: "linear",
    stops: [
      [0, "#0a0a14"],
      [1, "#191a33"],
    ],
  },
};

export function getTheme(styleId) {
  if (styleId === "artwork") return ARTWORK_THEME;
  return POSTER_STYLES.find((style) => style.id === styleId) || POSTER_STYLES[0];
}