-- From Instagram (@toying_idea), December 2026: the Turtle Desk Buddy, and the Couple Keyring Collection with six designs, one photo each,
-- in the same order as the Design options, so picking a design shows its photo (and swiping the photos picks it).
-- Run once in the Supabase SQL editor. Safe to re-run: the slug is updated in place.
-- Images are served from the site itself (public/products/couple-keyring-collection/), so deploy the site too.

insert into products (slug, name, price, category, categories, images, thumbnail, short_description, description, specs, customizations, variants, colors, active, collection_name, material, pricing_mode, currency, in_stock)
select v.slug, v.name, v.price, v.category, v.categories, v.images, v.thumbnail, v.short_description, v.description, v.specs, v.customizations, v.variants, v.colors, v.active, v.category, 'PLA', 'variant', 'INR', true
from (values
  ('couple-keyring-collection', 'Couple Keyring Collection', 200, 'keychains-charms', array['keychains-charms', 'festive-seasonal']::text[], array['/products/couple-keyring-collection/1.jpg', '/products/couple-keyring-collection/2.jpg', '/products/couple-keyring-collection/3.jpg', '/products/couple-keyring-collection/4.jpg', '/products/couple-keyring-collection/5.jpg', '/products/couple-keyring-collection/6.jpg']::text[], '/products/couple-keyring-collection/thumb.jpg', 'Two keyrings that belong together: one for you, one for them.', 'Six designs made in pairs, so each of you carries half. Pick a split brick heart, the brick couple, a pixel heart, the bunny pair, Stitch and Angel, or a heart with its key.

Each pair comes on two steel rings, ready to hand over. Price is for one pair.', '[{"label": "Includes", "value": "2 keyrings (one pair)"}]'::jsonb, '[{"label": "Design", "type": "choice", "required": true, "options": ["Brick heart", "Brick couple", "Pixel heart", "Bunny couple", "Stitch & Angel", "Heart & key"]}]'::jsonb, '[{"id": "couple-keyring-collection-pla", "label": "PLA / Standard", "material": "PLA", "inStock": true, "price": {"amount": 200, "currency": "INR"}}]'::jsonb, array['Nuclear Red', 'Pure White']::text[], true),,
  ('turtle-desk-buddy', 'Turtle Desk Buddy', 249, 'character-figures', array['character-figures', 'home-decor']::text[], array['/products/turtle-desk-buddy/1.jpg']::text[], '/products/turtle-desk-buddy/thumb.jpg', 'A wide-eyed little turtle to keep you company at your desk.', 'A bright green turtle with a cream shell and big curious eyes, sitting up like it''s waiting for you to finish your work.

Small enough for a monitor stand or bookshelf, cheerful enough to fix a bad Monday.', '[{"label": "Includes", "value": "1 figure"}]'::jsonb, '[]'::jsonb, '[{"id": "turtle-desk-buddy-pla", "label": "PLA / Standard", "material": "PLA", "inStock": true, "price": {"amount": 249, "currency": "INR"}}]'::jsonb, array['Grass Green', 'Light Beige']::text[], true)
) as v(slug, name, price, category, categories, images, thumbnail, short_description, description, specs, customizations, variants, colors, active)
on conflict (slug) do update set
  name = excluded.name, price = excluded.price, category = excluded.category, categories = excluded.categories,
  collection_name = excluded.collection_name, images = excluded.images, thumbnail = excluded.thumbnail,
  short_description = excluded.short_description, description = excluded.description, specs = excluded.specs,
  customizations = excluded.customizations, variants = excluded.variants, colors = excluded.colors,
  active = excluded.active, updated_at = now();

-- The brick couple keyring is now one of the six designs above, so hide the old single listing (not deleted).
update products set active = false, updated_at = now() where slug = 'lego-love-couple-keyring';
