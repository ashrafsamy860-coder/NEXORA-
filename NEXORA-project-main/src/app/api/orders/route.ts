import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getProductsByIds } from "@/lib/api";
import { MAX_CART_QUANTITY } from "@/types/product";

export const runtime = "nodejs";

type CheckoutItem = {
  id: number;
  title: string;
  thumbnail: string;
  price: number;
  quantity: number;
};

const orderSchema = z.object({
  items: z.array(z.object({
    productId: z.number().int().positive(),
    quantity: z.number().int().min(1).max(MAX_CART_QUANTITY),
  })).min(1).max(50).superRefine((items, context) => {
    const quantities = new Map<number, number>();
    items.forEach((item, index) => {
      const total = (quantities.get(item.productId) ?? 0) + item.quantity;
      quantities.set(item.productId, total);
      if (total > MAX_CART_QUANTITY) {
        context.addIssue({
          code: "custom",
          path: [index, "quantity"],
          message: `A product cannot be checked out more than ${MAX_CART_QUANTITY} times.`,
        });
      }
    });
  }),
}).strict();

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request." }, { status: 400 });
  }

  const parsed = orderSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please check the customer and cart details.", details: z.flattenError(parsed.error) },
      { status: 422 },
    );
  }

  try {
    const quantities = new Map<number, number>();
    for (const item of parsed.data.items) {
      quantities.set(item.productId, (quantities.get(item.productId) ?? 0) + item.quantity);
    }

    const products = await getProductsByIds([...quantities.keys()]);
    if (products.length !== quantities.size) {
      return NextResponse.json(
        { error: "One or more products are unavailable. Refresh your cart." },
        { status: 409 },
      );
    }

    let subtotalCents = 0;
    let insufficientStock: string | null = null;
    const items: CheckoutItem[] = [];
    for (const product of products) {
      const quantity = quantities.get(product.id);
      if (quantity === undefined) {
        throw new Error(`Missing requested quantity for product ${product.id}.`);
      }
      if (product.stock < quantity) {
        insufficientStock = product.title;
        continue;
      }

      const unitPriceCents = Math.round(
        product.price * (1 - product.discountPercentage / 100) * 100,
      );
      subtotalCents += unitPriceCents * quantity;
      items.push({
        id: product.id,
        title: product.title,
        thumbnail: product.thumbnail,
        price: unitPriceCents / 100,
        quantity,
      });
    }

    if (insufficientStock) {
      return NextResponse.json(
        { error: `${insufficientStock} does not have enough available stock.` },
        { status: 409 },
      );
    }

    const shippingCents = subtotalCents === 0 || subtotalCents >= 10_000 ? 0 : 750;
    const totalCents = subtotalCents + shippingCents;
    const orderNumber = `NX-${randomUUID().toUpperCase()}`;
    const createdAt = new Date().toISOString();
    return NextResponse.json({
      orderNumber,
      status: "LOCAL_ONLY_NOT_SUBMITTED",
      subtotal: subtotalCents / 100,
      shipping: shippingCents / 100,
      total: totalCents / 100,
      createdAt,
      items,
      message: "Checkout summary prepared. No order has been submitted or stored by the store.",
    }, { status: 201 });
  } catch (error) {
    console.error("Checkout validation failed:", error);
    const message = isRecord(error) && typeof error.message === "string"
      ? error.message
      : "We couldn't validate your checkout. Please try again.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
