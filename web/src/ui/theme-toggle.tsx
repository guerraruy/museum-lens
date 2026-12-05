"use client";

import { Moon, Sun } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useLayoutEffect, useSyncExternalStore } from "react";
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
  const locale = useLocale();
  useLayoutEffect(() => {
    // Locale navigation replaces the server-rendered document attributes.
    try {
      const preference = localStorage.getItem(themeStorageKey);
      if (preference === "light" || preference === "dark") {
        document.documentElement.dataset.theme = preference;
        window.dispatchEvent(new Event(changeEvent));
      }
    } catch {
      // The initial document theme remains available without browser storage.
    }
  }, [locale]);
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
