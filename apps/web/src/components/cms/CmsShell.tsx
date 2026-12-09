"use client";

import { LogOut } from "lucide-react";
import { useState } from "react";
import { CouponsView } from "./CouponsView";
import { DonationsView } from "./DonationsView";
import { PreordersView } from "./PreordersView";
import { ProductsView } from "./ProductsView";
import { SalesView } from "./SalesView";

type Section = "sales" | "products" | "coupons" | "preorders" | "donations";

const sections: { id: Section; label: string }[] = [
  { id: "sales", label: "Sales" },
  { id: "products", label: "Products" },
  { id: "coupons", label: "Coupons" },
  { id: "preorders", label: "Pre-orders" },
  { id: "donations", label: "Donations" }
];

interface CmsShellProps {
  token: string;
  onSignOut: () => void;
}

export function CmsShell({ token, onSignOut }: CmsShellProps) {
  const [section, setSection] = useState<Section>("sales");

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-ink-line bg-ink/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-shell items-center justify-between gap-4 px-gutter">
          <div className="flex min-w-0 items-center gap-6">
            <p className="hidden font-mono text-meta uppercase text-paper-faint sm:block">
              <span className="text-signal">CMS</span> / Shop
            </p>
            <nav aria-label="CMS sections" className="-mx-1 flex gap-1 overflow-x-auto px-1">
              {sections.map((item) => (
                <button
                  aria-current={section === item.id ? "page" : undefined}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-sm transition-colors ${
                    section === item.id ? "bg-paper text-ink" : "text-paper-dim hover:text-paper"
                  }`}
                  key={item.id}
                  onClick={() => setSection(item.id)}
                  type="button"
                >
                  {item.label}
                </button>
              ))}
            </nav>
          </div>
          <button
            className="inline-flex h-9 shrink-0 items-center gap-2 rounded-full border border-ink-line-strong px-3 text-sm text-paper transition-colors hover:border-paper-faint hover:bg-ink-raised sm:px-4"
            onClick={onSignOut}
            type="button"
          >
            <LogOut aria-hidden="true" size={15} />
            <span className="hidden sm:inline">Sign out</span>
            <span className="sr-only sm:hidden">Sign out</span>
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-shell px-gutter py-10 lg:py-14" id="main">
        {section === "sales" ? <SalesView onSessionExpired={onSignOut} token={token} /> : null}
        {section === "products" ? <ProductsView onSessionExpired={onSignOut} token={token} /> : null}
        {section === "coupons" ? <CouponsView onSessionExpired={onSignOut} token={token} /> : null}
        {section === "preorders" ? <PreordersView onSessionExpired={onSignOut} token={token} /> : null}
        {section === "donations" ? <DonationsView onSessionExpired={onSignOut} token={token} /> : null}
      </main>
    </div>
  );
}
