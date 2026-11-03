import { useEffect, useRef, useState } from "react";
import GameCanvas from "./components/GameCanvas";
import Overlay from "./components/Overlay";
import Dialogue from "./components/Dialogue";
import {
  initialStory,
  loadStory,
  saveStory,
  loadSettings,
  saveSettings,
  progress,
  sentences,
  type Story,
  type StoryEvent,
  type Approach,
  type Route,
} from "./game/state";
import { sceneInfo, objective, type Interactable } from "./game/scenes";
import {
  inspect,
  parent,
  mina,
  tory,
  gardenComplete,
  written,
  finalConversation,
  bench,
  endingLines,
  type Conversation,
} from "./game/dialogue";
import { audio } from "./game/audio";
type Modal = "settings" | "credits" | "pause" | "journal" | "restart" | null;
interface ActiveDialogue {
  conversation: Conversation;
  node: string;
  done: () => void;
}
function Arrow({ left = false }: { left?: boolean }) {
  return (
    <svg
      className="arrow-icon"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      aria-hidden="true"
      style={left ? { transform: "rotate(180deg)" } : undefined}
    >
      <path d="M5 12h14m-6-6 6 6-6 6" />
    </svg>
  );
}
function BrandFlower() {
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M16 11C7-1 1 13 11 16C-1 23 13 31 16 21C23 33 32 19 21 16C33 8 19 0 16 11Z"
        stroke="currentColor"
        strokeWidth="1.1"
      />
      <circle cx="16" cy="16" r="4" stroke="currentColor" />
    </svg>
  );
}
function SoundIcon({ muted }: { muted: boolean }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      aria-hidden="true"
    >
      <path d="M4 9h4l5-4v14l-5-4H4Z" />
      {muted ? (
        <path d="m17 9 5 6m0-6-5 6" />
      ) : (
        <>
          <path d="M16 8q4 4 0 8m3-11q7 7 0 14" />
        </>
      )}
    </svg>
  );
}
function JournalIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      aria-hidden="true"
    >
      <path d="M12 5q-4-3-9-1v15q5-2 9 1 4-3 9-1V4q-5-2-9 1Zm0 0v15" />
    </svg>
  );
}
export default function App() {
  const [saved, setSaved] = useState(loadStory);
  const [story, setStory] = useState<Story>(
    () => loadStory() || { ...initialStory },
  );
  const [settings, setSettings] = useState(loadSettings);
  const [mode, setMode] = useState<"title" | "play" | "ending" | "credits">(
    "title",
  );
  const [modal, setModal] = useState<Modal>(null);
  const [dialog, setDialog] = useState<ActiveDialogue | null>(null);
  const [near, setNear] = useState<Interactable | null>(null);
  const [journalStep, setJournalStep] = useState<Approach | null>(null);
  const [ending, setEnding] = useState(0);
  const [seated, setSeated] = useState(false);
  const [storageOk, setStorageOk] = useState(true);
  const [sceneFade, setSceneFade] = useState(false);
  const keys = useRef(new Set<string>()),
    move = useRef(0),
    interactRef = useRef<Interactable | null>(null),
    confirmRef = useRef<(() => void) | null>(null),
    dialogRef = useRef(dialog),
    modeRef = useRef(mode),
    modalRef = useRef(modal);
  dialogRef.current = dialog;
  modeRef.current = mode;
  modalRef.current = modal;
  const latest = useRef({ story, settings });
  latest.current = { story, settings };
  const act = (e: StoryEvent) => setStory((s) => progress(s, e));
  const talk = (conversation: Conversation, done = () => {}) => {
    keys.current.clear();
    move.current = 0;
    audio.note();
    setDialog({ conversation, node: conversation.start, done });
  };
  const go = (scene: Story["scene"]) => {
    setSceneFade(true);
    act({ type: "scene", scene });
    setNear(null);
  };
  useEffect(() => {
    if (!sceneFade) return;
    const t = setTimeout(() => setSceneFade(false), 650);
    return () => clearTimeout(t);
  }, [sceneFade]);
  useEffect(() => {
    saveSettings(settings);
    void audio.setEnabled(settings.audio);
  }, [settings]);
  useEffect(() => {
    audio.connection(!!story.connected);
    if (mode === "title") return;
    const ok = saveStory(story);
    setStorageOk(ok);
    if (ok) setSaved({ ...story });
  }, [story, mode]);
  useEffect(() => {
    if (modal || dialog || mode !== "play") {
      keys.current.clear();
      move.current = 0;
    }
  }, [modal, dialog, mode]);
  const advance = () => {
    const d = dialogRef.current;
    if (!d) return;
    const line = d.conversation.lines[d.node];
    if (line.next) setDialog({ ...d, node: line.next });
    else {
      setDialog(null);
      d.done();
    }
  };
  const choose = (node: string) => {
    const d = dialogRef.current;
    if (d) setDialog({ ...d, node });
    audio.note();
  };
  const newGame = () => {
    setStory({ ...initialStory });
    setSeated(false);
    setEnding(0);
    setDialog(null);
    setModal(null);
    setMode("play");
    setSceneFade(true);
    void audio.setEnabled(settings.audio);
  };
  const continueGame = () => {
    if (!saved) return;
    setStory({ ...saved });
    setSeated(false);
    setEnding(0);
    setMode(saved.ended ? "credits" : "play");
    void audio.setEnabled(settings.audio);
  };
  const openJournal = () => {
    setJournalStep(null);
    setModal("journal");
  };
  const interact = () => {
    if (modalRef.current || dialogRef.current || modeRef.current !== "play")
      return;
    const target = interactRef.current;
    if (!target) return;
    const s = latest.current.story;
    audio.note(true);
    switch (target.id) {
      case "bag":
        talk(inspect("bag"), () => act({ type: "bag" }));
        break;
      case "door":
        s.bag ? talk(parent, () => go("hallway")) : talk(inspect("locked"));
        break;
      case "mina":
        talk(mina, () => act({ type: "mina" }));
        break;
      case "outside":
        s.mina ? go("garden") : talk(inspect("outsideLocked"));
        break;
      case "board":
        talk(inspect("board"), () => act({ type: "board" }));
        break;
      case "tory":
        talk(tory, () => act({ type: "tory" }));
        break;
      case "pieces":
        act({ type: "pick" });
        break;
      case "display":
        if (s.carrying) act({ type: "place" });
        if (s.pieces === 3 || (s.pieces === 2 && s.carrying))
          talk(gardenComplete, () => act({ type: "gardenDone" }));
        break;
      case "home":
        go("evening");
        break;
      case "journal":
        openJournal();
        break;
      case "pack":
        if (!s.approach) talk(inspect("packLocked"));
        else if (!s.journalPacked)
          talk(inspect("pack"), () => act({ type: "pack" }));
        else go("tomorrow");
        break;
      case "route-mina":
      case "route-tory":
      case "route-iris": {
        const route: Route =
          target.id === "route-mina"
            ? "Mina"
            : target.id === "route-tory"
              ? "Tory"
              : "Ms. Iris";
        talk(finalConversation(route, s.approach!), () =>
          act({ type: "connect", route }),
        );
        break;
      }
      case "bench":
        setSeated(true);
        talk(bench, () => {
          act({ type: "end" });
          setEnding(0);
          setMode("ending");
        });
        break;
      default:
        talk(inspect(target.id));
    }
  };
  const inputActions = useRef({ interact, openJournal });
  inputActions.current = { interact, openJournal };
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (
        [
          "arrowleft",
          "arrowright",
          "arrowup",
          "arrowdown",
          " ",
          "enter",
        ].includes(key) &&
        !(e.target instanceof HTMLSelectElement)
      )
        e.preventDefault();
      if (e.repeat) return;
      if (key === "m") {
        setSettings((s) => ({ ...s, audio: !s.audio }));
        return;
      }
      if (key === "escape") {
        if (modalRef.current) setModal(null);
        else if (modeRef.current === "play") setModal("pause");
        return;
      }
      if (modalRef.current) {
        if (
          (key === " " || key === "enter") &&
          e.target instanceof HTMLButtonElement
        )
          e.target.click();
        return;
      }
      if (modeRef.current === "ending") {
        if ([" ", "enter", "e"].includes(key))
          setEnding((n) => {
            if (n >= endingLines.length - 1) {
              setMode("credits");
              return n;
            }
            return n + 1;
          });
        return;
      }
      if (modeRef.current !== "play") {
        if (
          (key === " " || key === "enter") &&
          e.target instanceof HTMLButtonElement
        )
          e.target.click();
        return;
      }
      if (dialogRef.current) {
        if ([" ", "enter", "e"].includes(key)) {
          const target = e.target;
          if (target instanceof HTMLButtonElement && target.closest(".choices"))
            target.click();
          else confirmRef.current?.();
        }
        return;
      }
      if (key === "j") {
        inputActions.current.openJournal();
        return;
      }
      if (key === "e") {
        inputActions.current.interact();
        return;
      }
      keys.current.add(key);
    };
    const up = (e: KeyboardEvent) => keys.current.delete(e.key.toLowerCase());
    const clear = () => {
      keys.current.clear();
      move.current = 0;
    };
    const visibility = () => {
      clear();
      if (document.hidden) {
        void audio.setEnabled(false);
        if (
          modeRef.current === "play" &&
          !modalRef.current &&
          !dialogRef.current
        )
          setModal("pause");
      } else void audio.setEnabled(latest.current.settings.audio);
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);
  const line = dialog?.conversation.lines[dialog.node];
  const returnTitle = () => {
    setModal(null);
    setDialog(null);
    setMode("title");
    setSeated(false);
  };
  const finishWriting = (approach: Approach) => {
    act({ type: "write", approach });
    setModal(null);
    talk(written);
  };
  return (
    <main
      className={`${settings.reducedMotion ? "reduce-motion" : ""} ${settings.largeText ? "large-text" : ""}`}
    >
      <header className="outer-header">
        <a
          href="#"
          onClick={(e) => {
            e.preventDefault();
            if (mode === "title") return;
            if (mode === "play") setModal("pause");
            else returnTitle();
          }}
          aria-label="COLORLESS home"
        >
          <BrandFlower />
          <span>A LYNN GAMESON STORY</span>
        </a>
        <span className="edition">An intimate little adventure</span>
      </header>
      <div
        className={`stage ${mode === "title" ? "title-stage" : ""} ${sceneFade ? "scene-fade" : ""}`}
      >
        <GameCanvas
          story={story}
          settings={settings}
          title={mode === "title"}
          blocked={!!dialog || !!modal || mode !== "play"}
          seated={seated}
          move={move}
          keys={keys}
          onNear={setNear}
          interactRef={interactRef}
        />
        {mode === "title" && (
          <section className="title-copy">
            <div className="title-flower">
              <BrandFlower />
            </div>
            <h1>COLORLESS</h1>
            <p className="tagline">
              A small story about
              <br />
              the things we don’t say.
            </p>
            <div className="title-actions">
              <button
                className="primary-button"
                onClick={() => (saved ? setModal("restart") : newGame())}
              >
                Begin the story <Arrow />
              </button>
              {saved && (
                <button className="continue-button" onClick={continueGame}>
                  Continue your story <Arrow />
                </button>
              )}
            </div>
            <nav className="title-nav" aria-label="Title menu">
              <button onClick={() => setModal("settings")}>Settings</button>
              <span aria-hidden="true">/</span>
              <button onClick={() => setModal("credits")}>Credits</button>
            </nav>
            <details className="content-note">
              <summary>A note before you begin</summary>
              <p>
                Contains a tense family conversation and themes of emotional
                distress. There are no wrong choices. Take your time.
              </p>
            </details>
          </section>
        )}
        {mode === "title" && (
          <div className="title-scene-note">
            <span className="small-line" />A little courage. A little company.
          </div>
        )}
        {mode === "play" && (
          <>
            <div className="game-hud">
              <div>
                <p className="scene-time">{sceneInfo[story.scene].time}</p>
                <p className="objective" aria-live="polite">
                  {objective(story)}
                </p>
              </div>
              <div className="hud-actions">
                <button
                  onClick={openJournal}
                  className="icon-button"
                  aria-label="Open journal"
                  disabled={!!dialog}
                >
                  <JournalIcon />
                </button>
                <button
                  onClick={() =>
                    setSettings((s) => ({ ...s, audio: !s.audio }))
                  }
                  className="icon-button"
                  aria-label={settings.audio ? "Mute audio" : "Enable audio"}
                >
                  <SoundIcon muted={!settings.audio} />
                </button>
                <button
                  onClick={() => setModal("pause")}
                  className="icon-button"
                  aria-label="Pause game"
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 20 20"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden="true"
                  >
                    <path d="M6 4v12M14 4v12" />
                  </svg>
                </button>
              </div>
            </div>
            {!dialog && !modal && near && (
              <button className="interaction-prompt" onClick={interact}>
                <kbd>E</kbd>
                {near.label}
                <Arrow />
              </button>
            )}
            {!dialog && !modal && (
              <div className="walk-hint">
                <span>
                  <kbd>A</kbd>
                  <kbd>D</kbd> or A / D to wander
                </span>
                <span>
                  <kbd>J</kbd> notebook
                </span>
              </div>
            )}
            {line && (
              <Dialogue
                key={dialog!.node + line.text}
                line={line}
                settings={settings}
                onAdvance={advance}
                onChoice={choose}
                confirmRef={confirmRef}
              />
            )}
            <p className="portrait-hint">For a closer view, try turning your phone sideways.</p>
<div className="touch-controls" aria-label="Touch controls">
              <div>
                <button
                  aria-label="Move left"
                  disabled={!!dialog || !!modal}
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    move.current = -1;
                  }}
                  onPointerUp={() => (move.current = 0)}
                  onPointerCancel={() => (move.current = 0)}
                  onLostPointerCapture={() => (move.current = 0)}
                >
                  <Arrow left />
                </button>
                <button
                  aria-label="Move right"
                  disabled={!!dialog || !!modal}
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    move.current = 1;
                  }}
                  onPointerUp={() => (move.current = 0)}
                  onPointerCancel={() => (move.current = 0)}
                  onLostPointerCapture={() => (move.current = 0)}
                >
                  <Arrow />
                </button>
              </div>
              <button
                className="touch-interact"
                disabled={!!modal || (!dialog && !near)}
                aria-label={dialog ? "Confirm dialogue" : "Interact"}
                onClick={() => (dialog ? confirmRef.current?.() : interact())}
              >
                {dialog ? "Continue" : near ? "Interact" : "Look around"}
              </button>
            </div>
            <p className="sr-only" aria-live="polite">
              {sceneInfo[story.scene].description}
            </p>
          </>
        )}
        {mode === "ending" && (
          <section className="ending" aria-label="A few words to take with you">
            <BrandFlower />
            <p key={ending} aria-live="polite">
              {endingLines[ending]}
            </p>
            <button
              onClick={() =>
                ending < endingLines.length - 1
                  ? setEnding((n) => n + 1)
                  : setMode("credits")
              }
            >
              Take your time. <span>Continue </span>
            </button>
            <div
              className="ending-dots"
              aria-label={`Reflection ${ending + 1} of ${endingLines.length}`}
            >
              {endingLines.map((_, i) => (
                <i key={i} className={i === ending ? "current" : ""} />
              ))}
            </div>
          </section>
        )}
        {mode === "credits" && (
          <section className="end-credits">
            <BrandFlower />
            <h1>COLORLESS</h1>
            <p className="tagline">
              Not all the way.
              <br />
              But not alone.
            </p>
            <div className="credits-names">
              <p>
                Game idea by <strong>Lynn Gameson</strong>
              </p>
              <p>
                Game maker <strong>Assirem Benseddik</strong>
              </p>
            </div>
            <button
              className="primary-button"
              onClick={() => setModal("restart")}
            >
              Play again <Arrow />
            </button>
            <button className="text-button" onClick={returnTitle}>
              Return to title
            </button>
          </section>
        )}
        {modal === "settings" && (
          <Overlay
            title="Make yourself comfortable"
            onClose={() => setModal(null)}
          >
            <p className="overlay-intro">A story at your own pace.</p>
            <label className="setting-row">
              <span>
                Sound <small>Quiet tones and a paper garden</small>
              </span>
              <input
                type="checkbox"
                checked={settings.audio}
                onChange={(e) =>
                  setSettings({ ...settings, audio: e.target.checked })
                }
              />
            </label>
            <label className="setting-row">
              <span>
                Reduced motion <small>Still leaves, softer transitions</small>
              </span>
              <input
                type="checkbox"
                checked={settings.reducedMotion}
                onChange={(e) =>
                  setSettings({ ...settings, reducedMotion: e.target.checked })
                }
              />
            </label>
            <label className="setting-row">
              <span>Larger dialogue text</span>
              <input
                type="checkbox"
                checked={settings.largeText}
                onChange={(e) =>
                  setSettings({ ...settings, largeText: e.target.checked })
                }
              />
            </label>
            <label className="setting-row">
              <span>Text pace</span>
              <select
                value={settings.textSpeed}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    textSpeed: e.target.value as typeof settings.textSpeed,
                  })
                }
              >
                <option value="gentle">Gentle</option>
                <option value="quick">Quick</option>
                <option value="instant">Instant</option>
              </select>
            </label>
            <div className="control-reference">
              <h3>A few ways to find your way</h3>
              <p>
                <kbd>A</kbd> <kbd>D</kbd> or A / D — walk
              </p>
              <p>
                <kbd>E</kbd> — interact · <kbd>Enter</kbd> / <kbd>Space</kbd> —
                continue
              </p>
              <p>
                ↑ / ↓ or W / S — choose · <kbd>J</kbd> — notebook
              </p>
              <p>
                <kbd>Esc</kbd> — pause / close · <kbd>M</kbd> — sound
              </p>
              <p>
                On touchscreens, use the on-screen walking and interaction
                buttons.
              </p>
            </div>
            <button className="primary-button" onClick={() => setModal(null)}>
              Back to the story <Arrow />
            </button>
          </Overlay>
        )}
        {modal === "credits" && (
          <Overlay
            title="A small story, made with care"
            onClose={() => setModal(null)}
          >
            <div className="credits-names">
              <p>
                Game idea by <strong>Lynn Gameson</strong>
              </p>
              <p>
                Game maker <strong>Assirem Benseddik</strong>
              </p>
            </div>
            <p>
              For the things that are hard to say, and the people who make room
              to hear them.
            </p>
            <p className="fine-print">
              Sonya is an original placeholder flower illustration inspired by
              the brief’s Blooms for Gloom concept, not an official
              reproduction. All illustrations and audio are generated locally by
              the game.
            </p>
            <button className="text-button" onClick={() => setModal(null)}>
              Return to the garden{" "}
            </button>
          </Overlay>
        )}
        {modal === "pause" && (
          <Overlay title="A moment to breathe" onClose={() => setModal(null)}>
            <p className="overlay-intro">The story can wait for you.</p>
            <div className="pause-actions">
              <button className="primary-button" onClick={() => setModal(null)}>
                Keep going <Arrow />
              </button>
              <button onClick={openJournal}>Open your notebook</button>
              <button onClick={() => setModal("settings")}>
                Settings & controls
              </button>
              <button onClick={returnTitle}>Save & return to title</button>
            </div>
            <p className="fine-print">
              {storageOk
                ? "Progress is saved at gentle checkpoints. An unfinished conversation will start again."
                : "This browser cannot save progress. You can still play through the whole story here."}
            </p>
          </Overlay>
        )}
        {modal === "restart" && (
          <Overlay title="A fresh page?" onClose={() => setModal(null)}>
            <p>
              Beginning again replaces your saved story. Your settings will stay
              just as you left them.
            </p>
            <div className="pause-actions">
              <button className="primary-button" onClick={newGame}>
                Begin again <Arrow />
              </button>
              <button onClick={() => setModal(null)}>Keep my place</button>
            </div>
          </Overlay>
        )}
        {modal === "journal" && (
          <Overlay
            title={
              story.scene === "evening"
                ? "A little room on the page"
                : "Your notebook"
            }
            onClose={() => setModal(null)}
            className="journal-overlay"
          >
            <div className="journal-botanical" aria-hidden="true">
              <BrandFlower />
            </div>
            <p className="journal-date">
              Monday, a small collection of things.
            </p>
            {story.board && (
              <blockquote>
                “You don’t have to bloom at the same time as everyone else.”
                <cite>— The hallway noticeboard</cite>
              </blockquote>
            )}
            {story.gardenDone && (
              <p className="journal-memory">
                A paper garden. A few gaps. Tory said those could stay.
              </p>
            )}
            {story.approach && (
              <p className="written-sentence">{sentences[story.approach]}</p>
            )}
            {story.scene === "evening" && !story.journalPacked ? (
              <>
                {!journalStep ? (
                  <>
                    <h3>Maybe I could start with…</h3>
                    <div className="journal-choices">
                      <button onClick={() => setJournalStep("morning")}>
                        This morning…
                      </button>
                      <button onClick={() => setJournalStep("explain")}>
                        I don’t know how to explain it, but…
                      </button>
                      <button onClick={() => setJournalStep("listen")}>
                        Could you…
                      </button>
                      <button
                        className="writing-choice"
                        onClick={() => setJournalStep("written")}
                      >
                        I’d rather write it down.
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <h3>One sentence is enough.</h3>
                    <p className="sentence-slip">{sentences[journalStep]}</p>
                    <p className="fine-print">
                      You don’t have to say it perfectly. You don’t even have to
                      say it out loud.
                    </p>
                    <button
                      className="primary-button"
                      onClick={() => finishWriting(journalStep)}
                    >
                      Keep these words <Arrow />
                    </button>
                    <button
                      className="text-button"
                      onClick={() => setJournalStep(null)}
                    >
                      Try a different beginning
                    </button>
                  </>
                )}
              </>
            ) : (
              <>
                <p className="journal-prompt">
                  {story.approach
                    ? "One honest sentence. Whenever you’re ready."
                    : "Half a page of thoughts. None of them finished. There’s still room."}
                </p>
                <button className="text-button" onClick={() => setModal(null)}>
                  Close the notebook{" "}
                </button>
              </>
            )}
          </Overlay>
        )}
      </div>
      <footer className="outer-footer">
        <span>
          A story by Lynn Gameson <span className="footer-dot">·</span> Made by
          Assirem Benseddik
        </span>
        <span>
          {mode === "title"
            ? "Take your time. There’s no wrong way to begin."
            : !storageOk
              ? "Saving unavailable in this browser."
              : "No wrong choices. One small thing at a time."}
        </span>
      </footer>
    </main>
  );
}
