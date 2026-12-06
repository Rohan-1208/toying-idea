export type CatalogueItem = {
  id: string;
  name: string;
  price: string;
  image: string;
};

export type CatalogueState = {
  title: string;
  subtitle: string;
  footLeft: string;
  footRight: string;
  items: CatalogueItem[];
};

/** Seeded from the offline stall keyring catalogue (bg-removed photos). */
export const CATALOGUE_SEED_ITEMS: CatalogueItem[] = [
  { id: "eevee", name: "Eevee Keyring", price: "150", image: "/catalogue/eevee.png" },
  { id: "jigglypuff", name: "Jigglypuff Keyring", price: "150", image: "/catalogue/jigglypuff.png" },
  { id: "hello-kitty", name: "Hello Kitty Keyring", price: "120", image: "/catalogue/hello-kitty.png" },
  { id: "ms-pacman", name: "Ms. Pac-Man Keyring", price: "140", image: "/catalogue/ms-pacman.png" },
  { id: "deadpool", name: "Deadpool Keyring", price: "180", image: "/catalogue/deadpool.png" },
  { id: "black-panther", name: "Black Panther Keyring", price: "160", image: "/catalogue/black-panther.png" },
  { id: "formula-1", name: "Formula 1 Keyring", price: "150", image: "/catalogue/formula-1.png" },
  { id: "mclaren", name: "McLaren Keyring", price: "150", image: "/catalogue/mclaren.png" },
  { id: "monster-energy", name: "Monster Energy Keyring", price: "140", image: "/catalogue/monster-energy.png" },
  { id: "spider", name: "Spider Keyring", price: "140", image: "/catalogue/spider.png" },
  { id: "gym-plate", name: "Gym Plate Keyring", price: "160", image: "/catalogue/gym-plate.png" },
  { id: "spotify", name: "Spotify Code Keyring", price: "180", image: "/catalogue/spotify.png" },
  { id: "lego-love", name: "Lego Love Couple Keyring", price: "200", image: "/catalogue/lego-love.png" },
  { id: "flexi-fox", name: "Flexi Fox Keyring", price: "220", image: "/catalogue/flexi-fox.png" },
  { id: "kitty-outline", name: "Kitty Outline Keyring", price: "130", image: "/catalogue/kitty-outline.png" },
  { id: "bear", name: "Bear Keyring", price: "120", image: "/catalogue/bear.png" },
  { id: "donut", name: "Donut Keyring", price: "120", image: "/catalogue/donut.png" },
];

export const DEFAULT_CATALOGUE_STATE: CatalogueState = {
  title: "TOYING IDEA",
  subtitle: "3D-printed Collection",
  footLeft: "@toying_idea",
  footRight: "toying-idea.vercel.app",
  items: CATALOGUE_SEED_ITEMS,
};

export const CATALOGUE_LOGO = "/catalogue/logo.png";
