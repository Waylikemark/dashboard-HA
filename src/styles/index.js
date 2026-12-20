// Collects all CSS into one text, which goes into the isolated box (shadow DOM).
// New components with their own .css file are included automatically.
//
// Order matters: styles loaded later win at equal specificity. So the foundation first
// (Glass, the controls in controls/), then the components that build on it.
import tokens from "./tokens.css?inline";
import base from "./base.css?inline";

const foundation = import.meta.glob(
  ["../components/Glass/*.css", "../components/controls/**/*.css"],
  { query: "?inline", import: "default", eager: true }
);
const components = import.meta.glob(
  ["../components/**/*.css", "!../components/Glass/*.css", "!../components/controls/**"],
  { query: "?inline", import: "default", eager: true }
);
const pages = import.meta.glob("../pages/**/*.css", { query: "?inline", import: "default", eager: true });

// Styles for test mode only.
const dev = import.meta.env.DEV ? import.meta.glob("../dev/**/*.css", { query: "?inline", import: "default", eager: true }) : {};

export default [
  tokens,
  base,
  ...Object.values(foundation),
  ...Object.values(components),
  ...Object.values(pages),
  ...Object.values(dev),
].join("\n");
