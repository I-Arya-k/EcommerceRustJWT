import { useEffect, useRef, useState } from "react";
import { formatPrice } from "../format";
import { getMaxCartQuantity, useCartStore } from "../store/cartStore";
import type { Product } from "../types";
import { CartIcon, CheckIcon, CloseIcon, StarIcon } from "./Icons";

interface QuickViewModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (product: Product, quantity: number) => void;
}

export function QuickViewModal({ product, onClose, onAddToCart }: QuickViewModalProps) {
  const [quantity, setQuantity] = useState(1);
  const closeRef = useRef<HTMLButtonElement>(null);
  const inCart = useCartStore((s) =>
    product ? (s.items.find((i) => i.id === product.id)?.quantity ?? 0) : 0,
  );

  useEffect(() => {
    if (!product) return;
    setQuantity(1);
    const id = requestAnimationFrame(() => closeRef.current?.focus());
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      cancelAnimationFrame(id);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [product, onClose]);

  if (!product) return null;

  const maxStock = getMaxCartQuantity(product);
  const remainingAvailable = Number.isFinite(maxStock)
    ? Math.max(0, maxStock - inCart)
    : Number.POSITIVE_INFINITY;
  const outOfStock = maxStock <= 0;
  const atMaxInCart = !outOfStock && remainingAvailable <= 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#12233a]/55 p-4 backdrop-blur-sm"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-view-title"
        className="relative grid w-full max-w-3xl overflow-hidden rounded-xl border border-[#e3e9f0] bg-white shadow-2xl md:grid-cols-2"
      >
        <div className="relative flex items-center justify-center bg-[#f4f7fb] p-6">
          <img
            src={product.image}
            alt={product.name}
            onError={(e) => {
              if (product.fallbackImage && e.currentTarget.src !== product.fallbackImage) {
                e.currentTarget.src = product.fallbackImage;
              }
            }}
            className="aspect-[4/3] w-full rounded-2xl object-cover"
          />
          {product.badge && (
            <span className="absolute left-6 top-6 rounded-full bg-[#0072bc] px-3 py-1 text-[11px] font-semibold text-white">
              {product.badge}
            </span>
          )}
        </div>

        <div className="flex flex-col p-6 sm:p-8">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold text-[#0072bc]">
                {product.category}
              </p>
              <h2 id="quick-view-title" className="mt-1 text-2xl font-bold tracking-tight text-[#12233a]">
                {product.name}
              </h2>
            </div>
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              aria-label="Close quick view"
              className="rounded-full p-2 text-[#5b6b80] transition hover:bg-[#f4f7fb] hover:text-[#12233a]"
            >
              <CloseIcon />
            </button>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-[#5b6b80]">
            {product.colorway && <span className="font-medium text-[#12233a]">{product.colorway}</span>}
            {product.sku && <span>SKU: {product.sku}</span>}
            {product.stock !== undefined && (
              <span
                className={`font-semibold ${
                  product.stock > 0 ? "text-[#1a7f45]" : "text-[#A13B28]"
                }`}
              >
                {product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}
              </span>
            )}
            {product.rating !== undefined && (
              <span className="inline-flex items-center gap-1 font-semibold text-[#12233a]">
                <StarIcon className="h-3.5 w-3.5 text-[#0072bc]" />
                {product.rating.toFixed(1)} ({product.reviewCount ?? 0} reviews)
              </span>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-baseline gap-2.5">
            <span className="text-2xl font-bold text-[#12233a]">{formatPrice(product.price)}</span>
            {product.originalPrice && (
              <span className="text-sm text-[#8b99ab] line-through">
                {formatPrice(product.originalPrice)}
              </span>
            )}
            {typeof product.stock === "number" && (
              <span
                className={`ml-auto rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  outOfStock
                    ? "bg-[#fff1f0] text-[#b42318]"
                    : product.stock <= 5
                      ? "bg-[#fff8e6] text-[#8c5a00]"
                      : "bg-[#eaf7ef] text-[#1a7f45]"
                }`}
              >
                {outOfStock
                  ? "Out of stock"
                  : `${product.stock} in stock${inCart > 0 ? ` (${inCart} in cart)` : ""}`}
              </span>
            )}
          </div>

          <p className="mt-4 text-sm leading-relaxed text-[#4f5f75]">
            {product.longDescription ?? product.description}
          </p>

          {product.specs && product.specs.length > 0 && (
            <ul className="mt-5 space-y-2 border-t border-[#ECE8E0] pt-4 text-xs font-medium text-[#33465f]">
              {product.specs.map((spec) => (
                <li key={spec} className="flex items-center gap-2">
                  <CheckIcon className="h-3.5 w-3.5 text-[#0072bc]" />
                  <span>{spec}</span>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-auto flex items-center gap-3 pt-6">
            <div className="inline-flex items-center rounded-full border border-[#c9d8e8] bg-[#ffffff] px-2 py-1">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease selected quantity"
                className="flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold text-[#12233a] hover:bg-white"
              >
                −
              </button>
              <span className="w-8 text-center text-sm font-semibold">{quantity}</span>
              <button
                type="button"
                disabled={
                  outOfStock ||
                  atMaxInCart ||
                  (Number.isFinite(remainingAvailable) && quantity >= remainingAvailable)
                }
                onClick={() =>
                  setQuantity((q) =>
                    Number.isFinite(remainingAvailable)
                      ? Math.min(Math.max(1, remainingAvailable), q + 1)
                      : q + 1,
                  )
                }
                aria-label="Increase selected quantity"
                className="flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold text-[#12233a] hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                +
              </button>
            </div>

            <button
              type="button"
              disabled={outOfStock || atMaxInCart}
              onClick={() => {
                const allowedQty = Number.isFinite(remainingAvailable)
                  ? Math.min(quantity, remainingAvailable)
                  : quantity;
                if (allowedQty <= 0) return;
                onAddToCart(product, allowedQty);
                onClose();
              }}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#0072bc] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#0b4f99] disabled:cursor-not-allowed disabled:bg-[#9aa9bc]"
            >
              <CartIcon className="h-4 w-4 shrink-0" />
              <span>
                {outOfStock
                  ? "Out of stock"
                  : atMaxInCart
                    ? `Max in cart (${inCart}/${maxStock})`
                    : "Add to cart"}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
