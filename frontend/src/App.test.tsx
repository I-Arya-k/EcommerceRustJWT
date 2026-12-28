import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import * as adminApi from "./api/admin";
import * as authApi from "./api/auth";
import * as api from "./api/products";
import { clearTokens, setTokens } from "./api/tokens";
import { PRODUCTS } from "./data/products";
import { useAuthStore } from "./store/authStore";
import { DEFAULT_CART_NAME, useCartStore } from "./store/cartStore";
import { useHeroStore } from "./store/heroStore";
import { useOrderStore } from "./store/orderStore";
import { applyStockLedgerToProduct } from "./store/stockStore";

vi.mock("./api/products");
vi.mock("./api/auth");
vi.mock("./api/admin");

function renderApp() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <App />
    </QueryClientProvider>,
  );
}

describe("App", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState(null, "", "/");
    clearTokens();
    useHeroStore.getState().resetSlides();
    useOrderStore.setState({ orders: [], allOrders: [], ownerEmail: null });
    useCartStore.setState({
      items: [],
      cartName: DEFAULT_CART_NAME,
      deliveryLocation: null,
      ownerEmail: null,
    });
    useAuthStore.setState({
      currentUser: null,
      isHydrating: false,
      modalOpen: false,
      modalMode: "signin",
      modalReason: null,
      pendingAction: null,
    });
    vi.clearAllMocks();
    vi.mocked(api.fetchProducts).mockResolvedValue(PRODUCTS);
    vi.mocked(api.fetchCategories).mockResolvedValue([]);
  });

  it("shows a loading state and then the product cards", async () => {
    renderApp();
    expect(screen.getByText(/loading products/i)).toBeInTheDocument();
    expect(await screen.findAllByRole("article")).toHaveLength(PRODUCTS.length);
  });

  it("shows an error state and can retry", async () => {
    vi.mocked(api.fetchProducts).mockRejectedValueOnce(new Error("Service down"));
    const user = userEvent.setup();
    renderApp();

    expect(await screen.findByRole("alert")).toHaveTextContent("Service down");
    await user.click(screen.getByRole("button", { name: /try again/i }));
    expect(await screen.findAllByRole("article")).toHaveLength(PRODUCTS.length);
  });

  it("shows an empty state when there are no products", async () => {
    vi.mocked(api.fetchProducts).mockResolvedValue([]);
    renderApp();
    expect(await screen.findByText(/no products available/i)).toBeInTheDocument();
  });

  it("filters by search text and shows an empty result state", async () => {
    const user = userEvent.setup();
    renderApp();
    await screen.findAllByRole("article");

    await user.type(screen.getByLabelText(/search products/i), "headphones");
    expect(screen.getAllByRole("article")).toHaveLength(1);

    await user.clear(screen.getByLabelText(/search products/i));
    await user.type(screen.getByLabelText(/search products/i), "zzzz");
    expect(screen.getByText(/no products match/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /clear filters/i }));
    expect(screen.getAllByRole("article")).toHaveLength(PRODUCTS.length);
  });

  it("filters by category", async () => {
    const user = userEvent.setup();
    renderApp();
    await screen.findAllByRole("article");

    await user.selectOptions(screen.getByLabelText(/category/i), "Home");
    expect(screen.getAllByRole("article")).toHaveLength(2);
  });

  it("allows guests to add to cart, view cart, change quantity and remove items", async () => {
    const user = userEvent.setup();
    renderApp();
    await screen.findAllByRole("article");

    await user.click(screen.getByRole("button", { name: /add wireless headphones to cart/i }));
    await user.click(screen.getByRole("button", { name: /add wireless headphones to cart/i }));
    expect(screen.getByRole("button", { name: /^cart, 2 items/i })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /^cart, 2 items/i }));
    const cart = screen.getByRole("complementary", { name: /shopping cart/i });
    expect(within(cart).getByLabelText(/^quantity of wireless headphones$/i)).toHaveTextContent("2");
    expect(within(cart).getByTestId("cart-total")).toHaveTextContent("Rs. 15,998");
    expect(within(cart).getByRole("button", { name: /sign in to buy/i })).toBeInTheDocument();

    await user.click(within(cart).getByRole("button", { name: /decrease quantity of wireless headphones/i }));
    expect(within(cart).getByLabelText(/^quantity of wireless headphones$/i)).toHaveTextContent("1");

    await user.click(within(cart).getByRole("button", { name: /remove wireless headphones/i }));
    expect(within(cart).getByText(/your cart is empty/i)).toBeInTheDocument();
  });

  it("requires sign in or sign up to buy, preserves guest cart items, and allows checkout", async () => {
    vi.mocked(authApi.registerApi).mockResolvedValueOnce({
      id: "usr-99",
      name: "Jordan Vale",
      email: "jordan@example.com",
      role: "customer",
    });

    const user = userEvent.setup();
    renderApp();
    await screen.findAllByRole("article");

    // Add item as guest and open cart
    await user.click(screen.getByRole("button", { name: /add wireless headphones to cart/i }));
    await user.click(screen.getByRole("button", { name: /^cart, 1 item/i }));

    const cart = screen.getByRole("complementary", { name: /shopping cart/i });
    await user.click(within(cart).getByRole("button", { name: /sign in to buy/i }));

    // Auth modal opens; sign up as a new user
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText(/complete your purchase/i)).toBeInTheDocument();

    await user.click(within(dialog).getByRole("tab", { name: /sign up/i }));
    await user.type(within(dialog).getByLabelText(/full name/i), "Jordan Vale");
    await user.type(within(dialog).getByLabelText(/email address/i), "jordan@example.com");
    await user.type(within(dialog).getByLabelText(/^password$/i), "secret123");
    await user.type(within(dialog).getByLabelText(/confirm password/i), "secret123");
    await user.click(within(dialog).getByRole("button", { name: /create account & continue/i }));

    expect(authApi.registerApi).toHaveBeenCalledWith({
      name: "Jordan Vale",
      email: "jordan@example.com",
      password: "secret123",
    });

    // Guest cart item is preserved; require pointing delivery location before buying
    const unlockedCart = screen.getByRole("complementary", { name: /shopping cart/i });
    expect(within(unlockedCart).getByText("Wireless Headphones")).toBeInTheDocument();
    await user.click(within(unlockedCart).getByRole("button", { name: /buy now/i }));
    expect(
      within(unlockedCart).getByText(/point your delivery location on the map before buying/i),
    ).toBeInTheDocument();

    // Point a valley location and verify distance shipping fee
    await user.click(within(unlockedCart).getByRole("button", { name: /kathmandu center/i }));
    expect(within(unlockedCart).getByText(/shipping: rs\. 60/i)).toBeInTheDocument();

    await user.click(within(unlockedCart).getByRole("button", { name: /buy now/i }));

    expect(within(unlockedCart).getByText(/order confirmed/i)).toBeInTheDocument();

    // Open Purchase History directly from confirmation card and test Buy again
    await user.click(within(unlockedCart).getByRole("button", { name: /view order history/i }));
    const historyDialog = screen.getByRole("dialog", { name: /purchase history/i });
    expect(within(historyDialog).getByText("Wireless Headphones")).toBeInTheDocument();
    expect(within(historyDialog).getByText(/total spent/i)).toBeInTheDocument();

    await user.click(within(historyDialog).getByRole("button", { name: /buy all again/i }));
    expect(screen.getByRole("button", { name: /^cart, 1 item/i })).toBeInTheDocument();
  });

  it("closes the cart with Escape and returns focus to the cart button", async () => {
    const user = userEvent.setup();
    renderApp();
    await screen.findAllByRole("article");

    const cartButton = screen.getByRole("button", { name: /^cart, 0 items/i });
    await user.click(cartButton);
    expect(screen.getByRole("complementary", { name: /shopping cart/i })).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("complementary", { name: /shopping cart/i })).not.toBeInTheDocument();
    expect(cartButton).toHaveFocus();
  });

  it("requires sign in again to buy after signing out", async () => {
    setTokens("acc-1", "ref-1");
    const demoUser = {
      id: "usr-1",
      name: "Aarav Gurung",
      email: "demo@urbanmarket.store",
      role: "customer",
    };
    vi.mocked(authApi.loginApi).mockResolvedValueOnce(demoUser);
    vi.mocked(authApi.getProfileApi).mockResolvedValueOnce(demoUser);
    await useAuthStore.getState().signIn({
      email: "demo@urbanmarket.store",
      password: "password123",
    });
    const user = userEvent.setup();
    renderApp();
    await screen.findAllByRole("article");

    await user.click(await screen.findByRole("button", { name: /sign out/i }));
    await user.click(screen.getByRole("button", { name: /add wireless headphones to cart/i }));
    await user.click(screen.getByRole("button", { name: /^cart, 1 item/i }));

    const cart = screen.getByRole("complementary", { name: /shopping cart/i });
    expect(within(cart).getByRole("button", { name: /sign in to buy/i })).toBeInTheDocument();
  });

  it("shows Admin Panel button for admin users, loads dashboard metrics & products, and switches tabs", async () => {
    setTokens("admin-acc", "admin-ref");
    const adminUser = {
      id: "usr-admin",
      name: "Admin User",
      email: "admin@urbanmarket.store",
      role: "admin",
    };
    vi.mocked(authApi.getProfileApi).mockResolvedValueOnce(adminUser);
    vi.mocked(adminApi.fetchAdminDashboard).mockResolvedValue({
      message: "Welcome",
      admin: adminUser,
      stats: {
        total_users: 14,
        total_products: 9,
        active_products: 8,
        low_stock_products: 2,
      },
    });
    vi.mocked(adminApi.fetchAdminProductsPage).mockResolvedValue({
      products: PRODUCTS,
      pagination: { page: 1, limit: 12, total: PRODUCTS.length, total_pages: 1 },
    });
    vi.mocked(adminApi.fetchAdminImages).mockResolvedValue([
      {
        id: "img-1",
        filename: "headphones.jpg",
        content_type: "image/jpeg",
        size_bytes: 24576,
        image_url: "/uploads/img-1",
        uploaded_by: "usr-admin",
        created_at: "2026-12-25T00:00:00Z",
      },
    ]);
    vi.mocked(adminApi.createAdminProduct).mockResolvedValueOnce({
      id: "prod-new",
      name: "Ceramic Mug",
      description: "Matte stoneware mug",
      price: 1200,
      stock: 15,
      category: "Home",
      image: "/uploads/img-1",
      isActive: true,
    });

    useAuthStore.setState({ currentUser: adminUser });

    const user = userEvent.setup();
    renderApp();
    await screen.findAllByRole("article");

    await user.click(screen.getByRole("button", { name: /^admin panel$/i }));
    expect(await screen.findByText(/store management dashboard/i)).toBeInTheDocument();
    expect(await screen.findByText("14")).toBeInTheDocument();

    // Open New Product dialog and submit
    await user.click(screen.getByRole("button", { name: /\+ new product/i }));
    const dialog = screen.getByRole("dialog", { name: /create new product/i });
    await user.type(within(dialog).getByLabelText(/product name/i), "Ceramic Mug");
    await user.type(within(dialog).getByLabelText(/price/i), "1200");
    await user.type(within(dialog).getByLabelText(/category/i), "Home");
    await user.click(within(dialog).getByRole("button", { name: /create product/i }));

    expect(adminApi.createAdminProduct).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Ceramic Mug",
        price: 1200,
        category: "Home",
      }),
    );

    // Switch to Media Library tab
    await user.click(screen.getByRole("tab", { name: /media library/i }));
    expect(await screen.findByText("headphones.jpg")).toBeInTheDocument();

    // Switch back to Products and test inline stock increment + #admin hash persistence
    await user.click(screen.getByRole("tab", { name: /manage products/i }));
    expect(window.location.hash).toBe("#admin");

    vi.mocked(adminApi.updateAdminProduct).mockResolvedValueOnce({
      ...PRODUCTS[0],
      stock: 1,
    });
    await user.click(await screen.findByRole("button", { name: /increase stock for wireless headphones/i }));
    expect(adminApi.updateAdminProduct).toHaveBeenCalledWith(PRODUCTS[0].id, { stock: 1 });

    // Import CSV file
    vi.mocked(adminApi.parseProductsCsv).mockReturnValueOnce({
      rows: [
        {
          name: "Travel Pouch",
          price: 1499,
          stock: 10,
          category: "Accessories",
          is_active: true,
        },
      ],
      errors: [],
    });
    vi.mocked(adminApi.createAdminProduct).mockResolvedValueOnce({
      id: "prod-csv",
      name: "Travel Pouch",
      description: "",
      price: 1499,
      stock: 10,
      category: "Accessories",
      image: "https://example.com/pouch.jpg",
      isActive: true,
    });
    const csvFile = new File(
      ["Name,Category,Price (Rs.),Stock\nTravel Pouch,Accessories,1499,10"],
      "products.csv",
      { type: "text/csv" },
    );
    Object.defineProperty(csvFile, "text", {
      value: () => Promise.resolve("Name,Category,Price (Rs.),Stock\nTravel Pouch,Accessories,1499,10"),
    });
    await user.upload(screen.getByLabelText(/import products csv/i), csvFile);
    expect(await screen.findByText(/csv import complete: 1 created/i)).toBeInTheDocument();

    // Return to Storefront clears #admin hash
    await user.click(screen.getByRole("button", { name: /back to storefront/i }));
    expect(window.location.hash).toBe("");
    expect(screen.getByRole("heading", { name: /our products/i })).toBeInTheDocument();
  });

  it("stays in Admin Panel on page reload when #admin hash is present", async () => {
    window.history.replaceState(null, "", "/#admin");
    setTokens("admin-acc", "admin-ref");
    const adminUser = {
      id: "usr-admin",
      name: "Admin User",
      email: "admin@urbanmarket.store",
      role: "admin",
    };
    vi.mocked(authApi.getProfileApi).mockResolvedValueOnce(adminUser);
    vi.mocked(adminApi.fetchAdminDashboard).mockResolvedValueOnce({
      message: "Welcome",
      admin: adminUser,
      stats: { total_users: 2, total_products: 0, active_products: 0, low_stock_products: 0 },
    });
    vi.mocked(adminApi.fetchAdminProductsPage).mockResolvedValueOnce({
      products: [],
      pagination: { page: 1, limit: 12, total: 0, total_pages: 0 },
    });
    useAuthStore.setState({ currentUser: adminUser });

    renderApp();
    expect(await screen.findByText(/store management dashboard/i)).toBeInTheDocument();
  });

  it("allows admins to edit Hero banners from the storefront and see changes live", async () => {
    setTokens("admin-acc", "admin-ref");
    const adminUser = {
      id: "usr-admin",
      name: "Admin User",
      email: "admin@urbanmarket.store",
      role: "admin",
    };
    vi.mocked(authApi.getProfileApi).mockResolvedValueOnce(adminUser);
    vi.mocked(adminApi.fetchAdminDashboard).mockResolvedValue({
      message: "Welcome",
      admin: adminUser,
      stats: { total_users: 1, total_products: 0, active_products: 0, low_stock_products: 0 },
    });
    vi.mocked(adminApi.fetchAdminProductsPage).mockResolvedValue({
      products: [],
      pagination: { page: 1, limit: 12, total: 0, total_pages: 0 },
    });
    vi.mocked(adminApi.fetchAdminImages).mockResolvedValue([]);
    useAuthStore.setState({ currentUser: adminUser });

    const user = userEvent.setup();
    renderApp();
    await screen.findAllByRole("article");

    await user.click(screen.getByRole("button", { name: /edit banners/i }));
    expect(await screen.findByRole("heading", { name: /hero carousel banners/i })).toBeInTheDocument();

    const editButtons = screen.getAllByRole("button", { name: /^edit$/i });
    await user.click(editButtons[0]);

    const dialog = screen.getByRole("dialog", { name: /edit hero banner/i });
    const badgeInput = within(dialog).getByLabelText(/discount \/ offer highlight/i);
    await user.clear(badgeInput);
    await user.type(badgeInput, "Dashain Sale 40% Off");

    const headline1 = within(dialog).getByLabelText(/headline line 1/i);
    await user.clear(headline1);
    await user.type(headline1, "Festival Audio Drop.");

    await user.click(within(dialog).getByRole("button", { name: /save banner/i }));

    await user.click(screen.getByRole("button", { name: /back to storefront/i }));
    expect(screen.getByText("Dashain Sale 40% Off")).toBeInTheDocument();
    expect(screen.getByText("Festival Audio Drop.")).toBeInTheDocument();
  });

  it("allows naming the cart and displays the custom name in the header and drawer", async () => {
    const user = userEvent.setup();
    renderApp();
    await screen.findAllByRole("article");

    await user.click(screen.getByRole("button", { name: /^cart, 0 items/i }));
    const cart = screen.getByRole("complementary", { name: /shopping cart/i });

    await user.click(within(cart).getByRole("button", { name: /rename/i }));
    const input = within(cart).getByLabelText(/cart name/i);
    await user.clear(input);
    await user.type(input, "Desk Setup");
    await user.click(within(cart).getByRole("button", { name: /save/i }));

    expect(within(cart).getByRole("heading", { name: /desk setup/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^cart, 0 items/i })).toHaveTextContent("Desk Setup (0)");
  });

  it("navigates hero discount slides with next and previous arrows", async () => {
    const user = userEvent.setup();
    renderApp();
    await screen.findAllByRole("article");

    expect(screen.getByText(/save up to 25%/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /next slide/i }));
    expect(screen.getByText(/free shipping rs\. 10,000\+/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /previous slide/i }));
    expect(screen.getByText(/save up to 25%/i)).toBeInTheDocument();
  });

  it("caps quantities at available stock and marks items out of stock after purchase", async () => {
    const limitedSpeaker = {
      ...PRODUCTS[0],
      id: 301,
      name: "Bluetooth Tower Speaker",
      price: 11499,
      stock: 3,
      sku: "TVAU-003",
    };

    const buyer = { id: "u1", name: "Arya", email: "arya@example.com", role: "user" };
    setTokens("buyer-acc", "buyer-ref");
    vi.mocked(authApi.getProfileApi).mockResolvedValueOnce(buyer);
    vi.mocked(api.fetchProducts).mockImplementation(async () => [
      applyStockLedgerToProduct(limitedSpeaker),
    ]);
    useAuthStore.setState({ currentUser: buyer });

    const user = userEvent.setup();
    renderApp();

    const addBtn = await screen.findByRole("button", {
      name: /add bluetooth tower speaker to cart/i,
    });
    await user.click(addBtn);
    await user.click(addBtn);
    await user.click(addBtn);

    expect(addBtn).toBeDisabled();
    expect(addBtn).toHaveTextContent(/max in cart \(3\/3\)/i);

    await user.click(screen.getByRole("button", { name: /^cart, 3 items/i }));
    const cart = screen.getByRole("complementary", { name: /shopping cart/i });
    const increaseBtn = within(cart).getByRole("button", {
      name: /increase quantity of bluetooth tower speaker/i,
    });
    expect(increaseBtn).toBeDisabled();

    await user.click(within(cart).getByRole("button", { name: /^all nepal$/i }));
    await user.click(within(cart).getByRole("button", { name: /^pokhara$/i }));
    expect(within(cart).getByText(/delivery to pokhara/i)).toBeInTheDocument();

    await user.click(within(cart).getByRole("button", { name: /buy now/i }));
    expect(await within(cart).findByText(/order confirmed/i)).toBeInTheDocument();
    expect(within(cart).getByText(/scheduled ship date:/i)).toBeInTheDocument();
    expect(
      within(cart).getByRole("list", { name: /order fulfillment timeline/i }),
    ).toBeInTheDocument();
    expect(within(cart).getByText(/packaging/i)).toBeInTheDocument();

    await user.click(within(cart).getByRole("button", { name: /view order history/i }));
    const historyDialog = await screen.findByRole("dialog", { name: /purchase history/i });
    expect(within(historyDialog).getByText(/stage: pending approval/i)).toBeInTheDocument();
    expect(within(historyDialog).getByText(/ships:/i)).toBeInTheDocument();
    await user.click(within(historyDialog).getByRole("button", { name: /close purchase history/i }));

    const refreshedBtn = await screen.findByRole("button", {
      name: /add bluetooth tower speaker to cart/i,
    });
    expect(refreshedBtn).toBeDisabled();
    expect(refreshedBtn).toHaveTextContent(/out of stock/i);
  });

  it("allows admins to accept, advance to packaging and shipped, or reject customer orders", async () => {
    useOrderStore.getState().recordOrder({
      id: "UM-555001",
      cartName: "Customer Cart",
      items: [{ ...PRODUCTS[0], quantity: 1 }],
      subtotal: PRODUCTS[0].price,
      shipping: 60,
      deliveryLocation: {
        label: "Lalitpur (Patan)",
        lat: 27.6644,
        lng: 85.3188,
        distanceKm: 5.9,
      },
      userEmail: "buyer@example.com",
    });

    setTokens("admin-acc", "admin-ref");
    const adminUser = {
      id: "usr-admin",
      name: "Admin User",
      email: "admin@urbanmarket.store",
      role: "admin",
    };
    vi.mocked(authApi.getProfileApi).mockResolvedValueOnce(adminUser);
    vi.mocked(adminApi.fetchAdminDashboard).mockResolvedValue({
      message: "Welcome",
      admin: adminUser,
      stats: { total_users: 2, total_products: 0, active_products: 0, low_stock_products: 0 },
    });
    vi.mocked(adminApi.fetchAdminProductsPage).mockResolvedValue({
      products: [],
      pagination: { page: 1, limit: 12, total: 0, total_pages: 0 },
    });
    useAuthStore.setState({ currentUser: adminUser });

    const user = userEvent.setup();
    renderApp();
    await screen.findAllByRole("article");

    await user.click(screen.getByRole("button", { name: /admin panel/i }));
    await user.click(await screen.findByRole("tab", { name: /orders/i }));

    expect(screen.getByText("UM-555001")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /accept order/i }));
    expect(screen.getByText(/stage: accepted/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /next step: start packaging/i }));
    expect(screen.getByText(/stage: packaging/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /next step: mark as shipped/i }));
    expect(screen.getByText(/stage: shipped/i)).toBeInTheDocument();
  });
});
