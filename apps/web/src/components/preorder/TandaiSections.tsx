import { Check } from "lucide-react";
import { SectionHeader } from "@/components/SectionHeader";
import { PreorderForm } from "@/components/shop/PreorderForm";
import {
  aiPoints,
  dataTypes,
  facts,
  heroScreen,
  privacyPoints,
  privacyScreen,
  questions,
  shortcuts,
  steps,
  TANDAI_SLUG
} from "@/lib/tandai";
import { Screenshot } from "./Screenshot";

const section = "border-b border-ink-line";
const shell = "mx-auto w-full max-w-shell px-gutter py-20 lg:py-28";

function Kbd({ children }: { children: string }) {
  return (
    <kbd className="inline-flex min-w-7 items-center justify-center rounded-md border border-ink-line-strong bg-ink-sunken px-1.5 py-0.5 font-mono text-xs text-paper">
      {children}
    </kbd>
  );
}

function CheckList({ items }: { items: string[] }) {
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li className="flex gap-3 text-paper-dim" key={item}>
          <Check aria-hidden="true" className="mt-1 shrink-0 text-signal" size={16} />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export function TandaiHero() {
  return (
    <section aria-labelledby="hero-title" className={section} id="top">
      <div className="mx-auto w-full max-w-shell px-gutter pb-20 pt-16 sm:pt-24 lg:pb-28">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-7">
            <p className="mb-8 font-mono text-meta uppercase text-paper-faint" data-hero>
              <span className="text-signal">Pre-order</span> / Tandai
            </p>
            <h1 className="max-w-[16ch] text-balance text-display font-semibold text-paper" data-hero-title id="hero-title">
              Label text, images and audio right in your browser.
            </h1>
            <p className="mt-8 max-w-[56ch] text-lead text-paper-dim" data-hero>
              Tandai is a data annotation tool for one person and a laptop: no install, no setup, and your data never leaves
              your device. Pre-order now and you&apos;ll get an email when it launches.
            </p>
          </div>

          <div className="lg:col-span-5 lg:pt-16" data-hero>
            <div className="rounded-2xl border border-ink-line bg-ink-raised p-6" id="pre-order">
              <h2 className="text-lg font-semibold text-paper">Pre-order Tandai</h2>
              <p className="mb-5 mt-1 text-sm text-paper-dim">Free. Leave your email and hear when it&apos;s ready.</p>
              <PreorderForm productName="Tandai" slug={TANDAI_SLUG} />
            </div>
            <dl className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-ink-line bg-ink-line">
              {facts.map((fact) => (
                <div className="bg-ink px-5 py-4" key={fact.label}>
                  <dt className="font-mono text-meta uppercase text-paper-faint">{fact.label}</dt>
                  <dd className="mt-1.5 text-sm text-paper">{fact.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        <Screenshot className="mt-16" priority screen={heroScreen} sizes="(min-width: 1240px) 1160px, 100vw" />
      </div>
    </section>
  );
}

export function TandaiFeatures() {
  return (
    <section aria-labelledby="features-title" className={section} id="features">
      <div className={shell}>
        <SectionHeader id="features-title" index="01" label="Features" title="One tool for three kinds of data." />
        <div className="space-y-20 lg:space-y-28">
          {dataTypes.map((type, index) => (
            <article className="grid items-start gap-10 lg:grid-cols-12 lg:gap-12" data-reveal key={type.id}>
              <div className={`lg:col-span-5 ${index % 2 === 1 ? "lg:order-2" : ""}`}>
                <p className="font-mono text-meta uppercase text-signal">{type.label}</p>
                <h3 className="mt-3 text-2xl font-semibold tracking-tight text-paper">{type.title}</h3>
                <p className="mb-6 mt-3 text-paper-dim">{type.summary}</p>
                <CheckList items={type.features} />
                <p className="mt-6 text-sm text-paper-faint">
                  <span className="font-mono uppercase">Exports</span> · {type.exports}
                </p>
              </div>
              <Screenshot className={`lg:col-span-7 ${index % 2 === 1 ? "lg:order-1" : ""}`} screen={type.screen} />
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function TandaiSteps() {
  return (
    <section aria-labelledby="how-title" className={section} id="how-it-works">
      <div className={shell}>
        <SectionHeader id="how-title" index="02" label="How to use it" title="From a raw file to a labelled dataset in four steps." />
        <ol className="grid gap-12 md:grid-cols-2 lg:gap-x-10 lg:gap-y-16">
          {steps.map((step, index) => (
            <li className="flex flex-col" data-reveal key={step.title}>
              <p className="font-mono text-meta uppercase text-paper-faint">
                <span className="text-signal">Step {index + 1}</span>
              </p>
              <h3 className="mt-3 text-xl font-semibold tracking-tight text-paper">{step.title}</h3>
              <p className="mt-2 max-w-[52ch] text-paper-dim">{step.body}</p>
              {step.screen ? <Screenshot className="mt-6" screen={step.screen} sizes="(min-width: 768px) 580px, 100vw" /> : null}
              {step.keys ? (
                <dl className="mt-6 divide-y divide-ink-line rounded-2xl border border-ink-line bg-ink-raised">
                  {step.keys.map((item) => (
                    <div className="flex items-center justify-between gap-4 px-5 py-4" key={item.key}>
                      <dt>
                        <Kbd>{item.key}</Kbd>
                      </dt>
                      <dd className="text-sm text-paper-dim">{item.action}</dd>
                    </div>
                  ))}
                </dl>
              ) : null}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function TandaiPrivacyAndAi() {
  return (
    <section aria-labelledby="privacy-title" className={section} id="privacy">
      <div className={shell}>
        <SectionHeader id="privacy-title" index="03" label="Privacy" title="Your data stays on your device." />
        <div className="grid items-start gap-10 lg:grid-cols-12 lg:gap-12" data-reveal>
          <div className="lg:col-span-5">
            <CheckList items={privacyPoints} />
          </div>
          <Screenshot className="lg:col-span-7" screen={privacyScreen} />
        </div>

        <div className="mt-20 rounded-2xl border border-ink-line bg-ink-raised p-6 sm:p-8 lg:mt-28" data-reveal>
          <p className="inline-flex items-center gap-2 font-mono text-meta uppercase text-paper-dim">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-signal" />
            Coming soon
          </p>
          <h3 className="mt-4 text-2xl font-semibold tracking-tight text-paper">AI assist, where you stay in charge</h3>
          <p className="mb-6 mt-2 max-w-[60ch] text-paper-dim">
            Manual mode is complete today. AI assist is built and tested, but not switched on yet.
          </p>
          <div className="max-w-[72ch]">
            <CheckList items={aiPoints} />
          </div>
        </div>
      </div>
    </section>
  );
}

export function TandaiShortcuts() {
  return (
    <section aria-labelledby="keys-title" className={section} id="shortcuts">
      <div className={shell}>
        <SectionHeader id="keys-title" index="04" label="Shortcuts" title="Hands stay on the keyboard." />
        <dl className="grid gap-px overflow-hidden rounded-2xl border border-ink-line bg-ink-line sm:grid-cols-2" data-reveal>
          {shortcuts.map((item) => (
            <div className="flex items-center justify-between gap-4 bg-ink px-5 py-4" key={item.key}>
              <dt>
                <Kbd>{item.key}</Kbd>
              </dt>
              <dd className="text-right text-sm text-paper-dim">{item.action}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

export function TandaiQuestions() {
  return (
    <section aria-labelledby="faq-title" className={section} id="faq">
      <div className={shell}>
        <SectionHeader id="faq-title" index="05" label="Questions" title="Before you pre-order." />
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-8">
          <div className="divide-y divide-ink-line border-y border-ink-line lg:col-span-7" data-reveal>
            {questions.map((item) => (
              <details className="group py-5" key={item.question}>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-paper [&::-webkit-details-marker]:hidden">
                  {item.question}
                  <span aria-hidden="true" className="font-mono text-paper-faint transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="mt-3 max-w-[60ch] text-paper-dim">{item.answer}</p>
              </details>
            ))}
          </div>

          <div className="lg:col-span-5" data-reveal>
            <div className="rounded-2xl border border-ink-line bg-ink-raised p-6">
              <h2 className="text-lg font-semibold text-paper">Want Tandai when it&apos;s ready?</h2>
              <p className="mb-5 mt-1 text-sm text-paper-dim">One email when it launches. No spam, no payment.</p>
              <PreorderForm productName="Tandai" slug={TANDAI_SLUG} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
