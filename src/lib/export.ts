import { toPng } from "html-to-image";
import { fitNickname } from "./nickname";

export async function exportCard(card: HTMLElement) {
  // 在屏幕外重新排版，让容器查询始终使用完整卡面，也避免导出中途的编辑影响图片。
  const frame = document.createElement("div");
  frame.inert = true;
  frame.style.cssText = "position:fixed;right:100%;top:0;width:920px";
  const snapshot = card.cloneNode(true) as HTMLElement;
  frame.append(snapshot);
  document.body.append(frame);
  try {
    await Promise.all([...snapshot.querySelectorAll("img")].map((img) => img.decode()));
    await document.fonts.ready;
    const name = snapshot.querySelector<HTMLElement>(".dossier-name");
    if (name) fitNickname(name);
    const dataUrl = await toPng(snapshot, {
      pixelRatio: 2,
      backgroundColor: "#0e1116",
    });
    if (!dataUrl.startsWith("data:image/png")) throw new Error("PNG encoding failed");
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = "frago-dossier.png";
    link.click();
  } finally {
    frame.remove();
  }
}
