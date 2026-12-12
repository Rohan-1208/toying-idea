-- Give each piece of the F1 and Valentine's collections its own photo.
-- Picking a piece on the product page jumps the gallery to that photo.
-- Prices and ids are left as they are. images is a text[] (counted from 1).
update products p
set variants = (
  select jsonb_agg(
    case v->>'id'
      when '45532982345863' then v || '{"image":"/products/f1-collection/1.jpg"}'
      when '45532982411399' then v || '{"image":"/products/f1-collection/2.jpg"}'
      when '45532982378631' then v || '{"image":"/products/f1-collection/3.jpg"}'
      when '45532982444167' then v || '{"image":"/products/f1-collection/4.jpg"}'
      when '45532982476935' then v || '{"image":"/products/f1-collection/5.jpg"}'
      when '45532982509703' then v || '{"image":"/products/f1-collection/6.jpg"}'
      else v
    end order by ord)
  from jsonb_array_elements(p.variants) with ordinality as t(v, ord)
)
where slug = 'f1-collection';

update products p
set variants = (
  select jsonb_agg(
    case v->>'id'
      when 'val-ghosts'     then v || jsonb_build_object('image', p.images[7])
      when 'val-heart'      then v || jsonb_build_object('image', p.images[3])
      when 'val-this-much'  then v || jsonb_build_object('image', p.images[6])
      when 'val-mini-sign'  then v || jsonb_build_object('image', p.images[1])
      else v
    end order by ord)
  from jsonb_array_elements(p.variants) with ordinality as t(v, ord)
)
where slug = 'valentines-collection';
