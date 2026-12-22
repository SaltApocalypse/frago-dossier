// 按字素切分，避免把组合文字或 emoji 拆开。
const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });

function largestFit(max: number, fits: (value: number) => boolean) {
  let low = 0;
  let high = max;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if (fits(mid)) low = mid;
    else high = mid - 1;
  }
  return low;
}

// 在已经排好的一行上量取各段宽度，优先选择接近中点的自然断点。
function splitName(el: HTMLElement, text: string, width: number) {
  const node = el.firstChild!;
  const range = document.createRange();
  const suffix = text.search(/#\d+$/);
  let bestScore = Infinity;
  let best = "";
  for (const { index } of segmenter.segment(text)) {
    if (!index) continue;
    const left = text.slice(0, index).trimEnd();
    const right = text.slice(index).trimStart();
    if (!left || !right) continue;
    range.setStart(node, 0);
    range.setEnd(node, left.length);
    const a = range.getBoundingClientRect().width;
    if (a > width) break;
    range.setEnd(node, text.length);
    range.setStart(node, text.length - right.length);
    const b = range.getBoundingClientRect().width;
    if (b > width) continue;
    const natural = /[\s_\-\]】]$/.test(text.slice(0, index)) || /^[\s#]/.test(text.slice(index));
    const camelCase = /[a-z]$/.test(left) && /^[A-Z]/.test(right);
    const insideSuffix = suffix >= 0 && index > suffix;
    const penalty = natural ? 0 : camelCase ? 0.12 : 0.3;
    const score = Math.max(a, b) + width * (insideSuffix ? 1 : penalty);
    if (score < bestScore) {
      bestScore = score;
      best = left + "\n" + right;
    }
  }
  return best;
}

/** 预览、嵌入和导出的快照都从完整昵称和当前卡面字号重新计算。 */
export function fitNickname(el: HTMLElement) {
  const full = el.title.replace(/[\r\n\t]/g, " ");
  el.style.fontSize = "";
  el.removeAttribute("data-wrapped");
  el.textContent = full;
  const width = el.clientWidth;
  const fits = () => el.scrollWidth <= width;
  if (!width || fits()) return;

  const style = getComputedStyle(el);
  const max = parseFloat(style.fontSize);
  const min = el.dataset.fit === "fixed" ? max : parseFloat(style.getPropertyValue("--name-min"));
  function grow() {
    const steps = largestFit(Math.floor((max - min) * 2), (step) => {
      el.style.fontSize = min + step / 2 + "px";
      return fits();
    });
    el.style.fontSize = min + steps / 2 + "px";
  }

  el.style.fontSize = min + "px";
  if (fits()) return grow();

  const twoLines = el.dataset.fit === "auto";
  if (twoLines) {
    const split = splitName(el, full, width);
    el.setAttribute("data-wrapped", "");
    if (split) {
      el.textContent = split;
      if (fits()) return grow();
    }
  }

  // 极长昵称优先保留首尾。两行分别利用可用宽度，省略号只出现一次。
  const chars = Array.from(segmenter.segment(full), ({ segment }) => segment);
  const suffixLength = full.match(/#\d+$/)?.[0].length ?? 0;
  const crop = (count: number) => {
    const end = Math.max(Math.floor(count / 2), Math.min(count - 1, suffixLength));
    const head = chars.slice(0, count - end).join("").trimEnd();
    const tail = chars.slice(chars.length - end).join("").trimStart();
    return head + (twoLines ? "…\n" : "…") + tail;
  };
  const count = largestFit(chars.length - 1, (n) => {
    el.textContent = crop(n);
    return fits();
  });
  el.textContent = crop(count);
}
