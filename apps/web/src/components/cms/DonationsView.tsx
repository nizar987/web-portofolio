"use client";

import { Loader2 } from "lucide-react";
import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { formatDateTime, formatRupiah, type OrderStatus } from "@/lib/cms";
import { listDonations, saveGoal, type DonationsData, type GoalInput } from "@/lib/cms-shop";
import { fieldClass, labelClass, primaryButtonClass, runAction, secondaryButtonClass } from "./ui";

interface DonationsViewProps {
  token: string;
  onSessionExpired: () => void;
}

const th = "px-4 py-3 text-left font-mono text-meta font-normal uppercase text-paper-faint";
const td = "px-4 py-3.5 align-top";

const statusStyle: Record<OrderStatus, { label: string; dot: string }> = {
  paid: { label: "Paid", dot: "bg-ok" },
  pending: { label: "Awaiting payment", dot: "bg-signal" },
  expired: { label: "Expired", dot: "border border-paper-faint bg-transparent" }
};

// Mirrors GoalDto in apps/api/src/admin/admin-shop.dto.ts.
const GOAL_LIMITS = { title: 80, description: 1000, minTarget: 1000 };

function inputFrom(form: FormData): GoalInput {
  return {
    title: String(form.get("title") ?? "").trim(),
    description: String(form.get("description") ?? "").trim(),
    target: Number(String(form.get("target") ?? "").replace(/\D/g, "")),
    active: form.get("active") === "on"
  };
}

export function DonationsView({ token, onSessionExpired }: DonationsViewProps) {
  const [data, setData] = useState<DonationsData | null>(null);
  const [error, setError] = useState("");
  const [formMessage, setFormMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const load = useCallback(async () => {
    setError("");
    const result = await runAction(() => listDonations(token), onSessionExpired, setError);
    if (result) setData(result);
  }, [token, onSessionExpired]);

  useEffect(() => {
    void load();
  }, [load]);

  async function save(mode: "start" | "update") {
    const form = formRef.current;
    if (!form?.reportValidity()) return;
    if (mode === "start" && data?.goal && !window.confirm("Start a new goal? Its progress starts from Rp0. Past donations stay in the list below.")) return;
    setBusy(true);
    setFormMessage(null);
    const saved = await runAction(() => saveGoal(token, inputFrom(new FormData(form)), mode), onSessionExpired, (text) =>
      setFormMessage({ kind: "error", text })
    );
    setBusy(false);
    if (!saved) return;
    setFormMessage({ kind: "ok", text: mode === "start" ? `Goal "${saved.title}" started.` : "Goal saved." });
    await load();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void save(data?.goal ? "update" : "start");
  }

  const goal = data?.goal ?? null;
  const percent = goal && goal.target > 0 ? Math.min(100, Math.floor((goal.raised / goal.target) * 100)) : 0;

  return (
    <>
      <h1 className="text-title font-semibold text-paper">Donations</h1>
      <p className="mt-2 max-w-[60ch] text-paper-dim">
        Set a goal for the Donate page. Only paid donations count toward it, and starting a new goal resets the progress bar.
      </p>

      {error ? (
        <p className="mt-6 text-sm text-danger" role="alert">
          {error}
        </p>
      ) : null}

      {data === null ? (
        error ? null : <p className="mt-8 text-paper-dim">Loading…</p>
      ) : (
        <>
          <dl className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-ink-line bg-ink-line lg:grid-cols-4">
            {[
              { label: "Goal raised", value: goal ? formatRupiah(goal.raised) : "—" },
              { label: "Goal target", value: goal ? `${formatRupiah(goal.target)} · ${percent}%` : "—" },
              { label: "Goal supporters", value: goal ? String(goal.donors) : "—" },
              { label: "All-time raised", value: formatRupiah(data.totalRaised) }
            ].map((stat) => (
              <div className="bg-ink-raised px-5 py-5 sm:px-6" key={stat.label}>
                <dt className="font-mono text-meta uppercase text-paper-faint">{stat.label}</dt>
                <dd className="mt-3 text-xl font-semibold tabular-nums tracking-tight text-paper">{stat.value}</dd>
              </div>
            ))}
          </dl>

          <form className="mt-8 rounded-2xl border border-ink-line p-6" key={goal?.updatedAt ?? "new"} onSubmit={handleSubmit} ref={formRef}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-mono text-meta uppercase text-paper-dim">{goal ? "Current goal" : "First goal"}</h2>
              {goal ? <p className="font-mono text-meta text-paper-faint">Started {formatDateTime(goal.createdAt)}</p> : null}
            </div>
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <div>
                <label className={labelClass} htmlFor="goal-title">
                  Title
                </label>
                <input
                  className={fieldClass}
                  defaultValue={goal?.title ?? ""}
                  id="goal-title"
                  maxLength={GOAL_LIMITS.title}
                  name="title"
                  placeholder="A faster laptop for building apps"
                  required
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="goal-target">
                  Target (Rp)
                </label>
                <input
                  className={`${fieldClass} tabular-nums`}
                  defaultValue={goal?.target ?? ""}
                  id="goal-target"
                  inputMode="numeric"
                  min={GOAL_LIMITS.minTarget}
                  name="target"
                  placeholder="15000000"
                  required
                  type="number"
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass} htmlFor="goal-description">
                  Why it matters <span className="normal-case text-paper-faint">(optional)</span>
                </label>
                <textarea
                  className={`${fieldClass} min-h-24 resize-y`}
                  defaultValue={goal?.description ?? ""}
                  id="goal-description"
                  maxLength={GOAL_LIMITS.description}
                  name="description"
                  placeholder="What the money is for, in a sentence or two."
                />
              </div>
              <label className="flex items-center gap-3 text-sm text-paper sm:col-span-2">
                <input className="h-4 w-4 accent-signal" defaultChecked={goal?.active ?? true} name="active" type="checkbox" />
                Show this goal and its progress on the Donate page
              </label>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button className={primaryButtonClass} disabled={busy} type="submit">
                {busy ? <Loader2 aria-hidden="true" className="animate-spin" size={15} /> : null}
                {goal ? "Save changes" : "Start goal"}
              </button>
              {goal ? (
                <button className={secondaryButtonClass} disabled={busy} onClick={() => void save("start")} type="button">
                  Start a new goal
                </button>
              ) : null}
              <p aria-live="polite" className={`text-sm ${formMessage?.kind === "error" ? "text-danger" : "text-ok"}`}>
                {formMessage?.text}
              </p>
            </div>
          </form>

          <h2 className="mt-12 font-mono text-meta uppercase text-paper-dim">All donations</h2>
          {data.donations.length === 0 ? (
            <p className="mt-4 rounded-2xl border border-dashed border-ink-line-strong px-6 py-10 text-center text-sm text-paper-dim">
              No donations yet. They appear here as soon as someone starts a payment.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto rounded-2xl border border-ink-line">
              <table className="w-full min-w-[46rem] text-sm">
                <thead className="border-b border-ink-line bg-ink-raised">
                  <tr>
                    <th className={th} scope="col">Date</th>
                    <th className={th} scope="col">Donor</th>
                    <th className={th} scope="col">Message</th>
                    <th className={`${th} text-right`} scope="col">Amount</th>
                    <th className={th} scope="col">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.donations.map((donation) => {
                    const status = statusStyle[donation.status];
                    return (
                      <tr className="border-b border-ink-line last:border-b-0" key={donation.token}>
                        <td className={`${td} whitespace-nowrap text-paper-dim`}>{formatDateTime(donation.createdAt)}</td>
                        <td className={td}>
                          <span className="block text-paper">{donation.name || "Anonymous"}</span>
                          <a className="text-paper-dim hover:text-signal" href={`mailto:${donation.email}`}>
                            {donation.email}
                          </a>
                        </td>
                        <td className={`${td} max-w-[18rem] whitespace-pre-line text-paper-dim`}>{donation.message || "—"}</td>
                        <td className={`${td} whitespace-nowrap text-right tabular-nums text-paper`}>{formatRupiah(donation.totalAmount)}</td>
                        <td className={td}>
                          <span className="inline-flex items-center gap-2 whitespace-nowrap text-paper-dim">
                            <span aria-hidden="true" className={`h-1.5 w-1.5 shrink-0 rounded-full ${status.dot}`} />
                            {status.label}
                          </span>
                          {donation.paidAt ? (
                            <span className="mt-1 block whitespace-nowrap font-mono text-meta text-paper-faint">
                              {formatDateTime(donation.paidAt)}
                              {donation.issuer ? ` · ${donation.issuer}` : ""}
                            </span>
                          ) : null}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </>
  );
}
