/**
 * Product specs + per-product customization fields. Shared by the storefront and /api
 * (order validation), so it imports nothing.
 */

export interface ProductSpec {
  label: string;
  value: string;
}

export type CustomizationType = "text" | "long" | "link" | "choice";

export interface CustomizationField {
  label: string;
  type: CustomizationType;
  required?: boolean;
  options?: string[];
  /** Filament colours of each option (e.g. a keyring design), shown when that option is picked. */
  optionColors?: Record<string, string[]>;
}

type ProductLike = {
  material?: string;
  colors?: string[];
  specs?: ProductSpec[];
  customizations?: CustomizationField[];
};

export const NOTES_LABEL = "Notes for the maker";
const TYPES: CustomizationType[] = ["text", "long", "link", "choice"];
export const MAX_LEN: Record<CustomizationType, number> = { text: 80, long: 600, link: 400, choice: 80 };

/** Cart option keys that are machinery, not something the customer typed. */
const HIDDEN_OPTION_KEYS = new Set(["variantId", "bundle"]);
/** Option keys shown by value alone (the value already says what it is). */
const BARE_OPTION_KEYS = new Set(["variantLabel", "finish", "color"]);

/** Fields the customer fills in on the product page. Every product gets at least a notes box. */
export function customizationFields(product: ProductLike): CustomizationField[] {
  // An optional free-text colour box invites everyone to customise; colours are shown on the page instead.
  const own = (product.customizations || []).filter(
    (f) => f?.label && TYPES.includes(f.type) && !(!f.required && f.type === "text" && /^colou?r preference$/i.test(f.label))
  );
  // Only products built to be personalised ask for input; everything else just gets an optional note.
  const fields: CustomizationField[] = own;
  return fields.some((f) => f.label === NOTES_LABEL) ? fields : [...fields, { label: NOTES_LABEL, type: "long" }];
}

/** Specs table: the product's own rows, plus material, how it's made and care when not already given. */
export function productSpecs(product: ProductLike): ProductSpec[] {
  const own = (product.specs || []).filter((s) => s?.label && s?.value);
  const has = (label: string) => own.some((s) => s.label.toLowerCase() === label.toLowerCase());
  const base: ProductSpec[] = [];
  if (!has("Material")) {
    const m = product.material || "PLA";
    base.push({ label: "Material", value: /^pla\+?$/i.test(m) ? "PLA" : m });
  }
  const rest: ProductSpec[] = [];
  if (!has("Made")) rest.push({ label: "Made", value: "3D printed to order in India" });
  if (!has("Care")) rest.push({ label: "Care", value: "Wipe with a dry cloth; keep away from heat and direct sun" });
  return [...base, ...own, ...rest];
}

/** "Name to print: Riya · Matte" — customer-facing text for a cart/order line's options. */
export function formatLineOptions(options?: Record<string, string>): string {
  return Object.entries(options || {})
    .filter(([k, v]) => v && !HIDDEN_OPTION_KEYS.has(k))
    .map(([k, v]) => (BARE_OPTION_KEYS.has(k) ? v : `${k}: ${v}`))
    .join(" · ");
}

/**
 * Validate customer-entered values against the product's fields.
 * Returns only known keys, trimmed and length-capped; throws on a missing required field or bad value.
 */
export function cleanCustomization(
  product: ProductLike & { name: string },
  values: Record<string, unknown>
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const field of customizationFields(product)) {
    const raw = typeof values[field.label] === "string" ? (values[field.label] as string).trim() : "";
    if (!raw) {
      if (field.required) throw new Error(`${product.name}: please fill in “${field.label}”`);
      continue;
    }
    const value = raw.slice(0, MAX_LEN[field.type]);
    if (field.type === "link" && !/^https?:\/\/\S+$/i.test(value)) {
      throw new Error(`${product.name}: “${field.label}” must be a link starting with https://`);
    }
    if (field.type === "choice" && !(field.options || []).includes(value)) {
      throw new Error(`${product.name}: pick a valid option for “${field.label}”`);
    }
    out[field.label] = value;
  }
  return out;
}

/** Admin editor: "Label: value" per line. */
export function specsToText(specs?: ProductSpec[]): string {
  return (specs || []).map((s) => `${s.label}: ${s.value}`).join("\n");
}

export function specsFromText(text: string): ProductSpec[] {
  return text
    .split("\n")
    .map((line) => {
      const i = line.indexOf(":");
      return i > 0 ? { label: line.slice(0, i).trim(), value: line.slice(i + 1).trim() } : null;
    })
    .filter((s): s is ProductSpec => !!s && !!s.label && !!s.value);
}

/** Admin editor: "Label | type | required | Option A, Option B" per line. */
export function fieldsToText(fields?: CustomizationField[]): string {
  return (fields || [])
    .map((f) =>
      [f.label, f.type, f.required ? "required" : "optional", ...(f.options?.length ? [f.options.join(", ")] : [])].join(
        " | "
      )
    )
    .join("\n");
}

export function fieldsFromText(text: string, prev: CustomizationField[] = []): CustomizationField[] {
  return text
    .split("\n")
    .map((line) => line.split("|").map((p) => p.trim()))
    .filter(([label]) => !!label)
    .map(([label, type = "text", req = "", opts = ""]) => {
      const t = (TYPES.includes(type as CustomizationType) ? type : "text") as CustomizationType;
      const options = opts
        .split(",")
        .map((o) => o.trim())
        .filter(Boolean);
      // The text form has no place for option colours, so keep the ones already stored for options that remain.
      const old = prev.find((f) => f.label === label)?.optionColors || {};
      const optionColors = Object.fromEntries(options.filter((o) => old[o]?.length).map((o) => [o, old[o]]));
      return {
        label,
        type: t === "choice" && !options.length ? "text" : t,
        required: /^req/i.test(req),
        ...(t === "choice" && options.length ? { options } : {}),
        ...(Object.keys(optionColors).length ? { optionColors } : {}),
      };
    });
}
