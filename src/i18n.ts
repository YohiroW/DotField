import { patternNames } from "./pattern-recipes";
import { useSyncExternalStore } from "react";
import { zhCN } from "./messages";

export type Locale = "en" | "zh-CN";
export type LanguagePreference = Locale | "auto";
export const languageStorageKey = "halftone-language";
export type Message = {
  key: string;
  values?: Record<string, string | number | Message>;
};
const listeners = new Set<() => void>();
let preference = readPreference();
let locale = resolveLocale();

function readPreference(): LanguagePreference {
  try {
    const stored = localStorage.getItem(languageStorageKey);
    if (stored === "en" || stored === "zh-CN") return stored;
  } catch {
    // Use browser preferences if storage is unavailable.
  }
  return "auto";
}

export function matchBrowserLocale(languages: readonly string[]): Locale {
  for (const language of languages) {
    const base = language.split("-")[0].toLowerCase();
    if (base === "zh") return "zh-CN";
    if (base === "en") return "en";
  }
  return "en";
}

function resolveLocale(): Locale {
  if (preference !== "auto") return preference;
  if (typeof navigator === "undefined") return "en";
  return matchBrowserLocale(
    navigator.languages?.length ? navigator.languages : [navigator.language],
  );
}

function refreshLocale() {
  locale = resolveLocale();
  listeners.forEach((listener) => listener());
}

export function setLocale(next: LanguagePreference) {
  preference = next;
  try {
    if (next === "auto") localStorage.removeItem(languageStorageKey);
    else localStorage.setItem(languageStorageKey, next);
  } catch {
    // The choice still works for this session when storage is unavailable.
  }
  refreshLocale();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

if (typeof window !== "undefined") {
  window.addEventListener("languagechange", () => {
    if (preference === "auto") refreshLocale();
  });
  window.addEventListener("storage", (event) => {
    if (event.key !== languageStorageKey && event.key !== null) return;
    preference = readPreference();
    refreshLocale();
  });
}

export function useLanguagePreference() {
  return useSyncExternalStore(
    subscribe,
    () => preference,
    () => "auto" as const,
  );
}

export function useLocale() {
  return useSyncExternalStore(
    subscribe,
    () => locale,
    () => "en" as Locale,
  );
}

export function t(
  key: string,
  values: Message["values"] = {},
  language: Locale = locale,
): string {
  const template =
    language === "zh-CN" && Object.hasOwn(zhCN, key) ? zhCN[key] : key;
  return template.replace(/\{(\w+)\}/g, (token, name: string) => {
    const value = values[name];
    return value === undefined
      ? token
      : typeof value === "object"
        ? t(value.key, value.values, language)
        : String(value);
  });
}

export function errorMessage(error: unknown): Message {
  const message = error instanceof Error ? error.message : String(error);
  if (Object.hasOwn(zhCN, message)) return { key: message };
  if (message.startsWith("Invalid project: ")) {
    return {
      key: "Invalid project: {reason}",
      values: { reason: errorMessage(message.slice(17)) },
    };
  }
  const unsupported =
    /^SVG contains unsupported content: (.+)\. Convert text to outlines and export as basic paths\.$/.exec(
      message,
    );
  if (unsupported)
    return {
      key: "SVG contains unsupported content: {content}. Convert text to outlines and export as basic paths.",
      values: { content: { key: unsupported[1] } },
    };
  if (error instanceof SyntaxError)
    return { key: "Invalid JSON file. Choose a DotField project file." };
  return { key: "Something went wrong. Please try again." };
}

const legacyPresetNames = [
  "Newsprint still life",
  "Two-ink still life",
  "Stipple moon",
  "Houndstooth",
  "Moiré rosettes",
  "Atomic stars",
  "Optical fold",
  "Radial gradient",
  "Concentric ripples",
  "Sunburst",
  "Two-tone tide",
  "Gradient dots",
  "Radial bloom",
  "Noise cloud",
  "Ripple study",
  "Crossed grids",
  "Star study",
];

const defaultNames = [
  ...patternNames,
  "Folded squares",
  "Untitled",
  "Halftone layer",
  ...legacyPresetNames,
  "Black plate",
  "Cobalt escarpment",
  "Vermilion plate",
  "Teal plate",
  "Ultramarine plate",
  "Carmine plate",
  "Porcelain stars",
  "Ochre satellites",
  "Graphite / Ripples",
  "Terracotta / Ripples",
  "Steel blue / Ripples",
  "Graphite / Rotation",
  "Forest / Ripples",
  "Coral / Ripples",
  "Forest / Rotation",
];
const legacyNames = Object.fromEntries(
  defaultNames.map((key) => [zhCN[key], key]),
);

export function hasLegacyPresetName(project: {
  name: string;
  customName?: boolean;
}) {
  return (
    !project.customName &&
    legacyPresetNames.includes(localizedName(project, "en"))
  );
}

// Old projects stored translated defaults. Resolve these only for display;
// user edits and original project data remain untouched.
export function localizedName(
  item: { name: string; customName?: boolean },
  language: Locale = locale,
): string {
  if (item.customName) return item.name;
  const key = Object.hasOwn(legacyNames, item.name)
    ? legacyNames[item.name]
    : item.name;
  if (defaultNames.includes(key)) return t(key, {}, language);
  const numbered = /^(?:Layer|图层) (\d+)$/.exec(key);
  if (numbered) return t("Layer {number}", { number: numbered[1] }, language);
  const copy = /^(.*)(?: copy| 副本)$/.exec(key);
  if (copy)
    return t(
      "{name} copy",
      { name: localizedName({ name: copy[1] }, language) },
      language,
    );
  const photoTone = /^(?:Halftone|网点) \/ (.*)$/.exec(key);
  if (photoTone)
    return t("Halftone / {name}", { name: photoTone[1] }, language);
  const contour = /^(?:Contour|轮廓) \/ (.*)$/.exec(key);
  if (contour) return t("Contour / {name}", { name: contour[1] }, language);
  return item.name;
}
