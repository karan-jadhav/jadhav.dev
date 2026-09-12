"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Link as LinkIcon } from "lucide-react";

export function ReadingTools() {
  const progressRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const update = () => {
      const article = document.querySelector(".article-body");
      if (!article || !progressRef.current) return;
      const rect = article.getBoundingClientRect();
      const range = Math.max(1, rect.height - window.innerHeight + 100);
      progressRef.current.style.transform = `scaleX(${Math.max(0, Math.min(1, (100 - rect.top) / range))})`;
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setFailed(false);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      timeoutRef.current = setTimeout(() => setCopied(false), 2500);
    } catch {
      setFailed(true);
    }
  }
  return (
    <>
      <div
        className="reading-progress"
        ref={progressRef}
        style={{ transform: "scaleX(0)" }}
        aria-hidden="true"
      />
      <div className="reading-tools">
        <button type="button" onClick={copyLink}>
          {copied ? <Check size={13} /> : <LinkIcon size={13} />}
          <span aria-live="polite">
            {failed
              ? "Copy the URL from your address bar"
              : copied
                ? "Link copied"
                : "Copy article link"}
          </span>
        </button>
      </div>
    </>
  );
}
