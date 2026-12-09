"use client";

import { Check, Copy, Trash2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { formatDateTime } from "@/lib/cms";
import { deletePreorder, listPreorders, type AdminPreorder } from "@/lib/cms-shop";
import { dangerButtonClass, fieldClass, labelClass, runAction, secondaryButtonClass } from "./ui";

interface PreordersViewProps {
  token: string;
  onSessionExpired: () => void;
}

const th = "px-4 py-3 text-left font-mono text-meta font-normal uppercase text-paper-faint";
const td = "px-4 py-3.5 align-top";

export function PreordersView({ token, onSessionExpired }: PreordersViewProps) {
  const [preorders, setPreorders] = useState<AdminPreorder[] | null>(null);
  const [app, setApp] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    setError("");
    const result = await runAction(() => listPreorders(token), onSessionExpired, setError);
    if (result) setPreorders(result);
  }, [token, onSessionExpired]);

  useEffect(() => {
    void load();
  }, [load]);

  const apps = useMemo(() => {
    const counts = new Map<string, { name: string; count: number }>();
    for (const item of preorders ?? []) {
      counts.set(item.productSlug, { name: item.productName, count: (counts.get(item.productSlug)?.count ?? 0) + 1 });
    }
    return [...counts].map(([slug, value]) => ({ slug, ...value }));
  }, [preorders]);

  const shown = (preorders ?? []).filter((item) => !app || item.productSlug === app);

  async function copyEmails() {
    const emails = [...new Set(shown.map((item) => item.email))].join(", ");
    try {
      await navigator.clipboard.writeText(emails);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Could not copy to the clipboard. Select the emails in the table instead.");
    }
  }

  async function remove(item: AdminPreorder) {
    if (!window.confirm(`Remove ${item.email} from the ${item.productName} list? This cannot be undone.`)) return;
    setBusy(true);
    await runAction(() => deletePreorder(token, item.id), onSessionExpired, setError);
    await load();
    setBusy(false);
  }

  return (
    <>
      <h1 className="text-title font-semibold text-paper">Pre-orders</h1>
      <p className="mt-2 max-w-[60ch] text-paper-dim">
        People waiting for an app still in development. Copy the emails to send them news when it launches or moves forward.
      </p>

      {error ? (
        <p className="mt-6 text-sm text-danger" role="alert">
          {error}
        </p>
      ) : null}

      {preorders === null ? (
        error ? null : <p className="mt-8 text-paper-dim">Loading…</p>
      ) : (
        <>
          <div className="mt-8 flex flex-wrap items-end justify-between gap-4">
            <div className="w-full sm:w-72">
              <label className={labelClass} htmlFor="preorder-app">
                App
              </label>
              <select className={fieldClass} id="preorder-app" onChange={(event) => setApp(event.target.value)} value={app}>
                <option value="">All apps ({preorders.length})</option>
                {apps.map((item) => (
                  <option key={item.slug} value={item.slug}>
                    {item.name} ({item.count})
                  </option>
                ))}
              </select>
            </div>
            <button className={secondaryButtonClass} disabled={shown.length === 0} onClick={() => void copyEmails()} type="button">
              {copied ? <Check aria-hidden="true" size={15} /> : <Copy aria-hidden="true" size={15} />}
              <span aria-live="polite">{copied ? "Copied" : `Copy ${new Set(shown.map((item) => item.email)).size} emails`}</span>
            </button>
          </div>

          {shown.length === 0 ? (
            <p className="mt-6 rounded-2xl border border-dashed border-ink-line-strong px-6 py-10 text-center text-sm text-paper-dim">
              No pre-orders yet.
            </p>
          ) : (
            <div className="mt-6 overflow-x-auto rounded-2xl border border-ink-line">
              <table className="w-full min-w-[40rem] text-sm">
                <thead className="border-b border-ink-line bg-ink-raised">
                  <tr>
                    <th className={th} scope="col">Person</th>
                    <th className={th} scope="col">App</th>
                    <th className={th} scope="col">Signed up</th>
                    <th className={th} scope="col">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((item) => (
                    <tr className="border-b border-ink-line last:border-b-0" key={item.id}>
                      <td className={td}>
                        {item.name ? <span className="block text-paper">{item.name}</span> : null}
                        <a className="text-paper-dim hover:text-signal" href={`mailto:${item.email}`}>
                          {item.email}
                        </a>
                      </td>
                      <td className={`${td} text-paper`}>{item.productName}</td>
                      <td className={`${td} whitespace-nowrap text-paper-dim`}>{formatDateTime(item.createdAt)}</td>
                      <td className={`${td} text-right`}>
                        <button
                          aria-label={`Remove ${item.email} from ${item.productName}`}
                          className={`${dangerButtonClass} h-9 px-3`}
                          disabled={busy}
                          onClick={() => void remove(item)}
                          type="button"
                        >
                          <Trash2 aria-hidden="true" size={15} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </>
  );
}
