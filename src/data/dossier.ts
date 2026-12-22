import { assetUrl } from "../lib/assets";
import { LOGO_STYLES, type LogoStyle } from "./logoStyles";

export const CARD_LAYOUTS = ["classic", "split", "poster"] as const;
export type CardLayout = (typeof CARD_LAYOUTS)[number];

export function getCardLayout(value: unknown): CardLayout {
  return CARD_LAYOUTS.find((layout) => layout === value) ?? CARD_LAYOUTS[0];
}

export const NICKNAME_MODES = ["auto", "single", "fixed"] as const;
export type NicknameMode = (typeof NICKNAME_MODES)[number];

export function getNicknameMode(value: unknown): NicknameMode {
  return NICKNAME_MODES.find((mode) => mode === value) ?? NICKNAME_MODES[0];
}

export interface DossierData {
  nickname: string;
  nicknameMode: NicknameMode;
  rank: string;
  gameVersion: string;
  layout: CardLayout;
  logoStyle: LogoStyle;
  avatar: string;
}

const DEFAULT_AVATAR = assetUrl("assets/default-avatar.png");

export const DEFAULT_DOSSIER: DossierData = {
  nickname: "FREEL",
  nicknameMode: NICKNAME_MODES[0],
  rank: "foundation",
  gameVersion: "founders",
  layout: CARD_LAYOUTS[0],
  logoStyle: LOGO_STYLES[0].id,
  avatar: DEFAULT_AVATAR,
};
