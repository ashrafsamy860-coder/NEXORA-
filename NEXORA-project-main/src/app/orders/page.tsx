"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { PackageCheck, ShoppingBag, Trash2 } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";

type SavedOrder = {
  id: string; createdAt: string;
  customer: { name: string; email: string; phone: string; address: string };
  items: { id: number; title: string; price: number; quantity: number; thumbnail: string }[];
  subtotal: number; shipping: number; total: number; status: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isSafeThumbnail(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:"
      && ["i.dummyjson.com", "cdn.dummyjson.com", "images.unsplash.com"].includes(url.hostname);
  } catch {
    return false;
  }
}

function isSavedOrder(value: unknown): value is SavedOrder {
  if (!isRecord(value) || !isRecord(value.customer) || !Array.isArray(value.items)) return false;
  const { customer } = value;
  return typeof value.id === "string" && value.id.length > 0
    && typeof value.createdAt === "string" && Number.isFinite(Date.parse(value.createdAt))
    && typeof customer.name === "string"
    && typeof customer.email === "string"
    && typeof customer.phone === "string"
    && typeof customer.address === "string"
    && value.items.length > 0
    && value.items.every((item) => isRecord(item)
      && Number.isSafeInteger(item.id) && Number(item.id) > 0
      && typeof item.title === "string"
      && typeof item.price === "number" && Number.isFinite(item.price) && item.price >= 0
      && Number.isSafeInteger(item.quantity) && Number(item.quantity) > 0
      && isSafeThumbnail(item.thumbnail))
    && typeof value.subtotal === "number" && Number.isFinite(value.subtotal) && value.subtotal >= 0
    && typeof value.shipping === "number" && Number.isFinite(value.shipping) && value.shipping >= 0
    && typeof value.total === "number" && Number.isFinite(value.total) && value.total >= 0
    && typeof value.status === "string";
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<SavedOrder[]>([]);
  const [ready, setReady] = useState(false);
  const [clearError, setClearError] = useState("");
  useEffect(() => {
    try {
      const parsed: unknown = JSON.parse(localStorage.getItem("nexora-orders") || "[]");
      if (!Array.isArray(parsed)) throw new Error("Saved order history must be a list.");
      const validOrders = parsed.filter(isSavedOrder);
      if (validOrders.length !== parsed.length) {
        console.warn("Ignored invalid entries in the saved order history.");
      }
      setOrders(validOrders);
    } catch (error) {
      console.error("Could not load saved order history:", error);
      setOrders([]);
    } finally {
      setReady(true);
    }
  }, []);

  function clearHistory() {
    try {
      localStorage.removeItem("nexora-orders");
      setOrders([]);
      setClearError("");
    } catch (error) {
      console.error("Could not clear saved order history:", error);
      setClearError("Saved order history could not be cleared. Please check your browser storage settings.");
    }
  }

  return <><Navbar /><main className="site-container min-h-[560px] py-12"><p className="section-kicker">YOUR ACTIVITY</p><h1 className="section-title mt-3">Checkout history</h1><p className="mt-2 text-sm text-stone-500">These summaries are stored only in this browser. They are not submitted orders and are not available to the store or on other devices.</p>{clearError && <p role="alert" className="mt-3 text-sm text-rose-600">{clearError}</p>}{ready && orders.length > 0 && <div className="mt-5 flex justify-end"><button type="button" onClick={clearHistory} className="inline-flex items-center gap-2 text-xs font-semibold text-rose-600 hover:text-rose-700"><Trash2 size={14} /> Clear local checkout history</button></div>}{!ready ? <div className="py-20 text-center text-sm text-stone-500">Loading history…</div> : orders.length === 0 ? <div className="empty-state mt-8"><PackageCheck className="mx-auto text-[#8b7552]" size={36} /><h2 className="mt-4 text-xl font-bold">No checkout summaries yet</h2><p className="mt-2 text-sm text-stone-500">Your browser-local checkout summaries will appear here.</p><Link href="/products" className="primary-button mx-auto mt-6"><ShoppingBag size={16} /> Explore products</Link></div> : <div className="mt-8 space-y-5">{orders.map((order) => <article key={order.id} className="rounded-2xl border border-stone-100 p-5 sm:p-7"><div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-100 pb-4"><div><p className="text-xs text-stone-400">Local reference</p><h2 className="mt-1 font-bold">{order.id}</h2><p className="mt-1 text-xs text-stone-500">{new Date(order.createdAt).toLocaleString()}</p></div><span className="rounded-full bg-amber-50 px-3 py-1 text-[11px] font-semibold text-amber-700">Summary · Not submitted</span></div><div className="mt-4 space-y-3">{order.items.map((item) => <div key={item.id} className="flex items-center gap-3"><div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-stone-50"><Image src={item.thumbnail} alt={item.title} fill sizes="56px" className="object-contain p-1" /></div><div className="min-w-0 flex-1"><p className="line-clamp-1 text-sm font-semibold">{item.title}</p><p className="text-xs text-stone-500">Qty {item.quantity}</p></div><p className="text-sm font-semibold">${(item.price * item.quantity).toFixed(2)}</p></div>)}</div><div className="mt-5 flex justify-between border-t border-stone-100 pt-4 text-sm"><span className="text-stone-500">Total (including shipping)</span><strong>${Number(order.total).toFixed(2)}</strong></div><details className="mt-4 text-xs text-stone-500"><summary className="cursor-pointer font-semibold text-stone-700">Delivery details saved in this browser</summary><p className="mt-3">{order.customer.name}</p><p>{order.customer.email} · {order.customer.phone}</p><p className="mt-1">{order.customer.address}</p></details></article>)}</div>}</main><Footer /></>;
}
