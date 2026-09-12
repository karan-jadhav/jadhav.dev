"use client";

import { useMemo, useRef, useState } from "react";
import { Download, RotateCw } from "lucide-react";
import { drawingPaths, type DrawingMode } from "@/lib/drawings";

const modes: DrawingMode[] = ["contours", "currents", "orbits"];

export function GenerativeDrawing() {
  const [mode, setMode] = useState<DrawingMode>("contours");
  const [seed, setSeed] = useState(1);
  const svgRef = useRef<SVGSVGElement>(null);
  const artRef = useRef<HTMLDivElement>(null);
  const paths = useMemo(() => drawingPaths(mode, seed), [mode, seed]);

  function saveDrawing() {
    if (!svgRef.current) return;
    const copy = svgRef.current.cloneNode(true) as SVGSVGElement;
    copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    copy.setAttribute("width", "1240");
    copy.setAttribute("height", "1040");
    copy.setAttribute("style", "background:#151618");
    const blob = new Blob([new XMLSerializer().serializeToString(copy)], {
      type: "image/svg+xml",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `karan-${mode}-${String(seed).padStart(3, "0")}.svg`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <figure className="drawing">
      <div className="drawing-top">
        <span>A little distraction</span>
        <span aria-live="polite">Nº {String(seed).padStart(3, "0")}</span>
      </div>
      <div
        className="drawing-art"
        ref={artRef}
        onPointerMove={(event) => {
          if (event.pointerType !== "mouse" || !artRef.current) return;
          const rect = event.currentTarget.getBoundingClientRect();
          artRef.current.style.setProperty(
            "--art-x",
            `${(event.clientX - rect.left - rect.width / 2) * 0.025}px`,
          );
          artRef.current.style.setProperty(
            "--art-y",
            `${(event.clientY - rect.top - rect.height / 2) * 0.025}px`,
          );
        }}
        onPointerLeave={() => {
          artRef.current?.style.setProperty("--art-x", "0px");
          artRef.current?.style.setProperty("--art-y", "0px");
        }}
      >
        <svg
          ref={svgRef}
          viewBox="0 0 620 520"
          fill="none"
          role="img"
          aria-label={`An original generative ${mode} drawing in soft blue, study ${seed}`}
        >
          <g stroke="#707584" strokeWidth="0.7" opacity="0.6">
            <path d="M32 50h12m-6-6v12M576 50h12m-6-6v12M32 468h12m-6-6v12M576 468h12m-6-6v12" />
          </g>
          <g className="drawing-lines" stroke="#a3acf9" strokeWidth="1.05">
            {paths.map((d, i) => (
              <path key={i} d={d} opacity={0.56 + (i / paths.length) * 0.44} />
            ))}
          </g>
          <circle cx="310" cy="254" r="4" fill="#d5a17f" />
        </svg>
      </div>
      <figcaption className="drawing-controls">
        <div className="drawing-modes" role="group" aria-label="Drawing style">
          {modes.map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={mode === item}
              onClick={() => setMode(item)}
            >
              {item}
            </button>
          ))}
        </div>
        <div className="drawing-actions">
          <button
            type="button"
            onClick={() => setSeed((s) => s + 1)}
            aria-label="Generate another drawing"
            title="Draw another"
          >
            <RotateCw size={15} />
          </button>
          <button
            type="button"
            onClick={saveDrawing}
            aria-label="Download this drawing as SVG"
            title="Keep this drawing"
          >
            <Download size={15} />
          </button>
        </div>
      </figcaption>
      <p className="drawing-hint">A doodle you can take with you.</p>
    </figure>
  );
}
