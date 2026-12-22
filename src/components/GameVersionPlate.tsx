import type { GameVersion } from "../data/gameVersions";

export function GameVersionPlate({ version }: { version: GameVersion }) {
  return (
    <div data-version={version.id} className="dossier-plate dossier-version">
      <img src={version.badge} alt="" className="dossier-icon" />
      <span>{version.name}</span>
    </div>
  );
}
