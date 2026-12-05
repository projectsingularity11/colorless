import { useEffect, useRef, useState } from "react";
import type { Line } from "../game/dialogue";
import type { Settings } from "../game/state";
export default function Dialogue({
  line,
  settings,
  onAdvance,
  onChoice,
  confirmRef,
  paused,
}: {
  line: Line;
  settings: Settings;
  onAdvance: () => void;
  onChoice: (next: string) => void;
  confirmRef: React.RefObject<(() => void) | null>;
  paused: boolean;
}) {
  const [count, setCount] = useState(0);
  const [selected, setSelected] = useState(0);
  const root = useRef<HTMLElement>(null);
  const full = settings.textSpeed === "instant" || count >= line.text.length;
  useEffect(() => {
    setCount(0);
    setSelected(0);
    root.current?.focus();
  }, [line]);
  useEffect(() => {
    if (full) return;
    const timer = window.setInterval(
      () => setCount((n) => n + 2),
      settings.textSpeed === "quick" ? 15 : 35,
    );
    return () => clearInterval(timer);
  }, [line, full, settings.textSpeed]);
  const advance = useRef(onAdvance);
  advance.current = onAdvance;
  useEffect(() => {
    if (paused || !settings.autoDialogue || !full || line.choices || !line.next) return;
    const words = line.text.trim().split(/\s+/).length;
    const timer = window.setTimeout(() => advance.current(), Math.max(2000, words * 285));
    return () => window.clearTimeout(timer);
  }, [line, paused, full, settings.autoDialogue]);
  const confirm = () => {
    if (!full) {
      setCount(line.text.length);
      return;
    }
    if (line.choices) onChoice(line.choices[selected].next);
    else onAdvance();
  };
  confirmRef.current = confirm;
  return (
    <section
      ref={root}
      tabIndex={-1}
      className={`dialogue ${line.thought ? "thought" : ""} ${line.tone === "urgent" ? "urgent-line" : ""}`}
      aria-label={
        line.thought ? "Sonya’s private thought" : `${line.speaker} is speaking`
      }
      onKeyDown={(e) => {
        if (!line.choices || !full) return;
        if (["ArrowDown", "s", "ArrowUp", "w"].includes(e.key)) {
          e.preventDefault();
          const delta = e.key === "ArrowDown" || e.key === "s" ? 1 : -1;
          const next =
            (selected + delta + line.choices.length) % line.choices.length;
          setSelected(next);
          root.current
            ?.querySelectorAll<HTMLButtonElement>(".choices button")
            [next]?.focus();
        }
      }}
    >
      <div className="dialogue-speaker">
        {line.thought ? "Sonya · to herself" : line.speaker}
        <span className="speaker-rule" />
      </div>
      <p className="spoken" aria-live="polite">
        <span className="sr-only">{line.text}</span>
        <span aria-hidden="true">
          {full ? line.text : line.text.slice(0, count)}
          {!full && <span className="text-caret" />}
        </span>
      </p>
      {line.choices && full ? (
        <>
          <div className="choices">
            {line.choices.map((choice, i) => (
              <button
                key={choice.next}
                className={selected === i ? "selected" : ""}
                onFocus={() => setSelected(i)}
                onClick={() => onChoice(choice.next)}
              >
                <span className="choice-mark">
                  {selected === i ? "—" : "·"}
                </span>
                {choice.text}
              </button>
            ))}
          </div>
          {line.privateText && (
            <aside className="unsaid">
              <em>“{line.privateText}”</em>
            </aside>
          )}
        </>
      ) : (
        <button className="dialogue-next" onClick={confirm}>
          {full ? "Continue" : "Show the words"}
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            aria-hidden="true"
          >
            <path d="M5 12h14m-6-6 6 6-6 6" />
          </svg>
        </button>
      )}
    </section>
  );
}
