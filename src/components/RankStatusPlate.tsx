import type { Rank } from "../data/ranks";

/** 把 6 位 hex 转成带透明度的 rgba，用于军衔专属渐变 */
function withAlpha(hex: string, alpha: number) {
  const value = hex.replace("#", "");
  const r = Number.parseInt(value.slice(0, 2), 16);
  const g = Number.parseInt(value.slice(2, 4), 16);
  const b = Number.parseInt(value.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function RankStatusPlate({ rank }: { rank: Rank }) {
  return (
    <div
      data-rank={rank.id}
      className="dossier-plate dossier-rank"
      style={{ backgroundImage: `radial-gradient(100% 100% at bottom left, ${withAlpha(rank.color, 0.12)}, transparent)` }}
    >
      <div
        className="dossier-icon"
        style={{ backgroundImage: `linear-gradient(${withAlpha(rank.color, 0.2)}, transparent)` }}
      >
        <img src={rank.icon} alt="" />
      </div>
      <div>
        COR3.GG
        <div className="dossier-tier font-mono" style={{ color: rank.textColor ?? rank.color }}>
          {rank.name}
        </div>
      </div>
    </div>
  );
}
