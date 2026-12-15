-- Every colour of each design or piece (details included), so the colour samples on a product page change with what is picked.
-- Names are filament stock names (see src/lib/filament.ts); shoppers see the friendly names.
-- Safe to re-run. Run after instagram-december.sql (the couple keyring collection must exist).

update products p set customizations = (
  select jsonb_agg(case when f->>'type' = 'choice' then f || jsonb_build_object('optionColors', '{"Brick heart": ["Nuclear Red"], "Brick couple": ["Pure White", "Nuclear Red"], "Pixel heart": ["Nuclear Red", "Pure White"], "Bunny couple": ["Beige Brown", "Atomic Pink", "Pure White", "Pitch Black"], "Stitch & Angel": ["Atomic Pink", "Light Blue", "Pitch Black"], "Heart & key": ["Nuclear Red", "Pure White"]}'::jsonb) else f end order by ord)
  from jsonb_array_elements(p.customizations) with ordinality as t(f, ord)
), updated_at = now() where slug = 'couple-keyring-collection';

update products p set customizations = (
  select jsonb_agg(case when f->>'type' = 'choice' then f || jsonb_build_object('optionColors', '{"Organic cut-out": ["Pitch Black"], "Wavy orange": ["Outrageous Orange"], "Hello Kitty": ["Pure White"], "Ghost face": ["Pitch Black", "Pure White"], "Three wise monkeys": ["Midnight Gray"], "Pink floral": ["Atomic Pink"]}'::jsonb) else f end order by ord)
  from jsonb_array_elements(p.customizations) with ordinality as t(f, ord)
), updated_at = now() where slug = 'lighter-collection';

update products p set customizations = (
  select jsonb_agg(case when f->>'type' = 'choice' then f || jsonb_build_object('optionColors', '{"Lilac": ["Matte Lilac Purple"], "Pink": ["Matte Sakura Pink"], "Blue": ["Matte Ice Blue"], "Mint": ["Matte Mint Green"], "Cream": ["Ivory White"]}'::jsonb) else f end order by ord)
  from jsonb_array_elements(p.customizations) with ordinality as t(f, ord)
), updated_at = now() where slug = 'hello-kitty-pastel-keychains';

update products p set customizations = (
  select jsonb_agg(case when f->>'type' = 'choice' then f || jsonb_build_object('optionColors', '{"Green": ["Pitch Black", "Fluorescent Green"], "Pink": ["Magenta", "Pure White"]}'::jsonb) else f end order by ord)
  from jsonb_array_elements(p.customizations) with ordinality as t(f, ord)
), updated_at = now() where slug = 'monster-keychains';

update products p set customizations = (
  select jsonb_agg(case when f->>'type' = 'choice' then f || jsonb_build_object('optionColors', '{"Full colour": ["Grass Green", "Lemon Yellow", "Pure White", "Pitch Black"], "White": ["Light Gray"]}'::jsonb) else f end order by ord)
  from jsonb_array_elements(p.customizations) with ordinality as t(f, ord)
), updated_at = now() where slug = 'naughty-crocodile';

update products p set customizations = (
  select jsonb_agg(case when f->>'type' = 'choice' then f || jsonb_build_object('optionColors', '{"Red & black": ["Nuclear Red", "Pitch Black"], "White & black": ["Pure White", "Pitch Black"]}'::jsonb) else f end order by ord)
  from jsonb_array_elements(p.customizations) with ordinality as t(f, ord)
), updated_at = now() where slug = 'layered-skulls';

update products p set customizations = (
  select jsonb_agg(case when f->>'type' = 'choice' then f || jsonb_build_object('optionColors', '{"Black": ["Pitch Black"], "Pink": ["Magenta"]}'::jsonb) else f end order by ord)
  from jsonb_array_elements(p.customizations) with ordinality as t(f, ord)
), updated_at = now() where slug = 'spider-keyring';

update products p set customizations = (
  select jsonb_agg(case when f->>'type' = 'choice' then f || jsonb_build_object('optionColors', '{"Gold": ["Silk Molten Gold"], "White": ["Pure White"], "Black": ["Pitch Black"]}'::jsonb) else f end order by ord)
  from jsonb_array_elements(p.customizations) with ordinality as t(f, ord)
), updated_at = now() where slug = 'ganesha-murti';

update products p set variants = (
  select jsonb_agg(case when '{"45532982345863": ["Nuclear Red", "Pitch Black"], "45532982378631": ["Nuclear Red", "Pitch Black", "Pure White"], "45532982411399": ["Pitch Black", "Nuclear Red"], "45532982444167": ["Nuclear Red"], "45532982476935": ["Nuclear Red", "Pitch Black"], "45532982509703": ["Pitch Black", "Pure White", "Nuclear Red"]}'::jsonb ? (v->>'id') then v || jsonb_build_object('colors', ('{"45532982345863": ["Nuclear Red", "Pitch Black"], "45532982378631": ["Nuclear Red", "Pitch Black", "Pure White"], "45532982411399": ["Pitch Black", "Nuclear Red"], "45532982444167": ["Nuclear Red"], "45532982476935": ["Nuclear Red", "Pitch Black"], "45532982509703": ["Pitch Black", "Pure White", "Nuclear Red"]}'::jsonb) -> (v->>'id')) else v end order by ord)
  from jsonb_array_elements(p.variants) with ordinality as t(v, ord)
), updated_at = now() where slug = 'f1-collection';

update products p set variants = (
  select jsonb_agg(case when '{"45233441374343": ["Nuclear Red", "Pure White"], "val-ghosts": ["Pure White", "Nuclear Red", "Pitch Black"], "val-heart": ["Nuclear Red"], "val-this-much": ["Nuclear Red", "Pure White", "Pitch Black"], "val-mini-sign": ["Nuclear Red", "Pure White"]}'::jsonb ? (v->>'id') then v || jsonb_build_object('colors', ('{"45233441374343": ["Nuclear Red", "Pure White"], "val-ghosts": ["Pure White", "Nuclear Red", "Pitch Black"], "val-heart": ["Nuclear Red"], "val-this-much": ["Nuclear Red", "Pure White", "Pitch Black"], "val-mini-sign": ["Nuclear Red", "Pure White"]}'::jsonb) -> (v->>'id')) else v end order by ord)
  from jsonb_array_elements(p.variants) with ordinality as t(v, ord)
), updated_at = now() where slug = 'valentines-collection';
