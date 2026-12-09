import { format, parseISO } from "date-fns";
import { getTheme } from "@/lib/posterStyles";
import { eventWindow } from "@/lib/eventTime";

// A4 at ~150dpi — sharp enough to print, light enough to export instantly.
const WIDTH = 1240;
const HEADING = "Sora, Inter, ui-sans-serif, sans-serif";
const BODY = "Inter, ui-sans-serif, sans-serif";

const prettyDate = (iso) => {
  if (!iso) return "";
  try {
    return format(parseISO(iso), "EEEE, d MMMM yyyy");
  } catch {
    return String(iso);
  }
};

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function paintBackground(ctx, theme, w, h) {
  const spec = theme.canvas || { type: "linear", stops: [[0, "#0b1024"], [1, "#241a4f"]] };
  const fill =
    spec.type === "radial"
      ? ctx.createRadialGradient(w * 0.08, 0, 0, w * 0.08, 0, w * 1.2)
      : ctx.createLinearGradient(0, 0, w * 0.45, h);
  spec.stops.forEach(([offset, color]) => fill.addColorStop(offset, color));
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, w, h);

  const glow = ctx.createRadialGradient(w * 0.88, h * 0.92, 0, w * 0.88, h * 0.92, w * 0.75);
  glow.addColorStop(0, spec.type === "radial" ? "rgba(34,211,238,0.16)" : "rgba(155,139,255,0.16)");
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);
}

function wrapText(ctx, text, maxWidth, maxLines = Infinity) {
  const words = String(text || "").split(/\s+/).filter(Boolean);
  const lines = [];
  let line = "";
  words.forEach((word) => {
    const candidate = line ? `${line} ${word}` : word;
    if (!line || ctx.measureText(candidate).width <= maxWidth) {
      line = candidate;
    } else {
      lines.push(line);
      line = word;
    }
  });
  if (line) lines.push(line);
  if (lines.length <= maxLines) return lines;

  const clipped = lines.slice(0, maxLines);
  let last = clipped[maxLines - 1];
  while (ctx.measureText(`${last}…`).width > maxWidth && last.length > 6) last = last.slice(0, -2);
  clipped[maxLines - 1] = `${last}…`;
  return clipped;
}

/**
 * Draws the event poster onto a canvas with the same layout as the on-screen preview.
 * Used for PNG downloads and as the PDF cover, so exports never depend on DOM capture.
 */
export function renderPosterCanvas(event, styleId = "midnight") {
  const theme = getTheme(styleId);
  const width = WIDTH;
  const height = Math.round((width * 297) / 210);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Your browser could not prepare the poster.");

  const pad = Math.round(width * 0.088);
  const content = width - pad * 2;
  paintBackground(ctx, theme, width, height);

  // ── header: category chip + setting
  const small = Math.round(width * 0.023);
  const chipH = Math.round(small * 2.3);
  ctx.textBaseline = "middle";
  ctx.font = `600 ${small}px ${BODY}`;
  if ("letterSpacing" in ctx) ctx.letterSpacing = `${Math.round(small * 0.14)}px`;
  const chipText = String(event.category || "Event").toUpperCase();
  const chipW = ctx.measureText(chipText).width + small * 1.9;
  ctx.strokeStyle = theme.chip;
  ctx.lineWidth = 2;
  roundRect(ctx, pad, pad, chipW, chipH, chipH / 2);
  ctx.stroke();
  ctx.fillStyle = theme.accent;
  ctx.fillText(chipText, pad + small * 0.95, pad + chipH / 2 + 1);

  const tag = String(event.setting || event.status || "").toUpperCase();
  if (tag) {
    ctx.fillStyle = theme.muted;
    ctx.textAlign = "right";
    ctx.fillText(tag, width - pad, pad + chipH / 2 + 1);
    ctx.textAlign = "left";
  }
  if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";

  // ── title, auto-fitted
  let titleSize = Math.round(width * 0.105);
  let titleLines = [];
  for (;;) {
    ctx.font = `600 ${titleSize}px ${HEADING}`;
    titleLines = wrapText(ctx, event.name || "Untitled event", content, 4);
    if (titleLines.length <= 3 || titleSize <= width * 0.055) break;
    titleSize -= 6;
  }
  let y = Math.round(height * 0.45);
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = theme.ink;
  titleLines.forEach((line) => {
    ctx.fillText(line, pad, y);
    y += titleSize * 1.07;
  });

  // ── accent rule
  y += width * 0.014;
  ctx.fillStyle = theme.accent;
  ctx.fillRect(pad, y, width * 0.075, 3);
  y += width * 0.052;

  const drawLine = (text, size, weight, color, gap = 1.75) => {
    if (!text) return;
    ctx.font = `${weight} ${size}px ${BODY}`;
    ctx.fillStyle = color;
    ctx.fillText(text, pad, y);
    y += size * gap;
  };

  const body = Math.round(width * 0.0295);
  drawLine(prettyDate(event.event_date), Math.round(width * 0.031), 500, theme.ink, 1.6);
  drawLine(eventWindow(event), body, 400, theme.muted, 1.85);
  y += width * 0.014;
  drawLine(event.venue || "Venue to be announced", Math.round(width * 0.031), 500, theme.ink, 1.6);
  drawLine(event.location, body, 400, theme.muted, 1.7);

  if (event.description) {
    y += width * 0.012;
    ctx.font = `400 ${Math.round(body * 0.94)}px ${BODY}`;
    ctx.fillStyle = theme.muted;
    wrapText(ctx, event.description, content, 3).forEach((line) => {
      ctx.fillText(line, pad, y);
      y += body * 1.55;
    });
  }

  // ── footer
  const footerY = height - pad - width * 0.075;
  ctx.strokeStyle = theme.chip;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pad, footerY);
  ctx.lineTo(width - pad, footerY);
  ctx.stroke();

  const label = Math.round(width * 0.0175);
  ctx.font = `600 ${label}px ${BODY}`;
  if ("letterSpacing" in ctx) ctx.letterSpacing = `${Math.round(label * 0.2)}px`;
  ctx.fillStyle = theme.muted;
  ctx.fillText("GUESTS", pad, footerY + width * 0.032);
  if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
  ctx.font = `600 ${Math.round(width * 0.033)}px ${HEADING}`;
  ctx.fillStyle = theme.ink;
  ctx.fillText(String(event.guest_count || "—"), pad, footerY + width * 0.068);

  ctx.font = `600 ${label}px ${BODY}`;
  if ("letterSpacing" in ctx) ctx.letterSpacing = `${Math.round(label * 0.2)}px`;
  ctx.fillStyle = theme.muted;
  ctx.textAlign = "right";
  ctx.fillText("AGENT TRIO", width - pad, footerY + width * 0.05);
  ctx.textAlign = "left";
  if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";

  return canvas;
}

export function posterDataUrl(event, styleId = "midnight") {
  return renderPosterCanvas(event, styleId).toDataURL("image/png");
}