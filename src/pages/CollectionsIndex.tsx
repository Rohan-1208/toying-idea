import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { Product } from "../lib/types";
import { loadCatalog } from "../lib/catalog";
import { ProductImage } from "../components/ProductImage";
import { PageHeader } from "../components/Layout";
import { CATALOG_CATEGORIES, productMatchesCategory, startingPrice } from "../lib/categories";
import { formatINR } from "../lib/format";

export default function CollectionsIndex() {
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    let active = true;
    loadCatalog()
      .then((res) => {
        if (active) setProducts(res.items || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="pb-16">
      <PageHeader
        eyebrow="Collections"
        title="Shop by category."
        subtitle="Figurines, motorsport, keyrings, home objects, festive pieces, and gifts — pick a lane."
      />
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-3 px-4 sm:grid-cols-2 sm:gap-4 sm:px-5 md:grid-cols-3 md:px-8">
        {CATALOG_CATEGORIES.map((cat, index) => {
          const withPhoto = products.filter((p) => p.thumbnail || p.images?.[0]);
          const product =
            withPhoto.find((p) => productMatchesCategory(p, cat)) || withPhoto[index % Math.max(withPhoto.length, 1)];
          const from = startingPrice(products, cat);
          return (
            <Link key={cat.id} to={cat.href} className="group overflow-hidden rounded-2xl border border-line bg-elevated sm:rounded-3xl hover:border-clay/30">
              <div className={`aspect-[5/4] overflow-hidden sm:aspect-[16/10] ${cat.well}`}>
                {cat.cover ? (
                  <img
                    src={cat.cover}
                    alt=""
                    width={800}
                    height={500}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                ) : product ? (
                  <ProductImage
                    product={product}
                    width={800}
                    rounded="rounded-none"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                ) : null}
              </div>
              <div className="px-4 py-4 sm:px-5">
                <h2 className="font-display text-lg font-medium tracking-tightish text-ink sm:text-xl">{cat.label}</h2>
                <p className="mt-1 text-sm text-muted">{cat.short}</p>
                {from != null && <p className="mt-2 text-sm font-semibold text-clay-deep">From {formatINR(from)}</p>}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
