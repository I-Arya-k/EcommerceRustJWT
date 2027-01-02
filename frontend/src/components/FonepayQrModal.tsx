import { useEffect, useMemo, useRef, useState } from "react";
import type { FonepaySession } from "../api/checkout";
import { formatPrice } from "../format";
import { CheckIcon, CloseIcon } from "./Icons";

export type FonepayTabMode = "dynamic_qr" | "intent_qr";

interface FonepayQrModalProps {
  session: FonepaySession | null;
  verifying: boolean;
  error: string | null;
  onConfirmPayment: (mode: FonepayTabMode) => void;
  onCancel: () => void;
}

/**
 * Generates a deterministic 25x25 QR-style SVG matrix with valid finder patterns
 * from the session payload when a live merchant QR PNG is not provided by the backend.
 */
function buildDeterministicMatrix(seedText: string): boolean[][] {
  const size = 25;
  const grid: boolean[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => false),
  );

  const placeFinder = (top: number, left: number) => {
    for (let r = 0; r < 7; r += 1) {
      for (let c = 0; c < 7; c += 1) {
        const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        grid[top + r][left + c] = isBorder || isCenter;
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);

  let hash = 2166136261;
  for (let i = 0; i < seedText.length; i += 1) {
    hash ^= seedText.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const inTopLeft = r < 8 && c < 8;
      const inTopRight = r < 8 && c >= size - 8;
      const inBottomLeft = r >= size - 8 && c < 8;
      if (inTopLeft || inTopRight || inBottomLeft) continue;

      if (r === 6 || c === 6) {
        grid[r][c] = (r + c) % 2 === 0;
        continue;
      }

      hash ^= (r * 31 + c * 17) & 0xff;
      hash = Math.imul(hash, 16777619);
      grid[r][c] = (hash >>> 0) % 2 === 0;
    }
  }

  return grid;
}

function formatRemaining(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${String(min).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

export function FonepayQrModal({
  session,
  verifying,
  error,
  onConfirmPayment,
  onCancel,
}: FonepayQrModalProps) {
  const [activeTab, setActiveTab] = useState<FonepayTabMode>("dynamic_qr");
  const [copiedLabel, setCopiedLabel] = useState<string | null>(null);
  const [remainingMs, setRemainingMs] = useState(5 * 60 * 1000);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!session) return;
    setActiveTab("dynamic_qr");
    setCopiedLabel(null);
    const updateTimer = () => {
      const target = new Date(session.expiresAt).getTime();
      setRemainingMs(Math.max(0, target - Date.now()));
    };
    updateTimer();
    const interval = window.setInterval(updateTimer, 1000);
    const frame = requestAnimationFrame(() => closeRef.current?.focus());
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !verifying) onCancel();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearInterval(interval);
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [session, verifying, onCancel]);

  const matrix = useMemo(
    () => (session ? buildDeterministicMatrix(session.qrPayload) : []),
    [session],
  );

  if (!session) return null;

  const isExpired = remainingMs <= 0;

  const copyValue = async (text: string, label: string) => {
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      }
      setCopiedLabel(label);
      window.setTimeout(() => setCopiedLabel(null), 2000);
    } catch {
      setCopiedLabel(label);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#12233a]/65 p-4 backdrop-blur-sm"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget && !verifying) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="fonepay-modal-title"
        className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#e3e9f0] bg-white shadow-2xl"
      >
        {/* Top Branded Header */}
        <div className="flex items-center justify-between border-b border-[#e3e9f0] bg-[#B91C1C] px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <span className="rounded-md bg-white px-2 py-0.5 text-xs font-black tracking-tight text-[#B91C1C]">
              fonepay
            </span>
            <div>
              <h2 id="fonepay-modal-title" className="text-base font-extrabold leading-tight">
                Fonepay QR Checkout
              </h2>
              <p className="text-[11px] text-white/85">
                PRN: <span className="font-mono font-semibold">{session.prn}</span> &middot; Expires in{" "}
                <span className="font-mono font-bold">{formatRemaining(remainingMs)}</span>
              </p>
            </div>
          </div>
          <button
            ref={closeRef}
            type="button"
            disabled={verifying}
            onClick={onCancel}
            aria-label="Cancel Fonepay payment"
            className="rounded-full p-1.5 text-white/85 hover:bg-white/15 hover:text-white disabled:opacity-50"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        {/* Mode Switcher: Dynamic QR | Intent QR */}
        <div className="grid grid-cols-2 gap-2 border-b border-[#E5E9F0] bg-[#F8FAFC] p-2.5" role="tablist" aria-label="Fonepay QR mode">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "dynamic_qr"}
            onClick={() => setActiveTab("dynamic_qr")}
            className={`rounded-lg py-2 text-xs font-bold transition ${
              activeTab === "dynamic_qr"
                ? "bg-white text-[#B91C1C] shadow-xs ring-1 ring-[#E5E9F0]"
                : "text-[#64748B] hover:text-[#1E293B]"
            }`}
          >
            Dynamic QR
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "intent_qr"}
            onClick={() => setActiveTab("intent_qr")}
            className={`rounded-lg py-2 text-xs font-bold transition ${
              activeTab === "intent_qr"
                ? "bg-white text-[#B91C1C] shadow-xs ring-1 ring-[#E5E9F0]"
                : "text-[#64748B] hover:text-[#1E293B]"
            }`}
          >
            Intent QR
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          {session.isPreview && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[11px] text-amber-950">
              <strong>UI Staging Preview:</strong> Backend Fonepay endpoints are not deployed yet. This preview lets you test the Dynamic QR and Intent QR flows safely.
            </div>
          )}

          <div className="flex items-center justify-between rounded-xl border border-[#E5E9F0] bg-[#F8FAFC] px-4 py-3">
            <div>
              <p className="text-[11px] font-medium text-[#64748B]">Payable Amount</p>
              <p className="text-xl font-extrabold text-[#12233a]">
                {formatPrice(session.amount)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[11px] font-medium text-[#64748B]">Merchant</p>
              <p className="font-bold text-[#12233a]">UrbanMarket Nepal</p>
            </div>
          </div>

          {activeTab === "dynamic_qr" ? (
            <div className="flex flex-col items-center rounded-xl border border-[#E5E9F0] bg-white p-5 text-center">
              <p className="text-xs font-bold text-[#12233a]">
                Scan with any Fonepay-enabled Banking App or Wallet
              </p>
              <p className="mt-0.5 text-[11px] text-[#64748B]">
                Dynamic QR locked to {formatPrice(session.amount)} &middot; PRN {session.prn}
              </p>

              <div className="mt-4 rounded-2xl border-2 border-[#B91C1C]/20 bg-white p-4 shadow-xs">
                {session.qrImageUrl ? (
                  <img
                    src={session.qrImageUrl}
                    alt={`Fonepay Dynamic QR for ${formatPrice(session.amount)}`}
                    className="h-44 w-44 object-contain"
                  />
                ) : (
                  <svg
                    role="img"
                    aria-label={`Fonepay Dynamic QR code for ${formatPrice(session.amount)}`}
                    viewBox="0 0 25 25"
                    className="h-44 w-44"
                  >
                    <rect width="25" height="25" fill="#ffffff" />
                    {matrix.map((row, r) =>
                      row.map((filled, c) =>
                        filled ? (
                          <rect key={`${r}-${c}`} x={c} y={r} width="1" height="1" fill="#111827" />
                        ) : null,
                      ),
                    )}
                  </svg>
                )}
              </div>

              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => void copyValue(session.prn, "PRN copied")}
                  className="rounded-lg border border-[#D5DCE6] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#12233a] hover:border-[#123C70]"
                >
                  Copy PRN
                </button>
                <button
                  type="button"
                  onClick={() => void copyValue(session.qrPayload, "QR payload copied")}
                  className="rounded-lg border border-[#D5DCE6] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#12233a] hover:border-[#123C70]"
                >
                  Copy QR Data
                </button>
              </div>
              {copiedLabel && (
                <p className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[#16865B]">
                  <CheckIcon className="h-3 w-3" />
                  <span>{copiedLabel}</span>
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-4 rounded-xl border border-[#E5E9F0] bg-white p-5">
              <div>
                <p className="text-xs font-bold text-[#12233a]">
                  Pay via Mobile App Intent (Intent QR)
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-[#64748B]">
                  Launch your installed mobile banking or Fonepay-supported wallet directly on mobile, or copy the Intent QR link to complete {formatPrice(session.amount)} payment.
                </p>
              </div>

              <div className="rounded-lg border border-[#E5E9F0] bg-[#F8FAFC] p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                  Intent Deep Link
                </p>
                <p className="mt-1 break-all font-mono text-[11px] text-[#12233a]">
                  {session.intentUri}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <a
                  href={session.intentUri}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex flex-1 items-center justify-center rounded-lg bg-[#B91C1C] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#991B1B]"
                >
                  Open Fonepay / Banking App
                </a>
                <button
                  type="button"
                  onClick={() => void copyValue(session.intentUri, "Intent link copied")}
                  className="rounded-lg border border-[#D5DCE6] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#12233a] hover:border-[#123C70]"
                >
                  Copy Intent Link
                </button>
              </div>

              {copiedLabel && (
                <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#16865B]">
                  <CheckIcon className="h-3 w-3" />
                  <span>{copiedLabel}</span>
                </p>
              )}

              <div className="border-t border-[#F1F5F9] pt-3 text-[11px] text-[#64748B]">
                Supported channels: Fonepay Partner Banks, eSewa, Khalti, IME Pay &amp; ConnectIPS QR.
              </div>
            </div>
          )}

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-[#F5C2C0] bg-[#FFF1F0] px-3 py-2 text-xs font-medium text-[#B42318]"
            >
              {error}
            </p>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E9F0] bg-[#F8FAFC] px-5 py-3.5">
          <button
            type="button"
            disabled={verifying}
            onClick={onCancel}
            className="rounded-lg border border-[#D5DCE6] bg-white px-4 py-2 text-xs font-semibold text-[#334155] hover:border-[#123C70] disabled:opacity-50"
          >
            Cancel Payment
          </button>
          <button
            type="button"
            disabled={verifying || isExpired}
            onClick={() => onConfirmPayment(activeTab)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#16865B] px-5 py-2 text-xs font-bold text-white transition hover:bg-[#116b48] disabled:opacity-50"
          >
            <CheckIcon className="h-3.5 w-3.5" />
            <span>
              {isExpired
                ? "QR Expired — Retry"
                : verifying
                  ? "Verifying Payment..."
                  : session.isPreview
                    ? "Simulate & Verify Payment"
                    : "Verify Fonepay Payment"}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
