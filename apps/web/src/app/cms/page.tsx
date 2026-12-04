import type { Metadata } from "next";
import { CmsApp } from "@/components/cms/CmsApp";

// Not linked from the site navigation and kept out of search engines.
export const metadata: Metadata = {
  title: "CMS — Shop",
  robots: { index: false, follow: false }
};

export default function CmsPage() {
  return <CmsApp />;
}
