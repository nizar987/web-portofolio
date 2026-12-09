import type { Metadata } from "next";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { PageMotion } from "@/components/motion/PageMotion";
import {
  TandaiFeatures,
  TandaiHero,
  TandaiPrivacyAndAi,
  TandaiQuestions,
  TandaiShortcuts,
  TandaiSteps
} from "@/components/preorder/TandaiSections";

export const metadata: Metadata = {
  title: "Pre-order Tandai — Muhammad Nizar Aulia",
  description:
    "Tandai labels text, images and audio right in your browser, and your data never leaves your device. Pre-order free and get an email when it launches."
};

export default function PreorderPage() {
  return (
    <>
      <Header />
      <main id="main">
        <TandaiHero />
        <TandaiFeatures />
        <TandaiSteps />
        <TandaiPrivacyAndAi />
        <TandaiShortcuts />
        <TandaiQuestions />
      </main>
      <Footer />
      <PageMotion />
    </>
  );
}
