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
        background: "#11101a",
        fontFamily: "DM Sans",
        color: "#fff2df",
        position: "relative",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          borderBottom: "1px solid #3c3349",
          paddingBottom: 22,
          fontSize: 18,
        }}
      >
        <span style={{ color: "#ffcd92", fontWeight: 700 }}>Karan Jadhav</span>
        <span style={{ fontSize: 13, color: "#c3b8cc", letterSpacing: 2 }}>
          PERSONAL NOTES
        </span>
        <span>jadhav.dev</span>
      </div>
      <div style={{ display: "flex", flex: 1, alignItems: "center", gap: 35 }}>
        <div style={{ display: "flex", flexDirection: "column", width: 780 }}>
          <span
            style={{
              fontSize: 13,
              color: "#ffcd92",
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
              color: "#c3b8cc",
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
          <g
            transform="translate(110 125)"
            stroke="#ffcd92"
            strokeWidth="5"
            strokeLinecap="round"
          >
            {Array.from({ length: 8 }, (_, i) => (
              <path key={i} d="M0 -88V88" transform={`rotate(${i * 22.5})`} />
            ))}
          </g>
        </svg>
      </div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          borderTop: "1px solid #3c3349",
          paddingTop: 20,
          fontSize: 12,
          color: "#c3b8cc",
        }}
      >
        <span>{labels.slice(0, 3).join(" / ")}</span>
        <span>Karan Jadhav · Navi Mumbai, India</span>
      </div>
    </div>
  );
}
