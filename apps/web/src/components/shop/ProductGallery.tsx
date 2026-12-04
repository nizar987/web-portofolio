"use client";

import { useState } from "react";
import { imageUrl } from "@/lib/shop";
import { ProductImage } from "./ProductImage";

interface ProductGalleryProps {
  imageIds: string[];
  name: string;
}

export function ProductGallery({ imageIds, name }: ProductGalleryProps) {
  const [selected, setSelected] = useState(0);
  const current = imageIds[selected] ?? imageIds[0];

  return (
    <div>
      <ProductImage className="aspect-[4/3] w-full rounded-2xl border border-ink-line" imageId={current} name={name} priority />
      {imageIds.length > 1 ? (
        <ul aria-label="Photos" className="mt-3 grid grid-cols-5 gap-2 sm:grid-cols-6">
          {imageIds.map((id, index) => (
            <li key={id}>
              <button
                aria-label={`Show photo ${index + 1} of ${imageIds.length}`}
                aria-pressed={index === selected}
                className={`block w-full overflow-hidden rounded-lg border transition-colors ${
                  index === selected ? "border-signal" : "border-ink-line hover:border-paper-faint"
                }`}
                onClick={() => setSelected(index)}
                type="button"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img alt="" className="aspect-square w-full object-cover" loading="lazy" src={imageUrl(id)} />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
