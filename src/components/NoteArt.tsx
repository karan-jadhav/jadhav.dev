export function NoteArt({ kind }: { kind: string }) {
  const vector = kind.includes("vector");
  const json = kind.includes("json");
  return (
    <div
      className={`note-art note-art--${vector ? "vectors" : json ? "json" : "rows"}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 320 180" fill="none">
        {vector ? (
          <g>
            {Array.from({ length: 100 }, (_, i) => {
              const x = 60 + (i % 10) * 17 + Math.sin(i * 2.4) * 7;
              const y = 30 + Math.floor(i / 10) * 12 + Math.cos(i * 3.1) * 6;
              return (
                <circle
                  key={i}
                  cx={x}
                  cy={y}
                  r={i % 7 === 0 ? 3 : 1.6}
                  fill="currentColor"
                  opacity={0.3 + (i % 4) * 0.2}
                />
              );
            })}
            <circle
              cx="150"
              cy="90"
              r="55"
              stroke="currentColor"
              strokeDasharray="3 5"
            />
            <path
              d="M150 25v130M85 90h130"
              stroke="currentColor"
              opacity=".3"
            />
            <text
              x="259"
              y="150"
              fill="currentColor"
              fontSize="10"
              fontFamily="monospace"
            >
              100M
            </text>
          </g>
        ) : json ? (
          <g stroke="currentColor">
            <path
              d="M100 35c-15 0-15 10-15 20v20c0 12-12 15-20 15 8 0 20 3 20 15v20c0 10 0 20 15 20M220 35c15 0 15 10 15 20v20c0 12 12 15 20 15-8 0-20 3-20 15v20c0 10 0 20-15 20"
              strokeWidth="1.5"
            />
            {Array.from({ length: 7 }, (_, i) => (
              <path
                key={i}
                d={`M120 ${48 + i * 14}h${i % 2 ? 60 : 80}`}
                strokeWidth="3"
                opacity={0.3 + i * 0.08}
              />
            ))}
          </g>
        ) : (
          <g>
            {Array.from({ length: 7 }, (_, i) => (
              <g key={i}>
                <rect
                  x="62"
                  y={32 + i * 17}
                  width={130 + (i % 3) * 18}
                  height="9"
                  fill="currentColor"
                  opacity={0.16 + i * 0.09}
                />
                <path
                  d={`M${203 + (i % 3) * 18} ${36 + i * 17}h25`}
                  stroke="currentColor"
                />
              </g>
            ))}
            <path d="M257 34v112m-5-6 5 6 5-6" stroke="currentColor" />
          </g>
        )}
      </svg>
    </div>
  );
}
