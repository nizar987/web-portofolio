import { imageUrl, statusLabels, type ProductStatus } from "@/lib/shop";

interface ProductImageProps {
  imageId: string | undefined;
  name: string;
  className?: string;
  /** Above-the-fold images load eagerly. */
  priority?: boolean;
}

/** A product photo, or a quiet monogram tile when the app has no photos yet. */
export function ProductImage({ imageId, name, className = "", priority = false }: ProductImageProps) {
  if (!imageId) {
    return (
      <div aria-hidden="true" className={`grid place-items-center bg-ink-sunken font-mono text-3xl uppercase text-paper-faint ${className}`}>
        {name.slice(0, 2)}
      </div>
    );
  }
  return (
    // Plain <img>: photos come from the API, and next/image would need its host configured per deployment.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      alt={name}
      className={`bg-ink-sunken object-cover ${className}`}
      decoding="async"
      loading={priority ? "eager" : "lazy"}
      src={imageUrl(imageId)}
    />
  );
}

const dotClass: Record<ProductStatus, string> = {
  available: "bg-ok",
  in_development: "bg-signal"
};

export function ShopStatusBadge({ status }: { status: ProductStatus }) {
  return (
    <span className="inline-flex items-center gap-2 font-mono text-meta uppercase text-paper-dim">
      <span aria-hidden="true" className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotClass[status]}`} />
      {statusLabels[status]}
    </span>
  );
}
