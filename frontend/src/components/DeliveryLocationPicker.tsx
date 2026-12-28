import { useState } from "react";
import { formatPrice } from "../format";
import type { DeliveryLocation } from "../types";
import {
  HUB_LOCATION,
  MAP_PRESET_LOCATIONS,
  buildDeliveryLocation,
  calculateShippingFee,
  projectPointToSvg,
  unprojectSvgToLatLng,
} from "../utils/shippingDistance";

interface DeliveryLocationPickerProps {
  value: DeliveryLocation | null;
  onChange: (location: DeliveryLocation) => void;
}

export function DeliveryLocationPicker({
  value,
  onChange,
}: DeliveryLocationPickerProps) {
  const [mapMode, setMapMode] = useState<"valley" | "nepal">("valley");
  const [geoStatus, setGeoStatus] = useState<string | null>(null);

  const hubPoint = projectPointToSvg(HUB_LOCATION.lat, HUB_LOCATION.lng, mapMode);
  const pinPoint = value
    ? projectPointToSvg(value.lat, value.lng, mapMode)
    : null;
  const presetsForMode = MAP_PRESET_LOCATIONS.filter(
    (p) => p.region === mapMode,
  );
  const fee = value ? calculateShippingFee(value.distanceKm) : null;

  const handleMapClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const x = ((e.clientX - rect.left) / rect.width) * 360;
    const y = ((e.clientY - rect.top) / rect.height) * 176;
    const { lat, lng } = unprojectSvgToLatLng(x, y, mapMode);
    setGeoStatus(null);
    onChange(buildDeliveryLocation(lat, lng));
  };

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setGeoStatus("GPS is unavailable in this browser. Tap the map instead.");
      return;
    }
    setGeoStatus("Detecting location...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoStatus(null);
        onChange(
          buildDeliveryLocation(
            pos.coords.latitude,
            pos.coords.longitude,
            "Current GPS Location",
          ),
        );
      },
      () => {
        setGeoStatus("Could not access GPS. Tap the map or pick a city.");
      },
      { timeout: 6000 },
    );
  };

  return (
    <div className="rounded-xl border border-[#d5dfea] bg-[#f9fbfd] p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold text-[#12233a]">
            Point Delivery Location
          </p>
          <p className="text-[11px] text-[#5b6b80]">
            Click on the map to drop a pin. Shipping fee updates by distance.
          </p>
        </div>

        <div className="inline-flex rounded-full border border-[#c9d8e8] bg-white p-0.5 text-[11px] font-semibold">
          <button
            type="button"
            onClick={() => setMapMode("valley")}
            className={`rounded-full px-2.5 py-0.5 transition ${
              mapMode === "valley"
                ? "bg-[#0072bc] text-white"
                : "text-[#5b6b80] hover:text-[#12233a]"
            }`}
          >
            Valley
          </button>
          <button
            type="button"
            onClick={() => setMapMode("nepal")}
            className={`rounded-full px-2.5 py-0.5 transition ${
              mapMode === "nepal"
                ? "bg-[#0072bc] text-white"
                : "text-[#5b6b80] hover:text-[#12233a]"
            }`}
          >
            All Nepal
          </button>
        </div>
      </div>

      <div className="mt-2.5 overflow-hidden rounded-lg border border-[#c9d8e8] bg-[#e9f2fb]">
        <svg
          viewBox="0 0 360 176"
          role="img"
          aria-label="Interactive delivery location map. Click anywhere to set your delivery pin."
          data-testid="delivery-map"
          onClick={handleMapClick}
          className="block h-36 w-full cursor-crosshair select-none"
        >
          {/* Subtle coordinate grid */}
          <defs>
            <pattern
              id="map-grid"
              width="36"
              height="35.2"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 36 0 L 0 0 0 35.2"
                fill="none"
                stroke="#cfe0f2"
                strokeWidth="0.8"
              />
            </pattern>
          </defs>
          <rect width="360" height="176" fill="#eef5fc" />
          <rect width="360" height="176" fill="url(#map-grid)" />

          {/* Stylized roads / river */}
          {mapMode === "valley" ? (
            <>
              <path
                d="M 10 120 Q 120 90 190 105 T 350 70"
                fill="none"
                stroke="#b7d4f0"
                strokeWidth="5"
                strokeLinecap="round"
              />
              <ellipse
                cx="165"
                cy="92"
                rx="115"
                ry="56"
                fill="none"
                stroke="#d6e4f2"
                strokeWidth="2"
                strokeDasharray="4 4"
              />
            </>
          ) : (
            <path
              d="M 22 45 L 95 40 L 165 82 L 245 102 L 336 125 L 332 156 L 220 144 L 115 112 L 24 85 Z"
              fill="#e2eef9"
              stroke="#bfd7ee"
              strokeWidth="2"
            />
          )}

          {/* City markers for current view */}
          {presetsForMode.map((preset) => {
            const pt = projectPointToSvg(preset.lat, preset.lng, mapMode);
            return (
              <g key={preset.id} pointerEvents="none">
                <circle cx={pt.x} cy={pt.y} r="3" fill="#647c99" />
                <text
                  x={pt.x + 6}
                  y={pt.y + 3}
                  fontSize="8.5"
                  fontWeight="600"
                  fill="#33465f"
                >
                  {preset.label}
                </text>
              </g>
            );
          })}

          {/* Route line between Kathmandu Hub and selected pin */}
          {pinPoint && (
            <line
              x1={hubPoint.x}
              y1={hubPoint.y}
              x2={pinPoint.x}
              y2={pinPoint.y}
              stroke="#0072bc"
              strokeWidth="2"
              strokeDasharray="4 3"
            />
          )}

          {/* Fulfillment Hub Pin */}
          <g pointerEvents="none">
            <circle
              cx={hubPoint.x}
              cy={hubPoint.y}
              r="7"
              fill="#0072bc"
              stroke="#ffffff"
              strokeWidth="2"
            />
            <text
              x={hubPoint.x + 9}
              y={hubPoint.y - 6}
              fontSize="8.5"
              fontWeight="700"
              fill="#0072bc"
            >
              Hub
            </text>
          </g>

          {/* Customer Delivery Pin */}
          {pinPoint && (
            <g pointerEvents="none">
              <circle
                cx={pinPoint.x}
                cy={pinPoint.y}
                r="10"
                fill="#e11d48"
                fillOpacity="0.18"
              />
              <circle
                cx={pinPoint.x}
                cy={pinPoint.y}
                r="6"
                fill="#e11d48"
                stroke="#ffffff"
                strokeWidth="2"
              />
            </g>
          )}
        </svg>
      </div>

      {/* Quick location presets & GPS */}
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={handleUseGps}
          className="rounded-full border border-[#0072bc] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#0072bc] hover:bg-[#eef6fc]"
        >
          Use my GPS
        </button>
        {presetsForMode.map((preset) => {
          const active = value?.label === preset.label;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                setGeoStatus(null);
                onChange(
                  buildDeliveryLocation(preset.lat, preset.lng, preset.label),
                );
              }}
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition ${
                active
                  ? "border-[#0072bc] bg-[#0072bc] text-white"
                  : "border-[#c9d8e8] bg-white text-[#33465f] hover:border-[#0072bc]"
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      {geoStatus && (
        <p className="mt-1.5 text-[11px] font-medium text-[#5b6b80]">
          {geoStatus}
        </p>
      )}

      {value ? (
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#c9e5d3] bg-[#eef9f2] px-3 py-1.5 text-[11px]">
          <span className="font-semibold text-[#12233a]">
            Pin: {value.label} ({value.distanceKm} km from hub)
          </span>
          <span className="font-bold text-[#215C44]">
            Shipping: {formatPrice(fee ?? 60)}
          </span>
        </div>
      ) : (
        <p className="mt-2 text-[11px] font-medium text-[#8C3D21]">
          Point a location on the map or select an area above before buying.
        </p>
      )}
    </div>
  );
}
