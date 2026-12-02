import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { MAX_CART_QUANTITY, type CartLine, type Product } from "@/types/product";
interface CartState { items: CartLine[]; }
const initialState: CartState = { items: [] };
const cartSlice = createSlice({
  name: "cart", initialState,
  reducers: {
    hydrateCart: (_state, action: PayloadAction<CartLine[]>) => ({ items: action.payload }),
    addToCart: (state, action: PayloadAction<Product>) => {
      if (action.payload.stock < 1) return;
      const line = state.items.find(x => x.product.id === action.payload.id);
      if (line) {
        line.product = action.payload;
        line.quantity = Math.min(line.quantity + 1, line.product.stock, MAX_CART_QUANTITY);
      }
      else state.items.push({ product: action.payload, quantity: 1 });
    },
    removeFromCart: (state, action: PayloadAction<number>) => {
      state.items = state.items.filter(x => x.product.id !== action.payload);
    },
    setQuantity: (state, action: PayloadAction<{id: number; quantity: number}>) => {
      const line = state.items.find(x => x.product.id === action.payload.id);
      if (!line || !Number.isSafeInteger(action.payload.quantity)) return;
      const maxQuantity = Math.min(line.product.stock, MAX_CART_QUANTITY);
      if (maxQuantity < 1) {
        state.items = state.items.filter((item) => item.product.id !== action.payload.id);
        return;
      }
      line.quantity = Math.max(1, Math.min(action.payload.quantity, maxQuantity));
    },
    clearCart: state => { state.items = []; }
  }
});
export const { hydrateCart, addToCart, removeFromCart, setQuantity, clearCart } = cartSlice.actions;
export default cartSlice.reducer;
