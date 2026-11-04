import { useEffect, useRef, useState } from "react";
import GameCanvas from "./components/GameCanvas";
import Overlay from "./components/Overlay";
import Portrait from "./components/Portrait";
import { readPersonalNote, writePersonalNote } from "./game/journal";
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
import {
  sceneInfo,
  objective,
  interactables,
  type Interactable,
} from "./game/scenes";
import {
  inspect,
  parent,
  blankReflection,
  bedtime,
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
type Modal =
  "blank" | "settings" | "credits" | "pause" | "journal" | "restart" | null;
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
  const stageRef = useRef<HTMLDivElement>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [theater, setTheater] = useState(false);
  const [exploring, setExploring] = useState(false);
  const [destination, setDestination] = useState<string | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (stageRef.current?.requestFullscreen)
        await stageRef.current.requestFullscreen();
      else setTheater((t) => !t);
    } catch {
      setTheater((t) => !t);
    }
  };
  useEffect(() => {
    const change = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", change);
    return () => document.removeEventListener("fullscreenchange", change);
  }, []);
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
  const [pendingScene, setPendingScene] = useState<Story["scene"] | null>(null);
  const [personalNote, setPersonalNote] = useState(readPersonalNote);
  const [noteSaved, setNoteSaved] = useState(false);
  const [journalPage, setJournalPage] = useState<"words" | "memories">("words");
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
  const latest = useRef({ story, settings, pendingScene });
  latest.current = { story, settings, pendingScene };
  const act = (e: StoryEvent) => setStory((s) => progress(s, e));
  const talk = (conversation: Conversation, done = () => {}) => {
    keys.current.clear();
    move.current = 0;
    audio.note();
    setDialog({ conversation, node: conversation.start, done });
  };
  const go = (scene: Story["scene"]) => {
    setPendingScene(scene);
    setNear(null);
    setDestination(null);
    setExploring(false);
    keys.current.clear();
    move.current = 0;
  };
  const finishSceneExit = () => {
    if (pendingScene) {
      act({ type: "scene", scene: pendingScene });
      setPendingScene(null);
    }
  };
  useEffect(() => {
    saveSettings(settings);
    audio.configure(settings);
    void audio.setEnabled(settings.audio);
  }, [settings]);
  useEffect(() => {
    audio.connection(!!story.connected);
    audio.mood(story.scene);
    if (mode === "title") return;
    const ok = saveStory(story);
    setStorageOk(ok);
    if (ok) setSaved({ ...story });
  }, [story, mode]);
  useEffect(() => {
    if (modal) audio.stopVoice();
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
    setResetKey((n) => n + 1);
    setExploring(false);
    setDestination(null);
    setSeated(false);
    setEnding(0);
    setDialog(null);
    setModal(null);
    setMode("play");
    setPendingScene(null);
    void audio.setEnabled(settings.audio);
  };
  const continueGame = () => {
    if (!saved) return;
    setStory({ ...saved });
    setResetKey((n) => n + 1);
    setSeated(false);
    setEnding(0);
    setMode(saved.ended ? "credits" : "play");
    void audio.setEnabled(settings.audio);
  };
  const openJournal = () => {
    setJournalStep(null);
    setModal(
      story.scene === "morning" && story.incident && !story.blankPage
        ? "blank"
        : "journal",
    );
  };
  const interact = () => {
    if (modalRef.current || dialogRef.current || modeRef.current !== "play")
      return;
    if (pendingScene) return;
    const target = interactRef.current;
    if (!target) return;
    const s = latest.current.story;
    audio.note(true);
    switch (target.id) {
      case "bag":
        talk(inspect("bag"), () => act({ type: "bag" }));
        break;
      case "door":
        if (!s.bag) talk(inspect("locked"));
        else if (!s.incident) talk(parent, () => act({ type: "incident" }));
        else if (!s.blankPage) talk(inspect("beforeSchool"));
        else go("hallway");
        break;
      case "notebook":
        if (s.incident && !s.blankPage) setModal("blank");
        else talk(inspect("notebook"));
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
        else talk(inspect("readyForBed"));
        break;
      case "bed":
        talk(bedtime, () => {
          act({ type: "rested" });
          go("tomorrow");
        });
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
  const inputActions = useRef({ interact, openJournal, toggleFullscreen });
  inputActions.current = { interact, openJournal, toggleFullscreen };
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const editable =
        e.target instanceof HTMLTextAreaElement ||
        (e.target instanceof HTMLInputElement &&
          ["text", "search"].includes(e.target.type)) ||
        (e.target instanceof HTMLElement && e.target.isContentEditable);
      if (editable && key !== "escape") return;
      if (latest.current.pendingScene && !["m", "f"].includes(key)) return;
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
      if (key === "f") {
        void inputActions.current.toggleFullscreen();
        return;
      }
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
      if (key === "p") {
        e.preventDefault();
        setExploring((v) => !v);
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
      className={`scrapbook-game ${theater ? "theater-mode" : ""} ${settings.reducedMotion ? "reduce-motion" : ""} ${settings.largeText ? "large-text" : ""}`}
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
        ref={stageRef}
        data-transition={pendingScene ? "true" : "false"}
        aria-busy={!!pendingScene}
        className={`stage ${mode === "title" ? "title-stage" : ""}`}
      >
        <GameCanvas
          story={story}
          pendingScene={pendingScene}
          onExitComplete={finishSceneExit}
          onInteract={interact}
          menuOpen={!!modal || exploring}
          journalOpen={modal === "journal" || modal === "blank"}
          speaker={
            dialog && !dialog.conversation.lines[dialog.node].thought
              ? dialog.conversation.lines[dialog.node].speaker
              : null
          }
          resetKey={resetKey}
          destination={destination}
          onArrive={() => setDestination(null)}
          settings={settings}
          title={mode === "title"}
          blocked={
            !!dialog ||
            !!modal ||
            exploring ||
            !!pendingScene ||
            mode !== "play"
          }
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
            <p className="scrapbook-byline">a story to unfold</p>
            <h1>
              {"COLORLESS".split("").map((letter, i) => (
                <span
                  key={i}
                  style={{ rotate: `${[-2, 1, -1, 2, 0, -2, 1, -1, 2][i]}deg` }}
                >
                  {letter}
                </span>
              ))}
            </h1>
            <p className="tagline">
              Some things are hard to say.
              <br />
              There’s room for them here.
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
            <button
              className="fullscreen-title"
              onClick={() => void toggleFullscreen()}
            >
              {fullscreen || theater
                ? "Leave fullscreen"
                : "Play in fullscreen"}{" "}
              <span>F</span>
            </button>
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
          <div
            className="title-keepsakes"
            aria-label="A few faces from our story"
          >
            <div className="polaroid sonya-photo">
              <Portrait name="Sonya" />
              <p>Sonya, on a softer day.</p>
            </div>
            <div className="polaroid tory-photo">
              <Portrait name="Tory" />
              <p>there’s room for the gaps.</p>
            </div>
            <span className="paper-leaf-mark" />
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
                  className="places-button"
                  onClick={() => setExploring((e) => !e)}
                  disabled={!!dialog || !!modal || !!pendingScene}
                  aria-expanded={exploring}
                >
                  Places{" "}
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="currentColor"
                  >
                    <path d="M3 4 8 2l5 2 4-2v14l-4 2-5-2-5 2Zm5-2v14m5-12v14" />
                  </svg>
                </button>
                <button
                  className="icon-button"
                  onClick={() => void toggleFullscreen()}
                  aria-label={
                    fullscreen || theater
                      ? "Exit fullscreen"
                      : "Enter fullscreen"
                  }
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  >
                    <path d="M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6" />
                  </svg>
                </button>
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
            {exploring && !dialog && !modal && (
              <nav className="places-menu" aria-label="Find your way">
                <h2>Around you</h2>
                <p>
                  Choose a place to approach. W A S D moves; click the world
                  once for mouse-look.
                </p>
                {interactables(story).map((p) => (
                  <button
                    key={p.id}
                    onClick={() => {
                      setDestination(p.id);
                      setExploring(false);
                    }}
                    data-place={p.id}
                  >
                    {p.label}
                    <Arrow />
                  </button>
                ))}
              </nav>
            )}
            {destination && !dialog && !modal && (
              <p className="walking-note">
                Walking over…{" "}
                <button onClick={() => setDestination(null)}>Stop</button>
              </p>
            )}
            {!dialog && !modal && !pendingScene && near && (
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
                  <kbd>D</kbd> to move · W / S forward / back · mouse to look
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
            {!dialog && !modal && (
              <p className="portrait-hint">
                Swipe to look. Places helps you find your way.
              </p>
            )}
            <div className="touch-controls" aria-label="Touch controls">
              <div className="touch-dpad">
                <button
                  className="touch-forward"
                  aria-label="Move forward"
                  disabled={!!dialog || !!modal || !!pendingScene}
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    keys.current.add("w");
                  }}
                  onPointerUp={() => keys.current.delete("w")}
                  onPointerCancel={() => keys.current.delete("w")}
                  onLostPointerCapture={() => keys.current.delete("w")}
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="currentColor"
                  >
                    <path d="m4 12 6-6 6 6" />
                  </svg>
                </button>
                <button
                  className="touch-back"
                  aria-label="Move back"
                  disabled={!!dialog || !!modal || !!pendingScene}
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    keys.current.add("s");
                  }}
                  onPointerUp={() => keys.current.delete("s")}
                  onPointerCancel={() => keys.current.delete("s")}
                  onLostPointerCapture={() => keys.current.delete("s")}
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="currentColor"
                  >
                    <path d="m4 8 6 6 6-6" />
                  </svg>
                </button>
                <button
                  aria-label="Move left"
                  disabled={!!dialog || !!modal || !!pendingScene}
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
                  disabled={!!dialog || !!modal || !!pendingScene}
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
        {modal === "blank" && (
          <Overlay
            title="Nothing comes out."
            onClose={() => setModal(null)}
            className="blank-journal"
          >
            <p className="journal-date">Monday, before the bell.</p>
            <div
              className="empty-journal-page"
              aria-label="A blank notebook page, with a pencil dot and a folded corner"
            >
              <span className="pencil-dot" />
              <span className="folded-corner" />
              <p>I was trying to—</p>
            </div>
            <p className="journal-prompt">
              You know that something happened. You don’t have a sentence for it
              yet.
            </p>
            <button
              className="primary-button"
              onClick={() => {
                setModal(null);
                talk(blankReflection, () => act({ type: "blankPage" }));
              }}
            >
              Stay with the page <Arrow />
            </button>
          </Overlay>
        )}
        {modal === "settings" && (
          <Overlay
            title="Make yourself comfortable"
            onClose={() => setModal(null)}
          >
            <p className="overlay-intro">A story at your own pace.</p>
            <label className="setting-row">
              <span>
                Sound{" "}
                <small>Original music, paper sounds & little voices</small>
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
                Music volume{" "}
                <small>A soft piano, strings, and room to breathe</small>
              </span>
              <input
                type="range"
                aria-label="Music volume"
                min="0"
                max="1"
                step="0.05"
                value={settings.musicVolume}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    musicVolume: Number(e.target.value),
                  })
                }
              />
            </label>
            <label className="setting-row">
              <span>
                Character voices{" "}
                <small>Gentle mumble speech; zero turns it off</small>
              </span>
              <input
                type="range"
                aria-label="Character voices volume"
                min="0"
                max="1"
                step="0.05"
                value={settings.voiceVolume}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    voiceVolume: Number(e.target.value),
                  })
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
                <kbd>A</kbd> <kbd>D</kbd> — strafe · W / S — forward / back
              </p>
              <p>
                <kbd>E</kbd> — interact · <kbd>Enter</kbd> / <kbd>Space</kbd> —
                continue
              </p>
              <p>
                Arrow keys — look / walk · click once for mouse-look ·{" "}
                <kbd>J</kbd> — notebook
              </p>
              <p>
                <kbd>Esc</kbd> — pause / close · <kbd>M</kbd> — sound · F —
                fullscreen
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
              Character artwork provided for COLORLESS. Original soundtrack,
              paper world, and little voices. Typefaces: Special Elite (Apache
              2.0) and Caveat (SIL Open Font License).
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
              <button
                onClick={() => {
                  setModal(null);
                  setExploring(true);
                }}
              >
                Find a place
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
            <nav className="journal-tabs" aria-label="Notebook pages">
              <button
                onClick={() => setJournalPage("words")}
                aria-pressed={journalPage === "words"}
              >
                Find the words
              </button>
              <button
                onClick={() => setJournalPage("memories")}
                aria-pressed={journalPage === "memories"}
              >
                Collected moments
              </button>
            </nav>
            <div className="journal-botanical" aria-hidden="true">
              <BrandFlower />
            </div>
            <p className="journal-date">
              Monday, a small collection of things.
            </p>
            {journalPage === "memories" ? (
              <section className="memory-spread">
                <p className="journal-date">Pages kept along the way</p>
                <article>
                  <h3>A folded corner</h3>
                  <p>
                    {story.blankPage
                      ? "The morning you couldn’t write a sentence. You marked the page instead. Something happened here."
                      : "There is room for the things you haven’t found words for yet."}
                  </p>
                </article>
                {story.mina && (
                  <article>
                    <h3>The answer underneath</h3>
                    <p>
                      Mina asked. You said you were fine. There was another
                      answer underneath it.
                    </p>
                  </article>
                )}
                {story.gardenDone && (
                  <article>
                    <h3>A garden with gaps</h3>
                    <p>
                      Tory held the crooked leaf up to the light. The gaps could
                      stay.
                    </p>
                  </article>
                )}
                <label className="personal-note-label" htmlFor="personal-note">
                  A page of your own{" "}
                  <span>Optional. These words stay in this browser.</span>
                </label>
                <textarea
                  id="personal-note"
                  value={personalNote}
                  maxLength={2000}
                  onChange={(e) => {
                    setPersonalNote(e.target.value);
                    setNoteSaved(false);
                  }}
                  placeholder="Start anywhere. Even one word is enough."
                />
                <div className="note-actions">
                  <button
                    className="primary-button"
                    onClick={() =>
                      setNoteSaved(writePersonalNote(personalNote))
                    }
                  >
                    Keep my note <Arrow />
                  </button>
                  <span role="status">
                    {noteSaved
                      ? "Your note is kept here."
                      : `${personalNote.length} / 2000`}
                  </span>
                </div>
              </section>
            ) : (
              <>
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
                  <p className="written-sentence">
                    {sentences[story.approach]}
                  </p>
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
                        <p className="sentence-slip">
                          {sentences[journalStep]}
                        </p>
                        <p className="fine-print">
                          You don’t have to say it perfectly. You don’t even
                          have to say it out loud.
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
                    <button
                      className="text-button"
                      onClick={() => setModal(null)}
                    >
                      Close the notebook{" "}
                    </button>
                  </>
                )}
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
