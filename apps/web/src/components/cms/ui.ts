// Shared CMS form styles, matching the site's ContactForm and LoginForm.
import { ApiError, SessionExpiredError } from "@/lib/cms";

export const fieldClass =
  "w-full rounded-xl border border-ink-line-strong bg-ink px-4 py-2.5 text-sm text-paper outline-none transition-colors duration-200 placeholder:text-paper-faint hover:border-paper-faint focus:border-signal focus-visible:outline-none disabled:opacity-60";
export const labelClass = "mb-2 block font-mono text-meta uppercase text-paper-dim";
export const primaryButtonClass =
  "inline-flex h-10 items-center justify-center gap-2 rounded-full bg-signal px-5 text-sm font-medium text-signal-ink transition-colors hover:bg-signal-soft disabled:cursor-wait disabled:opacity-70";
export const secondaryButtonClass =
  "inline-flex h-10 items-center justify-center gap-2 rounded-full border border-ink-line-strong px-4 text-sm text-paper transition-colors hover:border-paper-faint hover:bg-ink-raised disabled:opacity-50";
export const dangerButtonClass =
  "inline-flex h-10 items-center justify-center gap-2 rounded-full border border-danger/40 px-4 text-sm text-danger transition-colors hover:border-danger hover:bg-danger/10 disabled:opacity-50";

/**
 * Runs a CMS action: a dead session signs out, any other failure becomes a message.
 * Returns the result, or undefined when it failed.
 */
export async function runAction<T>(
  action: () => Promise<T>,
  onSessionExpired: () => void,
  onError: (message: string) => void
): Promise<T | undefined> {
  try {
    return await action();
  } catch (error) {
    if (error instanceof SessionExpiredError) onSessionExpired();
    else onError(error instanceof ApiError ? error.message : "Something went wrong. Please try again.");
    return undefined;
  }
}
