import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchCategories, fetchProducts } from "./api/products";
import { AdminPanel, type AdminTab } from "./components/AdminPanel";
import { AuthModal } from "./components/AuthModal";
import { CartDrawer } from "./components/CartDrawer";
import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { Hero } from "./components/Hero";
import { CheckIcon } from "./components/Icons";
import { OrderHistoryModal } from "./components/OrderHistoryModal";
import { ProductCard } from "./components/ProductCard";
import { QuickViewModal } from "./components/QuickViewModal";
import { SearchFilters } from "./components/SearchFilters";
import { EmptyState, ErrorState, LoadingState } from "./components/States";
import { Showcase } from "./components/Showcase";
import { useAuthStore } from "./store/authStore";
import { getMaxCartQuantity, useCartStore } from "./store/cartStore";
import type { Product, SortOption } from "./types";

export default function App() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("featured");
  const [cartOpen, setCartOpen] = useState(false);
  const [ordersOpen, setOrdersOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(() => window.location.hash === "#admin");
  const [adminInitialTab, setAdminInitialTab] = useState<AdminTab>("products");
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const cartButtonRef = useRef<HTMLButtonElement>(null);

  const currentUser = useAuthStore((s) => s.currentUser);
  const isHydrating = useAuthStore((s) => s.isHydrating);
  const consumePendingAction = useAuthStore((s) => s.consumePendingAction);
  const hydrateSession = useAuthStore((s) => s.hydrateSession);
  const addItem = useCartStore((s) => s.addItem);
  const syncStockFromCatalog = useCartStore((s) => s.syncStockFromCatalog);
  const queryClient = useQueryClient();

  const setAdminView = useCallback((open: boolean) => {
    setAdminOpen(open);
    const base = window.location.pathname + window.location.search;
    if (open) {
      if (window.location.hash !== "#admin") {
        window.history.replaceState(null, "", `${base}#admin`);
      }
    } else if (window.location.hash === "#admin") {
      window.history.replaceState(null, "", base);
    }
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setAdminOpen(window.location.hash === "#admin");
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  useEffect(() => {
    void hydrateSession();
  }, [hydrateSession]);

  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: ["products"],
    queryFn: () => fetchProducts(),
  });

  useEffect(() => {
    if (data && data.length > 0) {
      syncStockFromCatalog(data);
    }
  }, [data, syncStockFromCatalog]);

  const { data: apiCategories } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => (await fetchCategories()) ?? [],
  });

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (adminOpen && !isHydrating && currentUser?.role !== "admin") {
      setAdminView(false);
    }
    if (ordersOpen && !isHydrating && !currentUser) {
      setOrdersOpen(false);
    }
  }, [adminOpen, ordersOpen, isHydrating, currentUser, setAdminView]);

  const categories = useMemo(() => {
    const fromProducts = (data ?? []).map((p) => p.category);
    const merged = new Set([...(apiCategories ?? []), ...fromProducts].filter(Boolean));
    return Array.from(merged).sort();
  }, [apiCategories, data]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = (data ?? []).filter(
      (p) =>
        (!category || p.category === category) &&
        (!q ||
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)),
    );

    if (sortBy === "price-asc") {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortBy === "price-desc") {
      return [...list].sort((a, b) => b.price - a.price);
    }
    if (sortBy === "rating") {
      return [...list].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
    }
    return list;
  }, [data, query, category, sortBy]);

  const closeCart = useCallback(() => {
    setCartOpen(false);
    cartButtonRef.current?.focus();
  }, []);

  const handleCartClick = () => {
    if (cartOpen) {
      closeCart();
    } else {
      setCartOpen(true);
    }
  };

  const handleAddToCart = (product: Product, quantity = 1) => {
    const maxStock = getMaxCartQuantity(product);
    if (maxStock <= 0) {
      setToast(`${product.name} is out of stock.`);
      return;
    }
    const inCart = useCartStore.getState().items.find((i) => i.id === product.id)?.quantity ?? 0;
    if (inCart >= maxStock) {
      setToast(`Only ${maxStock} unit(s) of ${product.name} available in stock.`);
      return;
    }
    addItem(product, quantity);
    setToast(`Added ${product.name} to your bag.`);
  };

  const handleAuthSuccess = (message: string) => {
    const pending = consumePendingAction();
    if (pending?.type === "checkout") {
      setCartOpen(true);
      setToast("Signed in! Click Buy now to complete your order.");
      return;
    }
    setToast(message);
  };

  const resetFilters = () => {
    setQuery("");
    setCategory("");
    setSortBy("featured");
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#ffffff] text-[#12233a]">
      <Header
        query={query}
        category={category}
        categories={categories}
        onQueryChange={setQuery}
        onCategoryChange={setCategory}
        cartOpen={cartOpen}
        onCartClick={handleCartClick}
        onOpenOrders={() => setOrdersOpen(true)}
        adminView={adminOpen}
        onToggleAdmin={() => {
          setAdminInitialTab("products");
          setAdminView(!adminOpen);
        }}
        cartButtonRef={cartButtonRef}
      />

      {adminOpen && currentUser?.role === "admin" ? (
        <AdminPanel
          initialTab={adminInitialTab}
          onBackToStore={() => setAdminView(false)}
          onNotify={(msg) => setToast(msg)}
        />
      ) : (
        <>
          <Hero
            products={data}
            onQuickView={setQuickViewProduct}
            onSelectCategory={setCategory}
            onOpenCart={handleCartClick}
            onEditHero={() => {
              setAdminInitialTab("banners");
              setAdminView(true);
            }}
          />

          <main id="catalog" className="mx-auto w-full max-w-7xl flex-1 space-y-8 px-4 py-6 sm:px-6">
            <ul aria-label="Store services" className="grid gap-px overflow-hidden rounded-xl border border-[#e3e9f0] bg-[#e3e9f0] sm:grid-cols-2 lg:grid-cols-4">
              <li className="bg-white px-5 py-4"><p className="text-sm font-bold">Free delivery</p><p className="text-xs text-[#5b6b80]">On orders over Rs. 10,000</p></li>
              <li className="bg-white px-5 py-4"><p className="text-sm font-bold">30-day returns</p><p className="text-xs text-[#5b6b80]">Send it back if it does not suit</p></li>
              <li className="bg-white px-5 py-4"><p className="text-sm font-bold">Easy checkout</p><p className="text-xs text-[#5b6b80]">Sign in only when you buy</p></li>
              <li className="bg-white px-5 py-4"><p className="text-sm font-bold">Here to help</p><p className="text-xs text-[#5b6b80]">Support for every order</p></li>
            </ul>

            {data && data.length > 0 && !query && !category && (
              <Showcase products={data} onSelectCategory={setCategory} onQuickView={setQuickViewProduct} />
            )}

            <div id="all-products" className="flex scroll-mt-40 flex-wrap items-center justify-between gap-4 border-b border-[#e3e9f0] pb-3">
              <div>
                <h2 className="text-2xl font-bold">Our products</h2>
                {data && data.length > 0 && (
                  <p role="status" className="text-sm text-[#5b6b80]">
                    Showing {filtered.length} of {data.length} products
                  </p>
                )}
              </div>
              <SearchFilters
                category={category}
                sortBy={sortBy}
                categories={categories}
                onCategoryChange={setCategory}
                onSortChange={setSortBy}
              />
            </div>

            {isPending && <LoadingState />}

            {isError && (
              <ErrorState
                message={error instanceof Error ? error.message : "Unknown error."}
                onRetry={() => void refetch()}
              />
            )}

            {data && data.length === 0 && (
              <EmptyState title="No products available" description="Please check back later." />
            )}

            {data && data.length > 0 && (
              <>
                {filtered.length === 0 ? (
                  <EmptyState
                    title="No products match your search"
                    description="Try a different search term or category."
                    action={
                      <button
                        type="button"
                        onClick={resetFilters}
                        className="rounded-full bg-[#0072bc] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0072bc] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#12233a]"
                      >
                        Clear filters
                      </button>
                    }
                  />
                ) : (
                  <ul className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
                    {filtered.map((p) => (
                      <ProductCard
                        key={p.id}
                        product={p}
                        onAddToCart={(prod) => handleAddToCart(prod, 1)}
                        onQuickView={setQuickViewProduct}
                      />
                    ))}
                  </ul>
                )}
              </>
            )}

          </main>
        </>
      )}

      <Footer />

      {cartOpen && (
        <CartDrawer
          products={data}
          onClose={closeCart}
          onViewHistory={() => setOrdersOpen(true)}
          onOrderCompleted={() => {
            void queryClient.invalidateQueries({ queryKey: ["products"] });
            void queryClient.invalidateQueries({ queryKey: ["admin-products"] });
            void queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
          }}
        />
      )}

      <OrderHistoryModal
        open={ordersOpen}
        products={data}
        onClose={() => setOrdersOpen(false)}
        onNotify={(msg) => setToast(msg)}
        onOpenCart={() => setCartOpen(true)}
      />

      <QuickViewModal
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
        onAddToCart={handleAddToCart}
      />

      <AuthModal onSuccess={handleAuthSuccess} />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full bg-[#0072bc] px-5 py-2.5 text-xs font-semibold text-white shadow-xl"
        >
          <CheckIcon className="h-3.5 w-3.5 text-[#ffc72c]" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
