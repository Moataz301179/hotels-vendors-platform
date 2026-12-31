"use client";

import { Sun, Moon } from "lucide-react";
import { useEffect, useState, useCallback } from "react";

const STORAGE_KEY = "hv-theme-mode";

export function getStoredMode(): "dark" | "light" {
  if (typeof window === "undefined") return "dark";
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === "light" || stored === "dark") return stored;
  } catch {
    // ignore
  }
  return "dark";
}

export function setThemeMode(mode: "dark" | "light") {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.setAttribute("data-theme", mode);
  try {
    localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // ignore
  }
  // Update meta theme-color — charcoal field in dark, paper in light.
  const meta = document.getElementById("theme-color-meta") as HTMLMetaElement | null;
  if (meta) {
    meta.setAttribute("content", mode === "light" ? "var(--pal-ivory)" : "var(--pal-charcoal)");
  }
}

export function initThemeMode() {
  const mode = getStoredMode();
  setThemeMode(mode);
  return mode;
}

interface ThemeModeToggleProps {
  variant?: "icon" | "button";
  className?: string;
}

export function ThemeModeToggle({ variant = "icon", className = "" }: ThemeModeToggleProps) {
  const [mode, setMode] = useState<"dark" | "light">("dark");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setMode(getStoredMode());
  }, []);

  const toggle = useCallback(() => {
    const next = mode === "dark" ? "light" : "dark";
    setMode(next);
    setThemeMode(next);
  }, [mode]);

  const isLight = mode === "light";

  if (variant === "button") {
    return (
      <button
        onClick={toggle}
        className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border ${
          isLight
            ? "bg-[var(--pal-ivory)] text-[var(--ink)] hover:bg-[var(--pal-stone)] border-[var(--pal-taupe)]"
            : "bg-[var(--pal-ivory)/0.06] text-[var(--pal-ivory)/0.7] hover:bg-[var(--pal-ivory)/0.1] border-[var(--pal-ivory)/0.08]"
        } ${className}`}
        aria-label="Toggle theme"
      >
        {isLight ? <Moon size={14} /> : <Sun size={14} />}
        <span className="hidden sm:inline">{isLight ? "Dark" : "Light"}</span>
      </button>
    );
  }

  return (
    <button
      onClick={toggle}
      className={`p-2 rounded-lg transition-colors ${
        isLight
          ? "text-[var(--pal-gray)] hover:text-[var(--ink)] hover:bg-[var(--pal-ivory)]"
          : "text-[var(--pal-ivory)/0.4] hover:text-[var(--pal-ivory)] hover:bg-[var(--pal-ivory)/0.06]"
      } ${className}`}
      aria-label="Toggle theme"
    >
      {isLight ? <Moon size={16} /> : <Sun size={16} />}
    </button>
  );
}
