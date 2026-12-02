"use client";

import Link from "next/link";
import { useState } from "react";
import { CheckCircle2, LockKeyhole } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { clearCart } from "@/features/cart/cartSlice";

type CheckoutItem = {
  id: number;
  title: string;
  thumbnail: string;
  price: number;
  quantity: number;
};

type CheckoutResult = {
  orderNumber: string;
  status: "LOCAL_ONLY_NOT_SUBMITTED";
  subtotal: number;
  shipping: number;
  total: number;
  createdAt: string;
  items: CheckoutItem[];
  message: string;
};

type SavedCheckout = {
  id: string;
  createdAt: string;
  customer: { name: string; email: string; phone: string; address: string };
  items: CheckoutItem[];
  subtotal: number;
  shipping: number;
  total: number;
  status: string;
};

const money = (value: number) => `$${value.toFixed(2)}`;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isCheckoutItem(value: unknown): value is CheckoutItem {
  return isRecord(value)
    && Number.isSafeInteger(value.id) && Number(value.id) > 0
    && typeof value.title === "string"
    && typeof value.thumbnail === "string"
    && typeof value.price === "number" && Number.isFinite(value.price) && value.price >= 0
    && Number.isSafeInteger(value.quantity) && Number(value.quantity) > 0;
}

function isCheckoutResult(value: unknown): value is CheckoutResult {
  return isRecord(value)
    && typeof value.orderNumber === "string"
    && value.status === "LOCAL_ONLY_NOT_SUBMITTED"
    && typeof value.subtotal === "number" && Number.isFinite(value.subtotal) && value.subtotal >= 0
    && typeof value.shipping === "number" && Number.isFinite(value.shipping) && value.shipping >= 0
    && typeof value.total === "number" && Number.isFinite(value.total) && value.total >= 0
    && typeof value.createdAt === "string" && Number.isFinite(Date.parse(value.createdAt))
    && Array.isArray(value.items) && value.items.every(isCheckoutItem)
    && typeof value.message === "string";
}

function getErrorMessage(value: unknown): string | null {
  return isRecord(value) && typeof value.error === "string" ? value.error : null;
}

export default function CheckoutPage() {
  const items = useAppSelector((state) => state.cart.items);
  const dispatch = useAppDispatch();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [result, setResult] = useState<CheckoutResult | null>(null);
  const [storageError, setStorageError] = useState("");
  const [historyWarning, setHistoryWarning] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const subtotal = items.reduce(
    (sum, line) => sum + line.product.price * (1 - line.product.discountPercentage / 100) * line.quantity,
    0,
  );
  const shipping = subtotal === 0 || subtotal >= 100 ? 0 : 7.5;
  const total = subtotal + shipping;

  async function placeOrder(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!items.length || submitting) return;
    setSubmitting(true);
    setStorageError("");
    setHistoryWarning("");

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map(({ product, quantity }) => ({ productId: product.id, quantity })),
        }),
      });
      const payload: unknown = await response.json();
      if (!response.ok) {
        throw new Error(getErrorMessage(payload) ?? "Unable to validate your checkout.");
      }
      if (!isCheckoutResult(payload)) {
        throw new Error("The checkout service returned an invalid response. Please try again.");
      }

      const savedCheckout: SavedCheckout = {
        id: payload.orderNumber,
        createdAt: payload.createdAt,
        customer: { name, email, phone, address },
        items: payload.items,
        subtotal: payload.subtotal,
        shipping: payload.shipping,
        total: payload.total,
        status: payload.status,
      };

      let savedLocally = false;
      try {
        const stored: unknown = JSON.parse(localStorage.getItem("nexora-orders") ?? "[]");
        if (!Array.isArray(stored)) {
          throw new Error("Saved checkout history is not a valid list.");
        }
        localStorage.setItem("nexora-orders", JSON.stringify([savedCheckout, ...stored].slice(0, 50)));
        savedLocally = true;
      } catch (error) {
        console.error("Could not save checkout summary in this browser:", error);
        setHistoryWarning("This summary could not be saved in browser storage. Keep the reference below; the store does not retain it.");
      }

      setResult(payload);
      if (savedLocally) dispatch(clearCart());
    } catch (error) {
      setStorageError(error instanceof Error ? error.message : "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (result) {
    return (
      <>
        <Navbar />
        <main className="site-container grid min-h-[560px] place-content-center px-4 text-center">
          <CheckCircle2 className="mx-auto text-emerald-500" size={58} />
          <p className="section-kicker mt-6">CHECKOUT SUMMARY</p>
          <h1 className="mt-3 text-3xl font-black">Thank you, {name.split(" ")[0]}!</h1>
          <p className="mt-3 max-w-lg text-sm leading-7 text-stone-500">
            {historyWarning
              ? "Your checkout was validated, but its summary could not be saved in this browser. No order was submitted to the store, inventory was not reserved, and no payment was processed."
              : "Your checkout summary is saved only in this browser. No order was submitted to the store, inventory was not reserved, and no payment was processed."}
          </p>
          <div className="mt-6 rounded-xl border border-stone-200 bg-stone-50 px-6 py-4">
            <p className="text-xs text-stone-500">Local reference</p>
            <p className="mt-1 font-bold tracking-wider">{result.orderNumber}</p>
            <p className="mt-3 text-sm font-semibold">Verified total: {money(result.total)}</p>
          </div>
          {historyWarning && <p role="alert" className="mt-4 max-w-lg text-sm text-rose-600">{historyWarning}</p>}
          <div className="mt-7 flex justify-center">
            <Link href="/products" className="inline-flex items-center justify-center rounded-full border border-stone-200 px-6 py-3 text-xs font-bold transition hover:border-stone-400">
              Continue shopping
            </Link>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Navbar />
      <main className="site-container min-h-[560px] py-12">
        <p className="section-kicker">ALMOST YOURS</p>
        <h1 className="section-title mt-3">Checkout</h1>
        {items.length === 0 ? (
          <div className="empty-state mt-8">
            <p className="font-bold">Your bag is empty.</p>
            <Link href="/products" className="primary-button mx-auto mt-5">Browse products</Link>
          </div>
        ) : (
          <div className="mt-9 grid gap-8 lg:grid-cols-[1fr_350px]">
            <form onSubmit={placeOrder} className="rounded-2xl border border-stone-100 p-6 sm:p-8">
              <h2 className="text-lg font-bold">Shipping details</h2>
              <p className="mt-2 text-xs leading-5 text-stone-500">
                Product prices and availability are checked by the store. A checkout summary is saved
                in this browser only; the store does not receive an order or process payment.
              </p>
              <div className="mt-7 grid gap-5">
                <label className="form-label">Full name<input required minLength={2} maxLength={80} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" className="form-input" /></label>
                <label className="form-label">Email address<input required type="email" maxLength={120} autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" className="form-input" /></label>
                <label className="form-label">Phone number<input required type="tel" minLength={7} maxLength={24} autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="+20 ..." className="form-input" /></label>
                <label className="form-label">Delivery address<textarea required minLength={8} maxLength={300} autoComplete="street-address" value={address} onChange={(event) => setAddress(event.target.value)} placeholder="Street, city, country" rows={3} className="form-input" /></label>
              </div>
              {storageError && <p role="alert" className="mt-4 text-sm text-rose-600">{storageError}</p>}
              <button disabled={submitting} className="primary-button mt-7 w-full disabled:cursor-not-allowed disabled:opacity-60" type="submit">
                <LockKeyhole size={16} /> {submitting ? "Checking details…" : "Prepare checkout summary"}
              </button>
              <p className="mt-3 text-center text-[10px] text-stone-400">Local summary only · No order submission or payment</p>
            </form>
            <aside className="h-fit rounded-2xl border border-stone-100 p-6">
              <h2 className="font-bold">Order summary</h2>
              {items.map((line) => (
                <div key={line.product.id} className="mt-4 flex justify-between gap-3 text-xs">
                  <span className="line-clamp-2 text-stone-500">{line.quantity} × {line.product.title}</span>
                  <strong>{money(line.product.price * (1 - line.product.discountPercentage / 100) * line.quantity)}</strong>
                </div>
              ))}
              <div className="mt-6 space-y-3 border-t border-stone-100 pt-5 text-sm">
                <div className="flex justify-between text-stone-500"><span>Subtotal</span><span>{money(subtotal)}</span></div>
                <div className="flex justify-between text-stone-500"><span>Shipping</span><span>{shipping === 0 ? "Free" : money(shipping)}</span></div>
                <div className="flex justify-between border-t border-stone-100 pt-4 font-bold text-stone-900"><span>Total</span><span>{money(total)}</span></div>
              </div>
            </aside>
          </div>
        )}
      </main>
      <Footer />
    </>
  );
}
