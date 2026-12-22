// embed.js 是同步执行的经典脚本，资源相对于脚本地址解析。
const script = document.currentScript as HTMLScriptElement | null;
const base = import.meta.env.BASE_URL === "./" && script?.src
  ? new URL("./", script.src).href
  : import.meta.env.BASE_URL;

export function assetUrl(path: string) {
  return `${base}${path}`;
}
