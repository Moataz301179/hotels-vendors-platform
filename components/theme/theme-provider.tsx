"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type AccentMode = "orange" | "lime";
export type ThemeMode = "light" | "dark";

interface ThemeContextType {
  accent: AccentMode;
  setAccent: (mode: AccentMode) => void;
  toggleAccent: () => void;
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  toggleMode: () => void;
}

const ThemeContext = createContext<ThemeContextType>({
  accent: "orange",
  setAccent: () => {},
  toggleAccent: () => {},
  mode: "light",
  setMode: () => {},
  toggleMode: () => {},
});

export function useTheme() {
  return useContext(ThemeContext);
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [accent, setAccentState] = useState<AccentMode>("orange");
  const [mode, setModeState] = useState<ThemeMode>("light");

  useEffect(() => {
    const saved = localStorage.getItem("hv-accent-mode") as AccentMode | null;
    const initialAccent: AccentMode = saved === "lime" || saved === "orange" ? saved : "orange";
    document.documentElement.setAttribute("data-accent", initialAccent);

    const savedMode = localStorage.getItem("hv-theme-mode");
    const initialMode: ThemeMode = savedMode === "light" || savedMode === "dark"
      ? savedMode
      : window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", initialMode);
    document.documentElement.style.colorScheme = initialMode;
    setAccentState(initialAccent);
    setModeState(initialMode);
  }, []);

  const setAccent = (mode: AccentMode) => {
    setAccentState(mode);
    localStorage.setItem("hv-accent-mode", mode);
    document.documentElement.setAttribute("data-accent", mode);
  };

  const toggleAccent = () => {
    const next = accent === "orange" ? "lime" : "orange";
    setAccent(next);
  };

  const setMode = (nextMode: ThemeMode) => {
    setModeState(nextMode);
    localStorage.setItem("hv-theme-mode", nextMode);
    document.documentElement.setAttribute("data-theme", nextMode);
    document.documentElement.style.colorScheme = nextMode;
  };

  const toggleMode = () => {
    const documentMode = document.documentElement.getAttribute("data-theme");
    const currentMode: ThemeMode = documentMode === "dark" || documentMode === "light" ? documentMode : mode;
    setMode(currentMode === "light" ? "dark" : "light");
  };

  return (
    <ThemeContext.Provider value={{ accent, setAccent, toggleAccent, mode, setMode, toggleMode }}>
      {children}
    </ThemeContext.Provider>
  );
}
