import { formatPrice } from "../format";
import type { Product } from "../types";

const fallbackFor = (p?: Product) => (e: { currentTarget: HTMLImageElement }) => {
  if (p?.fallbackImage && e.currentTarget.src !== p.fallbackImage) e.currentTarget.src = p.fallbackImage;
};

const off = (p: Product) => (p.originalPrice ? Math.round((1 - p.price / p.originalPrice) * 100) : 0);

interface ShowcaseProps {
  products: Product[];
  onSelectCategory: (category: string) => void;
  onQuickView: (product: Product) => void;
}

export function Showcase({ products, onSelectCategory, onQuickView }: ShowcaseProps) {
  const categories = Array.from(new Set(products.map((p) => p.category)));
  const deals = [...products].sort((a, b) => off(b) - off(a)).slice(0, 5);

  const choose = (category: string) => {
    onSelectCategory(category);
    document.getElementById("all-products")?.scrollIntoView?.({ behavior: "smooth" });
  };

  return (
    <>
      <section>
        <h2 className="mb-3 text-2xl font-bold">Shop by category</h2>
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {categories.map((c) => (
            <li key={c}>
              <button type="button" onClick={() => choose(c)} className="h-full w-full rounded-lg border border-[#e3e9f0] p-2 text-sm font-semibold hover:border-[#0072bc]">
                <img onError={fallbackFor(products.find((p) => p.category === c))} src={products.find((p) => p.category === c)?.image} alt="" className="mb-2 aspect-square w-full rounded object-cover" />
                {c}
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-xl bg-[#0062a8] p-4 sm:p-5">
        <h2 className="mb-3 text-2xl font-bold text-white">Top deals</h2>
        <ul className="flex snap-x gap-3 overflow-x-auto">
          {deals.map((p) => (
            <li key={p.id} className="w-44 shrink-0 snap-start sm:w-auto sm:flex-1 sm:min-w-44">
              <button type="button" aria-label={`View deal: ${p.name}`} onClick={() => onQuickView(p)} className="h-full w-full rounded-lg bg-white p-3 text-left">
                <img onError={fallbackFor(p)} src={p.image} alt="" className="aspect-square w-full object-cover" />
                <span className="mt-2 block text-sm font-semibold">{p.name}</span>
                <span className="block font-bold text-[#0072bc]">{formatPrice(p.price)}</span>
                {off(p) > 0 && (
                  <span className="text-xs font-bold text-[#1a7f45]">{off(p)}% off</span>
                )}
              </button>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
