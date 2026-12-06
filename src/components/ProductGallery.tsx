import { useState } from "react";
import { buildImageSrcSet, normalizeImageList, normalizeImageUrl } from "../lib/image-url";

export function ProductGallery({
  images,
  alt,
  rounded = "rounded-3xl",
}: {
  images: string[];
  alt: string;
  rounded?: string;
}) {
  const gallery = normalizeImageList(images, 1200);
  const thumbs = normalizeImageList(images, 240);
  const [active, setActive] = useState(0);

  if (!gallery.length) return null;

  const mainRaw = images[active] || images[0];
  const main = gallery[active] || gallery[0];
  const mainSrcSet = buildImageSrcSet(mainRaw, 1200);

  return (
    <>
      <div className={`aspect-square w-full overflow-hidden bg-[#F3EEE6] ${rounded}`}>
        <img
          key={main}
          src={main}
          srcSet={mainSrcSet || undefined}
          alt={alt}
          width={900}
          height={900}
          decoding="async"
          fetchPriority="high"
          sizes="(max-width: 768px) 100vw, 50vw"
          className="h-full w-full object-cover"
        />
      </div>

      {gallery.length > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1 sm:grid sm:grid-cols-4 sm:gap-3 sm:overflow-visible sm:pb-0">
          {thumbs.slice(0, 8).map((img, i) => (
            <button
              key={img + i}
              type="button"
              onClick={() => setActive(i)}
              className={`aspect-square w-[4.5rem] shrink-0 overflow-hidden rounded-xl bg-cream-200 ring-2 transition-all sm:w-auto ${
                active === i ? "ring-gold" : "ring-transparent hover:ring-ink/20"
              }`}
              aria-label={`Show image ${i + 1}`}
              aria-pressed={active === i}
            >
              <img
                src={img || normalizeImageUrl(images[i], 240)}
                alt=""
                width={120}
                height={120}
                className="h-full w-full object-cover"
                loading="lazy"
                decoding="async"
                fetchPriority="low"
              />
            </button>
          ))}
        </div>
      )}
    </>
  );
}
