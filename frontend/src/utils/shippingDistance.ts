import type { DeliveryLocation } from "../types";

export const HUB_LOCATION = {
  label: "UrbanMarket Kathmandu Hub",
  lat: 27.7172,
  lng: 85.324,
} as const;

export interface MapPresetLocation {
  id: string;
  label: string;
  lat: number;
  lng: number;
  region: "valley" | "nepal";
}

export const MAP_PRESET_LOCATIONS: MapPresetLocation[] = [
  { id: "ktm-center", label: "Kathmandu Center", lat: 27.71, lng: 85.317, region: "valley" },
  { id: "lalitpur", label: "Lalitpur (Patan)", lat: 27.6644, lng: 85.3188, region: "valley" },
  { id: "bhaktapur", label: "Bhaktapur", lat: 27.671, lng: 85.4298, region: "valley" },
  { id: "kirtipur", label: "Kirtipur", lat: 27.6787, lng: 85.2776, region: "valley" },
  { id: "budhanilkantha", label: "Budhanilkantha", lat: 27.775, lng: 85.365, region: "valley" },
  { id: "pokhara", label: "Pokhara", lat: 28.2096, lng: 83.9856, region: "nepal" },
  { id: "chitwan", label: "Bharatpur (Chitwan)", lat: 27.6833, lng: 84.4333, region: "nepal" },
  { id: "butwal", label: "Butwal", lat: 27.7006, lng: 83.4483, region: "nepal" },
  { id: "biratnagar", label: "Biratnagar", lat: 26.4525, lng: 87.2718, region: "nepal" },
];

export const MAP_BOUNDS = {
  valley: { minLat: 27.62, maxLat: 27.8, minLng: 85.22, maxLng: 85.48 },
  nepal: { minLat: 26.35, maxLat: 29.8, minLng: 80.2, maxLng: 88.1 },
} as const;

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function calculateDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const earthRadiusKm = 6371;
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(earthRadiusKm * c * 10) / 10;
}

export function calculateShippingFee(distanceKm: number): number {
  if (!Number.isFinite(distanceKm) || distanceKm < 0) return 60;
  if (distanceKm <= 3) return 60;
  return Math.min(1200, Math.round((50 + distanceKm * 4) / 10) * 10);
}

export function buildDeliveryLocation(
  lat: number,
  lng: number,
  customLabel?: string,
): DeliveryLocation {
  const distanceKm = calculateDistanceKm(
    HUB_LOCATION.lat,
    HUB_LOCATION.lng,
    lat,
    lng,
  );
  const nearest = MAP_PRESET_LOCATIONS.find(
    (p) => calculateDistanceKm(p.lat, p.lng, lat, lng) <= 2.5,
  );
  const label =
    customLabel?.trim() ||
    (nearest
      ? `Near ${nearest.label}`
      : `Pinned Spot (${lat.toFixed(3)}, ${lng.toFixed(3)})`);

  return {
    label,
    lat: Math.round(lat * 10000) / 10000,
    lng: Math.round(lng * 10000) / 10000,
    distanceKm,
  };
}

export function projectPointToSvg(
  lat: number,
  lng: number,
  mode: "valley" | "nepal",
  width = 360,
  height = 176,
): { x: number; y: number } {
  const bounds = MAP_BOUNDS[mode];
  const clampedLng = Math.min(bounds.maxLng, Math.max(bounds.minLng, lng));
  const clampedLat = Math.min(bounds.maxLat, Math.max(bounds.minLat, lat));
  const x = ((clampedLng - bounds.minLng) / (bounds.maxLng - bounds.minLng)) * width;
  const y = ((bounds.maxLat - clampedLat) / (bounds.maxLat - bounds.minLat)) * height;
  return { x, y };
}

export function unprojectSvgToLatLng(
  x: number,
  y: number,
  mode: "valley" | "nepal",
  width = 360,
  height = 176,
): { lat: number; lng: number } {
  const bounds = MAP_BOUNDS[mode];
  const ratioX = Math.min(1, Math.max(0, x / width));
  const ratioY = Math.min(1, Math.max(0, y / height));
  const lng = bounds.minLng + ratioX * (bounds.maxLng - bounds.minLng);
  const lat = bounds.maxLat - ratioY * (bounds.maxLat - bounds.minLat);
  return { lat, lng };
}
