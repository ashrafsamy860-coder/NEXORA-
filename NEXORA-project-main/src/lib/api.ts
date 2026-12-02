import { departments } from "@/lib/departments";
import { fallbackProducts } from "@/lib/fallback-products";
import type { Product, ProductsResponse } from "@/types/product";

const PRODUCTS_URL = "https://dummyjson.com/products?limit=0";
const REVALIDATE_SECONDS = 300;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function toProduct(value: unknown): Product | null {
  if (!isRecord(value)) return null;
  const { id, title, description, category, price, discountPercentage, rating, stock, brand, thumbnail, images } = value;
  if (
    !Number.isSafeInteger(id) || Number(id) <= 0
    || typeof title !== "string" || typeof description !== "string" || typeof category !== "string"
    || typeof price !== "number" || !Number.isFinite(price) || price < 0
    || typeof discountPercentage !== "number" || !Number.isFinite(discountPercentage)
    || discountPercentage < 0 || discountPercentage > 100
    || typeof rating !== "number" || !Number.isFinite(rating)
    || !Number.isSafeInteger(stock) || Number(stock) < 0
    || (brand !== undefined && typeof brand !== "string")
    || typeof thumbnail !== "string" || thumbnail.length === 0
  ) {
    return null;
  }

  const productImages = Array.isArray(images)
    ? images.filter((image): image is string => typeof image === "string" && image.length > 0)
    : [];
  return {
    id: Number(id),
    title,
    description,
    category,
    price,
    discountPercentage,
    rating,
    stock: Number(stock),
    ...(typeof brand === "string" && brand.length > 0 ? { brand } : {}),
    thumbnail,
    images: productImages.length > 0 ? productImages : [thumbnail],
  };
}

async function loadProducts(): Promise<Product[]> {
  try {
    const response = await fetch(PRODUCTS_URL, {
      next: { revalidate: REVALIDATE_SECONDS },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) {
      throw new Error(`DummyJSON returned ${response.status} ${response.statusText}.`);
    }

    const payload: unknown = await response.json();
    if (!isRecord(payload) || !Array.isArray(payload.products)) {
      throw new Error("DummyJSON returned an invalid product catalogue.");
    }

    const products = payload.products
      .map(toProduct)
      .filter((product): product is Product => product !== null);
    if (products.length === 0) {
      throw new Error("DummyJSON returned no valid products.");
    }
    return products;
  } catch (error) {
    console.error("Product catalogue request failed; using the local fallback catalogue.", error);
    return fallbackProducts;
  }
}

export async function getProducts(limit = 194): Promise<ProductsResponse> {
  const products = await loadProducts();
  const safeLimit = Math.min(Math.max(Math.trunc(limit), 1), 500);
  return { products: products.slice(0, safeLimit), total: products.length, skip: 0, limit: safeLimit };
}

export async function getFeaturedProducts(limit = 8): Promise<Product[]> {
  const products = await loadProducts();
  const perDepartment = Math.ceil(limit / departments.length);
  const groups = departments.map((department) =>
    products
      .filter((product) => department.categories.includes(product.category))
      .sort((a, b) => b.rating - a.rating || a.id - b.id)
      .slice(0, perDepartment),
  );
  return Array.from({ length: perDepartment }, (_, index) =>
    groups.map((group) => group[index]).filter((product): product is Product => product !== undefined),
  ).flat().slice(0, limit);
}

export async function getProduct(id: string): Promise<Product | null> {
  const productId = Number(id);
  if (!Number.isSafeInteger(productId) || productId <= 0) return null;
  const products = await loadProducts();
  return products.find((product) => product.id === productId) ?? null;
}

export async function getProductsByIds(ids: number[]): Promise<Product[]> {
  if (ids.length === 0) return [];
  const requestedIds = new Set(ids);
  const products = await loadProducts();
  return products.filter((product) => requestedIds.has(product.id));
}

export async function getCategories(): Promise<string[]> {
  const products = await loadProducts();
  return [...new Set(products.map((product) => product.category))].sort((a, b) => a.localeCompare(b));
}

export async function getDepartmentProducts(slug: string): Promise<Product[]> {
  const department = departments.find((item) => item.slug === slug);
  if (!department) return [];
  const products = await loadProducts();
  return products.filter((product) => department.categories.includes(product.category));
}
