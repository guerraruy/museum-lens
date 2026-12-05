"use client";

import { Moon, Sun } from "lucide-react";
import { useTranslations } from "next-intl";
import { useSyncExternalStore } from "react";
import { themeStorageKey } from "./theme";

const changeEvent = "museumlens:theme";

function subscribe(onChange: () => void) {
  window.addEventListener(changeEvent, onChange);
  return () => window.removeEventListener(changeEvent, onChange);
}

function isLightTheme() {
  return document.documentElement.dataset.theme === "light";
}

function toggleTheme() {
  const next = isLightTheme() ? "dark" : "light";
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem(themeStorageKey, next);
  } catch {
    // The theme can still change if the browser blocks storage.
  }
  window.dispatchEvent(new Event(changeEvent));
}

export function ThemeToggle() {
  const t = useTranslations("Site");
  const isLight = useSyncExternalStore(subscribe, isLightTheme, () => false);

  return (
    <button
      type="button"
      className="theme-toggle"
      aria-label={t("lightTheme")}
      aria-pressed={isLight}
      onClick={toggleTheme}
    >
      <span className="theme-moon"><Moon size={14} aria-hidden /></span>
      <span className="theme-sun"><Sun size={15} aria-hidden /></span>
    </button>
  );
}
