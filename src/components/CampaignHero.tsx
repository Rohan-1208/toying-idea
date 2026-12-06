import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useDeviceProfile } from "../hooks/useDeviceProfile";

const CAMPAIGNS = [
  {
    src: "/campaigns/pyot-combo.jpg",
    mobileSrc: "/campaigns/pyot-combo-mobile.jpg",
    href: "/pyot",
    alt: "PYOT combo. Same figurines, a million versions. Explore the combo.",
    desktopClass: "sm:object-[center_40%]",
  },
  {
    src: "/campaigns/f1-2026.jpg",
    mobileSrc: "/campaigns/f1-2026-mobile.jpg",
    href: "/collections/f1-motorsport",
    alt: "The 2026 drop. From track to table. Explore the F1 collection.",
    desktopClass: "sm:object-[center_45%]",
  },
  {
    src: "/campaigns/valentines.jpg",
    mobileSrc: "/campaigns/valentines-mobile.jpg",
    href: "/collections/festive-seasonal",
    alt: "Valentine's collection. Gifts that actually mean it. Explore the collection.",
    desktopClass: "sm:object-center",
  },
];

/** Portrait creatives below sm; landscape from sm up. */
const MOBILE_MEDIA = "(max-width: 639px)";

export function CampaignHero() {
  const [index, setIndex] = useState(0);
  const { mobile, reducedMotion } = useDeviceProfile();

  useEffect(() => {
    if (reducedMotion) return;
    const id = window.setInterval(
      () => {
        setIndex((i) => (i + 1) % CAMPAIGNS.length);
      },
      mobile ? 4000 : 2800
    );
    return () => window.clearInterval(id);
  }, [mobile, reducedMotion]);

  const go = (dir: number) => setIndex((i) => (i + dir + CAMPAIGNS.length) % CAMPAIGNS.length);

  return (
    <section className="bg-transparent pb-2 pt-3 md:pt-5" aria-roledescription="carousel" aria-label="Current collections">
      <h1 className="sr-only">Toying Idea. Current collections.</h1>
      {/* ~96% of prior mobile width so baked-in labels aren’t edge-clipped */}
      <div className="mx-auto w-[min(100%,90%)] max-w-7xl sm:w-[94%] md:w-[90%]">
        <div className="relative overflow-hidden rounded-2xl border border-line bg-elevated md:rounded-3xl">
          {CAMPAIGNS.map((slide, i) => (
            <Link
              key={slide.src}
              to={slide.href}
              className={i === index ? "block" : "hidden"}
              aria-hidden={i !== index}
              tabIndex={i === index ? 0 : -1}
            >
              {/* Mobile creatives are 2:3 (682×1024); 9:16 was cropping side labels */}
              <div className="aspect-[2/3] w-full sm:aspect-[16/10] md:aspect-[2/1]">
                <picture>
                  <source media={MOBILE_MEDIA} srcSet={slide.mobileSrc} />
                  <img
                    src={slide.src}
                    alt={slide.alt}
                    width={1600}
                    height={800}
                    decoding="async"
                    fetchPriority={i === 0 ? "high" : "auto"}
                    loading={i === 0 ? "eager" : "lazy"}
                    sizes="(max-width: 639px) 90vw, (max-width: 1024px) 90vw, 1152px"
                    className={`h-full w-full object-cover object-top ${slide.desktopClass}`}
                  />
                </picture>
              </div>
            </Link>
          ))}
        </div>

        <div className="mt-3 flex items-center justify-between gap-3 px-0.5">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => go(-1)}
              className="grid h-10 w-10 place-items-center rounded-full border border-line bg-ink/5 text-lg text-ink hover:border-clay/50"
              aria-label="Previous collection"
            >
              ←
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              className="grid h-10 w-10 place-items-center rounded-full bg-clay text-lg text-white hover:bg-clay-deep"
              aria-label="Next collection"
            >
              →
            </button>
          </div>
          <div className="flex gap-2" role="tablist" aria-label="Choose a collection">
            {CAMPAIGNS.map((slide, i) => (
              <button
                key={slide.src}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={`Show slide ${i + 1}`}
                onClick={() => setIndex(i)}
                className={`h-2.5 rounded-full transition-all ${i === index ? "w-8 bg-clay" : "w-2.5 bg-ink/25"}`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
