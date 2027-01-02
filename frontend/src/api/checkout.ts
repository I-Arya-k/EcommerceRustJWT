import type {
  DeliveryAddressLabel,
  DeliveryLocation,
  PurchaseOrder,
  SavedAddress,
} from "../types";
import { buildDeliveryLocation, findRegionCityAreaByLabel } from "../utils/shippingDistance";
import { ApiError, apiFetch } from "./client";
import { normalizeOrder } from "./orders";

export interface LocationRegion {
  id: string;
  name: string;
}

export interface LocationCity {
  id: string;
  name: string;
  regionId?: string;
}

export interface LocationArea {
  id: string;
  name: string;
  cityId?: string;
  deliveryFee?: number;
  distanceKm?: number;
  lat?: number;
  lng?: number;
}

export interface SaveAddressInput {
  full_name: string;
  phone_number: string;
  region_id?: string;
  city_id?: string;
  area_id?: string;
  region?: string;
  city?: string;
  area?: string;
  building_house_floor_street: string;
  colony_suburb_locality_landmark?: string;
  address_line: string;
  label?: DeliveryAddressLabel;
  is_default?: boolean;
}

export interface InvoiceContact {
  fullName: string;
  phone: string;
  email: string;
}

export interface UpdateInvoiceContactInput {
  full_name?: string;
  phone_number?: string;
  email?: string;
}

export interface ApplyPromoResult {
  code: string;
  discountAmount: number;
  message?: string;
}

export interface CheckoutSummary {
  subtotalAmount: number;
  taxAmount: number;
  deliveryFee: number;
  discountAmount: number;
  totalAmount: number;
  promoCode?: string;
  promoMessage?: string;
}

export interface CheckoutOrderInput {
  address_id: string;
  promo_code?: string;
  payment_method?: "COD" | "FONEPAY";
  payment_reference?: string;
  notes?: string;
}

export interface FonepayInitiateInput {
  amount: number;
  address_id?: string;
  promo_code?: string;
  mode?: "dynamic_qr" | "intent_qr";
}

export interface FonepaySession {
  prn: string;
  amount: number;
  merchantCode: string;
  qrPayload: string;
  qrImageUrl?: string;
  intentUri: string;
  expiresAt: string;
  isPreview: boolean;
}

export interface FonepayVerifyResult {
  status: "paid" | "pending" | "failed" | "expired";
  transactionId?: string;
  message?: string;
  isPreview: boolean;
}

function unwrapData<T>(payload: unknown): T {
  if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    if (obj.data !== undefined) return obj.data as T;
  }
  return payload as T;
}

function unwrapList<T>(payload: unknown): T[] {
  const unwrapped = unwrapData<unknown>(payload);
  if (Array.isArray(unwrapped)) return unwrapped as T[];
  if (unwrapped && typeof unwrapped === "object") {
    const obj = unwrapped as Record<string, unknown>;
    for (const key of ["items", "regions", "cities", "areas", "addresses"]) {
      if (Array.isArray(obj[key])) return obj[key] as T[];
    }
  }
  return [];
}

export function isEndpointUnavailableError(err: unknown): boolean {
  return err instanceof ApiError && err.status === 404;
}

export async function fetchLocationRegionsApi(): Promise<LocationRegion[]> {
  const payload = await apiFetch<unknown>("/api/locations/regions", { method: "GET" });
  return unwrapList<Record<string, unknown>>(payload).map((r) => ({
    id: String(r.id),
    name: String(r.name ?? ""),
  }));
}

export async function fetchLocationCitiesApi(regionId: string): Promise<LocationCity[]> {
  const payload = await apiFetch<unknown>(
    `/api/locations/cities?region_id=${encodeURIComponent(regionId)}`,
    { method: "GET" },
  );
  return unwrapList<Record<string, unknown>>(payload).map((c) => ({
    id: String(c.id),
    name: String(c.name ?? ""),
    regionId: c.region_id !== undefined ? String(c.region_id) : regionId,
  }));
}

export async function fetchLocationAreasApi(cityId: string): Promise<LocationArea[]> {
  const payload = await apiFetch<unknown>(
    `/api/locations/areas?city_id=${encodeURIComponent(cityId)}`,
    { method: "GET" },
  );
  return unwrapList<Record<string, unknown>>(payload).map((a) => {
    const feeRaw = a.delivery_fee ?? a.shipping_fee ?? a.fee;
    const feeNum = feeRaw !== undefined && feeRaw !== null ? Number(feeRaw) : undefined;
    const distRaw = a.distance_km ?? a.distanceKm;
    const distNum = distRaw !== undefined && distRaw !== null ? Number(distRaw) : undefined;
    const latNum = a.lat !== undefined && a.lat !== null ? Number(a.lat) : undefined;
    const lngNum = a.lng !== undefined && a.lng !== null ? Number(a.lng) : undefined;
    return {
      id: String(a.id),
      name: String(a.name ?? ""),
      cityId: a.city_id !== undefined ? String(a.city_id) : cityId,
      ...(feeNum !== undefined && Number.isFinite(feeNum) ? { deliveryFee: feeNum } : {}),
      ...(distNum !== undefined && Number.isFinite(distNum) ? { distanceKm: distNum } : {}),
      ...(latNum !== undefined && Number.isFinite(latNum) ? { lat: latNum } : {}),
      ...(lngNum !== undefined && Number.isFinite(lngNum) ? { lng: lngNum } : {}),
    };
  });
}

function normalizeSavedAddress(raw: Record<string, unknown>): SavedAddress {
  const id = String(raw.id ?? "");
  const fullName = String(raw.full_name ?? raw.fullName ?? "");
  const phone = String(raw.phone_number ?? raw.phone ?? "");
  const region = String(raw.region_name ?? raw.region ?? "");
  const city = String(raw.city_name ?? raw.city ?? "");
  const area = String(raw.area_name ?? raw.area ?? "");
  const building = String(raw.building_house_floor_street ?? raw.building ?? "");
  const landmark = String(raw.colony_suburb_locality_landmark ?? raw.landmark ?? "");
  const addressLine = String(raw.address_line ?? raw.address ?? raw.street ?? "");
  const rawLabel = String(raw.label ?? raw.tag ?? "HOME").toUpperCase();
  const tag: DeliveryAddressLabel = rawLabel === "OFFICE" ? "OFFICE" : "HOME";
  const regionId = raw.region_id !== undefined && raw.region_id !== null ? String(raw.region_id) : undefined;
  const cityId = raw.city_id !== undefined && raw.city_id !== null ? String(raw.city_id) : undefined;
  const areaId = raw.area_id !== undefined && raw.area_id !== null ? String(raw.area_id) : undefined;
  const feeRaw = raw.delivery_fee ?? raw.shipping_fee;
  const deliveryFee =
    feeRaw !== undefined && feeRaw !== null && Number.isFinite(Number(feeRaw))
      ? Number(feeRaw)
      : undefined;

  const displayLabel =
    String(raw.formatted_address ?? raw.shipping_address ?? "").trim() ||
    [
      building || null,
      addressLine || null,
      landmark || null,
      area || null,
      city && city !== area ? city : null,
      region || null,
    ]
      .filter(Boolean)
      .join(", ");

  const geoMatch = findRegionCityAreaByLabel([area, city, region].filter(Boolean).join(", "));
  const baseLocation = buildDeliveryLocation(
    geoMatch?.area.lat ?? 27.7172,
    geoMatch?.area.lng ?? 85.324,
    displayLabel || area || city || "Delivery Address",
    {
      addressId: id,
      regionId,
      cityId,
      areaId,
      deliveryFee,
      fullName: fullName || undefined,
      phone: phone || undefined,
      region: region || undefined,
      city: city || undefined,
      area: area || undefined,
      building: building || undefined,
      landmark: landmark || undefined,
      addressLine: addressLine || undefined,
      deliveryLabel: tag,
    },
  );

  const location: DeliveryLocation = {
    ...baseLocation,
    ...(deliveryFee !== undefined ? { deliveryFee } : {}),
  };

  return {
    id,
    tag,
    fullName,
    phone,
    regionId,
    cityId,
    areaId,
    region,
    city,
    area,
    building,
    landmark,
    addressLine,
    deliveryFee,
    location,
  };
}

export async function fetchAddressesApi(): Promise<SavedAddress[]> {
  const payload = await apiFetch<unknown>("/api/addresses", {
    method: "GET",
    auth: true,
  });
  return unwrapList<Record<string, unknown>>(payload).map(normalizeSavedAddress);
}

export async function createAddressApi(input: SaveAddressInput): Promise<SavedAddress> {
  const payload = await apiFetch<unknown>("/api/addresses", {
    method: "POST",
    auth: true,
    body: JSON.stringify(input),
  });
  return normalizeSavedAddress(unwrapData<Record<string, unknown>>(payload));
}

export async function updateAddressApi(
  id: string,
  input: Partial<SaveAddressInput>,
): Promise<SavedAddress> {
  const payload = await apiFetch<unknown>(`/api/addresses/${encodeURIComponent(id)}`, {
    method: "PATCH",
    auth: true,
    body: JSON.stringify(input),
  });
  return normalizeSavedAddress(unwrapData<Record<string, unknown>>(payload));
}

export async function deleteAddressApi(id: string): Promise<void> {
  await apiFetch<void>(`/api/addresses/${encodeURIComponent(id)}`, {
    method: "DELETE",
    auth: true,
  });
}

export async function fetchInvoiceContactApi(): Promise<InvoiceContact> {
  const payload = await apiFetch<unknown>("/api/checkout/invoice-contact", {
    method: "GET",
    auth: true,
  });
  const data = unwrapData<Record<string, unknown>>(payload) ?? {};
  return {
    fullName: String(data.full_name ?? data.name ?? ""),
    phone: String(data.phone_number ?? data.phone ?? ""),
    email: String(data.email ?? ""),
  };
}

export async function updateInvoiceContactApi(
  input: UpdateInvoiceContactInput,
): Promise<InvoiceContact> {
  const payload = await apiFetch<unknown>("/api/checkout/invoice-contact", {
    method: "PATCH",
    auth: true,
    body: JSON.stringify(input),
  });
  const data = unwrapData<Record<string, unknown>>(payload) ?? {};
  return {
    fullName: String(data.full_name ?? data.name ?? input.full_name ?? ""),
    phone: String(data.phone_number ?? data.phone ?? input.phone_number ?? ""),
    email: String(data.email ?? input.email ?? ""),
  };
}

export async function applyPromoApi(input: {
  code: string;
  address_id?: string;
}): Promise<ApplyPromoResult> {
  const payload = await apiFetch<unknown>("/api/checkout/apply-promo", {
    method: "POST",
    auth: true,
    body: JSON.stringify({
      code: input.code.trim(),
      ...(input.address_id ? { address_id: input.address_id } : {}),
    }),
  });
  const root = (payload && typeof payload === "object" ? payload : {}) as Record<string, unknown>;
  const data = unwrapData<Record<string, unknown>>(payload) ?? root;
  const discNum = Number(data.discount_amount ?? data.discount ?? 0);
  return {
    code: String(data.promo_code ?? data.code ?? input.code.trim().toUpperCase()),
    discountAmount: Number.isFinite(discNum) ? discNum : 0,
    message:
      (typeof root.message === "string" && root.message) ||
      (typeof data.message === "string" ? data.message : undefined),
  };
}

export async function fetchCheckoutSummaryApi(input: {
  address_id?: string;
  promo_code?: string;
}): Promise<CheckoutSummary> {
  const payload = await apiFetch<unknown>("/api/checkout/summary", {
    method: "POST",
    auth: true,
    body: JSON.stringify({
      ...(input.address_id ? { address_id: input.address_id } : {}),
      ...(input.promo_code?.trim() ? { promo_code: input.promo_code.trim() } : {}),
    }),
  });
  const data = unwrapData<Record<string, unknown>>(payload) ?? {};
  const num = (val: unknown, fallback = 0): number => {
    const n = Number(val);
    return Number.isFinite(n) ? n : fallback;
  };
  return {
    subtotalAmount: num(data.items_total ?? data.subtotal_amount ?? data.subtotal, 0),
    taxAmount: num(data.tax_amount, 0),
    deliveryFee: num(data.delivery_fee ?? data.shipping_fee ?? data.shipping, 0),
    discountAmount: num(data.discount_amount ?? data.discount, 0),
    totalAmount: num(data.grand_total ?? data.total_amount ?? data.total, 0),
    promoCode: data.promo_code ? String(data.promo_code) : undefined,
    promoMessage: data.promo_message ? String(data.promo_message) : undefined,
  };
}

export async function checkoutOrderApi(
  input: CheckoutOrderInput,
): Promise<PurchaseOrder> {
  const payload = await apiFetch<unknown>("/api/orders/checkout", {
    method: "POST",
    auth: true,
    body: JSON.stringify({
      address_id: input.address_id,
      ...(input.promo_code?.trim() ? { promo_code: input.promo_code.trim() } : {}),
      payment_method: input.payment_method ?? "COD",
      ...(input.payment_reference ? { payment_reference: input.payment_reference } : {}),
      ...(input.notes?.trim() ? { notes: input.notes.trim() } : {}),
    }),
  });
  return normalizeOrder(
    unwrapData<Parameters<typeof normalizeOrder>[0]>(payload),
  );
}

function buildPreviewFonepaySession(input: FonepayInitiateInput): FonepaySession {
  const stamp = Date.now().toString(36).toUpperCase();
  const prn = `UMFP-${stamp}`;
  const amountText = input.amount.toFixed(2);
  const merchantCode = "URBANMARKET_NP";
  const qrPayload = `fonepay://pay?pa=${merchantCode}&pn=UrbanMarket&am=${amountText}&cu=NPR&prn=${prn}`;
  const intentUri = `https://fonepay.com/intent-pay?pa=${merchantCode}&pn=UrbanMarket&am=${amountText}&cu=NPR&tr=${prn}`;
  return {
    prn,
    amount: input.amount,
    merchantCode,
    qrPayload,
    intentUri,
    expiresAt: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
    isPreview: true,
  };
}

export async function initiateFonepayApi(
  input: FonepayInitiateInput,
): Promise<FonepaySession> {
  try {
    const payload = await apiFetch<unknown>("/api/payments/fonepay/initiate", {
      method: "POST",
      auth: true,
      body: JSON.stringify({
        amount: input.amount,
        ...(input.address_id ? { address_id: input.address_id } : {}),
        ...(input.promo_code?.trim() ? { promo_code: input.promo_code.trim() } : {}),
        mode: input.mode ?? "dynamic_qr",
      }),
    });
    const data = unwrapData<Record<string, unknown>>(payload) ?? {};
    const prn = String(data.prn ?? data.reference_id ?? `UMFP-${Date.now()}`);
    const amount = Number(data.amount ?? input.amount);
    const merchantCode = String(data.merchant_code ?? "URBANMARKET_NP");
    const qrPayload = String(
      data.qr_payload ??
        data.qr_data ??
        `fonepay://pay?pa=${merchantCode}&pn=UrbanMarket&am=${amount.toFixed(2)}&cu=NPR&prn=${prn}`,
    );
    const intentUri = String(
      data.intent_url ??
        data.intent_uri ??
        `https://fonepay.com/intent-pay?pa=${merchantCode}&pn=UrbanMarket&am=${amount.toFixed(2)}&cu=NPR&tr=${prn}`,
    );
    return {
      prn,
      amount: Number.isFinite(amount) ? amount : input.amount,
      merchantCode,
      qrPayload,
      qrImageUrl: data.qr_image_url ? String(data.qr_image_url) : undefined,
      intentUri,
      expiresAt: String(
        data.expires_at ?? new Date(Date.now() + 5 * 60 * 1000).toISOString(),
      ),
      isPreview: false,
    };
  } catch (err) {
    if (isEndpointUnavailableError(err) || (err instanceof ApiError && err.status >= 500)) {
      return buildPreviewFonepaySession(input);
    }
    throw err;
  }
}

export async function verifyFonepayStatusApi(
  prn: string,
  isPreviewSession: boolean,
): Promise<FonepayVerifyResult> {
  if (isPreviewSession) {
    return {
      status: "paid",
      transactionId: `TXN-${prn}`,
      message: "Verified in UI staging preview mode (backend Fonepay endpoints pending).",
      isPreview: true,
    };
  }
  const payload = await apiFetch<unknown>(
    `/api/payments/fonepay/status/${encodeURIComponent(prn)}`,
    {
      method: "GET",
      auth: true,
    },
  );
  const data = unwrapData<Record<string, unknown>>(payload) ?? {};
  const rawStatus = String(data.status ?? "pending").toLowerCase();
  const status: FonepayVerifyResult["status"] =
    rawStatus === "paid" || rawStatus === "completed" || rawStatus === "success"
      ? "paid"
      : rawStatus === "expired"
        ? "expired"
        : rawStatus === "failed"
          ? "failed"
          : "pending";
  return {
    status,
    transactionId: data.transaction_id ? String(data.transaction_id) : undefined,
    message: data.message ? String(data.message) : undefined,
    isPreview: false,
  };
}
