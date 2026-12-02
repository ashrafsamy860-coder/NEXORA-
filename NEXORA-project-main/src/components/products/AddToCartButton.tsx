"use client";
import { ShoppingBag, Check } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { MAX_CART_QUANTITY, type Product } from "@/types/product";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { addToCart } from "@/features/cart/cartSlice";
export default function AddToCartButton({ product, compact = false }: { product: Product; compact?: boolean }) {
 const dispatch = useAppDispatch();
 const quantity = useAppSelector((state) => state.cart.items.find((line) => line.product.id === product.id)?.quantity ?? 0);
 const [added, setAdded] = useState(false);
 const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);
 const maxQuantity = Math.min(product.stock, MAX_CART_QUANTITY);

 useEffect(() => () => {
  if (timeout.current) clearTimeout(timeout.current);
 }, []);

 const unavailable = maxQuantity < 1;
 const atLimit = quantity >= maxQuantity;
 return <button disabled={unavailable || atLimit} onClick={() => {
  dispatch(addToCart(product));
  setAdded(true);
  if (timeout.current) clearTimeout(timeout.current);
  timeout.current = setTimeout(() => setAdded(false), 1300);
 }} className={`${compact ? "add-icon" : "primary-button w-full"} disabled:cursor-not-allowed disabled:opacity-50`}>
  {added ? <Check size={17}/> : <ShoppingBag size={17}/>}<span>{unavailable ? "Out of stock" : atLimit ? "Maximum reached" : added ? "Added to bag" : compact ? "Add" : "Add to bag"}</span>
 </button>;
}
