import { formatPrice } from "../format";
import { getMaxCartQuantity, useCartStore } from "../store/cartStore";
import type { Product } from "../types";
import { CartIcon, StarIcon } from "./Icons";

interface ProductCardProps {
  product: Product;
  onAddToCart: (product: Product) => void;
  onQuickView: (product: Product) => void;
}

export function ProductCard({ product, onAddToCart, onQuickView }: ProductCardProps) {
  const inCart = useCartStore((s) => s.items.find((i) => i.id === product.id)?.quantity ?? 0);
  const maxStock = getMaxCartQuantity(product);
  const outOfStock = maxStock <= 0;
  const atMaxInCart = !outOfStock && inCart >= maxStock;
  const headingId = `product-${product.id}-name`;

  return (
    <li>
      <article
        aria-labelledby={headingId}
        className="group flex h-full flex-col overflow-hidden rounded-lg border border-[#e3e9f0] bg-white hover:border-[#0072bc]"
      >
        <div className="relative overflow-hidden bg-[#f4f7fb]">
          <button
            type="button"
            onClick={() => onQuickView(product)}
            aria-label={`Quick view ${product.name}`}
            className="block w-full focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#12233a]"
          >
            <img
              src={product.image}
              alt={product.name}
              loading="lazy"
              onError={(e) => {
                if (product.fallbackImage && e.currentTarget.src !== product.fallbackImage) {
                  e.currentTarget.src = product.fallbackImage;
                }
              }}
              className="aspect-square w-full object-cover"
            />
          </button>

          {product.badge && (
            <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-[#0072bc] px-2.5 py-1 text-[10px] font-semibold text-white">
              {product.badge}
            </span>
          )}

          <button
            type="button"
            onClick={() => onQuickView(product)}
            className="absolute bottom-3 right-3 rounded-full border border-[#c9d8e8] bg-white/95 px-3 py-1 text-[11px] font-semibold text-[#12233a] opacity-0 shadow-xs backdrop-blur-xs transition group-hover:opacity-100 focus-visible:opacity-100"
          >
            Quick view
          </button>
        </div>

        <div className="flex flex-1 flex-col p-3 sm:p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-semibold text-[#66768c]">
              {product.category}
            </p>
            {product.rating !== undefined && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#33465f]">
                <StarIcon className="h-3.5 w-3.5 text-[#0072bc]" />
                {product.rating.toFixed(1)}
                {product.reviewCount ? (
                  <span className="font-normal text-[#718096]">({product.reviewCount})</span>
                ) : null}
              </span>
            )}
          </div>

          <h3 id={headingId} className="mt-1.5 text-base font-bold tracking-tight text-[#12233a]">
            <button
              type="button"
              onClick={() => onQuickView(product)}
              className="text-left transition hover:text-[#0072bc]"
            >
              {product.name}
            </button>
          </h3>

          {product.colorway && (
            <p className="mt-0.5 text-xs font-medium text-[#718096]">{product.colorway}</p>
          )}

          <div className="mt-auto flex flex-wrap items-baseline gap-x-2 pt-3">
            <p className="text-lg font-bold text-[#0072bc]">
              {formatPrice(product.price)}
            </p>
            {product.originalPrice && (
              <span className="text-xs text-[#8b99ab] line-through">
                {formatPrice(product.originalPrice)}
              </span>
            )}
            {product.originalPrice && (
              <span className="text-xs font-bold text-[#1a7f45]">
                {Math.round((1 - product.price / product.originalPrice) * 100)}% off
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={outOfStock || atMaxInCart}
            onClick={() => onAddToCart(product)}
            aria-label={`Add ${product.name} to cart`}
            className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#0072bc] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0b4f99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#12233a] disabled:cursor-not-allowed disabled:bg-[#9aa9bc]"
          >
            <CartIcon className="h-4 w-4" />
            <span>
              {outOfStock
                ? "Out of stock"
                : atMaxInCart
                  ? `Max in cart (${inCart}/${maxStock})`
                  : `Add to cart${inCart > 0 ? ` (${inCart} in cart)` : ""}`}
            </span>
          </button>
        </div>
      </article>
    </li>
  );
}
