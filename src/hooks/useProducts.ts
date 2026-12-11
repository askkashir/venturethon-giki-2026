"use client";
import { useEffect, useState } from "react";
import { listProducts, subscribe, type Product } from "@/lib/store";

/** The shop's products (name, price, stock), kept live through the store's subscribe(). */
export function useProducts() {
  const [products, setProducts] = useState<Product[] | null>(null);
  useEffect(() => {
    let alive = true;
    const load = () => listProducts().then((list) => alive && setProducts(list));
    load();
    const off = subscribe(load);
    return () => {
      alive = false;
      off();
    };
  }, []);
  return products;
}
