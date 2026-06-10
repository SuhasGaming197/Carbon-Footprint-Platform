import { forwardRef } from "react";

/**
 * Pure visual card — exactly 1080×1080 (Instagram-square / Twitter-friendly).
 * Designed to be captured to PNG via html-to-image. Rendered off-screen by
 * the ShareDialog; absolute pixel sizes so the export is crisp at 2x DPR.
 */
const ShareableFootprintCard = forwardRef(function ShareableFootprintCard(
  { data },
  ref
) {
  const {
    total = 0,
    baseline = 0,
    delta = 0,
    streak = 0,
    points = 0,
    date = "",
    location = "",
    name = "",
  } = data || {};

  const belowBaseline = delta <= 0;
  const deltaTxt = belowBaseline
    ? `${Math.abs(delta).toFixed(1)} kg below baseline`
    : `${delta.toFixed(1)} kg above baseline`;
  const deltaColor = belowBaseline ? "#B7E08A" : "#F2C94C";

  const prettyDate = (() => {
    if (!date) return "";
    const d = new Date(date);
    if (Number.isNaN(d.getTime())) return date;
    return d.toLocaleDateString(undefined, {
      weekday: "long",
      month: "long",
      day: "numeric",
    });
  })();

  return (
    <div
      ref={ref}
      style={{
        width: 1080,
        height: 1080,
        position: "relative",
        background:
          "linear-gradient(160deg, #2E5F1F 0%, #1F4A14 55%, #163A0E 100%)",
        color: "#F4F7F0",
        fontFamily: "'Outfit', sans-serif",
        overflow: "hidden",
      }}
    >
      {/* Decorative dots layer */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage:
            "radial-gradient(rgba(183,224,138,0.08) 1.5px, transparent 1.5px)",
          backgroundSize: "18px 18px",
          opacity: 0.7,
        }}
      />
      {/* Sun/circle accent top-right */}
      <div
        style={{
          position: "absolute",
          top: -200,
          right: -200,
          width: 520,
          height: 520,
          borderRadius: "50%",
          background:
            "radial-gradient(circle at 30% 30%, rgba(183,224,138,0.35) 0%, rgba(183,224,138,0) 60%)",
        }}
      />

      {/* Header */}
      <div
        style={{
          position: "absolute",
          top: 72,
          left: 80,
          right: 80,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div
          style={{
            fontFamily: "'Playfair Display', serif",
            fontSize: 52,
            fontWeight: 600,
            letterSpacing: "-0.02em",
          }}
        >
          Verdant<span style={{ color: "#D97A4F" }}>.</span>
        </div>
        <div
          style={{
            fontSize: 18,
            letterSpacing: "0.22em",
            textTransform: "uppercase",
            color: "#B7E08A",
          }}
        >
          Daily Footprint
        </div>
      </div>

      {/* Center metric */}
      <div
        style={{
          position: "absolute",
          top: 280,
          left: 80,
          right: 80,
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
        }}
      >
        <div
          style={{
            fontSize: 20,
            letterSpacing: "0.22em",
            textTransform: "uppercase",
            color: "#B7E08A",
            marginBottom: 28,
          }}
        >
          {prettyDate}
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            gap: 24,
            lineHeight: 0.85,
          }}
        >
          <span
            style={{
              fontFamily: "'Playfair Display', serif",
              fontSize: 360,
              fontWeight: 500,
              letterSpacing: "-0.05em",
              color: "#F4F7F0",
            }}
          >
            {Number(total).toFixed(1)}
          </span>
          <span
            style={{
              fontFamily: "'Playfair Display', serif",
              fontStyle: "italic",
              fontSize: 64,
              color: "#B7E08A",
              paddingBottom: 40,
            }}
          >
            kg CO₂e
          </span>
        </div>
        <div
          style={{
            marginTop: 32,
            fontSize: 32,
            color: deltaColor,
            letterSpacing: "0.01em",
          }}
        >
          {deltaTxt} ({Number(baseline).toFixed(1)} kg)
        </div>
      </div>

      {/* Footer row */}
      <div
        style={{
          position: "absolute",
          bottom: 80,
          left: 80,
          right: 80,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-end",
        }}
      >
        <div style={{ display: "flex", gap: 64 }}>
          <div>
            <div
              style={{
                fontSize: 16,
                letterSpacing: "0.22em",
                textTransform: "uppercase",
                color: "#8E9E80",
                marginBottom: 12,
              }}
            >
              Streak
            </div>
            <div
              style={{
                fontFamily: "'Playfair Display', serif",
                fontSize: 72,
                lineHeight: 1,
              }}
            >
              {streak}
              <span
                style={{ fontSize: 22, color: "#B7E08A", marginLeft: 8 }}
              >
                day{streak === 1 ? "" : "s"}
              </span>
            </div>
          </div>
          <div>
            <div
              style={{
                fontSize: 16,
                letterSpacing: "0.22em",
                textTransform: "uppercase",
                color: "#8E9E80",
                marginBottom: 12,
              }}
            >
              Green points
            </div>
            <div
              style={{
                fontFamily: "'Playfair Display', serif",
                fontSize: 72,
                lineHeight: 1,
              }}
            >
              {Number(points).toLocaleString()}
            </div>
          </div>
        </div>

        <div style={{ textAlign: "right" }}>
          {name && (
            <div
              style={{
                fontSize: 22,
                color: "#F4F7F0",
                marginBottom: 6,
              }}
            >
              {name}
            </div>
          )}
          {location && (
            <div style={{ fontSize: 18, color: "#8E9E80" }}>{location}</div>
          )}
          <div
            style={{
              marginTop: 20,
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: 14,
              color: "#5C6B53",
              letterSpacing: "0.08em",
            }}
          >
            tracked with verdant
          </div>
        </div>
      </div>
    </div>
  );
});

export default ShareableFootprintCard;
