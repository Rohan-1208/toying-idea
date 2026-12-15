import { useEffect, useState } from "react";
import { buildImageSrcSet, normalizeImageList, normalizeImageUrl } from "../lib/image-url";

export function ProductGallery({
  images,
  alt,
  rounded = "rounded-3xl",
  focus,
  onSelect,
}: {
  images: string[];
  alt: string;
  rounded?: string;
  /** Jump to this image when it changes (e.g. the photo of the piece just picked). */
  focus?: string;
  /** Called when the shopper moves to another photo (thumbnail or arrows), with its index. */
  onSelect?: (index: number) => void;
}) {
  const gallery = normalizeImageList(images, 1200);
  const thumbs = normalizeImageList(images, 240);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const i = focus ? images.indexOf(focus) : -1;
    if (i >= 0) setActive(i);
  }, [focus, images]);

  if (!gallery.length) return null;

  const mainRaw = images[active] || images[0];
  const main = gallery[active] || gallery[0];
  const mainSrcSet = buildImageSrcSet(mainRaw, 1200);

  const show = (i: number) => {
    setActive(i);
    onSelect?.(i);
  };
  const step = (dir: number) => show((active + dir + gallery.length) % gallery.length);

  return (
    // Desktop: thumbnails run down the side and the photo is capped to the screen height, so it all fits in view.
    <div className="flex flex-col gap-3 md:flex-row-reverse md:items-start">
      <div className={`relative aspect-square w-full overflow-hidden bg-elevated md:w-[min(calc(100svh-11rem),calc(min(100vw,80rem)/2-10rem))] ${rounded}`}>
        {/* Tall or wide photos are shown whole; a blurred copy fills the space around them. */}
        <img src={main} alt="" aria-hidden className="absolute inset-0 h-full w-full scale-110 object-cover opacity-60 blur-2xl" />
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
          className="relative h-full w-full animate-fade-in object-contain"
        />
        {gallery.length > 1 ? (
          <div className="absolute bottom-3 right-3 flex gap-1.5">
            {[-1, 1].map((dir) => (
              <button
                key={dir}
                type="button"
                onClick={() => step(dir)}
                className="grid h-10 w-10 place-items-center rounded-full bg-[#fff8ef]/90 text-[#1f1a17] shadow-sm backdrop-blur hover:bg-[#fff8ef]"
                aria-label={dir < 0 ? "Previous photo" : "Next photo"}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden className={dir < 0 ? "rotate-180" : ""}>
                  <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            ))}
            <span className="grid h-10 place-items-center rounded-full bg-[#1f1a17]/80 px-3 text-xs font-semibold tabular-nums text-[#fff8ef]">
              {active + 1}/{gallery.length}
            </span>
          </div>
        ) : null}
      </div>

      {gallery.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1 md:max-h-[calc(100svh-11rem)] md:w-[4.5rem] md:shrink-0 md:flex-col md:overflow-y-auto md:overflow-x-hidden md:pb-0">
          {thumbs.map((img, i) => (
            <button
              key={img + i}
              type="button"
              onClick={() => show(i)}
              className={`aspect-square w-16 shrink-0 overflow-hidden rounded-[12px] bg-elevated ring-2 ring-inset transition-all md:w-full ${
                active === i ? "ring-clay" : "ring-transparent opacity-80 hover:opacity-100"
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
    </div>
  );
}
