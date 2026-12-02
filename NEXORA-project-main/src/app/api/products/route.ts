import { NextResponse } from "next/server";
import { getProductsByIds } from "@/lib/api";

const MAX_PRODUCT_IDS = 500;

export async function GET(request: Request) {
  const rawIds = new URL(request.url).searchParams.get("ids");
  if (!rawIds) {
    return NextResponse.json({ error: "Provide one or more product IDs." }, { status: 400 });
  }

  const ids = rawIds.split(",").map(Number);
  if (
    ids.length > MAX_PRODUCT_IDS ||
    ids.some((id) => !Number.isSafeInteger(id) || id <= 0)
  ) {
    return NextResponse.json({ error: "Product IDs are invalid." }, { status: 400 });
  }

  try {
    const products = await getProductsByIds([...new Set(ids)]);
    return NextResponse.json({ products });
  } catch (error) {
    console.error("Wishlist product lookup failed:", error);
    return NextResponse.json({ error: "Saved products could not be loaded." }, { status: 500 });
  }
}
