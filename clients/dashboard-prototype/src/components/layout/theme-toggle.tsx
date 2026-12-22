import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Moon, Sun } from "lucide-react";
import { Button, cn } from "@trislabcompany/framework-ui";

// Light for the building site in daylight, dark for the office in the evening. The choice is kept per browser; the
// first paint reads it in index.html before React mounts.
export function ThemeToggle({ className }: { className?: string }) {
  const { t } = useTranslation();
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));

  const toggle = () => {
    const next = !dark;
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("tl.theme", next ? "dark" : "light");
    } catch {
      /* localStorage may be unavailable (privacy mode): the choice then lasts until the page is closed. */
    }
    setDark(next);
  };

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className={cn("size-11", className)}
      onClick={toggle}
      aria-label={dark ? t("theme.toLight") : t("theme.toDark")}
    >
      {dark ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
    </Button>
  );
}
