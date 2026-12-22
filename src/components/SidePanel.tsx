import {
  ActionRow,
  Button,
  Choice,
  Disclosure,
  Dropdown,
  Field,
  FileButton,
  Input,
  SectionLabel,
  TabRail,
  ToolButton,
} from "@salta/theme-blue-mars/dist";
import {
  Check,
  ChevronDown,
  Code2,
  Download,
  ExternalLink,
  Info,
  RotateCcw,
  Settings,
  SlidersHorizontal,
  Upload,
  User,
} from "lucide-react";
import { useState, type ChangeEvent } from "react";
import { useTranslation } from "react-i18next";

import {
  CARD_LAYOUTS,
  DEFAULT_DOSSIER,
  NICKNAME_MODES,
  getCardLayout,
  getNicknameMode,
  type DossierData,
} from "../data/dossier";
import { GAME_VERSIONS, getGameVersion } from "../data/gameVersions";
import { LOGO_STYLES, getLogoStyle } from "../data/logoStyles";
import { RANKS, getRank, rankLabel } from "../data/ranks";
import { LANGUAGES } from "../i18n";
import { fileToDataUrl } from "../lib/image";
import { useStorageWarning } from "../lib/storage";

export interface SidePanelProps {
  data: DossierData;
  onChange: <K extends keyof DossierData>(key: K, value: DossierData[K]) => void;
  onReset: () => void;
  onUploadError: (failed: boolean) => void;
  onExport: () => void;
  onEmbed: () => void;
  exporting: boolean;
}

// Blue Mars 的 Dropdown 接收纯文本选项。用同一份军衔数据为菜单按钮添加徽章。
const rankMenuStyles = RANKS.map(
  (item, index) => `
  .profile-fields .rank-field button[data-selected]:nth-child(${index + 1}) {
    color: ${item.textColor ?? item.color};
    --rank-icon: url("${item.icon}");
  }
`
).join("");

function Profile({
  data,
  onChange,
  onReset,
  onUploadError,
  onExport,
  onEmbed,
  exporting,
}: SidePanelProps) {
  const { t } = useTranslation();
  const storageWarning = useStorageWarning();
  const rank = getRank(data.rank);
  const version = getGameVersion(data.gameVersion);
  const layout = getCardLayout(data.layout);
  const nicknameMode = getNicknameMode(data.nicknameMode);
  const logo = getLogoStyle(data.logoStyle);

  async function handleUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    event.target.value = "";
    onUploadError(false);
    try {
      onChange("avatar", await fileToDataUrl(file, 512));
    } catch {
      onUploadError(true);
    }
  }

  return (
    <div className="profile-fields">
      <Field label={<label htmlFor="nickname">{t("panel.nickname")}</label>}>
        <div className="w-48 min-w-0">
          <Input
            id="nickname"
            value={data.nickname}
            onChange={(event) => onChange("nickname", event.target.value)}
            placeholder={t("panel.nicknamePlaceholder")}
            maxLength={40}
          />
        </div>
      </Field>
      <Field label={t("panel.avatar")}>
        <span>
          <img
            src={data.avatar}
            alt=""
            className="size-9 rounded border border-(--stroke) object-cover"
          />
          <FileButton
            title={t("panel.upload")}
            accept="image/*"
            aria-label={t("panel.upload")}
            onChange={handleUpload}
          >
            <Upload size={16} />
          </FileButton>
          <ToolButton
            label={t("panel.reset")}
            onClick={() => onChange("avatar", DEFAULT_DOSSIER.avatar)}
          >
            <RotateCcw size={16} />
          </ToolButton>
        </span>
      </Field>
      <div className="rank-field">
        <style>{rankMenuStyles}</style>
        <Field
          label={
            <span style={{ color: rank.textColor ?? rank.color }}>
              {t("panel.rank")}
              <img src={rank.icon} alt="" className="size-5" />
            </span>
          }
        >
          <Dropdown
            label={t("panel.rank")}
            value={rankLabel(rank)}
            items={RANKS.map((item) => ({
              label: rankLabel(item),
              selected: item.id === rank.id,
              action: () => onChange("rank", item.id),
            }))}
          />
        </Field>
      </div>
      <Field label={t("panel.gameVersion")}>
        <Dropdown
          label={t("panel.gameVersion")}
          value={version.name}
          items={GAME_VERSIONS.map((item) => ({
            label: item.name,
            selected: item.id === version.id,
            action: () => onChange("gameVersion", item.id),
          }))}
        />
      </Field>

      <Disclosure
        className="style-settings"
        summary={
          <>
            <SlidersHorizontal size={15} aria-hidden />
            {t("panel.styleDesign")}
            <ChevronDown size={16} aria-hidden className="ml-auto" />
          </>
        }
      >
        <fieldset className="layout-choices grid min-w-0 grid-cols-3 gap-2 pb-3">
          <legend className="mb-2 text-xs text-(--muted)">{t("panel.cardLayout")}</legend>
          {CARD_LAYOUTS.map((id) => (
            <Choice
              key={id}
              size="sm"
              aria-pressed={layout === id}
              onClick={() => onChange("layout", id)}
            >
              <svg aria-hidden viewBox="0 0 92 42" className="w-full rounded-sm bg-[#101c24]">
                <image
                  href={version.background}
                  x={id === "split" ? 30 : 0}
                  y={id === "classic" ? 13 : 0}
                  width={id === "split" ? 62 : 92}
                  height={id === "classic" ? 29 : 42}
                  preserveAspectRatio="xMidYMid slice"
                />
                <g fill="currentColor">
                  {id === "classic" && <path d="M3 2h9v9H3zM15 5h22v3H15zM71 5h17v3H71z" />}
                  {id === "split" && <path d="M9 4h12v12H9zM5 20h20v3H5zM5 28h15v2H5z" />}
                  {id === "poster" && <path d="M3 30h9v9H3zM15 34h22v3H15zM53 34h14v3H53zM72 34h16v3H72z" />}
                </g>
              </svg>
              <span className="flex w-full items-center justify-between">
                {t(`panel.layouts.${id}`)}
                {layout === id && <Check size={13} aria-hidden />}
              </span>
            </Choice>
          ))}
        </fieldset>
        <fieldset className="grid grid-cols-2 gap-2 pb-3">
          <legend className="mb-2 text-xs text-(--muted)">{t("panel.logoStyle")}</legend>
          {LOGO_STYLES.map(({ id, src }) => (
            <Choice
              key={id}
              size="sm"
              aria-pressed={logo.id === id}
              onClick={() => onChange("logoStyle", id)}
            >
              <img src={src} alt="" className="my-1 w-full" />
              <span className="flex w-full items-center justify-between gap-1">
                {t(`panel.logoAlignment.${id}`)}
                {logo.id === id && <Check size={14} aria-hidden />}
              </span>
            </Choice>
          ))}
        </fieldset>
        <Field label={t("panel.nicknameFit")}>
          <Dropdown
            label={t("panel.nicknameFit")}
            value={t(`panel.nicknameModes.${nicknameMode}`)}
            items={NICKNAME_MODES.map((mode) => ({
              label: t(`panel.nicknameModes.${mode}`),
              selected: mode === nicknameMode,
              action: () => onChange("nicknameMode", mode),
            }))}
          />
        </Field>
      </Disclosure>

      {storageWarning && (
        <p role="status" data-tone="warning" className="mt-3 text-xs">
          {t("panel.storageWarning")}
        </p>
      )}
      <div className="mt-4 grid gap-2">
        <ActionRow label={t("panel.cardActions")}>
          <Button variant="primary" onClick={onExport} loading={exporting}>
            {!exporting && <Download size={16} />}
            {exporting ? t("panel.exporting") : t("panel.exportPng")}
          </Button>
          <Button onClick={onReset}>
            <RotateCcw size={16} />
            {t("panel.resetAll")}
          </Button>
        </ActionRow>
        <Button block variant="outline" onClick={onEmbed}>
          <Code2 size={16} />
          {t("panel.embedCode")}
        </Button>
      </div>
    </div>
  );
}

function SettingsPage() {
  const { t, i18n } = useTranslation();
  const current = LANGUAGES.find(({ value }) => value === i18n.language);
  return (
    <Field label={t("panel.language")}>
      <Dropdown
        label={t("panel.language")}
        value={current?.label}
        items={LANGUAGES.map(({ label, value }) => ({
          label,
          selected: i18n.language === value,
          action: () => i18n.changeLanguage(value),
        }))}
      />
    </Field>
  );
}

function About() {
  const { t } = useTranslation();
  const links = [
    [t("panel.linkFragmentaryOrder"), "https://fragmentaryorder.com/"],
    [t("panel.linkCor3"), "https://cor3.gg/"],
    [t("panel.linkDiscord"), "https://discord.gg/frago"],
  ] as const;

  return (
    <>
      <p>{t("panel.aboutIntro")}</p>
      <p className="text-(--muted)">{t("panel.aboutDisclaimer")}</p>
      <div className="text-xs leading-relaxed">
        {t("panel.rightsNotice")}{" "}
        <a
          href="https://github.com/SaltApocalypse/frago-dossier/issues/new"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-(--ice) hover:underline"
        >
          GitHub Issues <ExternalLink size={12} />
        </a>
      </div>
      <SectionLabel>{t("panel.links")}</SectionLabel>
      <ul>
        {links.map(([label, href]) => (
          <li key={href}>
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-2 border-b border-(--line) py-2 text-(--accent) hover:text-(--ice)"
            >
              {label}
              <ExternalLink size={14} />
            </a>
          </li>
        ))}
      </ul>
    </>
  );
}

export function SidePanel(props: SidePanelProps) {
  const { t } = useTranslation();
  const [active, setActive] = useState<"profile" | "settings" | "about">("profile");

  return (
    <div className="dossier-editor" data-page={active}>
      <TabRail
        label={t("dossier.title")}
        side="right"
        dock={{
          edge: "left",
          decorated: true,
          openLabel: t("panel.openEditor"),
          closeLabel: t("panel.close"),
        }}
        active={active}
        onChange={setActive}
        heading={
          <h2 className="font-mono font-medium tracking-widest text-(--ice) uppercase">
            {t(`panel.${active}`)}
          </h2>
        }
        tabs={[
          {
            id: "profile",
            label: t("panel.profile"),
            icon: <User size={18} />,
            content: <Profile {...props} />,
          },
          {
            id: "settings",
            label: t("panel.settings"),
            icon: <Settings size={18} />,
            content: <SettingsPage />,
          },
          { id: "about", label: t("panel.about"), icon: <Info size={18} />, content: <About /> },
        ]}
      />
    </div>
  );
}
