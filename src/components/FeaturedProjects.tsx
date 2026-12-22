import React, { useState } from "react";
import { Tooltip } from "./Tooltip";
import type { ProjectSlug } from "./ProjectDetailPage";
import portfolioData from "../data/portfolioData.json";

interface FeaturedProjectsProps {
  onSelectProject: (slug: ProjectSlug) => void;
}

interface FeaturedProjectItem {
  id: string;
  title: string;
  subtitle: string;
  domain?: string;
  badge?: string;
  liveUrl?: string;
  githubUrl?: string;
  image: string;
  summary: string;
  stack: string[];
}

const TECH_ICON_MAP: Record<string, { icon: string; invertDark?: boolean }> = {
  "Next.js": { icon: "/icons/tech/nextjs2-dark.svg" },
  React: { icon: "/icons/tech/react.svg" },
  TypeScript: { icon: "/icons/tech/typescript.svg" },
  "Tailwind CSS": { icon: "/icons/tech/tailwindcss.svg" },
  "Node.js": { icon: "/icons/tech/nodejs.svg" },
  "Express.js": { icon: "/icons/tech/express.png", invertDark: true },
  MongoDB: { icon: "/icons/tech/mongodb.svg" },
  WebSockets: { icon: "/icons/tech/nodejs.svg" },
  "C++": { icon: "/icons/tech/cpp.svg" },
  Linux: { icon: "/icons/tech/linux.svg" },
  Python: { icon: "/icons/tech/python.svg" },
  Git: { icon: "/icons/tech/git.svg" },
  Bun: { icon: "/icons/tech/bun.svg" },
};

export const FeaturedProjects: React.FC<FeaturedProjectsProps> = ({
  onSelectProject,
}) => {
  const { featuredProjects, personal } = portfolioData;
  const projects = featuredProjects as FeaturedProjectItem[];
  const [linkedHighlight, setLinkedHighlight] = useState<ProjectSlug | null>(
    null
  );

  return (
    <section id="projects" className="mt-16 sm:mt-20">
      {/* Minimal Header + One Clear Intro Sentence */}
      <div className="mb-5">
        <div className="flex items-center justify-between mb-2.5">
          <h2 className="text-xs text-zinc-500 dark:text-zinc-400 font-geist-sans uppercase tracking-[0.14em]">
            Featured Projects
          </h2>
          <span className="text-[11px] font-geist-mono text-zinc-400 dark:text-zinc-500">
            0{projects.length} Selected
          </span>
        </div>

        <p className="text-[14px] sm:text-[15px] text-zinc-600 dark:text-zinc-400 leading-[1.7] max-w-[60ch]">
          Both{" "}
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="text-zinc-900 dark:text-zinc-100 font-medium hover:underline underline-offset-4 cursor-pointer"
          >
            this portfolio
          </button>{" "}
          and{" "}
          <button
            type="button"
            onClick={() => onSelectProject("orbitform")}
            onMouseEnter={() => setLinkedHighlight("orbitform")}
            onMouseLeave={() => setLinkedHighlight(null)}
            className="text-zinc-900 dark:text-zinc-100 font-medium hover:underline underline-offset-4 cursor-pointer"
          >
            OrbitForm
          </button>{" "}
          run on{" "}
          <button
            type="button"
            onClick={() => onSelectProject("nanojs")}
            onMouseEnter={() => setLinkedHighlight("nanojs")}
            onMouseLeave={() => setLinkedHighlight(null)}
            className="text-amber-600 dark:text-amber-400 font-medium underline decoration-amber-500/40 hover:decoration-amber-500 underline-offset-4 cursor-pointer"
          >
            NanoJS
          </button>
          , a JavaScript runtime I built from scratch in C++.
        </p>
      </div>

      {/* Clean Symmetrical Project Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
        {projects.map((proj) => {
          const slug = proj.id as ProjectSlug;
          const isHighlighted = linkedHighlight === slug;

          return (
            <article
              key={proj.id}
              onClick={() => onSelectProject(slug)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelectProject(slug);
                }
              }}
              role="button"
              tabIndex={0}
              aria-label={`Open ${proj.title} case study`}
              className={`group font-geist-sans rounded-2xl border bg-zinc-50/40 dark:bg-zinc-900/25 backdrop-blur-sm shadow-xs transition-all duration-200 flex flex-col overflow-hidden cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400/60 dark:focus-visible:ring-zinc-500/60 ${
                isHighlighted
                  ? "border-zinc-500 dark:border-zinc-400 shadow-md"
                  : "border-zinc-200/80 dark:border-zinc-800/80 hover:border-zinc-400/70 dark:hover:border-zinc-600/80 hover:shadow-md dark:hover:shadow-[0_12px_32px_rgba(0,0,0,0.4)]"
              }`}
            >
              {/* Minimal Window Chrome Bar */}
              <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-zinc-200/70 dark:border-zinc-800/70 bg-zinc-100/60 dark:bg-zinc-900/60">
                <div className="flex items-center gap-1.5" aria-hidden="true">
                  <span className="w-2 h-2 rounded-full bg-zinc-300 dark:bg-zinc-700" />
                  <span className="w-2 h-2 rounded-full bg-zinc-300 dark:bg-zinc-700" />
                  <span className="w-2 h-2 rounded-full bg-zinc-300 dark:bg-zinc-700" />
                </div>

                {proj.domain && (
                  <span className="font-mono text-[10.5px] text-zinc-400 dark:text-zinc-500 truncate max-w-[190px]">
                    {proj.domain}
                  </span>
                )}
              </div>

              {/* Project Screenshot */}
              <div className="relative block aspect-[16/10] overflow-hidden bg-zinc-950">
                <img
                  src={proj.image}
                  alt={`${proj.title} project by ${personal.name}`}
                  width={640}
                  height={400}
                  loading="lazy"
                  className="w-full h-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                />
              </div>

              {/* Card Body */}
              <div className="p-5 flex-1 flex flex-col">
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="min-w-0">
                    <h3 className="text-[16px] sm:text-[17px] font-semibold text-zinc-900 dark:text-zinc-100 tracking-tight group-hover:text-black dark:group-hover:text-white transition-colors">
                      {proj.title}
                    </h3>
                    <p className="text-[11px] font-geist-mono text-zinc-500 dark:text-zinc-400 mt-0.5">
                      {proj.subtitle}
                      {slug === "orbitform" && (
                        <>
                          {" · runs on "}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectProject("nanojs");
                            }}
                            onMouseEnter={() => setLinkedHighlight("nanojs")}
                            onMouseLeave={() => setLinkedHighlight(null)}
                            className="text-amber-600 dark:text-amber-400 hover:underline underline-offset-2 cursor-pointer"
                          >
                            NanoJS
                          </button>
                        </>
                      )}
                    </p>
                  </div>

                  {/* External Links: GitHub + Live Website */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    {proj.githubUrl && (
                      <Tooltip content="Source on GitHub">
                        <a
                          href={proj.githubUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="p-1.5 rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-white/70 dark:bg-zinc-800/40 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:border-zinc-400 dark:hover:border-zinc-600 transition-all"
                          aria-label={`${proj.title} on GitHub`}
                        >
                          <svg
                            className="w-3.5 h-3.5"
                            viewBox="0 0 24 24"
                            fill="currentColor"
                          >
                            <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" />
                          </svg>
                        </a>
                      </Tooltip>
                    )}

                    {proj.liveUrl && (
                      <Tooltip content="Open Live Site">
                        <a
                          href={proj.liveUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="p-1.5 rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-white/70 dark:bg-zinc-800/40 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:border-zinc-400 dark:hover:border-zinc-600 transition-all"
                          aria-label={`Open ${proj.title} live site`}
                        >
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            width="14"
                            height="14"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <circle cx="12" cy="12" r="10" />
                            <line x1="2" y1="12" x2="22" y2="12" />
                            <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                          </svg>
                        </a>
                      </Tooltip>
                    )}
                  </div>
                </div>

                <p className="text-zinc-600 dark:text-zinc-300 text-[13.5px] sm:text-[14px] leading-[1.7] mb-4">
                  {proj.summary}
                </p>

                {/* Minimal Linked-Relationship Line (NanoJS only) */}
                {slug === "nanojs" && (
                  <p className="mb-4 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                    <span className="text-zinc-400 dark:text-zinc-500">Runs: </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="text-zinc-800 dark:text-zinc-200 hover:underline underline-offset-2 cursor-pointer"
                    >
                      This portfolio
                    </button>
                    <span className="mx-1.5 text-zinc-300 dark:text-zinc-700">·</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectProject("orbitform");
                      }}
                      onMouseEnter={() => setLinkedHighlight("orbitform")}
                      onMouseLeave={() => setLinkedHighlight(null)}
                      className="text-zinc-800 dark:text-zinc-200 hover:underline underline-offset-2 cursor-pointer"
                    >
                      OrbitForm
                    </button>
                  </p>
                )}

                {/* Tech Dock Footer */}
                <div className="pt-3.5 mt-auto border-t border-zinc-200/60 dark:border-zinc-800/60 flex items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-2.5 items-center">
                    {proj.stack.map((techName) => {
                      const tech = TECH_ICON_MAP[techName];
                      if (!tech) return null;
                      return (
                        <Tooltip key={techName} content={techName}>
                          <img
                            src={tech.icon}
                            alt={techName}
                            className={`w-[18px] h-[18px] object-contain grayscale group-hover:grayscale-0 transition-all duration-300 ${
                              tech.invertDark ? "dark:invert" : ""
                            }`}
                          />
                        </Tooltip>
                      );
                    })}
                  </div>

                  <span className="text-[11.5px] font-mono text-zinc-400 dark:text-zinc-500 group-hover:text-zinc-900 dark:group-hover:text-zinc-100 transition-colors shrink-0">
                    Read more →
                  </span>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
