"use client";

import { useEffect, useRef, useState } from "react";
import { profileData } from "@/data/profile";
import { deskFonts } from "./desk-fonts";

const minTime = 1500;

function setSound(on: boolean) {
  try {
    localStorage.setItem("portfolio-sound", on ? "on" : "off");
  } catch {
    // Sound stays off without storage.
  }
}

function playEntryTone() {
  if (!window.AudioContext) return;
  try {
    const audio = new AudioContext();
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    const start = audio.currentTime;
    tone.frequency.setValueAtTime(330, start);
    tone.frequency.setValueAtTime(495, start + 0.09);
    volume.gain.setValueAtTime(0.045, start);
    volume.gain.exponentialRampToValueAtTime(0.001, start + 0.25);
    tone.connect(volume).connect(audio.destination);
    tone.onended = () => void audio.close().catch(() => {});
    tone.start(start);
    tone.stop(start + 0.25);
  } catch {
    // The site can open without an audio device.
  }
}

// Display-only training numbers, computed from progress.
function stats(p: number, tick: number) {
  const noise = Math.sin(tick * 1.7) * 0.03 + Math.sin(tick * 4.1) * 0.015;
  const loss = 2.31 * Math.exp(-3.4 * p) + 0.07 + noise * (1 - p);
  return {
    epoch: Math.min(12, Math.floor(p * 12) + 1),
    loss,
    accuracy: Math.min(99.2, 100 * (1 - loss / 2.45)),
    tokens: Math.round(1840 + Math.sin(tick * 0.9) * 160 + p * 320),
    gpu: Math.round(91 + Math.sin(tick * 2.3) * 6),
  };
}

export default function TrainingLoader({ onDone }: { onDone: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [progress, setProgress] = useState(0);
  const [tick, setTick] = useState(0);
  const [history, setHistory] = useState<number[]>([]);
  const done = progress >= 1;

  useEffect(() => {
    if (window.location.hash.startsWith("#desk-") || window.location.hash === "") {
      dialog.current?.showModal();
    } else return;
    const start = performance.now();
    let frame = 0;
    let last = 0;
    const step = (now: number) => {
      const ready = (window as { __deskReady?: boolean }).__deskReady;
      const time = Math.min(1, (now - start) / minTime);
      const p = ready ? time : Math.min(time, 0.92);
      // A watchdog releases the loader if the room never reports ready.
      const next = now - start > 30000 ? 1 : p;
      if (now - last > 40) {
        last = now;
        setProgress(next);
        setTick(now / 1000);
        setHistory((h) => [...h.slice(-47), stats(next, now / 1000).loss]);
      }
      if (next < 1) frame = requestAnimationFrame(step);
      else setProgress(1);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, []);

  const s = stats(progress, tick);
  const enter = (sound: boolean) => {
    setSound(sound);
    if (sound) playEntryTone();
    dialog.current?.close();
  };
  const path = history.map((loss, i) => `${i ? "L" : "M"}${i * 4},${60 - (loss / 2.45) * 56}`).join(" ");

  return (
    <dialog
      className={`train ${deskFonts}`}
      ref={dialog}
      onClose={() => {
        window.dispatchEvent(new Event("desk-enter"));
        onDone();
      }}
      onCancel={(e) => {
        if (!done) e.preventDefault();
      }}
      aria-labelledby="train-title"
    >
      <div className="train-inner">
        <header className="train-head">
          <span>{profileData.name.toLowerCase().replace(" ", "_")}.model</span>
          <span>{done ? "ready" : "training"}</span>
        </header>
        <h2 id="train-title">{done ? "Model ready" : "Training model…"}</h2>
        <dl className="train-stats">
          <div><dt>epoch</dt><dd>{String(s.epoch).padStart(2, "0")}/12</dd></div>
          <div><dt>loss</dt><dd>{s.loss.toFixed(4)}</dd></div>
          <div><dt>accuracy</dt><dd>{s.accuracy.toFixed(1)}%</dd></div>
          <div><dt>tokens/s</dt><dd>{s.tokens.toLocaleString("en-US")}</dd></div>
          <div><dt>gpu</dt><dd>{done ? 12 : s.gpu}%</dd></div>
        </dl>
        <svg className="train-chart" viewBox="0 0 188 60" preserveAspectRatio="none" aria-hidden="true">
          <path d={path} />
        </svg>
        <div className="train-bar" role="progressbar" aria-label="Loading" aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100}>
          <span style={{ transform: `scaleX(${progress})` }} />
        </div>
        <p className="train-log" aria-live="polite">
          {done ? "> weights loaded · room calibrated" : `> step ${Math.round(progress * 4800)} / 4800`}
        </p>
        <div className="train-actions">
          <button type="button" disabled={!done} onClick={() => enter(true)}>Enter with sound</button>
          <button type="button" disabled={!done} onClick={() => enter(false)}>Enter silently</button>
        </div>
      </div>
    </dialog>
  );
}
