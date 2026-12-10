"use client";

import { useRef, useState } from "react";
import { profileData } from "@/data/profile";
import DeskRoom from "@/components/desk-room";
import TrainingLoader from "@/components/training-loader";

type Room = "plate8" | "oblivus" | "studio";

const rooms: Record<
  Room,
  { title: string; eyebrow: string; copy: string; href: string; action: string }
> = {
  plate8: {
    title: "Plate8",
    eyebrow: "Voice AI",
    copy: "Plate8 is an autopilot for your restaurant back office. Staff can ask Walter to count stock or draft prep lists and orders. Walter asks before it acts.",
    href: "#featured-work",
    action: "Explore Plate8",
  },
  oblivus: {
    title: "Oblivus Cloud",
    eyebrow: "Infrastructure",
    copy: "I tuned database queries and automated deployments at Oblivus Cloud, a GPU rental company that GPUX later acquired.",
    href: "#oblivus-cloud",
    action: "Explore Oblivus Cloud",
  },
  studio: {
    title: "How I work",
    eyebrow: "About",
    copy: "I’m Anubhav, a computer science graduate from IIT Jodhpur. I build AI systems and software that people can use in their day-to-day work.",
    href: "#about",
    action: "About me",
  },
};

export default function PortfolioIntro() {
  const [active, setActive] = useState<Room | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useRef<HTMLHeadingElement>(null);

  const open = (room: Room) => {
    setActive(room);
    dialog.current?.showModal();
  };

  return (
    <>
      <TrainingLoader onDone={() => title.current?.focus({ preventScroll: true })} />
      <section
        id="top"
        className="studio-hero"
        data-room={active ?? undefined}
        aria-label="Anubhav Tandon portfolio"
        onPointerMove={(event) => {
          if (event.pointerType !== "mouse") return;
          const bounds = event.currentTarget.getBoundingClientRect();
          event.currentTarget.style.setProperty(
            "--pan",
            ((event.clientX - bounds.left) / bounds.width) * 16 - 8 + "px",
          );
        }}
        onPointerLeave={(event) =>
          event.currentTarget.style.removeProperty("--pan")
        }
      >
        <div className="studio-photo" aria-hidden="true" />
        <div className="studio-shade" />
        <DeskRoom />
        <header className="studio-nav">
          <a className="studio-mark" href="#top">
            AT<span>—</span>
          </a>
          <nav aria-label="Main navigation">
            <a href="#directory">Directory</a>
            <a href="#about">About</a>
            <a href="#contact">Contact</a>
          </nav>
          <a
            className="studio-resume"
            href={profileData.resume}
            target="_blank"
            rel="noreferrer"
          >
            Resume ↗
          </a>
        </header>
        <div className="studio-title">
          <p className="studio-overline">
            {profileData.location.replace(" / ", " · ")}
          </p>
          <h1 ref={title} tabIndex={-1}>
            Anubhav
            <br />
            <em>Tandon</em>
          </h1>
          <p className="studio-role">
            I’m an AI engineer working on voice systems.
            <br />
            I’m building Plate8, an autopilot for your restaurant back office.
          </p>
        </div>
        <button
          className="studio-hotspot hotspot-monitor"
          onClick={() => open("plate8")}
          aria-label="Open Plate8 details"
        >

          <i />
          Plate8
        </button>
        <button
          className="studio-hotspot hotspot-mic"
          onClick={() => open("studio")}
          aria-label="Open about Anubhav"
        >

          <i />
          About
        </button>
        <button
          className="studio-hotspot hotspot-desk"
          onClick={() => open("oblivus")}
          aria-label="Open Oblivus Cloud details"
        >

          <i />
          Oblivus Cloud
        </button>
        <a className="studio-scroll" href="#directory">
          <span>Scroll to explore</span>
          <i aria-hidden="true">↓</i>
        </a>
      </section>
      <dialog
        className="studio-dialog"
        ref={dialog}
        onClose={event => { if (!event.currentTarget.open) setActive(null); }}
        aria-labelledby="studio-dialog-title"
        onClick={(event) => {
          if (event.target === dialog.current) dialog.current?.close();
        }}
      >
        {active && (
          <div className="studio-dialog-content">
            <button
              className="studio-dialog-close"
              onClick={() => dialog.current?.close()}
              aria-label="Close dialog"
            >
              ×
            </button>
            <p className="studio-overline">{rooms[active].eyebrow}</p>
            <h2 id="studio-dialog-title">{rooms[active].title}</h2>
            <p>{rooms[active].copy}</p>
            <a
              href={rooms[active].href}
              onClick={() => dialog.current?.close()}
            >
              {rooms[active].action} <span aria-hidden="true">↗</span>
            </a>
          </div>
        )}
      </dialog>
    </>
  );
}
