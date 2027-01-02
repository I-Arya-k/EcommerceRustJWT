import { useEffect, useRef } from "react";
import type { PurchaseOrder } from "../types";
import { getOrderFulfillmentSchedule } from "../utils/orderFulfillment";
import { CheckIcon, CloseIcon, PrinterIcon } from "./Icons";

interface OrderReceiptModalProps {
  order: PurchaseOrder | null;
  onClose: () => void;
  confirmedBanner?: boolean;
  onViewOrders?: () => void;
}

const receiptMoneyFormatter = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatReceiptMoney(value: number): string {
  return receiptMoneyFormatter.format(Number.isFinite(value) ? value : 0);
}

function formatReceiptDateTime(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const day = String(parsed.getDate()).padStart(2, "0");
  const month = months[parsed.getMonth()] ?? "Jan";
  const year = parsed.getFullYear();
  const hours = String(parsed.getHours()).padStart(2, "0");
  const mins = String(parsed.getMinutes()).padStart(2, "0");
  return `${day}/${month}/${year} ${hours}:${mins}`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildReceiptViewModel(order: PurchaseOrder) {
  const schedule = getOrderFulfillmentSchedule(order);
  const billNo = order.orderNumber?.trim() || order.id;
  const resolvedName =
    order.userName?.trim() || order.invoiceContactSnapshot?.fullName?.trim() || "";
  const resolvedEmail =
    (order.userEmail && order.userEmail !== order.userId ? order.userEmail.trim() : "") ||
    order.invoiceContactSnapshot?.email?.trim() ||
    "";
  const resolvedPhone =
    order.contactPhone?.trim() || order.invoiceContactSnapshot?.phone?.trim() || "";
  const customerDisplay = resolvedName
    ? resolvedEmail && resolvedEmail !== resolvedName
      ? `${resolvedName} (${resolvedEmail})`
      : resolvedName
    : resolvedEmail || "Walk-in Customer";
  const addressText = order.deliveryLocation
    ? `${order.deliveryLocation.label} (${order.deliveryLocation.distanceKm} km)`
    : order.shippingAddress || "";
  const totalQuantity = order.items.reduce((sum, item) => sum + item.quantity, 0);

  return {
    billNo,
    billDate: formatReceiptDateTime(order.createdAt),
    customerDisplay,
    resolvedPhone,
    addressText,
    paymentMethod: order.paymentMethod ?? "Cash on Delivery",
    stageLabel: schedule.currentStageLabel,
    shipDate: schedule.shipDateFormatted,
    totalQuantity,
  };
}

function buildReceiptHtmlDocument(order: PurchaseOrder): string {
  const vm = buildReceiptViewModel(order);
  const rows = order.items
    .map((item, idx) => {
      const amount = item.price * item.quantity;
      const skuLine = item.sku ? `<div class="sub">SKU: ${escapeHtml(item.sku)}</div>` : "";
      return `
        <tr>
          <td class="col-item">${idx + 1}). ${escapeHtml(item.name.toUpperCase())}${skuLine}</td>
          <td class="col-num">${item.quantity.toFixed(2)}</td>
          <td class="col-num">${formatReceiptMoney(item.price)}</td>
          <td class="col-num">${formatReceiptMoney(amount)}</td>
        </tr>`;
    })
    .join("");

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>UrbanMarket Tax Invoice ${escapeHtml(vm.billNo)}</title>
  <style>
    @page { size: 80mm auto; margin: 6mm; }
    * { box-sizing: border-box; }
    body {
      font-family: "Courier New", Courier, monospace;
      color: #000000;
      background: #ffffff;
      font-size: 12px;
      line-height: 1.38;
      max-width: 340px;
      margin: 16px auto;
      padding: 16px 14px;
      border: 1px solid #d4d4d4;
    }
    .center { text-align: center; }
    .bold { font-weight: 700; }
    .meta { margin: 10px 0; }
    .meta div { word-break: break-word; }
    .rule-dash { border-top: 1px dashed #000000; margin: 6px 0; }
    .rule-double { border-top: 2px double #000000; margin: 6px 0; }
    table { width: 100%; border-collapse: collapse; font-size: 11.5px; }
    th { text-align: left; padding: 4px 0; border-top: 1px dashed #000000; border-bottom: 1px dashed #000000; font-weight: 700; }
    th.col-num, td.col-num { text-align: right; white-space: nowrap; vertical-align: top; padding-left: 4px; }
    td { padding: 4px 0; vertical-align: top; }
    .col-item { word-break: break-word; padding-right: 4px; }
    .sub { font-size: 10.5px; }
    .summary { margin-top: 6px; }
    .summary-row { display: flex; justify-content: space-between; gap: 8px; }
    .footer-note { margin-top: 10px; font-size: 11px; }
  </style>
</head>
<body>
  <div class="center">
    <div class="bold">URBANMARKET</div>
    <div class="bold">** URBANMARKET PVT. LTD. **</div>
    <div>Kathmandu Hub, Nepal</div>
    <div>www.urbanmarket.com.np</div>
    <div>VAT NO. : 601234567</div>
    <div class="bold">** Abbreviated Tax Invoice **</div>
  </div>
  <div class="meta">
    <div>Bill Date : ${escapeHtml(vm.billDate)}</div>
    <div>Bill No   : ${escapeHtml(vm.billNo)}</div>
    <div>Customer  : ${escapeHtml(vm.customerDisplay)}</div>
    ${vm.resolvedPhone ? `<div>Phone     : ${escapeHtml(vm.resolvedPhone)}</div>` : ""}
    <div>Payment   : ${escapeHtml(vm.paymentMethod)}</div>
    ${vm.addressText ? `<div>Address   : ${escapeHtml(vm.addressText)}</div>` : ""}
    ${order.deliveryNote ? `<div>Note      : ${escapeHtml(order.deliveryNote)}</div>` : ""}
    <div>Status    : ${escapeHtml(vm.stageLabel)}</div>
  </div>
  <table>
    <thead>
      <tr>
        <th class="col-item">Particulars</th>
        <th class="col-num">Qty</th>
        <th class="col-num">Rate</th>
        <th class="col-num">Amount</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>
  <div class="rule-dash"></div>
  <div class="summary">
    <div class="summary-row"><span>Gross Amount</span><span>${formatReceiptMoney(order.subtotal)}</span></div>
    ${order.taxAmount && order.taxAmount > 0 ? `<div class="summary-row"><span>Tax / VAT</span><span>${formatReceiptMoney(order.taxAmount)}</span></div>` : ""}
    ${order.discount && order.discount > 0 ? `<div class="summary-row"><span>Discount (${escapeHtml(order.promoCode ?? "PROMO")})</span><span>-${formatReceiptMoney(order.discount)}</span></div>` : ""}
    <div class="summary-row"><span>Delivery Fee</span><span>${formatReceiptMoney(order.shipping)}</span></div>
    <div class="rule-dash"></div>
    <div class="summary-row bold"><span>NET AMOUNT (NPR)</span><span>Rs. ${formatReceiptMoney(order.total)}</span></div>
    <div class="rule-double"></div>
  </div>
  <div class="footer-note">
    <div>Items: ${order.items.length} &nbsp; Total Qty: ${vm.totalQuantity.toFixed(2)}</div>
    <div>Est. Dispatch: ${escapeHtml(vm.shipDate)}</div>
    <div class="center" style="margin-top:8px;">Thank you for shopping with UrbanMarket</div>
  </div>
</body>
</html>`;
}

export function OrderReceiptModal({
  order,
  onClose,
  confirmedBanner = false,
  onViewOrders,
}: OrderReceiptModalProps) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!order) return;
    const id = requestAnimationFrame(() => closeRef.current?.focus());
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      cancelAnimationFrame(id);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [order, onClose]);

  if (!order) return null;

  const vm = buildReceiptViewModel(order);

  const handleDownloadHtml = () => {
    const html = buildReceiptHtmlDocument(order);
    const blob = new Blob([html], { type: "text/html;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `UrbanMarket-Receipt-${vm.billNo}.html`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Order ${vm.billNo} Receipt`}
        className="flex max-h-[92vh] w-full max-w-[390px] flex-col overflow-hidden border border-neutral-300 bg-[#fafafa] shadow-2xl print:max-h-none print:border-0 print:shadow-none"
      >
        <div className="flex items-center justify-between border-b border-neutral-200 bg-white px-4 py-2 print:hidden">
          {confirmedBanner ? (
            <span className="inline-flex items-center gap-1.5 font-sans text-xs font-bold text-[#16865B]">
              <CheckIcon className="h-3.5 w-3.5" />
              <span>Order Confirmed</span>
            </span>
          ) : (
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-neutral-700">
              Tax Invoice Receipt
            </span>
          )}
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close receipt"
            className="rounded p-1 text-neutral-600 transition hover:bg-neutral-100 hover:text-black"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 font-mono text-[12px] leading-snug text-black bg-white">
          <div className="text-center">
            <p className="font-bold tracking-wide">URBANMARKET</p>
            <p className="font-bold">** URBANMARKET PVT. LTD. **</p>
            <p>Kathmandu Hub, Nepal</p>
            <p>www.urbanmarket.com.np</p>
            <p>VAT NO. : 601234567</p>
            <p className="mt-0.5 font-bold">** Abbreviated Tax Invoice **</p>
          </div>

          <div className="mt-3 space-y-0.5 text-[11.5px]">
            <p>Bill Date : {vm.billDate}</p>
            <h2 id="receipt-title" className="break-all text-[11.5px] font-normal">
              <span className="sr-only">Order </span>Bill No&nbsp;&nbsp; : {vm.billNo}
            </h2>
            <p className="break-words">Customer&nbsp; : {vm.customerDisplay}</p>
            {vm.resolvedPhone && <p>Phone&nbsp;&nbsp;&nbsp;&nbsp; : {vm.resolvedPhone}</p>}
            <p>Payment&nbsp;&nbsp; : {vm.paymentMethod}</p>
            {vm.addressText && <p className="break-words">Address&nbsp;&nbsp; : {vm.addressText}</p>}
            {order.deliveryNote && <p className="break-words">Note&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; : {order.deliveryNote}</p>}
            <p>Status&nbsp;&nbsp;&nbsp; : {vm.stageLabel}</p>
          </div>

          <div className="mt-3">
            <table className="w-full border-collapse text-left text-[11.5px]">
              <thead>
                <tr className="border-y border-dashed border-black">
                  <th className="py-1.5 pr-1 font-bold">Particulars</th>
                  <th className="py-1.5 pl-1 text-right font-bold">Qty</th>
                  <th className="py-1.5 pl-1.5 text-right font-bold">Rate</th>
                  <th className="py-1.5 pl-1.5 text-right font-bold">Amount</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((item, idx) => (
                  <tr key={`${item.id}-${idx}`} className="align-top">
                    <td className="py-1.5 pr-1 uppercase break-words">
                      <div>
                        {idx + 1}). {item.name}
                      </div>
                      {item.sku && <div className="text-[10.5px]">SKU: {item.sku}</div>}
                    </td>
                    <td className="whitespace-nowrap py-1.5 pl-1 text-right tabular-nums">
                      {item.quantity.toFixed(2)}
                    </td>
                    <td className="whitespace-nowrap py-1.5 pl-1.5 text-right tabular-nums">
                      {formatReceiptMoney(item.price)}
                    </td>
                    <td className="whitespace-nowrap py-1.5 pl-1.5 text-right tabular-nums">
                      {formatReceiptMoney(item.price * item.quantity)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-1 border-t border-dashed border-black pt-2 text-[11.5px]">
            <div className="flex justify-between">
              <span>Gross Amount</span>
              <span className="tabular-nums">{formatReceiptMoney(order.subtotal)}</span>
            </div>
            {order.taxAmount && order.taxAmount > 0 ? (
              <div className="flex justify-between">
                <span>Tax / VAT</span>
                <span className="tabular-nums">{formatReceiptMoney(order.taxAmount)}</span>
              </div>
            ) : null}
            {order.discount && order.discount > 0 ? (
              <div className="flex justify-between">
                <span>Discount ({order.promoCode ?? "PROMO"})</span>
                <span className="tabular-nums">-{formatReceiptMoney(order.discount)}</span>
              </div>
            ) : null}
            <div className="flex justify-between">
              <span>Delivery Fee</span>
              <span className="tabular-nums">{formatReceiptMoney(order.shipping)}</span>
            </div>

            <div className="my-1.5 border-t border-dashed border-black" />

            <div className="flex justify-between text-[12.5px] font-bold">
              <span>NET AMOUNT (NPR)</span>
              <span className="tabular-nums">Rs. {formatReceiptMoney(order.total)}</span>
            </div>

            <div className="mt-1.5 border-t-2 border-double border-black" />
          </div>

          <div className="mt-2.5 space-y-0.5 text-[11px]">
            <p>
              Items: {order.items.length} &nbsp; Total Qty: {vm.totalQuantity.toFixed(2)}
            </p>
            <p>Est. Dispatch: {vm.shipDate}</p>
            <p className="pt-2 text-center font-bold">
              Thank you for shopping with UrbanMarket
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-neutral-200 bg-neutral-50 px-4 py-2.5 print:hidden">
          {onViewOrders && (
            <button
              type="button"
              onClick={onViewOrders}
              className="mr-auto border border-[#123C70] bg-white px-3 py-1.5 font-sans text-[11px] font-semibold text-[#123C70] transition hover:bg-[#EEF5FC]"
            >
              View Order History
            </button>
          )}
          <button
            type="button"
            onClick={handleDownloadHtml}
            className="border border-neutral-400 bg-white px-3 py-1.5 font-mono text-[11px] font-bold text-black transition hover:bg-neutral-100"
          >
            Download
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 bg-black px-3.5 py-1.5 font-mono text-[11px] font-bold text-white transition hover:bg-neutral-800"
          >
            <PrinterIcon className="h-3.5 w-3.5" />
            <span>Print</span>
          </button>
        </div>
      </div>
    </div>
  );
}
