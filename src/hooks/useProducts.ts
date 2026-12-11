"use client";
import { useEffect, useState } from "react";
import { listProducts, subscribe, type Product } from "@/lib/store";

/** The shop's products (name, price, stock), kept live through the store's subscribe(). */
export function useProducts() {
  const [products, setProducts] = useState<Product[] | null>(null);
  useEffect(() => {
    let alive = true;
    let generation = 0;
    const load = () => {
      const request = ++generation;
      return listProducts().then((list) => {
        if (alive && request === generation) setProducts(list);
      }).catch(() => { /* Keep the last committed view; a later change/focus retries. */ });
    };
    const off = subscribe(load);
    void load();
    return () => {
      alive = false;
      off();
    };
  }, []);
  return products;
}
