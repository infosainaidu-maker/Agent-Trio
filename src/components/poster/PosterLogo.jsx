import { POSTER_THEME as T } from "@/lib/featurePosterData";

/**
 * The Agent Trio logo lockup, drawn with plain elements so it renders
 * identically on screen and inside the poster capture (no external asset).
 */
export function PosterLogo({ size = 36, showWordmark = true }) {
  const dot = size * 0.16;
  return (
    <div className="flex items-center" style={{ gap: size * 0.28 }}>
      <div
        className="relative shrink-0"
        style={{
          width: size,
          height: size,
          borderRadius: size * 0.32,
          border: `1px solid ${T.panelBorder}`,
          background: T.logoTint,
          boxShadow: "0 6px 14px -10px rgba(26,20,51,0.45)",
        }}
      >
        <span
          style={{
            position: "absolute",
            left: "50%",
            top: size * 0.24,
            width: dot,
            height: dot,
            marginLeft: -dot / 2,
            borderRadius: "9999px",
            background: T.accent,
          }}
        />
        <span
          style={{
            position: "absolute",
            left: size * 0.25,
            bottom: size * 0.22,
            width: dot,
            height: dot,
            borderRadius: "9999px",
            background: T.accent2,
          }}
        />
        <span
          style={{
            position: "absolute",
            right: size * 0.25,
            bottom: size * 0.22,
            width: dot,
            height: dot,
            borderRadius: "9999px",
            background: T.accent3,
          }}
        />
      </div>

      {showWordmark && (
        <div>
          <p
            className="font-heading font-semibold leading-none"
            style={{ fontSize: size * 0.44, letterSpacing: "-0.01em", color: T.ink }}
          >
            Agent Trio
          </p>
          <p
            className="font-semibold uppercase"
            style={{
              marginTop: size * 0.16,
              fontSize: size * 0.19,
              letterSpacing: "0.34em",
              color: T.accent2,
            }}
          >
            AI event planning
          </p>
        </div>
      )}
    </div>
  );
}