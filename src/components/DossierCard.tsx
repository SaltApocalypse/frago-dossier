import { useLayoutEffect, useRef, type RefObject } from "react";
import { useTranslation } from "react-i18next";

import { getCardLayout, getNicknameMode, type DossierData } from "../data/dossier";
import { getGameVersion } from "../data/gameVersions";
import { getLogoStyle } from "../data/logoStyles";
import { getRank } from "../data/ranks";
import { fitNickname } from "../lib/nickname";
import { GameVersionPlate } from "./GameVersionPlate";
import { RankStatusPlate } from "./RankStatusPlate";

export interface DossierCardProps {
  data: DossierData;
  cardRef?: RefObject<HTMLElement | null>;
}

export function DossierCard({ data, cardRef }: DossierCardProps) {
  const { t } = useTranslation();
  const version = getGameVersion(data.gameVersion);
  const nameRef = useRef<HTMLSpanElement>(null);
  const layout = getCardLayout(data.layout);
  const mode = getNicknameMode(data.nicknameMode);

  useLayoutEffect(() => {
    const name = nameRef.current!;
    const update = () => fitNickname(name);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(name.closest(".dossier-card")!);
    document.fonts.addEventListener("loadingdone", update);
    return () => {
      observer.disconnect();
      document.fonts.removeEventListener("loadingdone", update);
    };
  }, [data.nickname, layout, mode]);

  return (
    <section
      ref={cardRef}
      aria-label={t("dossier.title")}
      className="dossier-card font-primary"
      data-layout={layout}
    >
      <div className="dossier-face">
        <section className="dossier-identity" aria-label={t("dossier.nickname")}>
          <img src={data.avatar} alt="" className="dossier-avatar" />
          <div className="min-w-0">
            <div className="dossier-label font-mono">{t("dossier.nickname")}</div>
            <span
              ref={nameRef}
              className="dossier-name"
              title={data.nickname}
              data-fit={mode}
            />
          </div>
        </section>

        <div className="dossier-art" data-art={version.id}>
          <img src={version.background} alt="" className="dossier-ship" />
          <img src={getLogoStyle(data.logoStyle).src} alt="Fragmentary Order" className="dossier-logo" />
        </div>

        <RankStatusPlate rank={getRank(data.rank)} />
        <GameVersionPlate version={version} />

        <div className="dossier-credit font-mono">
          <span className="dossier-source">FRAGO DOSSIER</span>
          <span className="dossier-stamp font-primary">
            <span aria-hidden="true" />
            {t("dossier.fanMade")}
          </span>
        </div>
      </div>
    </section>
  );
}
