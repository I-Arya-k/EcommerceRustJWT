import { useEffect, useState } from "react";
import { scrollToPageTop } from "../utils/scroll";
import { CloseIcon } from "./Icons";

interface FooterProps {
  categories?: string[];
  onSelectCategory?: (category: string) => void;
}

interface InfoTopic {
  title: string;
  subtitle: string;
  sections: Array<{ heading: string; body: string }>;
}

const INFO_TOPICS: Record<string, InfoTopic> = {
  contact: {
    title: "Contact UrbanMarket",
    subtitle: "Customer support and hub details",
    sections: [
      {
        heading: "Customer Support Desk",
        body: "Email support@urbanmarket.com.np or call +977 01-5550199 (Sun - Fri, 9:00 AM - 6:00 PM NPT).",
      },
      {
        heading: "Kathmandu Dispatch Hub",
        body: "Kathmandu Hub, Bagmati Province, Nepal. Order status and delivery updates are also available in My Orders.",
      },
    ],
  },
  help: {
    title: "Help Center",
    subtitle: "Ordering, checkout, and account assistance",
    sections: [
      {
        heading: "Placing an Order",
        body: "Add items to your cart, sign in, choose your Region, City, and Area under Delivery Information, click SAVE, and click Proceed to Pay.",
      },
      {
        heading: "Password Reset",
        body: "Use the Forgot password? link inside Sign In to receive a password reset token by email.",
      },
    ],
  },
  shipping: {
    title: "Shipping Information",
    subtitle: "Delivery coverage and fees across supported areas",
    sections: [
      {
        heading: "Delivery Areas & Charges",
        body: "Delivery fees are calculated by your chosen Region, City, and Area at checkout and shown before order placement.",
      },
      {
        heading: "Dispatch Schedule",
        body: "Confirmed orders inside Kathmandu Valley ship within 24 hours; outside valley deliveries ship within 2 days.",
      },
    ],
  },
  returns: {
    title: "Returns & Refunds",
    subtitle: "Order cancellation and damaged item support",
    sections: [
      {
        heading: "Order Cancellation",
        body: "Orders in Pending or Confirmed stage can be cancelled anytime from My Orders, restoring inventory immediately.",
      },
      {
        heading: "Warranty & Returns",
        body: "Keep your official UrbanMarket receipt (printable/downloadable from Order History) for warranty and replacement claims.",
      },
    ],
  },
  faq: {
    title: "Frequently Asked Questions",
    subtitle: "Quick answers for shoppers",
    sections: [
      {
        heading: "What payment methods are accepted?",
        body: "All orders currently use Cash on Delivery (COD). You pay only when your order is delivered.",
      },
      {
        heading: "How do promo codes and tax work?",
        body: "Enter a promo code in the Cart summary and click APPLY. Applicable VAT / tax and delivery fees are itemized before confirmation.",
      },
    ],
  },
  about: {
    title: "About UrbanMarket Nepal",
    subtitle: "Electronics, home appliances, and daily essentials",
    sections: [
      {
        heading: "Our Store",
        body: "UrbanMarket delivers genuine electronics, appliances, kitchenware, and workspace essentials from our Kathmandu hub with transparent tax and delivery pricing.",
      },
    ],
  },
  privacy: {
    title: "Privacy Policy",
    subtitle: "How your account and order details are handled",
    sections: [
      {
        heading: "Account & Delivery Data",
        body: "Your profile, saved delivery addresses, and invoice contact details are stored securely and used solely to fulfill orders and generate receipts.",
      },
    ],
  },
  terms: {
    title: "Terms & Conditions",
    subtitle: "Storefront terms of service",
    sections: [
      {
        heading: "Orders & Pricing",
        body: "Product availability, taxes, and promo eligibility are validated against live store inventory at the time of checkout.",
      },
    ],
  },
};

export function Footer({ onSelectCategory }: FooterProps) {
  const [activeTopicKey, setActiveTopicKey] = useState<string | null>(null);
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [newsletterDone, setNewsletterDone] = useState(false);

  useEffect(() => {
    if (!activeTopicKey) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveTopicKey(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [activeTopicKey]);

  const goCatalog = (cat = "") => {
    onSelectCategory?.(cat);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        document.getElementById("all-products")?.scrollIntoView?.({ behavior: "smooth", block: "start" });
      });
    });
  };

  const activeTopic = activeTopicKey ? INFO_TOPICS[activeTopicKey] : null;

  return (
    <footer id="footer" className="border-t border-[#E2E8F0] bg-[#0B2239] pb-20 text-slate-200 md:pb-0">
      {/* Newsletter Bar */}
      <div className="border-b border-white/10 bg-[#0F4683]">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 py-6 sm:flex-row sm:items-center sm:px-6">
          <div>
            <h3 className="text-base font-bold text-white">Good things, straight to your inbox</h3>
            <p className="mt-0.5 text-xs text-slate-200">
              Subscribe for new electronics launches, seasonal offers, and EMI updates across Nepal.
            </p>
          </div>
          {newsletterDone ? (
            <p className="rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-2 text-xs font-semibold text-emerald-200">
              Subscribed! We&apos;ll send UrbanMarket updates to {newsletterEmail}.
            </p>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newsletterEmail.trim()) return;
                setNewsletterDone(true);
              }}
              className="flex w-full max-w-sm gap-2"
            >
              <input
                type="email"
                required
                aria-label="Newsletter email"
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="Enter your email address"
                className="min-w-0 flex-1 rounded-full border border-white/20 bg-white px-4 py-2 text-xs text-[#141C24] placeholder:text-[#64748B] focus:outline-none"
              />
              <button
                type="submit"
                className="shrink-0 rounded-full bg-[#F5B82E] px-5 py-2 text-xs font-bold text-[#141C24] transition hover:bg-[#eab027]"
              >
                Subscribe
              </button>
            </form>
          )}
        </div>
      </div>

      {/* 4 Organized Footer Columns */}
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="grid gap-7 sm:grid-cols-2 sm:gap-10 lg:grid-cols-[1.35fr_1fr_1fr_1.15fr]">
          {/* Column 1: URBANMARKET */}
          <div>
            <button
              type="button"
              onClick={scrollToPageTop}
              className="inline-block cursor-pointer text-left text-xl font-black tracking-tight text-white"
            >
              Urban<span className="font-bold text-[#F5B82E]">Market</span>
            </button>
            <p className="mt-3 max-w-xs text-xs leading-relaxed text-slate-300">
              Electronics, home appliances, and daily lifestyle essentials delivered across Nepal with transparent distance-based shipping from our Kathmandu hub.
            </p>
            <div className="mt-5 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setActiveTopicKey("about")}
                aria-label="UrbanMarket on Facebook"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-slate-200 transition hover:border-[#F5B82E] hover:text-[#F5B82E]"
              >
                <svg viewBox="0 0 24 24" fill="currentColor" className="h-3.5 w-3.5" aria-hidden="true">
                  <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => setActiveTopicKey("about")}
                aria-label="UrbanMarket on Instagram"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-slate-200 transition hover:border-[#F5B82E] hover:text-[#F5B82E]"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className="h-3.5 w-3.5" aria-hidden="true">
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => setActiveTopicKey("about")}
                aria-label="UrbanMarket on YouTube"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-slate-200 transition hover:border-[#F5B82E] hover:text-[#F5B82E]"
              >
                <svg viewBox="0 0 24 24" fill="currentColor" className="h-3.5 w-3.5" aria-hidden="true">
                  <path d="M21.5 7.2a2.7 2.7 0 0 0-1.9-1.9C17.9 4.8 12 4.8 12 4.8s-5.9 0-7.6.5a2.7 2.7 0 0 0-1.9 1.9C2 8.9 2 12 2 12s0 3.1.5 4.8a2.7 2.7 0 0 0 1.9 1.9c1.7.5 7.6.5 7.6.5s5.9 0 7.6-.5a2.7 2.7 0 0 0 1.9-1.9c.5-1.7.5-4.8.5-4.8s0-3.1-.5-4.8ZM10 15.1V8.9l5.2 3.1-5.2 3.1Z" />
                </svg>
              </button>
            </div>
          </div>

          {/* Column 2: CUSTOMER SERVICE */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
              Customer Service
            </h3>
            <ul className="mt-4 space-y-2.5 text-xs text-slate-300">
              <li><button type="button" onClick={() => setActiveTopicKey("contact")} className="text-left transition hover:text-[#F5B82E]">Contact Us</button></li>
              <li><button type="button" onClick={() => setActiveTopicKey("help")} className="text-left transition hover:text-[#F5B82E]">Help Center</button></li>
              <li><button type="button" onClick={() => setActiveTopicKey("shipping")} className="text-left transition hover:text-[#F5B82E]">Shipping Information</button></li>
              <li><button type="button" onClick={() => setActiveTopicKey("returns")} className="text-left transition hover:text-[#F5B82E]">Returns and Refunds</button></li>
              <li><button type="button" onClick={() => setActiveTopicKey("faq")} className="text-left transition hover:text-[#F5B82E]">Frequently Asked Questions</button></li>
            </ul>
          </div>

          {/* Column 3: QUICK LINKS */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
              Quick Links
            </h3>
            <ul className="mt-4 space-y-2.5 text-xs text-slate-300">
              <li>
                <button type="button" onClick={scrollToPageTop} className="cursor-pointer text-left transition hover:text-[#F5B82E]">
                  Home
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => goCatalog("")}
                  className="text-left transition hover:text-[#F5B82E]"
                >
                  All Products
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => document.getElementById("catalog")?.scrollIntoView?.({ behavior: "smooth" })}
                  className="text-left transition hover:text-[#F5B82E]"
                >
                  Categories
                </button>
              </li>
              <li><button type="button" onClick={() => setActiveTopicKey("about")} className="text-left transition hover:text-[#F5B82E]">About Us</button></li>
              <li><button type="button" onClick={() => setActiveTopicKey("privacy")} className="text-left transition hover:text-[#F5B82E]">Privacy Policy</button></li>
              <li><button type="button" onClick={() => setActiveTopicKey("terms")} className="text-left transition hover:text-[#F5B82E]">Terms and Conditions</button></li>
            </ul>
          </div>

          {/* Column 4: CONTACT INFORMATION */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
              Contact Information
            </h3>
            <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-slate-300">
              <li>
                <span className="font-semibold text-white">Email:</span>{" "}
                support@urbanmarket.com.np
              </li>
              <li>
                <span className="font-semibold text-white">Phone:</span>{" "}
                +977 01-5550199
              </li>
              <li>
                <span className="font-semibold text-white">Hub Address:</span>{" "}
                Kathmandu Hub, Bagmati Province, Nepal
              </li>
              <li>
                <span className="font-semibold text-white">Support Hours:</span>{" "}
                Sun - Fri, 9:00 AM - 6:00 PM NPT
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Copyright & Payment Methods */}
        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-white/15 pt-6 text-xs text-slate-300 sm:flex-row">
          <div className="flex flex-wrap items-center gap-3">
            <p>© {new Date().getFullYear()} UrbanMarket Nepal. All rights reserved.</p>
            <button type="button" onClick={() => setActiveTopicKey("privacy")} className="hover:text-[#F5B82E]">Privacy</button>
            <button type="button" onClick={() => setActiveTopicKey("terms")} className="hover:text-[#F5B82E]">Terms</button>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-white">
            <span className="rounded border border-white/20 bg-white/10 px-2.5 py-1">Cash on Delivery (COD)</span>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="ml-1 rounded border border-[#F5B82E]/50 bg-[#F5B82E]/15 px-2.5 py-1 text-[#F5B82E] transition hover:bg-[#F5B82E] hover:text-[#202B3C]"
            >
              Back to top ↑
            </button>
          </div>
        </div>
      </div>

      {activeTopic && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#12233a]/60 p-4 backdrop-blur-sm"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveTopicKey(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="footer-info-title"
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#e3e9f0] bg-white text-[#202B3C] shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#e3e9f0] px-6 py-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#123C70]">
                  UrbanMarket Information
                </p>
                <h2 id="footer-info-title" className="text-lg font-extrabold text-[#12233a]">
                  {activeTopic.title}
                </h2>
                <p className="text-xs text-[#5b6b80]">{activeTopic.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTopicKey(null)}
                aria-label="Close information dialog"
                className="rounded-full p-2 text-[#5b6b80] hover:bg-[#f4f7fb] hover:text-[#12233a]"
              >
                <CloseIcon />
              </button>
            </div>
            <div className="space-y-4 p-6 text-xs leading-relaxed text-[#33465f]">
              {activeTopic.sections.map((sec) => (
                <div key={sec.heading} className="rounded-xl border border-[#eef3f9] bg-[#f8fafd] p-4">
                  <p className="text-sm font-bold text-[#12233a]">{sec.heading}</p>
                  <p className="mt-1 text-[#475569]">{sec.body}</p>
                </div>
              ))}
            </div>
            <div className="flex justify-end border-t border-[#e3e9f0] bg-[#f9fbfd] px-6 py-3">
              <button
                type="button"
                onClick={() => setActiveTopicKey(null)}
                className="rounded-full bg-[#123C70] px-5 py-2 text-xs font-semibold text-white hover:bg-[#0E315C]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </footer>
  );
}
