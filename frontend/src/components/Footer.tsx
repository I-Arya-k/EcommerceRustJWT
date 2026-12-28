import { useState } from "react";
import { CheckIcon } from "./Icons";

export function Footer() {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail("");
  };

  return (
    <footer id="footer" className="border-t border-[#e3e9f0] bg-[#12233a] text-[#e3e9f0]">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1.3fr]">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0072bc] text-xs font-bold text-white">
                U
              </span>
              <span className="text-lg font-bold tracking-tight text-white">UrbanMarket</span>
            </div>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-[#A39E95]">
              Thoughtfully engineered everyday tools for desk, transit, and home. Built to age gracefully.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-[#A39E95]">Collections</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#D6D0C6]">
              <li><a href="#catalog" className="hover:text-white">Audio &amp; Electronics</a></li>
              <li><a href="#catalog" className="hover:text-white">Workspace Essentials</a></li>
              <li><a href="#catalog" className="hover:text-white">Home &amp; Lighting</a></li>
              <li><a href="#catalog" className="hover:text-white">Daily Carry</a></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-[#A39E95]">Customer care</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#D6D0C6]">
              <li><a href="#craft" className="hover:text-white">2-Year Warranty</a></li>
              <li><a href="#craft" className="hover:text-white">30-Day Home Trial</a></li>
              <li><a href="#craft" className="hover:text-white">Shipping &amp; Returns</a></li>
              <li><a href="#top" className="hover:text-white">Member Support</a></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-[#A39E95]">Newsletter</h3>
            <p className="mt-4 text-sm text-[#A39E95]">
              Receive early access to small-batch drops and design notes.
            </p>
            {subscribed ? (
              <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-xs font-semibold text-[#ffc72c]">
                <CheckIcon className="h-3.5 w-3.5" />
                You are subscribed
              </p>
            ) : (
              <form onSubmit={handleSubscribe} className="mt-4 flex gap-2">
                <label htmlFor="newsletter-email" className="sr-only">
                  Email address
                </label>
                <input
                  id="newsletter-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs text-white placeholder:text-[#718096] focus:border-[#0072bc] focus:outline-none"
                />
                <button
                  type="submit"
                  className="shrink-0 rounded-full bg-[#0072bc] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0b4f99]"
                >
                  Join
                </button>
              </form>
            )}
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-[#718096] sm:flex-row">
          <p>© {new Date().getFullYear()} UrbanMarket. All rights reserved.</p>
          <p>Online shopping made simple.</p>
        </div>
      </div>
    </footer>
  );
}
