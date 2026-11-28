import { useEffect, useState } from "react";
import { Moon, Sun, SunMoon } from "lucide-react";
import { t } from "@/i18n";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const themeOptions = [
  { value: "system", label: "Follow system", icon: SunMoon },
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
] as const;
type Theme = (typeof themeOptions)[number]["value"];
const storageKey = "halftone-theme";

function themePreference(value: string | null | undefined): Theme {
  return value === "light" || value === "dark" ? value : "system";
}

function applyTheme(theme: Theme) {
  if (theme === "system") delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = theme;
}

export function ThemeMenu() {
  const [theme, setTheme] = useState(() =>
    themePreference(document.documentElement.dataset.theme),
  );
  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.storageArea !== localStorage) return;
      if (event.key !== storageKey && event.key !== null) return;
      const next = themePreference(event.newValue);
      applyTheme(next);
      setTheme(next);
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  function choose(value: string) {
    const next = themePreference(value);
    applyTheme(next);
    setTheme(next);
    try {
      if (next === "system") localStorage.removeItem(storageKey);
      else localStorage.setItem(storageKey, next);
    } catch {
      // The current tab can still use the chosen appearance.
    }
  }

  const selected = themeOptions.find((option) => option.value === theme)!;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={t("Theme")}
          title={t("Theme")}
        >
          <selected.icon size={17} aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={6} collisionPadding={8}>
        <DropdownMenuRadioGroup
          aria-label={t("Theme")}
          value={theme}
          onValueChange={choose}
        >
          {themeOptions.map(({ value, label, icon: Icon }) => (
            <DropdownMenuRadioItem key={value} value={value}>
              <Icon aria-hidden="true" />
              {t(label)}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
