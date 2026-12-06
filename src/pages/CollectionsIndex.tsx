import { useEffect, useState } from "react";
import type { Product } from "../lib/types";
import { loadCatalog } from "../lib/catalog";
import { PageHeader } from "../components/Layout";
import { CategoryTile } from "../components/CategoryTile";
import { CATALOG_CATEGORIES, categoryCount, startingPrice } from "../lib/categories";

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
        title="Shop by category."
        subtitle="Figurines, motorsport, keyrings, home objects, festive pieces, and gifts. Pick a lane."
      />
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-4 px-4 sm:grid-cols-2 sm:px-5 md:grid-cols-3 md:gap-5 md:px-8">
        {CATALOG_CATEGORIES.map((cat) => (
          <CategoryTile
            key={cat.id}
            cat={cat}
            from={cat.page ? null : startingPrice(products, cat)}
            count={cat.page ? undefined : categoryCount(products, cat)}
            size="lg"
          />
        ))}
      </div>
    </div>
  );
}
