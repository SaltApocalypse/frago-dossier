import { assetUrl } from "../lib/assets";

export const LOGO_STYLES = [
  { id: "center", src: assetUrl("assets/prime-batch-wordmark-centered.svg") },
  { id: "left", src: assetUrl("assets/prime-batch-wordmark.svg") },
] as const;

export type LogoStyle = (typeof LOGO_STYLES)[number]["id"];

export function getLogoStyle(id: unknown) {
  return LOGO_STYLES.find((style) => style.id === id) ?? LOGO_STYLES[0];
}
