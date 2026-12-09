import { forwardRef } from "react";
import { PosterLogo } from "@/components/poster/PosterLogo";
import {
  FEATURE_COLUMNS,
  FEATURE_COUNT,
  POSTER_AGENTS,
  POSTER_HEADLINE,
  POSTER_INTRO,
  POSTER_MESSAGE,
  POSTER_THEME as T,
} from "@/lib/featurePosterData";

const GROUP_OFFSETS = [0, FEATURE_COLUMNS[0].length];

export const FeaturePoster = forwardRef(function FeaturePoster(_props, ref) {
  return (
    <div
      ref={ref}
      className="relative flex w-[600px] shrink-0 flex-col overflow-hidden"
      style={{ background: T.background, color: T.ink, minHeight: 820 }}
    >
      <div style={{ height: 4, background: T.bar, flexShrink: 0 }} />

      <div
        className="pointer-events-none absolute"
        style={{ top: -160, right: -120, width: 400, height: 400, borderRadius: "9999px", background: T.glowA }}
      />
      <div
        className="pointer-events-none absolute"
        style={{ bottom: -180, left: -130, width: 380, height: 380, borderRadius: "9999px", background: T.glowB }}
      />
      <div
        className="pointer-events-none absolute"
        style={{ top: 240, left: -110, width: 240, height: 240, borderRadius: "9999px", background: T.glowC }}
      />
      <div
        className="pointer-events-none absolute"
        style={{
          top: -150,
          right: -110,
          width: 300,
          height: 300,
          borderRadius: "9999px",
          border: `1px solid ${T.ring}`,
        }}
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: `linear-gradient(to right, ${T.gridLine} 1px, transparent 1px), linear-gradient(to bottom, ${T.gridLine} 1px, transparent 1px)`,
          backgroundSize: "48px 48px",
          opacity: 0.6,
        }}
      />

      <div className="relative flex flex-1 flex-col" style={{ padding: "28px 34px 24px" }}>
        <header>
          <div className="flex items-start justify-between" style={{ gap: 20 }}>
            <PosterLogo size={36} />
            <div
              className="text-right"
              style={{
                border: `1px solid ${T.panelBorder}`,
                background: T.panel,
                borderRadius: 10,
                padding: "6px 10px",
              }}
            >
              <p className="num font-heading font-semibold leading-none" style={{ fontSize: 17, color: T.ink }}>
                {FEATURE_COUNT}
              </p>
              <p
                className="font-semibold uppercase"
                style={{ marginTop: 4, fontSize: 6, letterSpacing: "0.26em", color: T.dim }}
              >
                capabilities
              </p>
            </div>
          </div>

          <h1
            className="font-heading font-semibold"
            style={{ marginTop: 24, fontSize: 32, lineHeight: 1.05, letterSpacing: "-0.025em" }}
          >
            <span style={{ color: T.ink }}>{POSTER_HEADLINE[0]}</span>
            <br />
            <span style={{ color: T.accent }}>{POSTER_HEADLINE[1]}</span>
          </h1>

          <p style={{ marginTop: 12, maxWidth: 430, fontSize: 8.8, lineHeight: 1.65, color: T.muted }}>
            {POSTER_INTRO}
          </p>

          <div className="grid grid-cols-3" style={{ marginTop: 18, gap: 8 }}>
            {POSTER_AGENTS.map((agent) => (
              <div
                key={agent.name}
                style={{
                  border: `1px solid ${T.panelBorder}`,
                  background: T.panel,
                  borderRadius: 10,
                  padding: "8px 10px",
                  boxShadow: T.shadow,
                }}
              >
                <div className="flex items-center" style={{ gap: 6 }}>
                  <span
                    style={{ width: 5, height: 5, borderRadius: "9999px", background: agent.color, flexShrink: 0 }}
                  />
                  <p className="font-semibold" style={{ fontSize: 8, color: T.ink }}>
                    {agent.name}
                  </p>
                </div>
                <p style={{ marginTop: 4, fontSize: 6.6, color: T.muted }}>{agent.role}</p>
              </div>
            ))}
          </div>

          <div
            style={{
              marginTop: 16,
              border: `1px solid ${T.panelBorder}`,
              borderLeft: `3px solid ${T.accent}`,
              background: T.panel,
              borderRadius: 12,
              padding: "12px 14px",
              boxShadow: T.shadow,
            }}
          >
            <p
              className="font-semibold uppercase"
              style={{ fontSize: 6.2, letterSpacing: "0.28em", color: T.accent2 }}
            >
              {POSTER_MESSAGE.eyebrow}
            </p>
            <p
              className="font-heading font-semibold"
              style={{ marginTop: 5, fontSize: 11.5, letterSpacing: "-0.01em", color: T.ink }}
            >
              {POSTER_MESSAGE.title}
            </p>
            <p style={{ marginTop: 5, fontSize: 7.4, lineHeight: 1.62, color: T.muted }}>{POSTER_MESSAGE.body}</p>
          </div>
        </header>

        <div className="grid grid-cols-2" style={{ marginTop: 22, columnGap: 26, rowGap: 15 }}>
          {FEATURE_COLUMNS.map((column, columnIndex) => (
            <div key={columnIndex} className="flex flex-col" style={{ gap: 14 }}>
              {column.map((group, groupIndex) => (
                <section key={group.title}>
                  <div className="flex items-center" style={{ gap: 7 }}>
                    <span
                      className="num font-semibold"
                      style={{ fontSize: 6.4, letterSpacing: "0.08em", color: T.accent2 }}
                    >
                      {String(GROUP_OFFSETS[columnIndex] + groupIndex + 1).padStart(2, "0")}
                    </span>
                    <p
                      className="font-semibold uppercase"
                      style={{ fontSize: 7.4, letterSpacing: "0.24em", color: T.ink }}
                    >
                      {group.title}
                    </p>
                    <span style={{ flex: 1, height: 1, background: T.rule }} />
                  </div>

                  <ul style={{ marginTop: 8, display: "flex", flexDirection: "column", gap: 6 }}>
                    {group.features.map((feature) => (
                      <li key={feature.name}>
                        <p className="font-semibold" style={{ fontSize: 8.5, lineHeight: 1.3, color: T.ink }}>
                          {feature.name}
                        </p>
                        <p style={{ marginTop: 2, fontSize: 6.9, lineHeight: 1.45, color: T.muted }}>
                          {feature.desc}
                        </p>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          ))}
        </div>

        <footer className="flex items-end justify-between" style={{ marginTop: "auto", paddingTop: 20, gap: 16 }}>
          <div style={{ flex: 1, height: 1, background: T.rule, marginBottom: 9 }} />
          <p
            className="font-semibold uppercase"
            style={{ fontSize: 6.4, letterSpacing: "0.3em", color: T.dim, whiteSpace: "nowrap" }}
          >
            Plan · Prepare · Review
          </p>
          <div style={{ flex: 1, height: 1, background: T.rule, marginBottom: 9 }} />
        </footer>
      </div>
    </div>
  );
});