// Run: node --experimental-strip-types scripts/check-product-details.ts
import assert from "node:assert/strict";
import {
  cleanCustomization,
  customizationFields,
  fieldsFromText,
  fieldsToText,
  formatLineOptions,
  productSpecs,
  specsFromText,
} from "../src/lib/product-details.ts";

// Defaults: colour preference + notes; own fields get notes appended once.
assert.deepEqual(customizationFields({}).map((f) => f.label), ["Colour preference", "Notes for the maker"]);
const keychain = { name: "Name Keychain", customizations: fieldsFromText("Name to print | text | required\nLetter | choice | optional | A, B") };
assert.deepEqual(customizationFields(keychain).map((f) => f.label), ["Name to print", "Letter", "Notes for the maker"]);
assert.equal(fieldsToText(keychain.customizations), "Name to print | text | required\nLetter | choice | optional | A, B");

// Validation: required, unknown keys dropped, length cap, choice + link checks.
assert.throws(() => cleanCustomization(keychain, {}), /Name to print/);
assert.deepEqual(cleanCustomization(keychain, { "Name to print": "  Riya ", junk: "x" }), { "Name to print": "Riya" });
assert.equal(cleanCustomization(keychain, { "Name to print": "x".repeat(500) })["Name to print"].length, 80);
assert.throws(() => cleanCustomization(keychain, { "Name to print": "R", Letter: "Z" }), /valid option/);
const photo = { name: "Photo", customizations: fieldsFromText("Photo link | link | required") };
assert.throws(() => cleanCustomization(photo, { "Photo link": "javascript:alert(1)" }), /https/);
assert.deepEqual(cleanCustomization(photo, { "Photo link": "https://x.y/p.jpg" }), { "Photo link": "https://x.y/p.jpg" });

// Specs: own rows win; defaults fill the gaps.
assert.deepEqual(specsFromText("Size: Small\nbad line\nDimensions: 8 × 5 cm"), [
  { label: "Size", value: "Small" },
  { label: "Dimensions", value: "8 × 5 cm" },
]);
assert.deepEqual(productSpecs({ specs: [{ label: "Material", value: "PETG" }] }).map((s) => s.label), ["Material", "Made", "Care"]);

// Display hides machinery keys.
assert.equal(formatLineOptions({ variantId: "123", variantLabel: "Keyring", "Name to print": "Riya", color: "" }), "Keyring · Name to print: Riya");

console.log("product-details: ok");
