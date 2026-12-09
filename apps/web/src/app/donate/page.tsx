import type { Metadata } from "next";
import { DonateForm } from "@/components/donate/DonateForm";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { PageMotion } from "@/components/motion/PageMotion";
import { fetchDonations, progressPercent, type DonationGoal, type Supporter } from "@/lib/donations";
import { profile } from "@/lib/portfolio";
import { formatPrice } from "@/lib/shop";

export const metadata: Metadata = {
  title: "Donate — Muhammad Nizar Aulia",
  description: "Support the apps and open work of Muhammad Nizar Aulia with a QRIS donation."
};

// The goal and its progress change with every donation, so render on every request.
export const dynamic = "force-dynamic";

const dateFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });

function GoalProgress({ goal }: { goal: DonationGoal }) {
  const percent = progressPercent(goal);
  return (
    <section aria-labelledby="goal-title" className="rounded-2xl border border-ink-line bg-ink-raised p-6 sm:p-8">
      <p className="font-mono text-meta uppercase text-paper-faint">Current goal</p>
      <h2 className="mt-3 text-2xl font-semibold tracking-tight text-paper" id="goal-title">
        {goal.title}
      </h2>
      {goal.description ? (
        // Plain text from the CMS, never rendered as HTML.
        <p className="mt-3 max-w-[60ch] whitespace-pre-line text-paper-dim">{goal.description}</p>
      ) : null}

      <div className="mt-8">
        <p className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <span>
            <span className="text-3xl font-semibold tabular-nums tracking-tight text-paper">{formatPrice(goal.raised)}</span>
            <span className="ml-2 text-sm text-paper-dim">raised of {formatPrice(goal.target)}</span>
          </span>
          <span className="font-mono text-meta uppercase text-paper-faint">
            {goal.donors} {goal.donors === 1 ? "supporter" : "supporters"}
          </span>
        </p>
        <div
          aria-label={`${percent}% of the goal raised`}
          aria-valuemax={100}
          aria-valuemin={0}
          aria-valuenow={percent}
          className="mt-4 h-2.5 overflow-hidden rounded-full bg-ink-sunken"
          role="progressbar"
        >
          <div className="h-full rounded-full bg-signal transition-[width] duration-700 ease-out" style={{ width: `${percent}%` }} />
        </div>
        <p className="mt-2 text-right font-mono text-meta tabular-nums text-paper-faint">{percent}%</p>
      </div>
    </section>
  );
}

function Supporters({ supporters }: { supporters: Supporter[] }) {
  if (supporters.length === 0) return null;
  return (
    <section aria-labelledby="supporters-title" className="mt-10">
      <h2 className="font-mono text-meta uppercase text-paper-faint" id="supporters-title">
        Recent supporters
      </h2>
      <ul className="mt-4 divide-y divide-ink-line border-y border-ink-line">
        {supporters.map((supporter, index) => (
          <li className="py-4" key={`${supporter.paidAt}-${index}`}>
            <p className="flex items-baseline justify-between gap-4">
              <span className="text-paper">{supporter.name || "Anonymous"}</span>
              <span className="shrink-0 font-mono text-meta text-paper-faint">{dateFormat.format(new Date(supporter.paidAt))}</span>
            </p>
            {supporter.message ? <p className="mt-1 whitespace-pre-line text-sm text-paper-dim">{supporter.message}</p> : null}
          </li>
        ))}
      </ul>
    </section>
  );
}

export default async function DonatePage() {
  const result = await fetchDonations();

  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-shell px-gutter py-12 lg:py-16" id="main">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-6">
            <p className="font-mono text-meta uppercase text-paper-faint" data-hero>
              <span className="text-signal">Donate</span> / Support my work
            </p>
            <h1 className="mt-6 max-w-[16ch] text-balance text-title font-semibold text-paper" data-hero>
              Help me keep building.
            </h1>
            <p className="mt-6 max-w-[56ch] text-lead text-paper-dim" data-hero>
              I build apps like Tandai and share what I learn along the way. A donation of any size pays for servers, tools and
              time to keep going. Thank you.
            </p>

            <div className="mt-10" data-hero>
              {!result.ok ? (
                <p className="rounded-2xl border border-ink-line bg-ink-raised p-6 text-paper-dim" role="alert">
                  Donations are unavailable right now. Please try again in a moment.
                </p>
              ) : result.data.goal ? (
                <GoalProgress goal={result.data.goal} />
              ) : null}
              {result.ok ? <Supporters supporters={result.data.supporters} /> : null}
            </div>
          </div>

          <div className="lg:col-span-6" data-hero>
            <div className="rounded-2xl border border-ink-line bg-ink-raised p-6 sm:p-8 lg:sticky lg:top-24">
              <h2 className="mb-6 text-lg font-semibold text-paper">Make a donation</h2>
              <DonateForm fallbackEmail={profile.email} />
            </div>
          </div>
        </div>
      </main>
      <Footer />
      <PageMotion />
    </>
  );
}
