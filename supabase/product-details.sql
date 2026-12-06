-- Product details: specs + customization fields columns, rewritten descriptions.
-- Run once in the Supabase SQL editor. Safe to re-run.
-- Undo descriptions: update products p set description = b.description from products_description_backup b where b.id = p.id;

alter table products add column if not exists specs jsonb not null default '[]';
alter table products add column if not exists customizations jsonb not null default '[]';

create table if not exists products_description_backup as
  select id, slug, description, short_description from products;
alter table products_description_backup enable row level security;

-- Drop the "Print-to-order · Toying Idea" footer the Shopify import left on short descriptions.
update products
set short_description = trim(regexp_replace(short_description, '\s*Print-to-order · Toying Idea\s*$', ''))
where short_description like '%Print-to-order · Toying Idea%';

update products p
set description = v.description,
    specs = v.specs::jsonb,
    customizations = v.customizations::jsonb,
    updated_at = now()
from (values
  ('2026-party-glasses', 'Ring in 2026 in something nobody else at the party is wearing. These lightweight novelty glasses spell out the year in bold, chunky digits, built for countdown photos, reels and group selfies.

Printed in PLA so they stay light on the face. Great as a party favour, a table prop or a bulk order for an event.', '[{"label":"Includes","value":"1 pair of party glasses"},{"label":"Use","value":"Wearable novelty prop"}]', '[]'),
  ('abstract-vase', 'A sculptural vase with flowing curves and a layered, ribbed texture that catches light from every angle. It works on its own as a statement piece or with dried flowers and pampas.

The layer lines are part of the look, so no two prints come out exactly alike. Best with dried or faux stems; for fresh flowers, put a glass liner inside.', '[{"label":"Includes","value":"1 vase"},{"label":"Best for","value":"Dried or faux flowers"}]', '[]'),
  ('angry-baby-chicken', 'A tiny chick with a very big attitude. The furrowed brow and puffed-up stance make it the grumpiest thing on your desk, and the cutest.

A small, sturdy print that makes an easy add-on gift, a monitor-top buddy or a mood indicator for Monday mornings.', '[{"label":"Includes","value":"1 figure"},{"label":"Scale","value":"Pocket-size desk figure"}]', '[]'),
  ('anime-stance-figure', 'A dynamic anime-inspired figure caught mid-stance, with sharp edges, layered detail and bold colour. Made for the fan shelf, gaming setup or study desk.

Printed to order and finished by hand, so it arrives display-ready.', '[{"label":"Includes","value":"1 figure"},{"label":"Use","value":"Display collectible"}]', '[]'),
  ('armored-guardian', 'A futuristic armoured guardian with crisp panel lines and a solid, grounded stance. It looks like it stepped out of a sci-fi concept sheet and onto your shelf.

Compact enough for a desk and detailed enough to reward a close look.', '[{"label":"Includes","value":"1 figure"},{"label":"Use","value":"Display collectible"}]', '[]'),
  ('articulated-sitting-snowman', 'A cheerful snowman that actually moves. Its articulated joints let you pose it sitting on a shelf edge, a mantel or the top of your monitor all season long.

A fun festive gift for kids and adults, and an easy way to bring winter cheer to a desk.', '[{"label":"Includes","value":"1 articulated snowman"},{"label":"Movement","value":"Poseable joints"}]', '[]'),
  ('balance-freedom-sculpture', 'A balance sculpture that looks like it shouldn''t stand, but does. Calm, flowing curves meet a precise centre of gravity for a piece that feels like motion frozen mid-air.

A conversation starter for an office, a reception desk or a living-room shelf, and a meaningful gift for someone starting something new.', '[{"label":"Includes","value":"1 sculpture"},{"label":"Use","value":"Statement décor"}]', '[]'),
  ('bike-keychain', 'A clean bicycle-outline keychain for riders, commuters and weekend cyclists. The open silhouette is light on your keys but still reads clearly from across the room.

A simple, thoughtful gift for anyone who''d rather be on two wheels.', '[{"label":"Includes","value":"1 keychain with ring"}]', '[]'),
  ('black-cat-figurine', 'A minimal black cat with bright yellow eyes. Quiet, elegant and a little mysterious, just like the real thing.

It sits neatly on a bookshelf, a nightstand or a windowsill. A sweet gift for cat lovers.', '[{"label":"Includes","value":"1 figurine"},{"label":"Colour","value":"Black with yellow eyes"}]', '[]'),
  ('canvas-photo-frame', 'A miniature canvas-style stand for Instax and other small prints. The matte border and easel-style back turn a favourite photo into a tiny piece of desk art.

Slide your print in, prop it up, and swap it out whenever you like. Photo not included.', '[{"label":"Includes","value":"1 frame stand (photo not included)"},{"label":"Fits","value":"Instax and small prints"}]', '[]'),
  ('caterpillar', 'A wiggly, segmented caterpillar that flexes and curls in your hand. It''s satisfying to fidget with and cute enough to leave on display.

Printed in one piece with moving segments, so there''s no assembly and nothing to come loose. Comes in two sizes.', '[{"label":"Sizes","value":"Small or Medium"},{"label":"Finish","value":"Matte"},{"label":"Movement","value":"Flexible print-in-place segments"}]', '[]'),
  ('charizard-collectible', 'The fire dragon in full iconic stance, printed in vibrant multicolour filament. Wings spread, tail flame up: a centrepiece for any collector''s shelf or gaming desk.

Collector-scale detail, printed to order and checked before it ships.', '[{"label":"Includes","value":"1 figure"},{"label":"Colour","value":"Multicolour"}]', '[]'),
  ('christmas-santa-decor', 'A jolly Santa to set the holiday mood on a desk, a dining table or by the tree. The soft, rounded design feels warm and friendly, never kitsch.

A small festive touch that''s easy to gift and brings back the cheer every December.', '[{"label":"Includes","value":"1 Santa décor piece"}]', '[]'),
  ('coffee-cup-buddy', 'A pair of tiny coffee-cup companions for the people who don''t talk before their first cup. Give one to a coffee-loving friend and keep the other.

Small, solid prints that sit happily next to your mug, keyboard or plant.', '[{"label":"Includes","value":"2 coffee-cup figures"}]', '[]'),
  ('crocodile-keychain', 'A small crocodile with big attitude. Its flexible body adds a bit of movement and a pop of colour to your keys or bag.

Fun to fidget with and an easy little gift.', '[{"label":"Includes","value":"1 keychain with ring"},{"label":"Movement","value":"Flexible body"}]', '[]'),
  ('custom-name-decor', 'Your name, or anyone''s, as clean, minimal desk décor. Bold letterforms printed as one solid piece make a personal touch for a workspace, a kid''s room or a gift.

Type the name below. We print exactly what you enter, so double-check the spelling.', '[{"label":"Includes","value":"1 name piece"},{"label":"Personalisation","value":"Name of your choice"}]', '[{"label":"Name to print","type":"text","required":true},{"label":"Colour preference","type":"text","required":false},{"label":"Notes for the maker","type":"long","required":false}]'),
  ('custom-name-keychain', 'A bright keychain with your name in bold type. Made for bags, keys and school kits, and a quick, personal gift that never feels generic.

Type the name below. We print exactly what you enter, so double-check the spelling.', '[{"label":"Includes","value":"1 name keychain with ring"},{"label":"Personalisation","value":"Name of your choice"}]', '[{"label":"Name to print","type":"text","required":true},{"label":"Colour preference","type":"text","required":false},{"label":"Notes for the maker","type":"long","required":false}]'),
  ('custom-photo-figure', 'Your favourite photo, turned into a keepsake figure. It''s made for couples, families, best friends and pets: a gift that''s one of a kind by design.

Share a link to the photo below (Google Drive, Instagram or any public link). Clear, well-lit photos where faces are visible give the best result. We''ll confirm the details with you before we print.', '[{"label":"Includes","value":"1 custom figure"},{"label":"Personalisation","value":"Based on your photo"}]', '[{"label":"Photo link","type":"link","required":true},{"label":"Who''s in the photo?","type":"text","required":false},{"label":"Notes for the maker","type":"long","required":false}]'),
  ('custom-spotify-keychain', 'A keychain with a scannable Spotify code for the song that means something. Point a phone camera at it in the Spotify app and it plays.

Paste the song link below. Make sure it''s a link to a single track, not a playlist.', '[{"label":"Includes","value":"1 Spotify-code keychain with ring"},{"label":"Personalisation","value":"Your chosen song"}]', '[{"label":"Spotify song link","type":"link","required":true},{"label":"Colour preference","type":"text","required":false},{"label":"Notes for the maker","type":"long","required":false}]'),
  ('desk-organizer', 'A compact organiser that keeps pens, cards, cables and small tools sorted without taking over your desk. Clean geometry and a small footprint keep it tidy and functional.

Practical for home offices, study tables and shared workspaces.', '[{"label":"Includes","value":"1 desk organiser"},{"label":"Use","value":"Pens, cards and small tools"}]', '[]'),
  ('f1-collection', 'Everything a racing fan''s desk or garage needs. The collection pulls together F1-inspired pieces with speed-coded details: a 2026 season map, a set of six coasters, a keyring, an F1 sign and a pair of do-not-disturb signs.

Take the whole collection or pick the pieces you want from the options above. Each one is printed to order.', '[{"label":"Whole collection includes","value":"Map 2026, 6 coasters, keyring, F1 sign, 2 DND signs"},{"label":"Also sold separately","value":"Every piece is available on its own"}]', '[]'),
  ('father-s-day-superhero-sculpture', 'A low-poly sculpture of a mentor and a young hero, a quiet tribute to the dad who was everyone''s first superhero. It has weight, stance and presence on a shelf.

A meaningful Father''s Day or birthday gift that stays on display long after the day.', '[{"label":"Includes","value":"1 sculpture"},{"label":"Style","value":"Low-poly"}]', '[]'),
  ('fidget-cubes', 'Click, flip and twist. These fidget cubes keep restless hands busy during calls, study sessions and long meetings, with satisfying moving parts and vibrant colours.

Pocket-sized and quiet enough to use anywhere.', '[{"label":"Use","value":"Handheld fidget"},{"label":"Colour","value":"Vibrant multicolour"}]', '[]'),
  ('flexi-gecko', 'A spotted gecko that flexes joint by joint. Pick it up and it wiggles, put it down and it poses: a fidget and a shelf creature in one.

Printed in one piece with moving joints, so there''s nothing to assemble.', '[{"label":"Includes","value":"1 flexi gecko"},{"label":"Movement","value":"Print-in-place joints"}]', '[]'),
  ('flexi-love-cat-keyring', 'A soft pink and white cat that bends, twists and wraps around your everyday carry. Its segmented body makes it a cute keyring and a satisfying fidget at once.

Clip it to keys, a bag or a pouch for a small companion that goes everywhere with you.', '[{"label":"Includes","value":"1 flexi cat keyring"},{"label":"Finish","value":"Matte, pink and white"},{"label":"Size","value":"Small"}]', '[]'),
  ('floating-form-sculpt', 'A suspended-form sculpture that seems to hover in place. It''s calm, futuristic and minimal, and it pulls the eye without cluttering a space.

Made for a living room, a studio shelf or a desk that needs one interesting object.', '[{"label":"Includes","value":"1 sculpture"},{"label":"Use","value":"Statement décor"}]', '[]'),
  ('forever-tulip', 'A tulip that never wilts. Printed in plant-based PLA, it brings a fresh bloom to a shelf, desk or bedside table with zero watering and zero maintenance.

A thoughtful gift that outlasts any bouquet.', '[{"label":"Includes","value":"1 tulip"},{"label":"Care","value":"No water needed"}]', '[]'),
  ('fox-keychain', 'A set of two playful fox keychains in bright colours, with flexible details that move as you carry them. Keep one and gift one, or clip both to your bag.

A cheerful, lightweight accessory for keys, zips and backpacks.', '[{"label":"Includes","value":"2 fox keychains with rings"},{"label":"Movement","value":"Flexible details"}]', '[]'),
  ('galactic-buddy', 'A tiny space companion for the corner of a laptop, a monitor stand or a bookshelf. Soft sci-fi charm in a pocket-sized print.

An easy add-on gift for anyone who likes stars and space.', '[{"label":"Includes","value":"1 figure"},{"label":"Scale","value":"Pocket-size"}]', '[]'),
  ('ganesha-murti', 'A Lord Ganesha murti with calm, detailed features for a home temple, an office desk or a car dashboard. Choose a gold, white or black finish to suit your space.

A meaningful gift for housewarmings, new jobs and new beginnings.', '[{"label":"Includes","value":"1 murti"},{"label":"Finishes","value":"Gold, white or black"}]', '[{"label":"Finish","type":"choice","required":true,"options":["Gold","White","Black"]},{"label":"Notes for the maker","type":"long","required":false}]'),
  ('geometric-planters', 'Faceted geometric planters for succulents, cacti and small greens. Modern lines and plant-based PLA bring a little nature to your desk.

Sized for small plants; plant not included. Water sparingly and avoid standing water.', '[{"label":"Includes","value":"Planter (plant not included)"},{"label":"Best for","value":"Succulents and small plants"}]', '[]'),
  ('gta-vi-keychain', 'A pair of retro GTA VI-inspired keychains with a bold multicolour finish. Pocket-sized hype for the game everyone''s been waiting for.

Keep one, gift one to your co-op partner.', '[{"label":"Includes","value":"2 keychains with rings"},{"label":"Colour","value":"Multicolour"}]', '[]'),
  ('harry-potter', 'A detailed Hogwarts Castle model with towers, turrets and battlements, built up layer by layer. It''s a centrepiece for any wizarding-world collection.

Choose your colour theme from the options above. A large, detailed print made to order, so allow a little extra time.', '[{"label":"Includes","value":"1 castle model"},{"label":"Finish","value":"Matte"},{"label":"Colour themes","value":"Brown & black or blue & grey"}]', '[]'),
  ('ho-ho-ho-decor-set', 'A festive "Ho Ho Ho" décor set with cute holiday characters. Line them up on a shelf, a mantel or a desk to bring Christmas cheer.

A budget-friendly Secret Santa pick that everyone smiles at.', '[{"label":"Includes","value":"Ho Ho Ho décor set"}]', '[]'),
  ('holiday-capybara-collection', 'Capybaras in Santa hats and holiday ribbons, the internet''s calmest animal ready for the season. Adorable on a desk, a shelf or under the tree.

A sweet festive gift for capybara fans of every age.', '[{"label":"Includes","value":"Holiday capybara set"}]', '[]'),
  ('iron-man-helmet-piggy-bank', 'An Iron Man helmet that doubles as a piggy bank. Drop coins in the slot and save in style; it looks great on a shelf even when it''s empty.

A fun gift for Marvel fans, kids learning to save, or anyone with a coin jar that needs an upgrade.', '[{"label":"Includes","value":"1 helmet piggy bank"},{"label":"Colour","value":"Multicolour"},{"label":"Use","value":"Coin bank and décor"}]', '[]'),
  ('kakashi-art-blank', 'A plain white Kakashi figure, ready for you to paint. Pick your colours, add your own details and make your Copy Ninja one of a kind.

A great creative gift and a fun weekend project for anime fans and painters. Paints not included.', '[{"label":"Includes","value":"1 unpainted white figure"},{"label":"Paints","value":"Not included"}]', '[{"label":"Notes for the maker","type":"long","required":false}]'),
  ('love-box-surprise', 'A tiny heart that opens up, a keepsake that says "I love you" without needing many words. Solid hinges make it satisfying to open and close.

Tuck a ring, a note or a small surprise inside. Made for anniversaries, proposals and Valentine''s Day.', '[{"label":"Includes","value":"1 opening heart box"},{"label":"Movement","value":"Hinged lid"}]', '[]'),
  ('make-it-yours-custom', 'Want a Toying Idea piece in your colours or with your own personal touch? Tell us what you have in mind and we''ll make it yours: custom colourways, names, small design tweaks and more.

Describe what you''d like below. We''ll confirm the details and the final price with you before anything is printed.', '[{"label":"Personalisation","value":"Colours, names and small design changes"},{"label":"Process","value":"We confirm with you before printing"}]', '[{"label":"What would you like?","type":"long","required":true},{"label":"Colour preference","type":"text","required":false},{"label":"Reference image link","type":"link","required":false},{"label":"Notes for the maker","type":"long","required":false}]'),
  ('military-mini-jeep', 'A military-style mini jeep in a multi-tone finish, with assembled details that make it look the part on a desk or a model shelf.

A great gift for vehicle fans and model collectors.', '[{"label":"Includes","value":"1 mini jeep"},{"label":"Colour","value":"Multi-tone"}]', '[]'),
  ('minecraft-diamond-sword', 'A pixel-perfect diamond sword with crisp blocky edges, solid in the hand and instantly recognisable. Mount it, prop it or swing it (gently).

A favourite with gamers, kids'' rooms and gaming setups.', '[{"label":"Includes","value":"1 sword"},{"label":"Use","value":"Display piece and prop"}]', '[]'),
  ('mini-jacket-organizer', 'Mini jacket and hoodie organisers that look like streetwear. Use them for pens, earphones, keys and the small stuff that clutters a desk.

A playful storage piece that doubles as a desk statement.', '[{"label":"Includes","value":"1 mini jacket organiser"},{"label":"Use","value":"Pens and small desk items"}]', '[]'),
  ('mini-organizer-shelf', 'An arched mini shelf for jewellery, skincare, perfume or desk clutter. The modern silhouette and tactile layer texture make it look good with or without anything on it.

Made for vanities, bedside tables and bathroom counters.', '[{"label":"Includes","value":"1 mini shelf"},{"label":"Use","value":"Jewellery, skincare and small items"}]', '[]'),
  ('mini-tumbler-keychain', 'A set of three mini tumbler keychains in soft pastels, the trending daily-carry accessory in pocket size.

Clip them to bags, keys or water bottles, or share them with your besties.', '[{"label":"Includes","value":"3 tumbler keychains with rings"},{"label":"Colour","value":"Pastels"}]', '[]'),
  ('motogp-circuit-board', 'Every MotoGP circuit on one board: twenty tracks mapped in bold orange for riders, race-day walls and garage displays.

Spot the corners you know, plan the ones you want to ride, and give your setup some race-weekend energy.', '[{"label":"Includes","value":"1 circuit board"},{"label":"Tracks","value":"20 MotoGP circuits"},{"label":"Use","value":"Wall or desk display"}]', '[]'),
  ('mustang-display-stand', 'A 1:64 scale display stand with honeycomb slots and Mustang styling, built for die-cast collectors who want their cars on show, not in boxes.

Wall- and shelf-friendly, it gives each car its own bay. Cars not included.', '[{"label":"Includes","value":"1 display stand (cars not included)"},{"label":"Fits","value":"1:64 die-cast cars"}]', '[]'),
  ('naruto-wall-art', 'A bold Naruto silhouette with sharp lines and a clean cut-out look. Hang it on a wall or stand it on a desk for instant anime-room energy.

A great gift for fans who''d rather have art than posters.', '[{"label":"Includes","value":"1 wall art piece"},{"label":"Use","value":"Wall or desk display"}]', '[]'),
  ('ocean-wave-coasters', 'A set of six coasters with deep blue ocean-wave detail and a smooth, premium feel. They protect your table and bring a little calm to every cup.

Wipe clean with a damp cloth. Not for very hot pots or pans.', '[{"label":"Includes","value":"6 coasters"},{"label":"Care","value":"Wipe clean; not for hot pans"}]', '[]'),
  ('panda-hoodie-keychain', 'A panda in a hoodie: cute meets cool. Clip it to a backpack, bag or keys for a little everyday personality.

An easy gift for panda fans.', '[{"label":"Includes","value":"1 keychain with ring"}]', '[]'),
  ('parshwanath-bhagwan-idol', 'A devotional Parshwanath Bhagwan idol with calm, careful detail for a home temple, a desk or a meditation space.

Printed to order and finished by hand. A meaningful gift for family and occasions.', '[{"label":"Includes","value":"1 idol"}]', '[]'),
  ('pet-batman-mask', 'A lightweight Batman-style mask for your pet: photo-ready, comfortable and designed for short, supervised wear. Made for Halloween, birthdays and the cutest reels on your feed.

Tell us your pet''s type and size below so we print the right fit. Always supervise your pet while it''s wearing the mask.', '[{"label":"Includes","value":"1 pet mask"},{"label":"Use","value":"Short, supervised wear for photos"}]', '[{"label":"Pet type and breed","type":"text","required":true},{"label":"Head width (cm), if you know it","type":"text","required":false},{"label":"Notes for the maker","type":"long","required":false}]'),
  ('pikachu-decor', 'A cheerful Pikachu-inspired figure for desks, shelves and display corners. Bright, electric and impossible not to smile at.

A great gift for Pokémon fans of every age.', '[{"label":"Includes","value":"1 décor figure"}]', '[]'),
  ('pikachu-keychain', 'A pocket-sized Pikachu-inspired keychain: bright, nostalgic and ready to gift. Clip it to keys, a bag or a pencil case.

The easiest way to carry a favourite Pokémon everywhere.', '[{"label":"Includes","value":"1 keychain with ring"}]', '[]'),
  ('plantosaurus-planter', 'A dinosaur that''s also a planter. The Plantosaurus holds small succulents and greens in its back, giving your desk a playful, prehistoric companion.

Sized for small plants; plant not included. Water sparingly and avoid standing water.', '[{"label":"Includes","value":"1 planter (plant not included)"},{"label":"Best for","value":"Succulents and small plants"}]', '[]'),
  ('pokeball-keychain', 'A classic Pokéball keychain: compact, clean and full of nostalgia. Gotta carry ''em all.

A small gift that lands every time with Pokémon fans.', '[{"label":"Includes","value":"1 keychain with ring"}]', '[]'),
  ('porsche-gt3-wall-art', 'The Porsche GT3 silhouette as a sleek wall or desk piece. Iconic lines with garage attitude, for car lovers who want something more refined than a poster.

Hang it up or stand it on a shelf.', '[{"label":"Includes","value":"1 wall art piece"},{"label":"Use","value":"Wall or desk display"}]', '[]'),
  ('psyduck-figure', 'Confused, cute and iconic. This Psyduck-inspired figure captures that permanently puzzled look perfectly. A relatable desk companion for long days.

Solid, display-ready and an easy gift for Pokémon fans.', '[{"label":"Includes","value":"1 figure"}]', '[]'),
  ('puffy-letter-keychain', 'Soft-look puffy letter keychains from A to Z. Pick an initial, or order one letter at a time and spell out a whole name.

Choose your letter below. To spell a word, add each letter to your cart separately.', '[{"label":"Includes","value":"1 letter keychain with ring"},{"label":"Letters","value":"A to Z"}]', '[{"label":"Letter","type":"choice","required":true,"options":["A","B","C","D","E","F","G","H","I","J","K","L","M","N","O","P","Q","R","S","T","U","V","W","X","Y","Z"]},{"label":"Colour preference","type":"text","required":false},{"label":"Notes for the maker","type":"long","required":false}]'),
  ('rebel-mini-figure', 'An edgy mini figure with attitude and perfect balance, a little desk rebel for collectors who like their shelves with an edge.

Compact, solid and display-ready.', '[{"label":"Includes","value":"1 figure"}]', '[]'),
  ('robo-skull-collectible', 'A robo-skull mini collectible with high detail at a compact scale. Made for sci-fi shelves, gaming desks and student setups.

Small enough to collect a few, detailed enough to keep looking at.', '[{"label":"Includes","value":"1 figure"},{"label":"Scale","value":"Mini collectible"}]', '[]'),
  ('simpson', 'A bold, playful Bart-inspired figure with spiky hair, a laid-back stance and a mischievous expression. It brings fun, nostalgic energy to any desk or shelf.

Smooth matte finish in vibrant colours.', '[{"label":"Includes","value":"1 Bart figure"},{"label":"Finish","value":"Matte"},{"label":"Size","value":"Medium"}]', '[]'),
  ('skeleton-buddies', 'A pair of cute skeleton buddies, a little spooky and a lot adorable. Keep them on your desk or clip them to bags and keys.

Made for Halloween, goth-cute fans and friendship gifts (one for you, one for them).', '[{"label":"Includes","value":"2 skeleton figures"}]', '[]'),
  ('skull-hair-stick', 'A skull-and-bone hair stick for buns and twists. It''s an edgy statement accessory printed in plant-based PLA.

Light enough for all-day wear.', '[{"label":"Includes","value":"1 hair stick"}]', '[]'),
  ('sneaker-keychain', 'A mini sneaker keychain with clean lines and bold colourways, street energy for your keys.

Made for sneakerheads and anyone who likes their carry with some style.', '[{"label":"Includes","value":"1 keychain with ring"}]', '[]'),
  ('snowflake-coaster-set', 'A set of six intricate snowflake coasters in multi-colour winter shades. They protect your table and look festive all season.

Wipe clean with a damp cloth. Not for very hot pots or pans.', '[{"label":"Includes","value":"6 coasters"},{"label":"Care","value":"Wipe clean; not for hot pans"}]', '[]'),
  ('stitch-figure', 'A blue desk buddy with a big personality. Soft curves, oversized ears and a collectible stance fit a lot of charm into a compact print.

A favourite gift for Stitch fans.', '[{"label":"Includes","value":"1 figure"},{"label":"Finish","value":"Matte"},{"label":"Size","value":"Small"}]', '[]'),
  ('stranger-things-keychain', 'A set of two Stranger Things-inspired keychains with Upside Down energy and creepy-cool detail, for fans who like their carry a little weird.

Keep one, give one to your party.', '[{"label":"Includes","value":"2 keychains with rings"}]', '[]'),
  ('twist-maze-puzzle', 'A twist-cylinder maze puzzle: rotate the rings to guide the ball through hidden paths. Addictive, stylish and printed in plant-based PLA.

A great desk brain-teaser and an easy gift for puzzle lovers.', '[{"label":"Includes","value":"1 maze puzzle"},{"label":"Use","value":"Handheld puzzle"}]', '[]'),
  ('valentines-collection', 'A curated set of mini gifts made to say "I love you" in small, meaningful ways. Perfect for a desk surprise, a care package or Valentine''s Day.

You get two mini ghosts holding hearts, an articulated heart sculpture, an "I love you this much" foldable sign and a "A little sign to say I love you" mini sign. Every piece arrives together, as shown.', '[{"label":"Includes","value":"2 mini ghosts, 1 articulated heart, 2 mini signs"},{"label":"Finish","value":"Matte"}]', '[]'),
  ('warm-glow-lamp', 'A soft-curve lamp that gives off a warm, calm glow. The layered print texture diffuses the light beautifully for a bedside table or a desk.

Made for reading corners, night lights and cosy evenings.', '[{"label":"Includes","value":"1 lamp"},{"label":"Use","value":"Ambient and bedside lighting"}]', '[]')
) as v(slug, description, specs, customizations)
where p.slug = v.slug;
