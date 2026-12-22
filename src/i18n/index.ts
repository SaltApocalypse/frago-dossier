import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import en from "./locales/en";
import zh from "./locales/zh";

export type Lang = "en" | "zh";

export const LANGUAGES: { value: Lang; label: string }[] = [
  { value: "zh", label: "中文" },
  { value: "en", label: "English" },
];

export function initLanguage(saved?: string | null) {
  const lang = saved === "en" || saved === "zh"
    ? saved
    : navigator.language.toLowerCase().startsWith("zh") ? "zh" : "en";

  i18n.use(initReactI18next).init({
    resources: {
      en: { translation: en },
      zh: { translation: zh },
    },
    lng: lang,
    fallbackLng: "en",
    interpolation: { escapeValue: false },
  });
  return lang;
}

export default i18n;
