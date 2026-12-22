"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import type { KeyboardEvent } from "react";

import { type ThemePreference, useTheme } from "@/lib/theme";

const OPTIONS: { value: ThemePreference; label: string; Icon: typeof Sun }[] = [
  { value: "system", label: "System", Icon: Monitor },
  { value: "light", label: "Light", Icon: Sun },
  { value: "dark", label: "Dark", Icon: Moon },
];

/** Panel control: system / light / dark as a segmented radio group. */
export function ThemeSwitcher() {
  const { preference, setTheme } = useTheme();

  // Arrow keys move and select, wrapping around.
  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    const from = OPTIONS.findIndex((o) => o.value === preference);
    const to = (from + step + OPTIONS.length) % OPTIONS.length;
    setTheme(OPTIONS[to].value);
    (e.currentTarget.children[to] as HTMLElement).focus();
  }

  return (
    <div
      role="radiogroup"
      aria-label="Theme"
      onKeyDown={onKeyDown}
      className="segmented w-full [&>button]:flex-1 [&>button]:!px-1"
    >
      {OPTIONS.map(({ value, label, Icon }) => {
        const active = preference === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            title={label}
            onClick={() => setTheme(value)}
            className="gap-1.5"
          >
            <Icon className="size-3.5" aria-hidden />
            <span>{label}</span>
          </button>
        );
      })}
    </div>
  );
}
