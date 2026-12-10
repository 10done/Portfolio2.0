import Image from "next/image";
import Link from "next/link";
import { projects } from "@/data/projects";

export default function ProjectsSectionFull() {
  return (
    <section
      id="projects"
      className="mx-auto max-w-6xl px-6 py-12 text-stone-100 md:px-12"
    >
      <Link
        href="/"
        className="font-mono text-sm text-amber-200 hover:underline"
      >
        ← Return to studio
      </Link>
      <h1 className="my-10 text-5xl font-medium tracking-tight md:text-8xl">
        Project archive
      </h1>
      {projects.map((project) => (
        <article
          key={project.title}
          className="grid gap-7 border-t border-stone-700 py-10 md:grid-cols-[1fr_1.4fr] md:gap-12"
        >
          <div>
            <p className="mb-3 font-mono text-xs uppercase tracking-widest text-amber-200">
              {project.type === "ai" ? "AI / ML" : project.type}
            </p>
            <h2 className="text-3xl font-medium">{project.title}</h2>
            {project.subtitle && (
              <p className="mt-2 text-stone-300">{project.subtitle}</p>
            )}
            {project.status && <p>{project.status}</p>}
            {(project.image || project.title === "Plate8") && (
              <Image
                src={project.image ?? "/company/plate8.svg"}
                width={160}
                height={80}
                alt=""
                className="mt-7 h-16 w-auto max-w-48 rounded bg-stone-200 p-2 object-contain"
              />
            )}
          </div>
          <div className="space-y-5 leading-relaxed">
            <p>{project.description}</p>
            {project.highlights && (
              <ul className="list-disc space-y-2 pl-5 text-stone-300">
                {project.highlights.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
            <p className="font-mono text-xs leading-relaxed text-stone-300">
              {project.technologies.join(" · ")}
            </p>
            <div className="flex gap-6 text-amber-200 underline underline-offset-4">
              {project.demoUrl && project.demoUrl !== "#" && (
                <a href={project.demoUrl} target="_blank" rel="noreferrer">
                  View project ↗
                </a>
              )}
              {project.codeUrl && (
                <a href={project.codeUrl} target="_blank" rel="noreferrer">
                  Source code ↗
                </a>
              )}
            </div>
          </div>
        </article>
      ))}
    </section>
  );
}
