// src/shop/cart.js
// The catalogue cart, shared by the catalogue and the event pages: a list of item ids kept on
// this device. Checkout happens in the catalogue.
const CART_KEY = "shopCart";
const EVENT = "shopcart";

export function loadCart() {
  try {
    const v = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export function saveCart(ids) {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(ids));
  } catch {
    /* private window: the cart just isn't kept */
  }
  window.dispatchEvent(new Event(EVENT));
}

export const onCartChange = (fn) => {
  window.addEventListener(EVENT, fn);
  return () => window.removeEventListener(EVENT, fn);
};
