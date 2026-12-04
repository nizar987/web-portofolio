"use client";

import { ImagePlus, Loader2, Star, Trash2 } from "lucide-react";
import { ChangeEvent, useState } from "react";
import { deleteImage, makeCover, MAX_IMAGE_BYTES, MAX_IMAGES, uploadImage, type AdminProduct } from "@/lib/cms-shop";
import { imageUrl } from "@/lib/shop";
import { runAction } from "./ui";

const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];

interface ProductPhotosProps {
  token: string;
  product: AdminProduct;
  onChanged: () => Promise<void>;
  onSessionExpired: () => void;
}

export function ProductPhotos({ token, product, onChanged, onSessionExpired }: ProductPhotosProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const remaining = MAX_IMAGES - product.imageIds.length;

  async function handleFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (files.length === 0) return;

    const problems: string[] = [];
    const accepted = files.filter((file) => {
      if (!ACCEPTED_TYPES.includes(file.type)) problems.push(`${file.name}: only JPEG, PNG or WebP.`);
      else if (file.size > MAX_IMAGE_BYTES) problems.push(`${file.name}: larger than 5 MB.`);
      else return true;
      return false;
    });
    if (accepted.length > remaining) problems.push(`Only ${remaining} more photo${remaining === 1 ? "" : "s"} fit (max ${MAX_IMAGES}).`);

    setBusy(true);
    setError("");
    for (const file of accepted.slice(0, Math.max(remaining, 0))) {
      await runAction(() => uploadImage(token, product.slug, file), onSessionExpired, (text) => problems.push(`${file.name}: ${text}`));
    }
    await onChanged();
    setBusy(false);
    setError(problems.join(" "));
  }

  async function act(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    await runAction(action, onSessionExpired, setError);
    await onChanged();
    setBusy(false);
  }

  return (
    <section aria-labelledby="photos-title" className="mt-12 border-t border-ink-line pt-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-mono text-meta uppercase text-paper-dim" id="photos-title">
          Photos <span className="text-paper-faint">{product.imageIds.length}/{MAX_IMAGES}</span>
        </h2>
        <label
          className={`inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-ink-line-strong px-4 text-sm text-paper transition-colors focus-within:border-signal hover:border-paper-faint ${
            remaining <= 0 || busy ? "pointer-events-none opacity-50" : ""
          }`}
        >
          {busy ? <Loader2 aria-hidden="true" className="animate-spin" size={15} /> : <ImagePlus aria-hidden="true" size={15} />}
          Add photos
          <input accept={ACCEPTED_TYPES.join(",")} className="sr-only" disabled={remaining <= 0 || busy} multiple onChange={(event) => void handleFiles(event)} type="file" />
        </label>
      </div>
      <p className="mt-2 text-sm text-paper-faint">JPEG, PNG or WebP up to 5 MB. The first photo is the cover in the shop list.</p>

      {error ? (
        <p className="mt-4 text-sm text-danger" role="alert">
          {error}
        </p>
      ) : null}

      {product.imageIds.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-dashed border-ink-line-strong px-6 py-10 text-center text-sm text-paper-dim">No photos yet.</p>
      ) : (
        <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
          {product.imageIds.map((id, index) => (
            <li className="overflow-hidden rounded-xl border border-ink-line bg-ink-raised" key={id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img alt={`${product.name} photo ${index + 1}`} className="aspect-[4/3] w-full object-cover" loading="lazy" src={imageUrl(id)} />
              <div className="flex items-center justify-between gap-2 px-3 py-2">
                {index === 0 ? (
                  <span className="font-mono text-meta uppercase text-signal">Cover</span>
                ) : (
                  <button
                    className="inline-flex items-center gap-1.5 text-sm text-paper-dim hover:text-paper disabled:opacity-50"
                    disabled={busy}
                    onClick={() => void act(() => makeCover(token, id))}
                    type="button"
                  >
                    <Star aria-hidden="true" size={13} />
                    Make cover
                  </button>
                )}
                <button
                  aria-label={`Delete photo ${index + 1}`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-paper-dim hover:bg-danger/10 hover:text-danger disabled:opacity-50"
                  disabled={busy}
                  onClick={() => {
                    if (window.confirm("Delete this photo?")) void act(() => deleteImage(token, id));
                  }}
                  type="button"
                >
                  <Trash2 aria-hidden="true" size={14} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
