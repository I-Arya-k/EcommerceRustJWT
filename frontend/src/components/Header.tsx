import type { RefObject } from "react";
import { useAuthStore } from "../store/authStore";
import { selectCount, useCartStore } from "../store/cartStore";
import { useOrderStore } from "../store/orderStore";
import { CartIcon, SearchIcon, UserIcon } from "./Icons";

interface HeaderProps {
  query: string;
  category: string;
  categories: string[];
  onQueryChange: (value: string) => void;
  onCategoryChange: (value: string) => void;
  cartOpen: boolean;
  onCartClick: () => void;
  onOpenOrders?: () => void;
  adminView?: boolean;
  onToggleAdmin?: () => void;
  cartButtonRef: RefObject<HTMLButtonElement | null>;
}

export function Header({ query, category, categories, onQueryChange, onCategoryChange, cartOpen, onCartClick, onOpenOrders, adminView = false, onToggleAdmin, cartButtonRef }: HeaderProps) {
  const count = useCartStore(selectCount);
  const cartName = useCartStore((s) => s.cartName);
  const orderCount = useOrderStore((s) => s.orders.length);
  const currentUser = useAuthStore((s) => s.currentUser);
  const openAuthModal = useAuthStore((s) => s.openAuthModal);
  const signOut = useAuthStore((s) => s.signOut);

  const initials = currentUser
    ? currentUser.name
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? "")
        .join("")
    : "";

  const showCatalog = () => document.getElementById("catalog")?.scrollIntoView?.({ behavior: "smooth" });
  const cartAriaLabel = `Cart, ${count} ${count === 1 ? "item" : "items"}`;

  return (
    <div className="sticky top-0 z-30">
      <div className="border-b border-[#e3e9f0] bg-[#f4f7fb] text-xs text-[#1b2d45]">
        <div className="mx-auto flex max-w-7xl justify-between gap-4 px-4 py-2 sm:px-6">
          <span>Free express delivery on orders over Rs. 10,000</span>
          <a href="#footer" className="hidden hover:text-[#0072bc] sm:inline">Help &amp; support</a>
        </div>
      </div>

      <header className="border-b border-[#e3e9f0] bg-[#ffffff]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-8 gap-y-3 px-4 py-4 sm:px-6">
          <a href="#top" className="text-2xl font-extrabold tracking-tight text-[#0b4f99]">
            Urban<span className="font-semibold text-[#0072bc]">Market</span>
          </a>

          <form
            onSubmit={(e) => { e.preventDefault(); showCatalog(); }}
            className="order-last flex w-full items-center rounded-xl border border-[#c9d8e8] p-1 focus-within:border-[#0072bc] md:order-none md:w-auto md:flex-1"
          >
            <SearchIcon className="ml-3 h-4 w-4 text-[#0072bc]" />
            <input
              type="search"
              aria-label="Search products"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder="Search headphones, lamp, backpack..."
              className="min-w-0 flex-1 bg-transparent px-3 py-2 text-sm outline-none"
            />
            <button type="submit" className="rounded-lg bg-[#0072bc] px-6 py-2 text-sm font-semibold text-white hover:bg-[#0b4f99]">
              Search
            </button>
          </form>

          <div className="flex items-center gap-2 sm:gap-3">
            {currentUser ? (
              <div className="flex items-center gap-2">
                <div className="hidden items-center gap-2 rounded-full border border-[#d5dfea] bg-white py-1 pl-1.5 pr-3 sm:flex">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#12233a] text-[10px] font-bold text-white">
                    {initials || <UserIcon className="h-3.5 w-3.5" />}
                  </span>
                  <span className="max-w-[120px] truncate text-xs font-semibold text-[#12233a]">
                    {currentUser.name}
                  </span>
                </div>
                {onOpenOrders && (
                  <button
                    type="button"
                    onClick={onOpenOrders}
                    className="rounded-full border border-[#c9d8e8] bg-white px-3.5 py-2 text-xs font-semibold text-[#12233a] transition hover:border-[#0072bc] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#12233a]"
                  >
                    Orders{orderCount > 0 ? ` (${orderCount})` : ""}
                  </button>
                )}
                {currentUser.role === "admin" && onToggleAdmin && (
                  <button
                    type="button"
                    onClick={onToggleAdmin}
                    aria-pressed={adminView}
                    className={`rounded-full border px-3.5 py-2 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#12233a] ${
                      adminView
                        ? "border-[#0072bc] bg-[#0072bc] text-white"
                        : "border-[#0072bc] bg-white text-[#0072bc] hover:bg-[#eef6fc]"
                    }`}
                  >
                    {adminView ? "Storefront" : "Admin Panel"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={signOut}
                  className="rounded-full border border-[#c9d8e8] bg-white px-3.5 py-2 text-xs font-semibold text-[#33465f] transition hover:border-[#12233a] hover:text-[#12233a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#12233a]"
                >
                  Sign out
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openAuthModal({ mode: "signin" })}
                  className="rounded-full px-3.5 py-2 text-xs font-semibold text-[#12233a] transition hover:bg-[#eef3f9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#12233a] sm:text-sm"
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => openAuthModal({ mode: "signup" })}
                  className="hidden rounded-full border border-[#c9d8e8] bg-white px-3.5 py-2 text-xs font-semibold text-[#12233a] transition hover:border-[#12233a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#12233a] sm:inline-flex sm:text-sm"
                >
                  Sign up
                </button>
              </div>
            )}

            <button
              ref={cartButtonRef}
              type="button"
              onClick={onCartClick}
              aria-expanded={cartOpen}
              aria-controls="cart-drawer"
              aria-label={cartAriaLabel}
              className="inline-flex items-center gap-2 rounded-full bg-[#0072bc] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#0b4f99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#12233a] sm:text-sm"
            >
              <CartIcon className="h-4 w-4" />
              <span aria-hidden="true" className="max-w-[130px] truncate">
                {cartName} ({count})
              </span>
            </button>
          </div>
        </div>
      </header>

      <nav aria-label="Departments" className="bg-[#0062a8] text-white shadow-md">
        <div className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 py-2 sm:px-6">
          {["", ...categories].map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={category === c}
              onClick={() => { onCategoryChange(c); showCatalog(); }}
              className={`whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-semibold ${category === c ? "bg-[#ffc72c] text-[#12233a]" : "hover:bg-white/15"}`}
            >
              {c || "All products"}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}
