"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { projects } from "@/data/projects";
import { experiences } from "@/data/experiences";
import { profileData } from "@/data/profile";
import { contributions } from "@/data/open-source";
import { skillCategories } from "@/data/skills";
import type { Pick, View } from "./desk-scene";
import { Phone, Phosphor, Riffle, Terminal } from "@lucasmarkes/hairline/react";
import { deskFonts } from "./desk-fonts";

const views: View[] = ["experience", "projects", "about", "contact"];
const names: Record<View, string> = { projects: "Projects", experience: "Experience", about: "About", contact: "Contact" };
const hint: Record<View, string> = { projects: "Sticky notes", experience: "Monitor", about: "Robot", contact: "Phone" };
// The scroll tour: the room, then each stop in order.
const tour: (View | null)[] = [null, ...views];
const hashOf = (view: View) => `#desk-${view}`;
const viewOf = (hash: string) => views.find((view) => hash === hashOf(view)) ?? null;

type Scene = { focus: (view: View | null) => void; enter: (view: View | null) => void; setJob: (i: number) => void; dispose: () => void };

function soundOn() {
  try {
    return localStorage.getItem("portfolio-sound") === "on";
  } catch {
    return false;
  }
}

let audio: AudioContext | null = null;
function cue(freq: number) {
  if (!soundOn() || !window.AudioContext) return;
  try {
    audio ??= new AudioContext();
    const tone = audio.createOscillator();
    const gain = audio.createGain();
    const start = audio.currentTime;
    tone.type = "triangle";
    tone.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.03, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.12);
    tone.connect(gain).connect(audio.destination);
    tone.start(start);
    tone.stop(start + 0.12);
  } catch {
    // Audio is optional.
  }
}

function hasWebGL2() {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    if (!gl) return false;
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const name = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
    return !/swiftshader|llvmpipe|software/i.test(name);
  } catch {
    return false;
  }
}

const work = [
  ...projects,
  ...contributions.map((c) => ({
    title: c.title,
    subtitle: `Open source · ${c.organization}`,
    description: c.description,
    technologies: c.tags,
    demoUrl: undefined as string | undefined,
    codeUrl: c.link,
  })),
];

export default function DeskRoom() {
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<Scene | null>(null);
  const back = useRef<HTMLButtonElement>(null);
  const [ready, setReady] = useState(false);
  const [view, setView] = useState<View | null>(null);
  const [hover, setHover] = useState<Pick | null>(null);
  const [project, setProject] = useState(0);
  const [job, setJob] = useState(0);
  useEffect(() => scene.current?.setJob(job), [job]);

  function go(next: View | null, push = true, index?: number) {
    if (index !== undefined) setProject(index);
    setView(next);
    scene.current?.focus(next);
    cue(next ? 660 : 440);
    if (push) history.pushState(null, "", next ? hashOf(next) : location.pathname + location.search);
  }

  useEffect(() => {
    const markReady = () => ((window as { __deskReady?: boolean }).__deskReady = true);
    if (!hasWebGL2()) {
      markReady();
      return;
    }
    let alive = true;
    import("./desk-scene").then(({ createDeskScene }) => {
      if (!alive || !host.current) return;
      scene.current = createDeskScene(
        host.current,
        {
          projects: work.map((p) => p.title),
          jobs: experiences.map((e) => `${e.company} · ${e.role}`),
          reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
        },
        {
          onHover: (next) => {
            setHover(next);
            if (next) cue(880);
          },
          onSelect: (next) => (next.index !== undefined && location.hash === hashOf("projects") ? setProject(next.index) : go(next.view, true, next.index)),
          onJob: (i) => setJob(i),
        },
      );
      setReady(true);
      markReady();
      document.documentElement.classList.add("room-on");
      const start = viewOf(location.hash);
      setView(start);
      // Fly into the room once the loader closes.
      if (document.querySelector(".train[open]")) {
        window.addEventListener("desk-enter", () => scene.current?.enter(start), { once: true });
      } else scene.current.enter(start);
    });
    const sync = () => {
      const next = viewOf(location.hash);
      setView(next);
      scene.current?.focus(next);
    };
    window.addEventListener("popstate", sync);
    return () => {
      alive = false;
      document.documentElement.classList.remove("room-on");
      window.removeEventListener("popstate", sync);
      scene.current?.dispose();
      scene.current = null;
    };
  }, []);

  // Scroll, swipe or arrow keys move one tour stop at a time.
  const viewRef = useRef(view);
  viewRef.current = view;
  useEffect(() => {
    if (!ready) return;
    let lock = 0;
    let touchY: number | null = null;
    const step = (dir: number) => {
      const now = Date.now();
      if (now < lock || document.querySelector("dialog[open]")) return;
      const at = tour.indexOf(viewRef.current);
      // After the last stop, the next scroll returns to the start of the tour.
      const next = at + dir >= tour.length ? 0 : Math.max(0, at + dir);
      if (next === at) return;
      lock = now + 1000;
      go(tour[next]);
    };
    const inPanel = (target: EventTarget | null) => target instanceof Element && !!target.closest(".desk-panel");
    const onWheel = (e: WheelEvent) => {
      if (inPanel(e.target) || Math.abs(e.deltaY) < 8) return;
      step(Math.sign(e.deltaY));
    };
    const onKey = (e: KeyboardEvent) => {
      // In the Experience close-up the arrow keys move the monitor pointer.
      if (viewRef.current === "experience" && !(e.target instanceof HTMLInputElement)) {
        const dir = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
        if (dir) {
          e.preventDefault();
          setJob((i) => (i + dir + experiences.length) % experiences.length);
          cue(740);
          return;
        }
      }
      // Panels keep their own arrow keys (badges, cards, text input).
      if (e.target instanceof HTMLInputElement || (e.target instanceof Element && e.target.closest(".desk-figure, .desk-badges"))) return;
      if (["ArrowDown", "PageDown"].includes(e.key)) step(1);
      if (["ArrowUp", "PageUp"].includes(e.key)) step(-1);
    };
    const onTouchStart = (e: TouchEvent) => (touchY = inPanel(e.target) ? null : e.touches[0].clientY);
    const onTouchEnd = (e: TouchEvent) => {
      if (touchY === null) return;
      const dy = touchY - e.changedTouches[0].clientY;
      if (Math.abs(dy) > 40) step(Math.sign(dy));
      touchY = null;
    };
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("keydown", onKey);
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchend", onTouchEnd);
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchend", onTouchEnd);
    };
  }, [ready]);

  useEffect(() => {
    if (!view) return;
    back.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector("dialog[open]")) go(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [view]);

  return (
    <div className={`desk-room ${deskFonts}${ready ? " is-ready" : ""}`} data-view={view ?? "room"}>
      <div ref={host} className="desk-canvas" aria-hidden="true" />
      {ready && (
        <>
          <p className="desk-name" aria-hidden="true">
            {profileData.name.split("").map((letter, i) => (
              <span key={i} style={{ animationDelay: `${i * 45}ms` }}>
                {letter === " " ? " " : letter}
              </span>
            ))}
            <small className="desk-role">AI Engineer</small>
          </p>
          {hover && !view && (
            <p className="desk-label">
              {hover.index === undefined ? `${hint[hover.view]} · ${names[hover.view]}` : `Note ${String(hover.index + 1).padStart(2, "0")} · ${work[hover.index].title}`}
            </p>
          )}
          {!view && <p className="desk-tip">Scroll to take the tour · Click an object</p>}
          <ol className="desk-progress" aria-label="Tour">
            {tour.map((stop) => (
              <li key={stop ?? "room"}>
                <button type="button" aria-label={stop ? names[stop] : "Room"} aria-current={view === stop || undefined} onClick={() => go(stop)} />
              </li>
            ))}
          </ol>
          <nav className="desk-dock" aria-label="Sections">
            {views.map((item) => (
              <button key={item} type="button" aria-current={view === item || undefined} onClick={() => go(view === item ? null : item)}>
                {names[item]}
              </button>
            ))}
          </nav>
          {view && (
            <section className="desk-panel" aria-labelledby="desk-panel-title">
              <button ref={back} type="button" className="desk-back" onClick={() => go(null)}>
                ← Back to the room
              </button>
              <h2 id="desk-panel-title">{names[view]}</h2>
              {view === "projects" && <ProjectsPanel index={project} setIndex={setProject} />}
              {view === "experience" && <ExperiencePanel index={job} setIndex={setJob} />}
              {view === "about" && <AboutPanel />}
              {view === "contact" && <ContactPanel />}
            </section>
          )}
        </>
      )}
    </div>
  );
}


function ProjectsPanel({ index, setIndex }: { index: number; setIndex: (i: number) => void }) {
  const project = work[index];
  return (
    <>
      <Riffle
        className="desk-figure"
        intensity={0.7}
        label="Project cards. Use the arrow keys to walk the cards."
        onRead={(text) => {
          const n = parseInt(text, 10);
          if (n > 0) setIndex((n - 1) % work.length);
        }}
      />
      <div className="desk-tabs" role="tablist" aria-label="Projects">
        {work.map((p, i) => (
          <button key={p.title} type="button" role="tab" aria-selected={i === index} onClick={() => setIndex(i)}>
            {String(i + 1).padStart(2, "0")} {p.title}
          </button>
        ))}
      </div>
      <article className="desk-card" role="tabpanel">
        <h3>{project.title}</h3>
        {project.subtitle && <p className="desk-sub">{project.subtitle}</p>}
        <p>{project.description}</p>
        <p className="desk-tags">{project.technologies.join(" · ")}</p>
        <p className="desk-links">
          {project.demoUrl && project.demoUrl !== "#" && <a href={project.demoUrl} target="_blank" rel="noreferrer">Open ↗</a>}
          {project.codeUrl && <a href={project.codeUrl} target="_blank" rel="noreferrer">Source ↗</a>}
        </p>
      </article>
    </>
  );
}

// The library's own loop is slow and has no speed option, so a faster
// synthetic pointer scrolls the terminal while the visitor's pointer is away.
function useFastScroll(selector: string) {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const start = performance.now();
    const step = (now: number) => {
      const el = document.querySelector<HTMLElement>(selector);
      if (el && !el.matches(":hover")) {
        const r = el.getBoundingClientRect();
        const y = 0.5 + 0.38 * Math.sin((now - start) / 450);
        el.dispatchEvent(new PointerEvent("pointermove", { clientX: r.left + r.width / 2, clientY: r.top + r.height * y, pointerType: "mouse" }));
      }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [selector]);
}

function ExperiencePanel({ index, setIndex }: { index: number; setIndex: (update: (i: number) => number) => void }) {
  const [flipped, setFlipped] = useState(false);
  useEffect(() => setFlipped(false), [index]);
  const swipe = useRef(0);
  useFastScroll(".desk-terminal");
  const job = experiences[index];
  const move = (step: number) => {
    setIndex((i) => (i + step + experiences.length) % experiences.length);
    setFlipped(false);
  };
  return (
    <div
      className="desk-badges"
      onPointerDown={(e) => (swipe.current = e.clientX)}
      onPointerUp={(e) => {
        const dx = e.clientX - swipe.current;
        if (Math.abs(dx) > 50) move(dx < 0 ? 1 : -1);
      }}
    >
      <Terminal className="desk-figure desk-terminal" intensity={0.6} label="Career history as terminal rows" />
      <button type="button" className={`desk-badge${flipped ? " is-flipped" : ""}`} onClick={() => setFlipped((f) => !f)} aria-label={`${job.company}. Turn the badge over.`}>
        <span className="desk-badge-front">
          <small>{job.duration}</small>
          <strong>{job.company}</strong>
          {job.tagline && <span className="desk-tagline">{job.tagline}</span>}
          <span>{job.role} · {job.location}</span>
          {job.metrics && <span className="desk-tags">{job.metrics.join(" / ")}</span>}
        </span>
        <span className="desk-badge-back">
          <span>{job.description}</span>
          {job.achievements?.slice(0, 3).map((item) => <span key={item}>— {item}</span>)}
        </span>
      </button>
      <div className="desk-step">
        <button type="button" onClick={() => move(-1)} aria-label="Previous badge">←</button>
        <span>{index + 1} / {experiences.length}</span>
        <button type="button" onClick={() => move(1)} aria-label="Next badge">→</button>
      </div>
      <a className="desk-cv" href={profileData.resume} target="_blank" rel="noreferrer">Resume ↗</a>
    </div>
  );
}

function AboutPanel() {
  const [tab, setTab] = useState<"chat" | "bio" | "stack">("chat");
  const input = useRef<HTMLInputElement>(null);

  function mail(e: FormEvent) {
    e.preventDefault();
    const topic = input.current?.value.trim() || "I would like to talk to you.";
    location.href = `mailto:${profileData.email}?subject=${encodeURIComponent("Let's get on a call")}&body=${encodeURIComponent(topic)}`;
  }

  return (
    <>
      <Phosphor className="desk-figure" play label="A dot matrix that reacts to the pointer" />
      <p className="desk-open"><span aria-hidden="true" />Available for full-time AI Engineer and Product Engineer roles, and for contract and remote work. I can work hours that overlap with US and EU time zones. I do my best work at high-growth startups, where small teams ship fast and own real outcomes.</p>
      <div className="desk-tabs" role="tablist" aria-label="About">
        <button type="button" role="tab" aria-selected={tab === "chat"} onClick={() => setTab("chat")}>Talk to me</button>
        <button type="button" role="tab" aria-selected={tab === "bio"} onClick={() => setTab("bio")}>Bio</button>
        <button type="button" role="tab" aria-selected={tab === "stack"} onClick={() => setTab("stack")}>Stack</button>
      </div>
      {tab === "bio" ? (
        <div className="desk-card">
          <p>{profileData.bio}</p>
          <h3>Education</h3>
          <p>B.Tech in Computer Science and Engineering, IIT Jodhpur (2022 – 2026)</p>
          <p>Codeforces Specialist · 500+ DSA problems solved</p>
          <p className="desk-sub">{profileData.location.replace(" / ", " · ")}</p>
        </div>
      ) : tab === "stack" ? (
        <div className="desk-card">
          {skillCategories.map((c) => (
            <p key={c.id}><strong>{c.title}</strong><br /><span className="desk-tags">{c.skills.join(" · ")}</span></p>
          ))}
        </div>
      ) : (
        <div className="desk-chat">
          <p className="desk-sub">Want to talk about a role, Plate8 or an idea? Mail me and I will get on a call with you soon.</p>
          <form onSubmit={mail}>
            <input ref={input} maxLength={200} placeholder="Your topic" aria-label="Topic" />
            <button type="submit">Mail me</button>
          </form>
          {profileData.calLink && (
            <a className="desk-book" href={profileData.calLink} target="_blank" rel="noreferrer">Book a call ↗</a>
          )}
        </div>
      )}
    </>
  );
}

function ContactPanel() {
  const time = new Intl.DateTimeFormat("en-IN", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" }).format(new Date());
  return (
    <div className="desk-card desk-contact">
      <Phone className="desk-figure" intensity={0.7} label="A phone that opens in layers" />
      <p className="desk-sub">{time} in India</p>
      <a href={`mailto:${profileData.email}`}>{profileData.email}</a>
      {profileData.socialLinks.filter((s) => s.platform !== "Email").map((s) => (
        <a key={s.platform} href={s.url} target="_blank" rel="noreferrer">{s.platform} ↗</a>
      ))}
      <a href={profileData.resume} target="_blank" rel="noreferrer">Resume ↗</a>
    </div>
  );
}
