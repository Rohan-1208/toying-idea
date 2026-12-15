/**
 * NuMakers PLA colours we print with, grouped by finish. Hex values are NuMakers' own swatches
 * (india.numakers.com, Dec 2026). Multicolour silks (rainbow, dual, tri) are left out: no single swatch.
 */
export interface Filament {
  name: string;
  hex: string;
}

export interface FilamentGroup {
  id: string;
  label: string;
  colors: Filament[];
}

const list = (pairs: string): Filament[] =>
  pairs
    .trim()
    .split("\n")
    .map((line) => {
      const [name, hex] = line.split("=").map((s) => s.trim());
      return { name, hex };
    });

export const FILAMENTS: FilamentGroup[] = [
  {
    id: "standard",
    label: "Standard",
    colors: list(`
      Pure White = #F1ECE1
      Cool White = #F7F8F6
      Bone White = #ACA79D
      Ivory White = #E6D2B5
      Transparent = #F5F5F5
      Light Beige = #D7CAAB
      Apricot = #E6BAA8
      Lemon Yellow = #F9A800
      Fluorescent Yellow = #FFF600
      Bahama Yellow = #FFCC33
      Fluorescent Orange = #FF4D08
      Outrageous Orange = #E25303
      Terracotta Orange = #D67842
      Rust Copper = #8D4931
      Nuclear Red = #BB1E10
      Imperial Red = #6E0B05
      Cotton Candy Pink = #F2B3C0
      Atomic Pink = #D8A0A6
      Magenta = #CC3366
      Mauve Purple = #844C82
      Lavender Violet = #76689A
      Thanos Purple = #6843B4
      Cobalt Blue = #041732
      Royal Blue = #00387B
      Light Blue = #007CB0
      Water Blue = #1A7585
      Lagoon Blue = #048B8C
      Teal Blue = #7EBAB5
      Fluorescent Green = #00B51B
      Ryobix Green = #CCDA46
      Grass Green = #61993B
      Forest Green = #008351
      Army Green = #50533C
      Military Khaki = #755F3E
      Beige Brown = #986E52
      Chocolate Brown = #4C2B20
      Simply Silver = #8B97A3
      Light Gray = #8C969D
      Dark Gray = #52595D
      Midnight Gray = #383F44
      Pitch Black = #0E0E10
    `),
  },
  {
    id: "matte",
    label: "Matte",
    colors: list(`
      White = #FFFFFF
      Beige = #B79A77
      Skin = #FBCEB1
      Sunshine Yellow = #FDFC5D
      Sakura Pink = #FFB7C5
      Ruby Red = #C10C26
      Lilac Purple = #886FAC
      Ice Blue = #AEFFD7
      Navy Blue = #314963
      Mint Green = #D4FFD4
      Olive Green = #4B5E42
      Moon Gray = #747F8C
      Black = #000000
    `),
  },
  {
    id: "silk",
    label: "Silk",
    colors: list(`
      Silk White = #F9FAF5
      Silk Silver = #A4A9A5
      Silk Antique Gold = #C19D3F
      Silk Molten Gold = #F0C402
      Silk Yellow = #DBDB57
      Silk Copper = #CA7031
      Silk Orange = #F28E1C
      Silk Red = #A4403E
      Silk Pink = #CD83A4
      Silk Petal Pink = #E8C8BC
      Silk Purple = #9146AD
      Silk Lilac = #9D9FD8
      Silk Pale Lavender = #DEB3E8
      Silk Deep Blue = #1D429A
      Silk Blue = #A1C9D3
      Silk Lagoon = #28AAB7
      Silk Mint Green = #A1D6AA
      Silk Christmas Green = #3F8542
      Silk Black = #000000
    `),
  },
  {
    id: "special",
    label: "Metallic & glow",
    colors: list(`
      Sunset Bronze = #7A6562
      Burnished Copper = #774548
      Burnt Copper = #7D4B2C
      Tungsten Brown = #543D35
      Titanium Blue = #344F7D
      Ferrous Green = #1E4F39
      Starlight Nebula = #594177
      Starlight Comet = #3B665E
      Starlight Titan = #546B4E
      Starlight Midnight = #424379
      Starlight Neptune = #2C7C84
      Glow Green = #B8F28A
      Glow Orange = #FFB066
      Glow Pink = #F7A8C4
      Glow Blue = #8CC8F2
      Glow Aqua Blue = #66F2DD
    `),
  },
];

/** What shoppers see: the filament's stock name, softened where it reads like a spec sheet. */
const DISPLAY: Record<string, string> = {
  "Nuclear Red": "Cherry Red",
  "Imperial Red": "Wine Red",
  "Pitch Black": "Jet Black",
  "Pure White": "Snow White",
  "Ivory White": "Ivory",
  "Bone White": "Bone",
  "Light Beige": "Sand",
  "Apricot": "Peach",
  "Atomic Pink": "Blush Pink",
  "Magenta": "Raspberry",
  "Lavender Violet": "Lavender",
  "Thanos Purple": "Grape",
  "Outrageous Orange": "Tangerine",
  "Terracotta Orange": "Terracotta",
  "Rust Copper": "Rust",
  "Lemon Yellow": "Sunflower",
  "Bahama Yellow": "Marigold",
  "Fluorescent Yellow": "Neon Yellow",
  "Fluorescent Green": "Neon Green",
  "Fluorescent Orange": "Neon Orange",
  "Ryobix Green": "Lime",
  "Grass Green": "Leaf Green",
  "Army Green": "Olive",
  "Light Blue": "Ocean Blue",
  "Lagoon Blue": "Lagoon",
  "Teal Blue": "Seafoam",
  "Cobalt Blue": "Midnight Navy",
  "Beige Brown": "Caramel",
  "Chocolate Brown": "Cocoa",
  "Light Gray": "Dove Grey",
  "Dark Gray": "Slate",
  "Midnight Gray": "Graphite",
  "Silk Molten Gold": "Silk Gold",
  "Silk Black": "Gloss Black",
  "Matte Skin": "Matte Nude",
  "Matte Sunshine Yellow": "Matte Butter",
};

export const filamentName = (name: string): string => DISPLAY[name] || name;

/** Swatch for a colour name as stored on a product ("Nuclear Red", "Matte Sakura Pink", "Silk Copper"). */
export function filamentHex(name: string): string | undefined {
  const matte = /^matte\s+/i.test(name);
  const bare = name.replace(/^matte\s+/i, "").trim().toLowerCase();
  for (const g of FILAMENTS) {
    if ((g.id === "matte") !== matte) continue;
    const hit = g.colors.find((c) => c.name.toLowerCase() === bare);
    if (hit) return hit.hex;
  }
  return undefined;
}
