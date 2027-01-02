import { useMemo, useRef, useState } from "react";
import { formatPrice } from "../format";
import { getMaxCartQuantity } from "../store/cartStore";
import type { Product, TaxSettings } from "../types";
import { ArrowRightIcon, CartIcon, CategoryStickerIcon } from "./Icons";
import { ProductCard } from "./ProductCard";

const fallbackFor = (p?: Product) => (e: { currentTarget: HTMLImageElement }) => {
  if (p?.fallbackImage && e.currentTarget.src !== p.fallbackImage) {
    e.currentTarget.src = p.fallbackImage;
  }
};

const offPct = (p: Product) =>
  p.originalPrice && p.originalPrice > p.price
    ? Math.round((1 - p.price / p.originalPrice) * 100)
    : 0;

const savedAmount = (p: Product) =>
  p.originalPrice && p.originalPrice > p.price ? p.originalPrice - p.price : 0;

const BENTO_THEMES = [
  "bg-[#F6C82E]", // Warm Amber Yellow
  "bg-[#A4D4EE]", // Sky Blue
  "bg-[#FCE3D7]", // Soft Peach
  "bg-[#DCF2EA]", // Soft Mint
  "bg-[#ECE7FC]", // Soft Lavender
  "bg-[#E3EFFA]", // Soft Powder Blue
  "bg-[#FEF1C7]", // Soft Cream Gold
  "bg-[#F3E8FF]", // Soft Lilac
] as const;

const SAVINGS_PASTEL_THEMES = [
  "bg-[#FEF2C7]", // Warm buttercream
  "bg-[#DCF2EA]", // Soft mint
  "bg-[#ECE7FC]", // Soft lavender
  "bg-[#E2EFFA]", // Soft sky
] as const;

const BUDGET_BANDS = [
  {
    id: "under-5k",
    badge: "Everyday Essentials",
    title: "Under Rs. 5,000",
    hint: "Smart home & kitchen upgrades",
    min: "",
    max: "5000",
  },
  {
    id: "5k-20k",
    badge: "Value Picks",
    title: "Rs. 5,000 - 20,000",
    hint: "Audio gear, gadgets & daily picks",
    min: "5000",
    max: "20000",
  },
  {
    id: "20k-50k",
    badge: "Home Upgrades",
    title: "Rs. 20,000 - 50,000",
    hint: "Smartphones, TVs & appliances",
    min: "20000",
    max: "50000",
  },
  {
    id: "above-50k",
    badge: "Flagship Tech",
    title: "Above Rs. 50,000",
    hint: "QLED screens & major appliances",
    min: "50000",
    max: "",
  },
] as const;

function takeUniqueProducts(
  candidates: Product[],
  excludeIds: Set<string>,
  count: number,
  fallbackPool: Product[],
): Product[] {
  const picked: Product[] = [];
  const pickedIds = new Set<string>();

  for (const item of candidates) {
    const id = String(item.id);
    if (!excludeIds.has(id) && !pickedIds.has(id)) {
      picked.push(item);
      pickedIds.add(id);
      if (picked.length >= count) return picked;
    }
  }

  for (const item of fallbackPool) {
    const id = String(item.id);
    if (!pickedIds.has(id)) {
      picked.push(item);
      pickedIds.add(id);
      if (picked.length >= count) break;
    }
  }
  return picked;
}

function getFeatureBullets(product: Product): string[] {
  if (product.highlights && product.highlights.length > 0) {
    return product.highlights.slice(0, 3);
  }
  if (product.specs && product.specs.length > 0) {
    return product.specs.slice(0, 3);
  }
  if (product.description) {
    const parts = product.description
      .split(/[.|•\n]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 3 && s.toLowerCase() !== product.name.toLowerCase());
    if (parts.length > 0) return parts.slice(0, 3);
  }
  return [product.category, product.sku ? `Model: ${product.sku}` : "Official Nepal Warranty"];
}

interface ShowcaseProps {
  products: Product[];
  taxSettings?: TaxSettings | null;
  onSelectCategory: (category: string) => void;
  onSelectBrand?: (brand: string) => void;
  onApplyBudget?: (min: string, max: string) => void;
  onQuickView: (product: Product) => void;
  onAddToCart: (product: Product) => void;
}

export function Showcase({
  products,
  taxSettings = null,
  onSelectCategory,
  onSelectBrand,
  onApplyBudget,
  onQuickView,
  onAddToCart,
}: ShowcaseProps) {
  const [savingsTab, setSavingsTab] = useState<string>("Everything");
  const [finderCategory, setFinderCategory] = useState<string>("");
  const [finderBudgetIdx, setFinderBudgetIdx] = useState<number>(1);
  const trendingTrackRef = useRef<HTMLUListElement>(null);

  const categories = useMemo(
    () => Array.from(new Set(products.map((p) => p.category).filter(Boolean))),
    [products],
  );

  const savingsTabs = useMemo(() => ["Everything", ...categories.slice(0, 5)], [categories]);

  const { seasonalSpotlight, seasonalGrid, biggestSavingsLead, biggestSavingsTiles, bestSellers, recentlyAdded } =
    useMemo(() => {
      const usedIds = new Set<string>();

      const bestPool = [...products].sort((a, b) => {
        const scoreA = (a.rating ?? 0) * 1000 + (a.reviewCount ?? 0);
        const scoreB = (b.rating ?? 0) * 1000 + (b.reviewCount ?? 0);
        if (scoreB !== scoreA) return scoreB - scoreA;
        return b.price - a.price;
      });

      const spotlight = bestPool[0];
      if (spotlight) usedIds.add(String(spotlight.id));

      const rowCards = takeUniqueProducts(bestPool, usedIds, 3, products);
      rowCards.forEach((p) => usedIds.add(String(p.id)));

      const discountedPool = products
        .filter((p) => savingsTab === "Everything" || p.category === savingsTab)
        .sort((a, b) => {
          const sDiff = savedAmount(b) - savedAmount(a);
          if (sDiff !== 0) return sDiff;
          const pctDiff = offPct(b) - offPct(a);
          if (pctDiff !== 0) return pctDiff;
          return b.price - a.price;
        });
      const savingsLead = discountedPool[0];
      const savingsTiles = discountedPool.slice(1, 5);

      const categoryInterleaved: Product[] = [];
      const maxCatLen = Math.max(
        1,
        ...categories.map((cat) => products.filter((p) => p.category === cat).length),
      );
      for (let round = 0; round < maxCatLen; round += 1) {
        for (const cat of categories) {
          const itemsInCat = products.filter((p) => p.category === cat);
          if (itemsInCat[round]) categoryInterleaved.push(itemsInCat[round]);
        }
      }
      const best = takeUniqueProducts(categoryInterleaved, usedIds, 4, products);

      const newestFirst = [...products].sort((a, b) => {
        if (a.createdAt && b.createdAt) {
          const diff = new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
          if (diff !== 0) return diff;
        }
        return String(b.id).localeCompare(String(a.id), undefined, { numeric: true });
      });

      return {
        seasonalSpotlight: spotlight,
        seasonalGrid: rowCards,
        biggestSavingsLead: savingsLead,
        biggestSavingsTiles: savingsTiles,
        bestSellers: best,
        recentlyAdded: newestFirst.slice(0, 4),
      };
    }, [categories, products, savingsTab]);

  const brands = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of products) {
      const clean = p.brand?.trim();
      if (clean) map.set(clean, (map.get(clean) ?? 0) + 1);
    }
    return Array.from(map.entries()).map(([name, count]) => ({ name, count }));
  }, [products]);

  const scrollToCatalog = () => {
    window.setTimeout(() => {
      requestAnimationFrame(() => {
        const el =
          document.getElementById("all-products") ?? document.getElementById("catalog");
        el?.scrollIntoView?.({ behavior: "smooth", block: "start" });
      });
    }, 35);
  };

  const jumpToCatalog = (cat = "") => {
    onSelectCategory(cat);
    scrollToCatalog();
  };

  const handleGuidedFind = () => {
    if (finderCategory) onSelectCategory(finderCategory);
    const chosenBand = BUDGET_BANDS[finderBudgetIdx];
    if (chosenBand && onApplyBudget) onApplyBudget(chosenBand.min, chosenBand.max);
    scrollToCatalog();
  };

  const scrollBestSellers = (direction: -1 | 1) => {
    trendingTrackRef.current?.scrollBy?.({
      left: direction * 340,
      behavior: "smooth",
    });
  };

  return (
    <div className="min-w-0 space-y-10 sm:space-y-14">
      {/* Section 1: Featured Seasonal Strip (CG Digital "Seasonal Essentials Live!" — 1 Wide Mint Spotlight + 3 Clean Cards) */}
      {seasonalSpotlight && (
        <section aria-label="Seasonal Essentials Live" className="min-w-0">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight text-[#141C24] sm:text-[34px]">
                Seasonal Essentials Live!
              </h2>
              <p className="mt-1 text-sm text-[#475569] sm:text-base">
                Find What You Need &middot; Click &ldquo;View All&rdquo; to Explore All Variants.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => jumpToCatalog("")}
                className="inline-flex items-center gap-1 text-sm font-bold text-[#0F4683] hover:underline sm:text-[15px]"
              >
                <span>View all</span>
                <span>&rsaquo;</span>
              </button>
            </div>
          </div>

          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-5">
            {/* Wide Pastel Mint Feature Card (matches CG Digital's left green spotlight card) */}
            <li className="sm:col-span-2 lg:col-span-2">
              {(() => {
                const p = seasonalSpotlight;
                const pct = offPct(p);
                const out = getMaxCartQuantity(p) <= 0;
                const bullets = getFeatureBullets(p);
                return (
                  <div className="flex h-full flex-col justify-between rounded-2xl bg-[#A8E6CE] p-5 text-[#141C24] transition hover:shadow-md sm:p-6">
                    <div className="flex items-start justify-between gap-2">
                      <span className="inline-flex items-center rounded-full bg-white px-3.5 py-1 text-xs font-bold text-[#0F4683] shadow-2xs sm:text-sm">
                        {p.brand || p.category}
                      </span>
                      <button
                        type="button"
                        onClick={() => onQuickView(p)}
                        className="text-xs font-semibold text-[#0F4683] hover:underline sm:text-sm"
                      >
                        Quick view
                      </button>
                    </div>

                    <div className="my-3 grid grid-cols-[1fr_118px] items-center gap-3 sm:grid-cols-[1fr_144px]">
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => onQuickView(p)}
                          className="text-left text-2xl font-extrabold leading-tight text-[#141C24] hover:text-[#0F4683] sm:text-[28px]"
                        >
                          {p.name}
                        </button>
                        <ul className="mt-3 space-y-1.5 text-sm font-medium text-[#141C24] sm:text-[15px]">
                          {bullets.map((line, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0F4683]" />
                              <span className="line-clamp-1">{line}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <button
                        type="button"
                        onClick={() => onQuickView(p)}
                        aria-label={`Inspect ${p.name}`}
                        className="h-28 w-full overflow-hidden rounded-xl bg-white/95 p-1.5 shadow-xs sm:h-36"
                      >
                        <img
                          src={p.image}
                          alt={p.name}
                          onError={fallbackFor(p)}
                          className="h-full w-full rounded-lg object-cover"
                        />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-end justify-between gap-2 pt-2">
                      <div>
                        <p className="text-2xl font-extrabold text-[#141C24] sm:text-[30px]">
                          {formatPrice(p.price)}
                        </p>
                        {p.originalPrice && pct > 0 && (
                          <p className="flex items-center gap-1.5 text-sm">
                            <span className="text-[#334155] line-through">
                              {formatPrice(p.originalPrice)}
                            </span>
                            <span className="font-bold text-[#0F4683]">{pct}% off</span>
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={out}
                        onClick={() => onAddToCart(p)}
                        aria-label={`Quick buy ${p.name}`}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#0F4683] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0B3566] disabled:bg-white/60 disabled:text-[#64748B]"
                      >
                        <CartIcon className="h-4 w-4" />
                        <span>{out ? "Out of stock" : "Add to cart"}</span>
                      </button>
                    </div>
                  </div>
                );
              })()}
            </li>

            {/* 3 White Cards next to Spotlight */}
            {seasonalGrid.map((product) => (
              <ProductCard
                key={`season-${product.id}`}
                product={product}
                taxSettings={taxSettings}
                variant="showcase"
                onAddToCart={onAddToCart}
                onQuickView={onQuickView}
              />
            ))}
          </ul>
        </section>
      )}

      {/* Section 2: "Explore categories designed for your everyday needs" (CG Digital Pastel Bento Grid) */}
      <section aria-label="Explore Categories">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-2xl font-extrabold tracking-tight text-[#141C24] sm:text-[34px]">
            Explore categories designed for your everyday needs
          </h2>
          <button
            type="button"
            onClick={() => jumpToCatalog("")}
            className="inline-flex items-center gap-1 text-sm font-bold text-[#0F4683] hover:underline sm:text-[15px]"
          >
            <span>View All</span>
            <ArrowRightIcon className="h-4 w-4" />
          </button>
        </div>

        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-6">
          {categories.map((cat, idx) => {
            const catProducts = products.filter((p) => p.category === cat);
            const sample = catProducts[0];
            const listedItems = catProducts.slice(0, idx < 2 ? 4 : 3);
            const bgTheme = BENTO_THEMES[idx % BENTO_THEMES.length];
            const colSpan = idx < 2 ? "lg:col-span-3" : "lg:col-span-2";
            return (
              <li key={cat} className={colSpan}>
                <div
                  className={`group relative flex h-full items-stretch justify-between gap-3 overflow-hidden rounded-2xl ${bgTheme} p-5 transition duration-200 hover:-translate-y-0.5 hover:shadow-md sm:p-6 ${
                    idx < 2 ? "min-h-[168px] sm:min-h-[192px]" : "min-h-[152px] sm:min-h-[172px]"
                  }`}
                >
                  <div className="z-10 flex min-w-0 flex-1 flex-col justify-between">
                    <div>
                      <button
                        type="button"
                        onClick={() => jumpToCatalog(cat)}
                        className={`text-left font-extrabold tracking-tight text-[#141C24] transition group-hover:text-[#0F4683] ${
                          idx < 2 ? "text-2xl sm:text-[32px]" : "text-xl sm:text-[24px]"
                        }`}
                      >
                        {cat}
                      </button>
                      <ul className="mt-2.5 space-y-1.5">
                        {listedItems.map((item) => (
                          <li key={item.id}>
                            <button
                              type="button"
                              onClick={() => onQuickView(item)}
                              className="block max-w-full truncate text-left text-sm font-medium text-[#141C24] transition hover:text-[#0F4683] hover:underline sm:text-[15px]"
                            >
                              {item.name}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <button
                      type="button"
                      onClick={() => jumpToCatalog(cat)}
                      className="mt-3 inline-flex w-fit items-center gap-1 text-xs font-bold text-[#0F4683] hover:underline sm:text-sm"
                    >
                      <span>{catProducts.length} {catProducts.length === 1 ? "item" : "items"}</span>
                      <ArrowRightIcon className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => jumpToCatalog(cat)}
                    aria-label={`Browse ${cat}`}
                    className={`relative shrink-0 self-center overflow-hidden rounded-xl bg-white/95 p-1 shadow-xs ${
                      idx < 2 ? "h-28 w-28 sm:h-36 sm:w-36" : "h-24 w-24 sm:h-28 sm:w-28"
                    }`}
                  >
                    {sample?.image ? (
                      <img
                        src={sample.image}
                        alt={cat}
                        loading="lazy"
                        onError={fallbackFor(sample)}
                        className="h-full w-full rounded-lg object-cover transition duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <CategoryStickerIcon category={cat} className="h-12 w-12" />
                      </div>
                    )}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Section 3: "Biggest savings right now" (CG Digital Pastel Bento Savings Mosaic) */}
      {biggestSavingsLead && (
        <section aria-label="Biggest savings right now" className="min-w-0">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-2xl font-extrabold tracking-tight text-[#141C24] sm:text-[34px]">
              Biggest savings right now
            </h2>
            <button
              type="button"
              onClick={() => jumpToCatalog(savingsTab === "Everything" ? "" : savingsTab)}
              className="inline-flex items-center gap-1 text-sm font-bold text-[#0F4683] hover:underline sm:text-[15px]"
            >
              <span>View all deals</span>
              <span>&rsaquo;</span>
            </button>
          </div>

          <div
            className="mb-4 flex gap-2 overflow-x-auto pb-1 sm:mb-6 sm:flex-wrap sm:overflow-visible sm:pb-0"
            role="tablist"
            aria-label="Savings department tabs"
          >
            {savingsTabs.map((tab) => {
              const selected = savingsTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setSavingsTab(tab)}
                  className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold transition sm:text-[15px] ${
                    selected
                      ? "bg-[#0F4683] text-white shadow-2xs"
                      : "border border-[#E2E8F0] bg-white text-[#475569] hover:border-[#0F4683] hover:text-[#0F4683]"
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.05fr_1fr]">
            {/* Large Left Pastel Savings Hero Card */}
            {(() => {
              const lead = biggestSavingsLead;
              const saved = savedAmount(lead);
              const out = getMaxCartQuantity(lead) <= 0;
              return (
                <div className="flex flex-col justify-between rounded-2xl bg-[#FCE4D8] p-6 text-[#141C24] transition hover:shadow-md sm:p-8">
                  <div>
                    <p className="text-sm font-bold text-[#334155] sm:text-base">
                      {saved > 0 ? "Save" : lead.category}
                    </p>
                    <p className="text-4xl font-black tracking-tight text-[#141C24] sm:text-[46px]">
                      {saved > 0 ? formatPrice(saved) : formatPrice(lead.price)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onQuickView(lead)}
                    className="my-5 block aspect-[16/11] w-full overflow-hidden rounded-xl bg-white p-2.5 shadow-2xs"
                  >
                    <img
                      src={lead.image}
                      alt={lead.name}
                      onError={fallbackFor(lead)}
                      className="h-full w-full rounded-lg object-cover transition duration-300 hover:scale-[1.03]"
                    />
                  </button>

                  <div className="flex flex-wrap items-end justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => onQuickView(lead)}
                        className="line-clamp-2 text-left text-xl font-extrabold text-[#141C24] hover:text-[#0F4683] sm:text-[26px]"
                      >
                        {lead.name}
                      </button>
                      <div className="mt-1.5 flex items-baseline gap-2">
                        <span className="text-xl font-extrabold text-[#0F4683] sm:text-[26px]">
                          {formatPrice(lead.price)}
                        </span>
                        {lead.originalPrice && saved > 0 && (
                          <span className="text-sm text-[#64748B] line-through sm:text-base">
                            {formatPrice(lead.originalPrice)}
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={out}
                      onClick={() => onAddToCart(lead)}
                      className="shrink-0 rounded-full bg-[#0F4683] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0B3566] disabled:bg-white/70 disabled:text-[#64748B] sm:text-[15px]"
                    >
                      {out ? "Out of stock" : "Add to cart"}
                    </button>
                  </div>
                </div>
              );
            })()}

            {/* 2x2 Right Pastel Savings Grid */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
              {biggestSavingsTiles.map((item, idx) => {
                const saved = savedAmount(item);
                const tileBg = SAVINGS_PASTEL_THEMES[idx % SAVINGS_PASTEL_THEMES.length];
                return (
                  <button
                    key={`sav-${item.id}`}
                    type="button"
                    onClick={() => onQuickView(item)}
                    className={`group flex flex-col justify-between rounded-2xl ${tileBg} p-5 text-left text-[#141C24] transition hover:-translate-y-0.5 hover:shadow-md`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-base font-extrabold text-[#141C24] sm:text-lg">
                        {saved > 0 ? `Save ${formatPrice(saved)}` : item.category}
                      </span>
                      <span className="text-xs font-semibold text-[#0F4683] opacity-0 transition group-hover:opacity-100">
                        View &rarr;
                      </span>
                    </div>

                    <div className="my-3 aspect-[16/10] w-full overflow-hidden rounded-xl bg-white p-2 shadow-2xs">
                      <img
                        src={item.image}
                        alt={item.name}
                        loading="lazy"
                        onError={fallbackFor(item)}
                        className="h-full w-full rounded-lg object-cover transition duration-300 group-hover:scale-105"
                      />
                    </div>

                    <div>
                      <p className="line-clamp-1 text-base font-bold text-[#141C24] group-hover:text-[#0F4683] sm:text-[18px]">
                        {item.name}
                      </p>
                      <div className="mt-1 flex items-baseline gap-2">
                        <span className="text-lg font-extrabold text-[#141C24] sm:text-xl">
                          {formatPrice(item.price)}
                        </span>
                        {item.originalPrice && saved > 0 && (
                          <span className="text-xs text-[#64748B] line-through sm:text-sm">
                            {formatPrice(item.originalPrice)}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Section 4: Find My Product & Shop by Budget */}
      {onApplyBudget && (
        <section id="product-advisor" aria-label="Shop by Budget" className="scroll-mt-32 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:p-6">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3 border-b border-[#E2E8F0] pb-4">
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-[#141C24] sm:text-xl">
                Find My Product &middot; Shop by Budget
              </h2>
              <p className="mt-0.5 text-xs text-[#5A6573]">
                Pick a department and price bracket to jump straight to matching products.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Select department"
                value={finderCategory}
                onChange={(e) => setFinderCategory(e.target.value)}
                className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#141C24] focus:border-[#0F4683] focus:outline-none"
              >
                <option value="">All departments</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <select
                aria-label="Select target budget"
                value={finderBudgetIdx}
                onChange={(e) => setFinderBudgetIdx(Number(e.target.value))}
                className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#141C24] focus:border-[#0F4683] focus:outline-none"
              >
                {BUDGET_BANDS.map((band, idx) => (
                  <option key={band.id} value={idx}>
                    {band.title}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleGuidedFind}
                className="rounded-full bg-[#0F4683] px-4 py-1.5 text-xs font-bold text-white transition hover:bg-[#0B3566]"
              >
                Find Products
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-4">
            {BUDGET_BANDS.map((band) => (
              <button
                key={band.id}
                type="button"
                onClick={() => {
                  onApplyBudget(band.min, band.max);
                  scrollToCatalog();
                }}
                className="group flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-3 text-left transition hover:-translate-y-0.5 hover:border-[#0F4683] sm:p-4"
              >
                <span className="inline-block self-start rounded-full bg-[#EEF4FB] px-2.5 py-0.5 text-[10px] font-bold text-[#0F4683]">
                  {band.badge}
                </span>
                <div className="mt-2.5 flex items-center justify-between gap-2 sm:mt-3">
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold text-[#141C24] group-hover:text-[#0F4683] sm:text-base">
                      {band.title}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-[11px] text-[#5A6573]">{band.hint}</p>
                  </div>
                  <ArrowRightIcon className="h-4 w-4 shrink-0 text-[#0F4683] transition group-hover:translate-x-0.5" />
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Section 5: Popular Picks & New Arrivals */}
      {bestSellers.length > 0 && (
        <section aria-label="Best Sellers" className="min-w-0">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-2xl font-extrabold tracking-tight text-[#141C24] sm:text-[34px]">
              Best Sellers
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => scrollBestSellers(-1)}
                aria-label="Scroll best sellers left"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E2E8F0] bg-white text-[#141C24] transition hover:border-[#0F4683]"
              >
                &lsaquo;
              </button>
              <button
                type="button"
                onClick={() => scrollBestSellers(1)}
                aria-label="Scroll best sellers right"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E2E8F0] bg-white text-[#141C24] transition hover:border-[#0F4683]"
              >
                &rsaquo;
              </button>
              <button
                type="button"
                onClick={() => jumpToCatalog("")}
                className="ml-1 inline-flex items-center gap-1 text-xs font-bold text-[#0F4683] hover:underline"
              >
                <span>View all</span>
                <span>&rsaquo;</span>
              </button>
            </div>
          </div>

          <ul
            ref={trendingTrackRef}
            className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4"
          >
            {bestSellers.map((product) => (
              <ProductCard
                key={`best-${product.id}`}
                product={product}
                taxSettings={taxSettings}
                variant="showcase"
                onAddToCart={onAddToCart}
                onQuickView={onQuickView}
              />
            ))}
          </ul>
        </section>
      )}

      {/* Shop by Brands (Only rendered when brand attributes exist) */}
      {brands.length > 0 && (
        <section aria-label="Shop by Brands" className="border-t border-[#E2E8F0] pt-8">
          <div className="mb-4">
            <h2 className="text-xl font-extrabold tracking-tight text-[#141C24] sm:text-2xl">
              Shop by Brands
            </h2>
          </div>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {brands.map((brand) => (
              <li key={brand.name}>
                <button
                  type="button"
                  onClick={() => {
                    onSelectBrand?.(brand.name);
                    jumpToCatalog("");
                  }}
                  className="flex w-full flex-col items-center justify-center rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-5 text-center transition hover:border-[#0F4683] hover:bg-white"
                >
                  <span className="text-sm font-extrabold tracking-tight text-[#0F4683]">
                    {brand.name}
                  </span>
                  <span className="mt-1 text-[11px] text-[#5A6573]">
                    {brand.count} {brand.count === 1 ? "item" : "items"}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Recently Added */}
      {recentlyAdded.length > 0 && (
        <section aria-label="Recently Added" className="min-w-0">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-2xl font-extrabold tracking-tight text-[#141C24] sm:text-[34px]">
              New Arrivals
            </h2>
            <button
              type="button"
              onClick={() => jumpToCatalog("")}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#0F4683] hover:underline"
            >
              <span>Browse Catalog</span>
              <span>&rsaquo;</span>
            </button>
          </div>

          <ul className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {recentlyAdded.map((product) => (
              <ProductCard
                key={`new-${product.id}`}
                product={product}
                taxSettings={taxSettings}
                variant="showcase"
                onAddToCart={onAddToCart}
                onQuickView={onQuickView}
              />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
