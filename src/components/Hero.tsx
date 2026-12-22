import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Tooltip } from "./Tooltip";
import { DinoHeroArt } from "./DinoMascot";
import portfolioData from "../data/portfolioData.json";

export const Hero: React.FC = () => {
  const { personal, currentFocus, nowPlaying, social } = portfolioData as any;
  const focus = currentFocus || nowPlaying || {
    label: "Building",
    title: "NanoJS",
    detail: "Lightweight JS runtime & bytecode engine",
    url: "https://github.com/priyanshugaurav",
  };
  const roles = personal.roles?.length
    ? personal.roles
    : [personal.title || "Full-Stack Developer"];

  const [roleIndex, setRoleIndex] = useState(0);
  const [greeting, setGreeting] = useState("Good day");
  const [copied, setCopied] = useState(false);
  const [currentTime, setCurrentTime] = useState("");

  const email = personal.email;

  useEffect(() => {
    const updateTimeAndGreeting = () => {
      const now = new Date();
      const hour = now.getHours();

      if (hour >= 5 && hour < 12) setGreeting("Good morning");
      else if (hour >= 12 && hour < 17) setGreeting("Good afternoon");
      else if (hour >= 17 && hour < 22) setGreeting("Good evening");
      else setGreeting("Late night");

      try {
        const timeString = now.toLocaleTimeString("en-US", {
          timeZone: personal.timezone || "Asia/Kolkata",
          hour: "numeric",
          minute: "2-digit",
          second: "2-digit",
          hour12: true,
        });
        setCurrentTime(timeString);
      } catch {
        setCurrentTime(personal.timezoneLabel || "IST • UTC+5:30");
      }
    };

    updateTimeAndGreeting();
    const clockInterval = setInterval(updateTimeAndGreeting, 1000);

    const roleInterval =
      roles.length > 1
        ? setInterval(() => {
            setRoleIndex((prev) => (prev + 1) % roles.length);
          }, 3200)
        : undefined;

    return () => {
      clearInterval(clockInterval);
      if (roleInterval) clearInterval(roleInterval);
    };
  }, [roles.length, personal.timezone, personal.timezoneLabel]);

  const handleCopyEmail = () => {
    navigator.clipboard.writeText(email);
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  const scrollToContact = (e: React.MouseEvent) => {
    e.preventDefault();
    document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" });
  };

  const renderBioParagraph = (text: string) => {
    const regex =
      /(\[([^\]]+)\]\(([^)]+)\)|Next\.js|React|Node\.js|TypeScript|CRM and ERP software|C\+\+|Assembly|assembly)/g;
    const elements: React.ReactNode[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = regex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        elements.push(text.substring(lastIndex, match.index));
      }

      const fullMatch = match[0];
      const linkText = match[2];
      const linkUrl = match[3];

      if (linkText && linkUrl) {
        elements.push(
          <a
            key={match.index}
            href={linkUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-amber-600 dark:text-amber-400 hover:text-amber-700 dark:hover:text-amber-300 underline decoration-amber-500/45 hover:decoration-amber-500 underline-offset-[3px] transition-colors inline-flex items-center gap-0.5"
            title={`${linkText} repository`}
          >
            <span>{linkText}</span>
            <svg
              className="w-3 h-3 text-amber-600 dark:text-amber-400 shrink-0 inline opacity-80"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M7 17 17 7" />
              <path d="M7 7h10v10" />
            </svg>
          </a>
        );
      } else {
        elements.push(
          <span
            key={match.index}
            className="font-medium text-zinc-900 dark:text-zinc-100"
          >
            {fullMatch}
          </span>
        );
      }

      lastIndex = regex.lastIndex;
    }

    if (lastIndex < text.length) {
      elements.push(text.substring(lastIndex));
    }

    return elements;
  };

  return (
    <section id="hero" className="pt-18 sm:pt-20 mb-4 scroll-mt-20">
      <div className="w-full max-w-3xl mx-auto px-4 sm:px-6 lg:px-0">
        {/* Top Architectural Status Hairline */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-zinc-200/70 dark:border-zinc-800/70 text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
          <span className="text-zinc-600 dark:text-zinc-400 select-none">
            {personal.workMode ? personal.workMode : "priyanshugaurav.space"}
          </span>

          <div className="flex items-center gap-2 tabular-nums select-none">
            <span>{personal.location}</span>
            <span className="text-zinc-300 dark:text-zinc-700">·</span>
            <span className="text-zinc-700 dark:text-zinc-300">
              {currentTime || personal.timezoneLabel || "IST • UTC+5:30"}
            </span>
          </div>
        </div>

        {/* Open-Canvas Minimal Editorial Hero + Pixel Dino Mascot */}
        <div className="pt-5 sm:pt-6 grid grid-cols-[1fr_auto] gap-x-4 sm:gap-x-8 gap-y-4 sm:gap-y-3 items-center">
          {/* Name & Role */}
          <div className="col-start-1 row-start-1 min-w-0 self-center">
            <h1 className="text-[30px] sm:text-[42px] font-geist-sans font-semibold tracking-[-0.035em] text-zinc-950 dark:text-zinc-50 leading-[1.06]">
              {personal.name}
            </h1>

            <div className="mt-2 flex flex-wrap items-center gap-2 text-sm sm:text-[15.5px] font-geist-sans text-zinc-600 dark:text-zinc-400">
              <AnimatePresence mode="wait">
                <motion.span
                  key={roles[roleIndex]}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.25 }}
                  className="font-medium text-zinc-800 dark:text-zinc-200"
                >
                  {roles[roleIndex]}
                </motion.span>
              </AnimatePresence>
            </div>
          </div>

          {/* Right: Retro Pixel Dino Mascot */}
          <div className="col-start-2 row-start-1 sm:row-span-2 self-center justify-self-end">
            <DinoHeroArt />
          </div>

          {/* Tagline & Reach Row */}
          <div className="col-span-2 sm:col-span-1 sm:col-start-1 row-start-2 min-w-0 self-start">
            {personal.tagline && (
              <p className="text-[14.5px] sm:text-[15.5px] text-zinc-500 dark:text-zinc-400 font-geist-sans leading-[1.65] max-w-[48ch]">
                {personal.tagline}
              </p>
            )}

            {/* Single Clean Reach & Social Row */}
            <div className="mt-4 sm:mt-5 flex flex-wrap items-center gap-2.5 sm:gap-3">
              <button
                onClick={handleCopyEmail}
                className="group inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-mono border border-zinc-200/90 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-900/60 text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white hover:border-zinc-400 dark:hover:border-zinc-600 transition-all cursor-pointer shadow-2xs"
                title="Click to copy email address"
              >
                {copied ? (
                  <svg
                    width="13"
                    height="13"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="text-emerald-500 shrink-0"
                  >
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                ) : (
                  <svg
                    width="13"
                    height="13"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    className="text-zinc-400 dark:text-zinc-500 group-hover:text-zinc-700 dark:group-hover:text-zinc-200 transition-colors shrink-0"
                  >
                    <rect width="20" height="16" x="2" y="4" rx="2" />
                    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                  </svg>
                )}
                <span>{copied ? "Copied!" : email}</span>
              </button>

              <span
                aria-hidden="true"
                className="h-3.5 w-px bg-zinc-200 dark:bg-zinc-800 hidden sm:inline-block"
              />

              <div className="flex items-center gap-1">
                {social.github && (
                  <Tooltip content="GitHub">
                    <a
                      href={social.github}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="GitHub"
                      className="p-1.5 rounded-lg text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800/60 transition-colors"
                    >
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" />
                      </svg>
                    </a>
                  </Tooltip>
                )}
                {social.twitter && (
                  <Tooltip content="X (Twitter)">
                    <a
                      href={social.twitter}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="X (Twitter)"
                      className="p-1.5 rounded-lg text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800/60 transition-colors"
                    >
                      <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                      </svg>
                    </a>
                  </Tooltip>
                )}
                {social.linkedin && (
                  <Tooltip content="LinkedIn">
                    <a
                      href={social.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="LinkedIn"
                      className="p-1.5 rounded-lg text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800/60 transition-colors"
                    >
                      <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
                      </svg>
                    </a>
                  </Tooltip>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Clean Editorial Bio */}
        <div className="mt-6 sm:mt-7 space-y-3.5">
          {personal.bioParagraphs.map((paragraph: string, idx: number) => {
            const isComment = paragraph.trim().startsWith("//");
            if (isComment) {
              const commentBody = paragraph.trim().replace(/^\/\/\s*/, "");
              return (
                <blockquote
                  key={idx}
                  className="border-l-2 border-emerald-500/40 pl-3.5 py-0.5 font-mono text-[12px] sm:text-[12.5px] text-emerald-700/85 dark:text-emerald-400/85 leading-[1.7]"
                >
                  <span className="text-emerald-500/60 select-none mr-1.5">//</span>
                  {commentBody}
                </blockquote>
              );
            }

            return (
              <p
                key={idx}
                className="text-zinc-600 dark:text-zinc-400 font-geist-sans font-normal leading-[1.8] text-[14.5px] sm:text-[15.5px]"
              >
                {renderBioParagraph(paragraph)}
              </p>
            );
          })}
        </div>

        {/* Single Sleek Architectural Focus & Action Hairline */}
        <div className="mt-6 py-3 border-y border-zinc-200/70 dark:border-zinc-800/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-zinc-400 dark:text-zinc-500 shrink-0">
              {focus.label || "Building"}
            </span>
            <span className="text-zinc-300 dark:text-zinc-700 shrink-0">/</span>
            <a
              href={focus.url || "#"}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-1.5 text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white transition-colors truncate min-w-0"
            >
              <span className="font-medium text-zinc-900 dark:text-zinc-100 group-hover:underline underline-offset-4 shrink-0">
                {focus.title}
              </span>
              {focus.detail && (
                <>
                  <span className="text-zinc-400 dark:text-zinc-600 shrink-0">·</span>
                  <span className="text-zinc-500 dark:text-zinc-400 truncate">
                    {focus.detail}
                  </span>
                </>
              )}
              <svg
                className="w-3 h-3 text-zinc-400 group-hover:text-zinc-700 dark:group-hover:text-zinc-200 transition-colors shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M7 17 17 7" />
                <path d="M7 7h10v10" />
              </svg>
            </a>
          </div>

          <a
            href="#contact"
            onClick={scrollToContact}
            className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white transition-colors inline-flex items-center gap-1.5 group shrink-0 self-start sm:self-auto"
          >
            <span className="hidden sm:inline text-zinc-400 dark:text-zinc-500">
              {greeting}
            </span>
            <span className="hidden sm:inline text-zinc-300 dark:text-zinc-700">·</span>
            <span className="text-zinc-700 dark:text-zinc-300 group-hover:underline underline-offset-4">
              Say hi
            </span>
            <span className="group-hover:translate-x-0.5 transition-transform">→</span>
          </a>
        </div>
      </div>
    </section>
  );
};
