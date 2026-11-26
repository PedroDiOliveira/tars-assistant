"use client";

import { useEffect, useEffectEvent, useState, type ReactNode } from "react";
import { LogoMark } from "@/components/brand/logo";
import { useLaunchReady } from "@/data";
import { APP_NAME, APP_TAGLINE } from "@/lib/constants";
import "./app-launch.css";

const INTRO_MS = 3100;
const EXIT_MS = 550;
const MAX_WAIT_MS = 8000;

type Phase = "playing" | "leaving" | "ready";

/** Lives in the root layout so route changes never replay the launch animation. */
export function AppLaunch({ children }: { children: ReactNode }) {
  const storeReady = useLaunchReady();
  const isReady = useEffectEvent(() => storeReady);
  const [phase, setPhase] = useState<Phase>("playing");

  // Only a real page load plays the intro. Coming back to the app (installed or not) keeps
  // the page alive in memory, so it reappears exactly as it was left, with no splash.
  useEffect(() => {
    document.documentElement.setAttribute("data-app-ready", "");
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const started = performance.now();
    let timer: ReturnType<typeof setTimeout>;

    function reveal() {
      // Wait for local data, but never let a storage failure trap the user here.
      if (!isReady() && performance.now() - started < MAX_WAIT_MS) {
        timer = setTimeout(reveal, 100);
        return;
      }
      setPhase("leaving");
      timer = setTimeout(() => setPhase("ready"), motion.matches ? 120 : EXIT_MS);
    }

    timer = setTimeout(reveal, motion.matches ? 180 : INTRO_MS);
    return () => clearTimeout(timer);
  }, []);

  const active = phase !== "ready";
  useEffect(() => {
    if (!active) return;
    const previous = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = previous;
    };
  }, [active]);

  return (
    <div className="app-launch" data-launch-phase={phase}>
      <div className="app-content" inert={active} aria-hidden={active || undefined}>
        {children}
      </div>
      {active && (
        <div className="launch-screen" role="status" aria-label={`Abrindo ${APP_NAME}`}>
          <div className="launch-atmosphere" aria-hidden="true" />
          <div className="launch-artwork" aria-hidden="true">
            <div className="launch-halo" />
            <div className="launch-orbit launch-orbit-inner" />
            <div className="launch-orbit launch-orbit-outer" />
            <div className="launch-symbol">
              <LogoMark className="launch-logo" />
            </div>
            <div className="launch-wordmark">
              <p className="launch-name">{APP_NAME}</p>
              <p className="launch-tagline">{APP_TAGLINE}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
