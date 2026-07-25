import { useEffect, useState } from "react";

/** j/k navigate verdict stream rows; Enter clicks the active interactive row. */
export function useStreamKeyboard(length: number) {
  const [activeIndex, setActiveIndex] = useState(-1);

  useEffect(() => {
    setActiveIndex(-1);
  }, [length]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        (e.target as HTMLElement | null)?.isContentEditable
      ) {
        return;
      }
      if (e.key === "j" || e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((i) => Math.min((i < 0 ? -1 : i) + 1, length - 1));
      } else if (e.key === "k" || e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((i) => Math.max((i < 0 ? length : i) - 1, 0));
      } else if (e.key === "Enter" && activeIndex >= 0) {
        const rows = document.querySelectorAll<HTMLButtonElement>(
          "[data-verdict-row]",
        );
        const row = rows[activeIndex];
        if (row?.classList.contains("interactive")) {
          e.preventDefault();
          row.click();
        }
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [length, activeIndex]);

  useEffect(() => {
    if (activeIndex < 0) return;
    const rows = document.querySelectorAll<HTMLButtonElement>(
      "[data-verdict-row]",
    );
    rows[activeIndex]?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  return { activeIndex, setActiveIndex };
}
