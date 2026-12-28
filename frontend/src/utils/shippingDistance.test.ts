import { describe, expect, it } from "vitest";
import {
  HUB_LOCATION,
  MAP_PRESET_LOCATIONS,
  buildDeliveryLocation,
  calculateDistanceKm,
  calculateShippingFee,
  projectPointToSvg,
  unprojectSvgToLatLng,
} from "./shippingDistance";

describe("shippingDistance", () => {
  it("calculates distance in km from Kathmandu hub and scales shipping fee", () => {
    const ktm = MAP_PRESET_LOCATIONS.find((p) => p.id === "ktm-center")!;
    const pokhara = MAP_PRESET_LOCATIONS.find((p) => p.id === "pokhara")!;

    const nearKm = calculateDistanceKm(
      HUB_LOCATION.lat,
      HUB_LOCATION.lng,
      ktm.lat,
      ktm.lng,
    );
    const farKm = calculateDistanceKm(
      HUB_LOCATION.lat,
      HUB_LOCATION.lng,
      pokhara.lat,
      pokhara.lng,
    );

    expect(nearKm).toBeLessThan(3);
    expect(calculateShippingFee(nearKm)).toBe(60);

    expect(farKm).toBeGreaterThan(100);
    expect(calculateShippingFee(farKm)).toBeGreaterThan(calculateShippingFee(nearKm));
  });

  it("projects and unprojects SVG map clicks cleanly", () => {
    const pt = projectPointToSvg(HUB_LOCATION.lat, HUB_LOCATION.lng, "valley");
    const coords = unprojectSvgToLatLng(pt.x, pt.y, "valley");
    const built = buildDeliveryLocation(coords.lat, coords.lng);

    expect(built.distanceKm).toBeLessThan(1);
    expect(built.label).toContain("Kathmandu");
  });
});
