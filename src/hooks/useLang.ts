"use client";
import { useCallback, useEffect, useState } from "react";
import type { Lang } from "@/content/strings";

const KEY = "bolta-khata-lang";

/** UI language, English by default, remembered on this phone. Sets <html lang dir>. */
export function useLang() {
  const [lang, setLang] = useState<Lang>("en");

  useEffect(() => {
    const saved = localStorage.getItem(KEY);
    if (saved === "ur" || saved === "en") setLang(saved);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ur" ? "rtl" : "ltr";
  }, [lang]);

  const toggle = useCallback(() => {
    setLang((l) => {
      const next = l === "en" ? "ur" : "en";
      localStorage.setItem(KEY, next);
      return next;
    });
  }, []);

  return { lang, toggle };
}
