-- Lighter Sleeve: add the vine-wrapped skull as a 7th design. Its photo is added as the 7th image, in the same
-- position as the new design, so picking the design shows its photo (and the photo picks the design).
-- Safe to re-run: nothing is added twice. Deploy the site first (public/products/lighter-collection/7.jpg).

update products
set images = images || array['/products/lighter-collection/7.jpg']::text[],
    updated_at = now()
where slug = 'lighter-collection' and not ('/products/lighter-collection/7.jpg' = any(images));

update products p
set customizations = (
  select jsonb_agg(
    case when f->>'label' = 'Design' and not (f->'options' ? 'Vine skull')
      then jsonb_set(
             jsonb_set(f, '{options}', (f->'options') || '["Vine skull"]'::jsonb),
             '{optionColors}', coalesce(f->'optionColors', '{}'::jsonb) || '{"Vine skull": ["Dark Gray"]}'::jsonb)
      else f end
    order by ord)
  from jsonb_array_elements(p.customizations) with ordinality as t(f, ord)
),
    colors = case when 'Dark Gray' = any(colors) then colors else colors || array['Dark Gray']::text[] end,
    description = replace(description,
      'in six designs: an organic cut-out shell, a wavy orange pattern, Hello Kitty, a ghost face, the three wise monkeys and a pink floral relief.',
      'in seven designs: an organic cut-out shell, a wavy orange pattern, Hello Kitty, a ghost face, the three wise monkeys, a pink floral relief and a vine-wrapped skull.'),
    updated_at = now()
where slug = 'lighter-collection';

-- Check: both counts should be 7.
select array_length(images, 1) as photos,
       jsonb_array_length(customizations->0->'options') as designs
from products where slug = 'lighter-collection';
