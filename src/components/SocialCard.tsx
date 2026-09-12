interface SocialCardProps {
  eyebrow: string;
  title: string;
  description: string;
  labels?: string[];
}

export function SocialCard({
  eyebrow,
  title,
  description,
  labels = [],
}: SocialCardProps) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        padding: "42px 62px",
        background: "#151618",
        fontFamily: "DM Sans",
        color: "#e4e2da",
        position: "relative",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          borderBottom: "1px solid #303237",
          paddingBottom: 22,
          fontSize: 18,
        }}
      >
        <span style={{ color: "#a3acf9", fontWeight: 700 }}>Karan Jadhav</span>
        <span style={{ fontSize: 13, color: "#a5a5a2", letterSpacing: 2 }}>
          PERSONAL NOTES
        </span>
        <span>jadhav.dev</span>
      </div>
      <div style={{ display: "flex", flex: 1, alignItems: "center", gap: 35 }}>
        <div style={{ display: "flex", flexDirection: "column", width: 780 }}>
          <span
            style={{
              fontSize: 13,
              color: "#a3acf9",
              textTransform: "uppercase",
              letterSpacing: 2,
              marginBottom: 24,
            }}
          >
            {eyebrow}
          </span>
          <span
            style={{
              fontSize: title.length > 60 ? 47 : title.length > 35 ? 55 : 90,
              fontFamily: "Instrument Serif",
              lineHeight: 1.06,
              letterSpacing: -2,
            }}
          >
            {title}
          </span>
          <span
            style={{
              fontSize: 21,
              lineHeight: 1.55,
              color: "#a5a5a2",
              marginTop: 25,
              maxWidth: 750,
            }}
          >
            {description}
          </span>
        </div>
        <svg
          width="220"
          height="250"
          viewBox="0 0 220 250"
          fill="none"
          style={{ position: "absolute", right: 40, bottom: 135 }}
        >
          {Array.from({ length: 19 }, (_, i) => (
            <ellipse
              key={i}
              cx="110"
              cy="125"
              rx={20 + i * 4}
              ry={32 + i * 4}
              stroke="#a3acf9"
              strokeWidth="1"
              transform={`rotate(${i * 4} 110 125)`}
            />
          ))}
        </svg>
      </div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          borderTop: "1px solid #303237",
          paddingTop: 20,
          fontSize: 12,
          color: "#a5a5a2",
        }}
      >
        <span>{labels.slice(0, 3).join(" / ")}</span>
        <span>Karan Jadhav · Navi Mumbai, India</span>
      </div>
    </div>
  );
}
