"use client";
import { useEffect, useState } from "react";
import { listEntries, subscribe } from "@/lib/store";
import type { Entry } from "@/lib/types";

function startOfToday(): number {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** Today's entries, newest first, kept live through the store's subscribe(). */
export function useTodayEntries() {
  const [entries, setEntries] = useState<Entry[] | null>(null);

  useEffect(() => {
    let alive = true;
    const load = () =>
      listEntries(startOfToday()).then((list) => {
        if (alive) setEntries(list);
      });
    load();
    const off = subscribe(load);
    return () => {
      alive = false;
      off();
    };
  }, []);

  return entries;
}
