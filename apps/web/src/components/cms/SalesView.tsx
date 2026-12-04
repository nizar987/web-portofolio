"use client";

import { RefreshCw, Search } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { fetchDashboard, formatDateTime, formatRupiah, SessionExpiredError, type Dashboard } from "@/lib/cms";
import { CustomersTable } from "./CustomersTable";
import { OrdersTable } from "./OrdersTable";

type Tab = "orders" | "customers";

interface SalesViewProps {
  token: string;
  onSessionExpired: () => void;
}

export function SalesView({ token, onSessionExpired }: SalesViewProps) {
  const [data, setData] = useState<Dashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [tab, setTab] = useState<Tab>("orders");
  const [query, setQuery] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      setData(await fetchDashboard(token));
    } catch (error) {
      if (error instanceof SessionExpiredError) {
        onSessionExpired();
        return;
      }
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, [token, onSessionExpired]);

  useEffect(() => {
    void load();
  }, [load]);

  const needle = query.trim().toLowerCase();
  const orders = useMemo(
    () =>
      (data?.orders ?? []).filter((order) =>
        [order.customerName, order.customerEmail, order.productName].some((value) => value.toLowerCase().includes(needle))
      ),
    [data, needle]
  );
  const customers = useMemo(
    () => (data?.customers ?? []).filter((customer) => `${customer.name} ${customer.email}`.toLowerCase().includes(needle)),
    [data, needle]
  );

  const stats = data
    ? [
        { label: "Revenue", value: formatRupiah(data.summary.revenue) },
        { label: "Paid orders", value: String(data.summary.paidOrders) },
        { label: "Awaiting payment", value: String(data.summary.pendingOrders) },
        { label: "Paying customers", value: String(data.summary.customers) }
      ]
    : [];

  return (
    <>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <h1 className="text-title font-semibold text-paper">Sales</h1>
            <button
              aria-label="Refresh sales data"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-ink-line-strong text-paper-dim transition-colors hover:border-paper-faint hover:text-paper disabled:opacity-50"
              disabled={loading}
              onClick={() => void load()}
              type="button"
            >
              <RefreshCw aria-hidden="true" className={loading ? "animate-spin" : ""} size={15} />
            </button>
          </div>
          {data ? <p className="font-mono text-meta uppercase text-paper-faint">Updated {formatDateTime(data.generatedAt)}</p> : null}
        </div>

        {failed && !data ? (
          <div className="mt-10 rounded-2xl border border-ink-line bg-ink-raised p-6 text-paper-dim" role="alert">
            Could not load the sales data.{" "}
            <button className="text-paper underline underline-offset-4" onClick={() => void load()} type="button">
              Try again
            </button>
          </div>
        ) : null}

        {!data && loading ? <p className="mt-10 text-paper-dim">Loading sales…</p> : null}

        {data ? (
          <>
            {failed ? (
              <p className="mt-6 text-sm text-danger" role="alert">
                Refresh failed; showing the last loaded data.
              </p>
            ) : null}

            <dl className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-ink-line bg-ink-line lg:grid-cols-4">
              {stats.map((stat) => (
                <div className="bg-ink-raised px-5 py-5 sm:px-6" key={stat.label}>
                  <dt className="font-mono text-meta uppercase text-paper-faint">{stat.label}</dt>
                  <dd className="mt-3 text-2xl font-semibold tabular-nums tracking-tight text-paper">{stat.value}</dd>
                </div>
              ))}
            </dl>

            <section aria-labelledby="by-product" className="mt-12">
              <h2 className="font-mono text-meta uppercase text-paper-dim" id="by-product">
                Sales by app
              </h2>
              {data.products.length === 0 ? (
                <p className="mt-4 text-sm text-paper-faint">No paid orders yet.</p>
              ) : (
                <ul className="mt-4 border-t border-ink-line">
                  {data.products.map((product) => {
                    const share = data.summary.revenue ? product.revenue / data.summary.revenue : 0;
                    return (
                      <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-2 border-b border-ink-line py-4 sm:grid-cols-[12rem_minmax(0,1fr)_6rem_9rem]" key={product.slug}>
                        <span className="font-medium text-paper">{product.productName}</span>
                        <span aria-hidden="true" className="order-last col-span-2 h-1.5 rounded-full bg-ink-line sm:order-none sm:col-span-1">
                          <span className="block h-full rounded-full bg-signal" style={{ width: `${Math.max(share * 100, 2)}%` }} />
                        </span>
                        <span className="hidden text-right font-mono text-meta uppercase text-paper-faint sm:block">
                          {product.paidOrders} paid
                        </span>
                        <span className="text-right tabular-nums text-paper">{formatRupiah(product.revenue)}</span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <section aria-label="Orders and customers" className="mt-12">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div aria-label="View" className="flex gap-2" role="tablist">
                  {(["orders", "customers"] as const).map((item) => (
                    <button
                      aria-controls={`panel-${item}`}
                      aria-selected={tab === item}
                      className={`inline-flex h-9 items-center gap-2 rounded-full border px-4 text-sm capitalize transition-colors ${
                        tab === item
                          ? "border-paper bg-paper text-ink"
                          : "border-ink-line-strong text-paper-dim hover:border-paper-faint hover:text-paper"
                      }`}
                      id={`tab-${item}`}
                      key={item}
                      onClick={() => setTab(item)}
                      role="tab"
                      type="button"
                    >
                      {item}
                      <span className={`font-mono text-meta ${tab === item ? "text-ink/60" : "text-paper-faint"}`}>
                        {item === "orders" ? orders.length : customers.length}
                      </span>
                    </button>
                  ))}
                </div>
                <label className="relative block sm:w-72">
                  <span className="sr-only">Search by name, email or app</span>
                  <Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-paper-faint" size={15} />
                  <input
                    className="h-10 w-full rounded-full border border-ink-line-strong bg-ink pl-10 pr-4 text-sm text-paper outline-none transition-colors placeholder:text-paper-faint hover:border-paper-faint focus:border-signal focus-visible:outline-none"
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search name, email, app"
                    type="search"
                    value={query}
                  />
                </label>
              </div>

              <div aria-labelledby={`tab-${tab}`} className="mt-6" id={`panel-${tab}`} role="tabpanel">
                {tab === "orders" ? (
                  <OrdersTable filtered={needle.length > 0} orders={orders} />
                ) : (
                  <CustomersTable customers={customers} filtered={needle.length > 0} />
                )}
              </div>
            </section>
          </>
        ) : null}
    </>
  );
}
