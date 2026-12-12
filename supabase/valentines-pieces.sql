-- Let customers pick pieces from the Valentine's collection, like the F1 collection.
-- The whole set keeps its old id, so carts that already hold it still work.
update products
set variants = '[
  {"id":"45233441374343","label":"Whole Collection","price":{"amount":700,"currency":"INR"},"inStock":true,"material":"PLA"},
  {"id":"val-ghosts","label":"Mini ghosts (set of 2)","price":{"amount":250,"currency":"INR"},"inStock":true,"material":"PLA"},
  {"id":"val-heart","label":"Articulated heart","price":{"amount":200,"currency":"INR"},"inStock":true,"material":"PLA"},
  {"id":"val-this-much","label":"\"I love you this much\" sign","price":{"amount":250,"currency":"INR"},"inStock":true,"material":"PLA"},
  {"id":"val-mini-sign","label":"\"I love you\" mini sign","price":{"amount":150,"currency":"INR"},"inStock":true,"material":"PLA"}
]'::jsonb,
    price = 700,
    pricing_mode = 'variant'
where slug = 'valentines-collection';
