"use client";
import { useEffect, useState } from "react";
import { listEntries, subscribe } from "@/lib/store";
import type { Entry } from "@/lib/types";

/** Midnight, `daysAgo` days back, in local time (epoch ms). */
export function startOfDay(daysAgo = 0): number {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - daysAgo);
  return d.getTime();
}

/** Entries from `from` onward, newest first, kept live through the store's subscribe(). */
export function useEntries(from = 0) {
  const [entries, setEntries] = useState<Entry[] | null>(null);

  useEffect(() => {
    let alive = true;
    let generation = 0;
    const load = () => {
      const request = ++generation;
      return listEntries(from).then((list) => {
        if (alive && request === generation) setEntries(list);
      }).catch(() => { /* Keep the last committed view; a later change/focus retries. */ });
    };
    const off = subscribe(load);
    void load();
    return () => {
      alive = false;
      off();
    };
  }, [from]);

  return entries;
}
