"use client";
import { useEffect, useRef } from "react";
import { Provider } from "react-redux";
import { makeStore, type AppStore } from "@/store/store";
import { hydrateCart } from "@/features/cart/cartSlice";
import { hydrateWishlist } from "@/features/wishlist/wishlistSlice";
import { MAX_CART_QUANTITY, type CartLine, type Product } from "@/types/product";
import type { RootState } from "@/store/store";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isProduct(value: unknown): value is Product {
  if (!isRecord(value)) return false;
  return Number.isSafeInteger(value.id) && Number(value.id) > 0
    && typeof value.title === "string"
    && typeof value.description === "string"
    && typeof value.category === "string"
    && typeof value.price === "number" && Number.isFinite(value.price)
    && typeof value.discountPercentage === "number" && Number.isFinite(value.discountPercentage)
    && typeof value.rating === "number" && Number.isFinite(value.rating)
    && Number.isSafeInteger(value.stock) && Number(value.stock) >= 0
    && (value.brand === undefined || typeof value.brand === "string")
    && typeof value.thumbnail === "string"
    && Array.isArray(value.images) && value.images.every((image) => typeof image === "string");
}

function readStorage(key: string): unknown {
  try {
    const stored = localStorage.getItem(key);
    return stored === null ? null : JSON.parse(stored) as unknown;
  } catch (error) {
    console.error(`Could not read ${key} from local storage:`, error);
    try {
      localStorage.removeItem(key);
    } catch (removeError) {
      console.error(`Could not remove invalid ${key} from local storage:`, removeError);
    }
    return null;
  }
}

function restoreCart(value: unknown): CartLine[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry): CartLine[] => {
    if (!isRecord(entry) || !isProduct(entry.product) || !Number.isSafeInteger(entry.quantity)) return [];
    const quantity = Math.min(Number(entry.quantity), entry.product.stock, MAX_CART_QUANTITY);
    return quantity > 0 ? [{ product: entry.product, quantity }] : [];
  });
}

function restoreWishlist(value: unknown): number[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((id): id is number => Number.isSafeInteger(id) && id > 0))];
}

export default function StoreProvider({ children }: { children: React.ReactNode }) {
  const storeRef = useRef<AppStore | null>(null);
  const serverStateRef = useRef<RootState | null>(null);
  if (!storeRef.current) {
    storeRef.current = makeStore();
    serverStateRef.current = storeRef.current.getState();
  }
  useEffect(() => {
    storeRef.current?.dispatch(hydrateCart(restoreCart(readStorage("nexora-cart"))));
    storeRef.current?.dispatch(hydrateWishlist(restoreWishlist(readStorage("nexora-wishlist"))));
    const unsubscribe = storeRef.current!.subscribe(() => {
      const state = storeRef.current!.getState();
      try {
        localStorage.setItem("nexora-cart", JSON.stringify(state.cart.items));
        localStorage.setItem("nexora-wishlist", JSON.stringify(state.wishlist.ids));
      } catch (error) {
        console.error("Could not save shopping state to local storage:", error);
      }
    });
    return unsubscribe;
  }, []);
  return <Provider store={storeRef.current} serverState={serverStateRef.current ?? undefined}>{children}</Provider>;
}
