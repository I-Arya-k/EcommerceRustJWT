import { formatPrice } from "../format";
import { getMaxCartQuantity, useCartStore } from "../store/cartStore";
import { useCompareStore } from "../store/compareStore";
import type { Product, TaxSettings } from "../types";
import { resolveProductTax } from "../utils/tax";
import { CartIcon, StarIcon } from "./Icons";

interface ProductCardProps {
  product: Product;
  taxSettings?: TaxSettings | null;
  onAddToCart: (product: Product) => void;
  onQuickView: (product: Product) => void;
  onNotify?: (message: string) => void;
  variant?: "catalog" | "showcase";
  listItemClassName?: string;
  rankBadge?: string;
}

export function ProductCard({
  product,
  taxSettings = null,
  onAddToCart,
  onQuickView,
  onNotify,
  variant = "catalog",
  listItemClassName = "",
  rankBadge,
}: ProductCardProps) {
  const inCart = useCartStore(
    (s) => s.items.find((i) => String(i.id) === String(product.id))?.quantity ?? 0,
  );
  const decrease = useCartStore((s) => s.decrease);
  const isComparing = useCompareStore((s) =>
    s.compareIds.includes(String(product.id)),
  );
  const toggleCompare = useCompareStore((s) => s.toggleCompare);

  const maxStock = getMaxCartQuantity(product);
  const outOfStock = maxStock <= 0;
  const atMaxInCart = !outOfStock && inCart >= maxStock;
  const headingId =
    variant === "catalog"
      ? `product-${product.id}-name`
      : `showcase-${product.id}-name`;

  const discountPct =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round((1 - product.price / product.originalPrice) * 100)
      : 0;

  const emiMonthly = product.price >= 10000 ? Math.round(product.price / 12) : 0;
  const taxInfo = resolveProductTax(product, 1, taxSettings);
  const featureLine =
    product.sku ||
    (product.description &&
    !product.description.toLowerCase().startsWith(product.name.toLowerCase())
      ? product.description
      : "");

  const handleCompareClick = () => {
    const res = toggleCompare(product);
    if (res.limitReached) {
      onNotify?.("You can compare up to 3 products at a time.");
    } else if (res.added) {
      onNotify?.(`Added ${product.name} to comparison.`);
    }
  };

  const ContainerTag = variant === "catalog" ? "article" : "div";
  const addAriaLabel =
    variant === "catalog"
      ? `Add ${product.name} to cart`
      : `Quick buy ${product.name}`;
  const viewAriaLabel =
    variant === "catalog"
      ? `Quick view ${product.name}`
      : `View details of ${product.name}`;

  return (
    <li className={listItemClassName}>
      <ContainerTag
        aria-labelledby={headingId}
        className="group flex h-full flex-col rounded-xl border border-[#E2E8F0] bg-white p-2.5 transition duration-200 hover:-translate-y-0.5 hover:border-[#00529B]/50 hover:shadow-[0_12px_28px_-14px_rgba(0,82,155,0.22)] sm:p-4"
      >
        {/* Product Photo Frame */}
        <div className="relative overflow-hidden rounded-lg border border-[#F1F5F9] bg-[#F8FAFC]">
          <button
            type="button"
            onClick={() => onQuickView(product)}
            aria-label={viewAriaLabel}
            className="block aspect-square w-full overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F4683] sm:aspect-[4/3]"
          >
            <img
              src={product.image}
              alt={product.name}
              loading="lazy"
              onError={(e) => {
                if (
                  product.fallbackImage &&
                  e.currentTarget.src !== product.fallbackImage
                ) {
                  e.currentTarget.src = product.fallbackImage;
                }
              }}
              className="h-full w-full object-cover transition duration-300 ease-out group-hover:scale-[1.05]"
            />
          </button>

          {rankBadge ? (
            <span className="pointer-events-none absolute left-2 top-2 rounded bg-[#00529B] px-2 py-0.5 text-[10px] font-bold text-white shadow-2xs">
              {rankBadge}
            </span>
          ) : discountPct > 0 ? (
            <span className="pointer-events-none absolute left-2 top-2 rounded-md bg-[#F5B82E] px-2 py-0.5 text-[10px] font-extrabold text-[#141C24] shadow-2xs">
              {discountPct}% OFF
            </span>
          ) : product.badge ? (
            <span className="pointer-events-none absolute left-2 top-2 rounded border border-[#E2E8F0] bg-white/95 px-2 py-0.5 text-[10px] font-bold text-[#00529B]">
              {product.badge}
            </span>
          ) : null}

          <div className="absolute right-2 top-2 flex items-center gap-1.5">
            {variant === "catalog" && (
              <button
                type="button"
                onClick={handleCompareClick}
                aria-pressed={isComparing}
                aria-label={
                  isComparing
                    ? `Remove ${product.name} from compare`
                    : `Compare ${product.name}`
                }
                className={`rounded border px-2 py-0.5 text-[10px] font-semibold transition focus-visible:outline-2 focus-visible:outline-[#00529B] ${
                  isComparing
                    ? "border-[#00529B] bg-[#00529B] text-white opacity-100"
                    : "border-[#E2E8F0] bg-white/95 text-[#5A6573] opacity-0 hover:text-[#141C24] group-hover:opacity-100 focus-visible:opacity-100"
                }`}
              >
                {isComparing ? "Comparing" : "Compare"}
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => onQuickView(product)}
            tabIndex={-1}
            className="absolute bottom-2 left-1/2 -translate-x-1/2 translate-y-1 rounded-full border border-[#E2E8F0] bg-white/95 px-3 py-1 text-[11px] font-semibold text-[#00529B] opacity-0 shadow-xs backdrop-blur-xs transition duration-200 hover:bg-[#00529B] hover:text-white group-hover:translate-y-0 group-hover:opacity-100"
          >
            Quick view
          </button>
        </div>

        {/* Details Body */}
        <div className="flex flex-1 flex-col pt-3">
          <div className="flex items-center justify-between gap-2 text-xs text-[#5A6573]">
            <span className="truncate rounded bg-[#EEF4FB] px-2.5 py-0.5 text-[11px] font-bold text-[#0F4683]">
              {product.category}
            </span>
            {product.rating !== undefined && (
              <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#141C24]">
                <StarIcon className="h-3.5 w-3.5 text-[#FFC220]" />
                {product.rating.toFixed(1)}
                {product.reviewCount ? (
                  <span className="font-normal text-[#5A6573]">
                    ({product.reviewCount})
                  </span>
                ) : null}
              </span>
            )}
          </div>

          <h3
            id={headingId}
            className="mt-2 min-h-[3rem] text-base font-bold leading-snug text-[#141C24] sm:mt-2.5 sm:min-h-[3.3rem] sm:text-[18px]"
          >
            <button
              type="button"
              onClick={() => onQuickView(product)}
              className="line-clamp-2 text-left transition hover:text-[#0F4683]"
            >
              {product.name}
            </button>
          </h3>

          {featureLine ? (
            <p className="mt-1 hidden line-clamp-1 text-xs text-[#475569] sm:block sm:text-sm">
              {featureLine}
            </p>
          ) : emiMonthly > 0 ? (
            <p className="mt-1 hidden text-xs font-semibold text-[#0F4683] sm:block sm:text-sm">
              EMI from Rs. {emiMonthly.toLocaleString("en-IN")}/mo
            </p>
          ) : null}

          <div className="mt-auto border-t border-[#F1F5F9] pt-3 sm:pt-3.5">
            <div className="flex items-end justify-between gap-2">
              <div className="min-w-0">
                <div className="flex flex-wrap items-baseline gap-1.5">
                  <span className="text-lg font-extrabold tracking-tight text-[#141C24] sm:text-[22px]">
                    {formatPrice(product.price)}
                  </span>
                </div>
                {product.originalPrice && discountPct > 0 && (
                  <p className="mt-0.5 flex items-center gap-1.5 text-xs sm:text-sm">
                    <span className="text-[#64748B] line-through">
                      {formatPrice(product.originalPrice)}
                    </span>
                    <span className="font-bold text-[#16865B]">
                      {discountPct}% off
                    </span>
                  </p>
                )}
                {taxInfo.taxEnabled && taxInfo.taxRate > 0 && (
                  <p className="mt-0.5 text-[11px] font-medium text-[#5A6573]">
                    {taxInfo.priceIncludesTax
                      ? `Incl. ${taxInfo.taxRate}% ${taxInfo.taxName}`
                      : `+${taxInfo.taxRate}% ${taxInfo.taxName}`}
                  </p>
                )}

                {typeof product.stock === "number" && (
                  <p
                    className={`mt-1 text-xs font-semibold ${
                      outOfStock
                        ? "text-[#5A6573]"
                        : product.stock <= 5
                          ? "text-amber-700"
                          : "text-[#16865B]"
                    }`}
                  >
                    {outOfStock
                      ? "Out of stock"
                      : product.stock <= 5
                        ? `Only ${product.stock} left`
                        : "In stock"}
                  </p>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-1">
                {variant === "catalog" && inCart > 0 && !outOfStock && !atMaxInCart && (
                  <>
                    <button
                      type="button"
                      onClick={() => decrease(product.id)}
                      aria-label={`Decrease ${product.name} quantity in cart`}
                      className="flex h-8 w-7 items-center justify-center rounded-full border border-[#E2E8F0] bg-white text-xs font-bold text-[#141C24] transition hover:border-[#0F4683]"
                    >
                      -
                    </button>
                    <span className="min-w-[1rem] text-center text-xs font-bold text-[#141C24]">
                      {inCart}
                    </span>
                  </>
                )}

                <button
                  type="button"
                  disabled={outOfStock || atMaxInCart}
                  onClick={() => onAddToCart(product)}
                  aria-label={addAriaLabel}
                  className={
                    outOfStock || atMaxInCart
                      ? "shrink-0 cursor-not-allowed rounded-full bg-[#F1F5F9] px-3 py-1.5 text-xs font-semibold text-[#64748B]"
                      : "inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-[#0F4683] px-4 text-xs font-semibold text-white transition hover:bg-[#0B3566] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F4683] sm:text-sm"
                  }
                >
                  {outOfStock ? (
                    "Out of stock"
                  ) : atMaxInCart ? (
                    `Max in cart (${inCart}/${maxStock})`
                  ) : inCart > 0 && variant === "catalog" ? (
                    "+"
                  ) : (
                    <>
                      <CartIcon className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Add</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </ContainerTag>
    </li>
  );
}
