import Image from "next/image";
import type { Screen } from "@/lib/tandai";

interface ScreenshotProps {
  screen: Screen;
  /** The hero shot loads first; the rest load as they scroll in. */
  priority?: boolean;
  sizes?: string;
  className?: string;
}

/** An app screen in a quiet frame, with its caption underneath. */
export function Screenshot({ screen, priority = false, sizes = "(min-width: 1024px) 720px, 100vw", className = "" }: ScreenshotProps) {
  return (
    <figure className={className}>
      <div className="overflow-hidden rounded-2xl border border-ink-line-strong bg-ink-raised p-1.5">
        <Image
          alt={screen.alt}
          className="h-auto w-full rounded-xl"
          placeholder="blur"
          priority={priority}
          sizes={sizes}
          src={screen.image}
        />
      </div>
      <figcaption className="mt-3 text-sm text-paper-faint">{screen.caption}</figcaption>
    </figure>
  );
}
