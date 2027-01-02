import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { formatPrice } from "../format";
import { useAuthStore } from "../store/authStore";
import { selectCount, useCartStore } from "../store/cartStore";
import { useOrderStore } from "../store/orderStore";
import type { Product } from "../types";
import { scrollToPageTop } from "../utils/scroll";
import {
  ArrowRightIcon,
  CartIcon,
  CategoryStickerIcon,
  CloseIcon,
  SearchIcon,
  UserIcon,
} from "./Icons";

interface HeaderProps {
  query: string;
  category: string;
  categories: string[];
  products?: Product[];
  onQueryChange: (value: string) => void;
  onCategoryChange: (value: string) => void;
  onQuickView?: (product: Product) => void;
  cartOpen: boolean;
  onCartClick: () => void;
  onOpenOrders?: () => void;
  adminView?: boolean;
  onToggleAdmin?: () => void;
  cartButtonRef: RefObject<HTMLButtonElement | null>;
}

export function Header({
  query,
  category,
  categories,
  products = [],
  onQueryChange,
  onCategoryChange,
  onQuickView,
  cartOpen,
  onCartClick,
  onOpenOrders,
  adminView = false,
  onToggleAdmin,
  cartButtonRef,
}: HeaderProps) {
  const count = useCartStore(selectCount);
  const orderCount = useOrderStore((s) => s.orders.length);
  const currentUser = useAuthStore((s) => s.currentUser);
  const openAuthModal = useAuthStore((s) => s.openAuthModal);
  const signOut = useAuthStore((s) => s.signOut);

  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [hoveredDept, setHoveredDept] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [deptVisible, setDeptVisible] = useState(true);
  const [followOffset, setFollowOffset] = useState<number | null>(null);
  const [headerHeight, setHeaderHeight] = useState(96);
  const [navHeight, setNavHeight] = useState(48);

  const searchBoxRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const stickyHeaderRef = useRef<HTMLDivElement>(null);
  const navWrapperRef = useRef<HTMLDivElement>(null);
  const deptBarRef = useRef<HTMLDivElement>(null);
  const lastScrollYRef = useRef(0);
  const navHeightRef = useRef(48);
  const revealedFromBelowRef = useRef(false);

  useEffect(() => {
    const syncHeights = () => {
      if (stickyHeaderRef.current) {
        const h = Math.floor(stickyHeaderRef.current.getBoundingClientRect().height);
        if (h > 0) setHeaderHeight(h);
      }
      if (deptBarRef.current) {
        const nh = Math.ceil(deptBarRef.current.getBoundingClientRect().height);
        if (nh > 0) {
          navHeightRef.current = nh;
          setNavHeight(nh);
        }
      }
    };

    const onScroll = () => {
      const currentY = Math.max(0, window.scrollY);
      const prevY = lastScrollYRef.current;
      const delta = currentY - prevY;
      const nh = Math.max(44, navHeightRef.current);

      setScrolled(currentY > 12);

      if (currentY <= 1) {
        revealedFromBelowRef.current = false;
        setFollowOffset(null);
        setDeptVisible(true);
      } else if (currentY < nh && !revealedFromBelowRef.current) {
        if (delta < -2) {
          revealedFromBelowRef.current = true;
          setFollowOffset(null);
          setDeptVisible(true);
        } else {
          setFollowOffset(-currentY);
          setDeptVisible(true);
        }
      } else {
        setFollowOffset(null);
        if (delta > 2) {
          revealedFromBelowRef.current = false;
          setDeptVisible(false);
          setHoveredDept(null);
        } else if (delta < -2) {
          revealedFromBelowRef.current = true;
          setDeptVisible(true);
        }
      }

      lastScrollYRef.current = currentY;
    };

    syncHeights();
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", syncHeights, { passive: true });

    let ro: ResizeObserver | undefined;
    if (typeof ResizeObserver !== "undefined" && stickyHeaderRef.current) {
      ro = new ResizeObserver(syncHeights);
      ro.observe(stickyHeaderRef.current);
      if (deptBarRef.current) ro.observe(deptBarRef.current);
    }

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", syncHeights);
      ro?.disconnect();
    };
  }, []);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (
        searchBoxRef.current &&
        !searchBoxRef.current.contains(e.target as Node)
      ) {
        setSuggestionsOpen(false);
      }
      if (
        navWrapperRef.current &&
        !navWrapperRef.current.contains(e.target as Node)
      ) {
        setHoveredDept(null);
      }
    };
    const onGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
        setSuggestionsOpen(true);
      }
      if (e.key === "Escape") {
        setHoveredDept(null);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onGlobalKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onGlobalKeyDown);
    };
  }, []);

  const trimmedQuery = query.trim().toLowerCase();

  const matchingCategories = useMemo(() => {
    if (!trimmedQuery) return [];
    return categories
      .filter((c) => c.toLowerCase().includes(trimmedQuery))
      .slice(0, 3);
  }, [categories, trimmedQuery]);

  const matchingProducts = useMemo(() => {
    if (!trimmedQuery) return [];
    const startsWithMatches: Product[] = [];
    const containsMatches: Product[] = [];

    for (const p of products) {
      const nameLower = p.name.toLowerCase();
      const catLower = p.category.toLowerCase();
      const skuLower = (p.sku ?? "").toLowerCase();
      const descLower = p.description.toLowerCase();
      if (nameLower.startsWith(trimmedQuery)) {
        startsWithMatches.push(p);
      } else if (
        nameLower.includes(trimmedQuery) ||
        catLower.includes(trimmedQuery) ||
        skuLower.includes(trimmedQuery) ||
        descLower.includes(trimmedQuery)
      ) {
        containsMatches.push(p);
      }
    }

    return [...startsWithMatches, ...containsMatches].slice(0, 6);
  }, [products, trimmedQuery]);

  const megaMenuProducts = useMemo(() => {
    if (!hoveredDept) return [];
    return products
      .filter((p) => p.category === hoveredDept)
      .slice(0, 4);
  }, [hoveredDept, products]);

  useEffect(() => {
    setHighlightedIndex(-1);
  }, [trimmedQuery]);

  const showDropdown = suggestionsOpen && trimmedQuery.length > 0;

  const initials = currentUser
    ? currentUser.name
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? "")
        .join("")
    : "";

  const showCatalog = () => {
    window.setTimeout(() => {
      requestAnimationFrame(() => {
        const el =
          document.getElementById("all-products") ?? document.getElementById("catalog");
        el?.scrollIntoView?.({ behavior: "smooth", block: "start" });
      });
    }, 35);
  };

  const cartAriaLabel = `Cart, ${count} ${count === 1 ? "item" : "items"}`;

  const handleSelectProductOption = (product: Product) => {
    setSuggestionsOpen(false);
    setHoveredDept(null);
    if (onQuickView) {
      onQuickView(product);
    } else {
      onQueryChange(product.name);
      showCatalog();
    }
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showDropdown) return;
    if (e.key === "Escape") {
      setSuggestionsOpen(false);
      return;
    }
    if (matchingProducts.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIndex((idx) => (idx + 1) % matchingProducts.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIndex((idx) =>
        idx <= 0 ? matchingProducts.length - 1 : idx - 1,
      );
    } else if (e.key === "Enter" && highlightedIndex >= 0) {
      e.preventDefault();
      const chosen = matchingProducts[highlightedIndex];
      if (chosen) handleSelectProductOption(chosen);
    }
  };

  return (
    <>
      <div
        ref={stickyHeaderRef}
        className={`sticky top-0 z-30 text-white transition-colors duration-200 ${
          scrolled
            ? "bg-[#123C70]/85 shadow-md backdrop-blur-md"
            : "bg-[#123C70] shadow-sm"
        }`}
      >
        {/* Row 1: Brand + Search + Account / Cart */}
        <header>
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-2 gap-y-2.5 px-3.5 py-2.5 sm:gap-x-5 sm:gap-y-3 sm:px-6">
            <div className="flex items-center gap-2 sm:gap-2.5">
              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                aria-expanded={mobileMenuOpen}
                aria-label="Toggle departments menu"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white transition hover:bg-white/10 sm:h-9 sm:w-9 md:hidden"
              >
                {mobileMenuOpen ? (
                  <CloseIcon className="h-4 w-4" />
                ) : (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4" aria-hidden="true">
                    <path d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  onCategoryChange("");
                  scrollToPageTop();
                }}
                className="cursor-pointer text-left text-xl font-extrabold tracking-tight text-white sm:text-[26px]"
              >
                Urban<span className="font-bold text-[#F5B82E]">Market</span>
              </button>
            </div>

            <div
              ref={searchBoxRef}
              className="relative order-last w-full md:order-none md:max-w-xl md:flex-1"
            >
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setSuggestionsOpen(false);
                  showCatalog();
                }}
                className="flex w-full items-center rounded-xl border border-white/15 bg-white p-1 pl-4 shadow-xs transition focus-within:ring-2 focus-within:ring-[#F5B82E]"
              >
                <input
                  ref={searchInputRef}
                  type="search"
                  aria-label="Search products"
                  aria-autocomplete="list"
                  aria-expanded={showDropdown}
                  value={query}
                  onFocus={() => setSuggestionsOpen(true)}
                  onKeyDown={handleSearchKeyDown}
                  onChange={(e) => {
                    onQueryChange(e.target.value);
                    setSuggestionsOpen(true);
                  }}
                  placeholder="Search appliances, TVs, mobiles..."
                  className="min-w-0 flex-1 bg-transparent py-1.5 text-sm text-[#202B3C] placeholder:text-[#687386] outline-none"
                />
                <span className="mr-2 hidden rounded border border-[#E5E9F0] bg-[#F5F7FA] px-1.5 py-0.5 text-[10px] font-medium text-[#687386] lg:inline">
                  Ctrl+K
                </span>
                <button
                  type="submit"
                  aria-label="Search"
                  className="flex h-9 w-10 shrink-0 items-center justify-center rounded-lg bg-[#F5B82E] text-[#202B3C] transition hover:bg-[#e5a920]"
                >
                  <SearchIcon className="h-4 w-4" />
                </button>
              </form>

              {showDropdown && (
                <div
                  role="listbox"
                  aria-label="Search suggestions"
                  className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-[#E2E8F0] bg-white text-[#141C24] shadow-xl"
                >
                  {matchingCategories.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 border-b border-[#E2E8F0] bg-[#F6F8FB] px-4 py-2.5">
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-[#5A6573]">
                        Categories:
                      </span>
                      {matchingCategories.map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => {
                            onCategoryChange(cat);
                            onQueryChange("");
                            setSuggestionsOpen(false);
                            showCatalog();
                          }}
                          className="rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs font-medium text-[#141C24] transition hover:border-[#00529B]"
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  )}

                  {matchingProducts.length === 0 ? (
                    <p className="px-4 py-3 text-xs text-[#5A6573]">
                      No quick suggestions for &ldquo;{query.trim()}&rdquo;.
                    </p>
                  ) : (
                    <ul className="max-h-72 divide-y divide-[#E2E8F0] overflow-y-auto">
                      {matchingProducts.map((product, index) => {
                        const outOfStock =
                          typeof product.stock === "number" && product.stock <= 0;
                        const isHighlighted = index === highlightedIndex;
                        return (
                          <li key={product.id} role="option" aria-selected={isHighlighted}>
                            <button
                              type="button"
                              onClick={() => handleSelectProductOption(product)}
                              className={`flex w-full items-center gap-3 px-4 py-2.5 text-left transition ${
                                isHighlighted ? "bg-[#F6F8FB]" : "hover:bg-[#F6F8FB]"
                              }`}
                            >
                              <img
                                src={product.image}
                                alt=""
                                className="h-11 w-11 shrink-0 rounded-md border border-[#E2E8F0] bg-[#F6F8FB] object-cover"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-medium text-[#141C24]">
                                  {product.name}
                                </p>
                                <p className="text-[11px] text-[#5A6573]">
                                  {product.category}
                                  {outOfStock ? " | Out of stock" : ""}
                                </p>
                              </div>
                              <span className="shrink-0 text-xs font-bold text-[#00529B]">
                                {formatPrice(product.price)}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setSuggestionsOpen(false);
                      showCatalog();
                    }}
                    className="flex w-full items-center justify-between border-t border-[#E2E8F0] bg-[#F6F8FB] px-4 py-2.5 text-xs font-semibold text-[#00529B] hover:bg-[#edf2f8]"
                  >
                    <span>View all results for &ldquo;{query.trim()}&rdquo;</span>
                    <span>&rarr;</span>
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center gap-1 sm:gap-2">
              {currentUser ? (
                <div className="flex items-center gap-1 sm:gap-1.5">
                  <div className="hidden items-center gap-2 rounded-lg bg-white/10 py-1 pl-1.5 pr-2.5 lg:flex">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#F5B82E] text-[10px] font-bold text-[#202B3C]">
                      {initials || <UserIcon className="h-3 w-3" />}
                    </span>
                    <span className="max-w-[95px] truncate text-xs font-semibold text-white">
                      {currentUser.name}
                    </span>
                  </div>
                  {onOpenOrders && currentUser.role !== "admin" && (
                    <button
                      type="button"
                      onClick={onOpenOrders}
                      className="hidden rounded-lg px-2.5 py-2 text-xs font-medium text-white/90 transition hover:bg-white/10 hover:text-white sm:inline-flex"
                    >
                      Orders{orderCount > 0 ? ` (${orderCount})` : ""}
                    </button>
                  )}
                  {currentUser.role === "admin" && onToggleAdmin && (
                    <button
                      type="button"
                      onClick={onToggleAdmin}
                      aria-pressed={adminView}
                      className={`rounded-lg border px-2 py-1 text-[11px] font-semibold transition sm:px-2.5 sm:py-1.5 sm:text-xs ${
                        adminView
                          ? "border-[#F5B82E] bg-[#F5B82E] text-[#202B3C]"
                          : "border-white/30 bg-white/10 text-white hover:bg-white/20"
                      }`}
                    >
                      {adminView ? "Storefront" : "Admin Panel"}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={signOut}
                    className="rounded-lg px-2 py-1.5 text-[11px] font-medium text-white/85 transition hover:bg-white/10 hover:text-white sm:px-2.5 sm:py-2 sm:text-xs"
                  >
                    Sign out
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openAuthModal({ mode: "signin" })}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-white/90 transition hover:bg-white/10 hover:text-white sm:gap-1.5 sm:px-2.5 sm:py-2 sm:text-sm"
                  >
                    <UserIcon className="h-4 w-4" />
                    <span>Sign in</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openAuthModal({ mode: "signup" })}
                    className="hidden rounded-lg border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20 sm:inline-flex"
                  >
                    Sign up
                  </button>
                </div>
              )}

              {currentUser?.role !== "admin" && (
                <button
                  ref={cartButtonRef}
                  type="button"
                  onClick={onCartClick}
                  aria-expanded={cartOpen}
                  aria-controls="cart-drawer"
                  aria-label={cartAriaLabel}
                  className="inline-flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-semibold text-white transition hover:bg-white/10 sm:px-3 sm:text-sm"
                >
                  <span className="relative inline-flex items-center justify-center">
                    <CartIcon className="h-5 w-5 shrink-0" />
                    {count > 0 && (
                      <span
                        aria-hidden="true"
                        className="absolute -right-2 -top-2 inline-flex h-[18px] min-w-[20px] items-center justify-center rounded-full bg-[#F5B82E] px-1 text-[11px] font-bold leading-none text-[#141C24] ring-2 ring-[#123C70]"
                      >
                        {count}
                      </span>
                    )}
                  </span>
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile departments"
            className="border-t border-white/10 bg-[#0E315C] px-4 py-3 md:hidden"
          >
            <div className="flex flex-wrap gap-1.5">
              {["", ...categories].map((c) => {
                const active = category === c;
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => {
                      onCategoryChange(c);
                      setMobileMenuOpen(false);
                      showCatalog();
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                      active
                        ? "bg-[#F5B82E] font-bold text-[#202B3C]"
                        : "bg-white/10 text-white hover:bg-white/20"
                    }`}
                  >
                    <span
                      className={`flex h-5 w-5 items-center justify-center rounded ${
                        active ? "bg-white/90" : "bg-white/95"
                      }`}
                    >
                      <CategoryStickerIcon category={c} active={false} className="h-3.5 w-3.5" />
                    </span>
                    <span>{c || "All Products"}</span>
                  </button>
                );
              })}
            </div>
            {currentUser && currentUser.role !== "admin" && onOpenOrders && (
              <div className="mt-2.5 flex flex-wrap gap-2 border-t border-white/10 pt-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenOrders();
                  }}
                  className="rounded-md bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/20"
                >
                  My Orders{orderCount > 0 ? ` (${orderCount})` : ""}
                </button>
              </div>
            )}
          </nav>
        )}
      </div>

      {/* Row 2: Deep Blue Department Navigation with Category Icons & Mega-Menu Preview */}
      <div className="hidden md:block" style={{ height: navHeight }}>
        <div
          ref={navWrapperRef}
          onMouseLeave={() => setHoveredDept(null)}
          style={{ top: headerHeight }}
          className={`fixed inset-x-0 z-20 ${
            deptVisible ? "pointer-events-auto" : "pointer-events-none"
          }`}
        >
          <div className="overflow-hidden">
            <div
              ref={deptBarRef}
              style={
                followOffset !== null
                  ? { transform: `translate3d(0, ${followOffset}px, 0)` }
                  : undefined
              }
              className={`text-white will-change-transform ${
                scrolled ? "bg-[#0E315C]/85 shadow-md backdrop-blur-md" : "bg-[#0E315C]"
              } ${
                followOffset === null
                  ? `transition-transform duration-300 ease-out ${
                      deptVisible ? "translate-y-0" : "-translate-y-full"
                    }`
                  : ""
              }`}
            >
              <nav
                aria-label="Departments"
                className={`mx-auto flex max-w-7xl items-center overflow-x-auto px-4 py-1.5 sm:px-6 ${
                  categories.length >= 7
                    ? "justify-between gap-3 lg:gap-4"
                    : "justify-start gap-6 sm:gap-8"
                }`}
              >
                {["", ...categories].map((c) => {
                  const active = category === c;
                  return (
                    <button
                      key={c}
                      type="button"
                      aria-pressed={active}
                      onMouseEnter={() => setHoveredDept(c || null)}
                      onFocus={() => setHoveredDept(c || null)}
                      onClick={() => {
                        setHoveredDept(null);
                        onCategoryChange(c);
                        showCatalog();
                      }}
                      className={`group flex shrink-0 flex-col items-center gap-1 rounded-lg px-3 py-1 text-xs font-semibold whitespace-nowrap transition sm:text-[13px] ${
                        active
                          ? "bg-white/10 text-[#F5B82E]"
                          : "text-white/90 hover:bg-white/10 hover:text-white"
                      }`}
                    >
                      <span
                        className={`flex h-7 w-7 items-center justify-center rounded-lg shadow-2xs transition group-hover:-translate-y-0.5 ${
                          active
                            ? "bg-[#F5B82E] ring-2 ring-[#F5B82E]/40"
                            : "bg-white/95"
                        }`}
                      >
                        <CategoryStickerIcon category={c} active={active} className="h-[18px] w-[18px]" />
                      </span>
                      <span>{c || "All Products"}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
          </div>

          {deptVisible && hoveredDept && megaMenuProducts.length > 0 && (
            <div className="border-b border-[#E5E9F0] bg-white text-[#202B3C] shadow-xl">
              <div className="mx-auto max-w-7xl px-6 py-5">
                <div className="mb-3 flex items-center justify-between border-b border-[#E5E9F0] pb-2.5">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#123C70]">
                      {hoveredDept}
                    </p>
                    <p className="text-xs text-[#687386]">
                      Popular picks in {hoveredDept}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onCategoryChange(hoveredDept);
                      setHoveredDept(null);
                      showCatalog();
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#123C70] hover:underline"
                  >
                    <span>Shop all {hoveredDept}</span>
                    <ArrowRightIcon className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-4 gap-4">
                  {megaMenuProducts.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectProductOption(item)}
                      className="group flex items-center gap-3 rounded-lg border border-[#E5E9F0] bg-white p-2.5 text-left transition hover:border-[#123C70]/40 hover:bg-[#F5F7FA]"
                    >
                      <img
                        src={item.image}
                        alt=""
                        className="h-12 w-12 shrink-0 rounded-md bg-[#F5F7FA] object-cover"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[#202B3C] group-hover:text-[#123C70]">
                          {item.name}
                        </p>
                        <p className="mt-0.5 text-xs font-bold text-[#123C70]">
                          {formatPrice(item.price)}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
