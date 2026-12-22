import { createServer } from "node:http";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";

function openProfile(page: Page) {
  return page.getByRole("tab", { name: "资料" }).click();
}

function blockStorage() {
  Object.defineProperty(window, "localStorage", {
    get() {
      throw new DOMException("Blocked", "SecurityError");
    },
  });
}

async function downloadCard(page: Page) {
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "导出 PNG" }).click();
  const file = await pending;
  expect(file.suggestedFilename()).toBe("frago-dossier.png");
  const png = await readFile(await file.path());
  expect(png.toString("ascii", 1, 4)).toBe("PNG");
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1840, 836]);
  return png;
}

test("编辑、刷新、跨站嵌入和窄栏排版", async ({ page }) => {
  await page.goto("./");
  await openProfile(page);
  await page.getByRole("textbox", { name: "昵称" }).fill("Scout-测试");
  await page.locator("input[type=file]").setInputFiles("public/assets/candidates-badge.png");
  await page.getByRole("button", { name: "军衔" }).click();
  await page.getByRole("button", { name: /FORERUNNER/ }).click();
  await page.getByRole("button", { name: "游戏版本" }).click();
  await page.getByRole("button", { name: "CANDIDATES" }).click();
  await page.getByText("样式设计").click();
  await page.getByRole("button", { name: "分栏证件" }).click();
  await page.getByRole("button", { name: "左对齐" }).click();
  await page.getByRole("button", { name: "昵称适配" }).click();
  await page.getByRole("button", { name: "强制单行" }).click();
  await page.reload();
  await expect(page.getByRole("region", { name: "名片", exact: true })).toHaveAttribute("data-layout", "split");
  await expect(page.locator("[data-rank]")).toHaveAttribute("data-rank", "forerunner");
  await expect(page.locator("[data-version]")).toHaveAttribute("data-version", "candidates");
  await expect(page.getByAltText("Fragmentary Order")).toHaveAttribute(
    "src",
    /prime-batch-wordmark\.svg$/
  );
  await openProfile(page);
  await page.getByRole("button", { name: "嵌入代码" }).click();
  const snippet = await page.getByRole("dialog").getByRole("textbox").inputValue();

  await page.addInitScript(blockStorage);
  // 用独立端口提供宿主页，真实加载预览服务器上的脚本和全部素材。
  await using host = createServer((_req, res) => {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.end(
      `<!doctype html><html lang="fr"><body><div style="width:320px">${snippet}</div></body></html>`
    );
  });
  host.listen(0, "127.0.0.1");
  await once(host, "listening");
  const address = host.address();
  if (!address || typeof address === "string") throw new Error("Missing host port");
  await page.goto(`http://127.0.0.1:${address.port}/`);
  const card = page.locator("frago-card");
  const dossier = card.getByRole("region", { name: "名片", exact: true });
  await expect(dossier).toHaveAttribute("data-layout", "split");
  await expect(card.getByText("非官方同人名片")).toBeVisible();
  const nickname = card.getByText("Scout-测试");
  await expect(nickname).toBeVisible();
  await expect(nickname).toHaveAttribute("data-fit", "single");
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  await expect(card.locator("[data-rank]")).toHaveText(/FORERUNNER/);
  await expect(card.locator("img").first()).toHaveAttribute("src", /^data:image/);
  await expect(card.locator('img[src$="candidates-art.webp"]')).toBeVisible();
  const logo = card.getByAltText("Fragmentary Order");
  await expect(logo).toHaveAttribute("src", /prime-batch-wordmark\.svg$/);
  await card
    .locator("img")
    .evaluateAll((images) =>
      Promise.all(images.map((image) => (image as HTMLImageElement).decode()))
    );
  await expect(card.locator("[data-version]")).toHaveText("CANDIDATES");
  await card.evaluate((el) => {
    el.parentElement!.style.width = "920px";
  });
  await expect(dossier).toHaveCSS("width", "920px");
  await expect(dossier).toHaveCSS("height", "418px");
  // 旧嵌入代码没有布局和 Logo 选项，仍要保留资料。
  const legacy = Buffer.from(JSON.stringify({ nickname: "Legacy" })).toString("base64url");
  await card.evaluate((el, value) => el.setAttribute("data", value), legacy);
  await expect(card.getByText("Legacy")).toBeVisible();
  await expect(card.getByText("Legacy")).toHaveAttribute("data-fit", "auto");
  await expect(dossier).toHaveAttribute("data-layout", "classic");
  expect(await card.getByText("Legacy").evaluate((el) => el.clientWidth)).toBeGreaterThan(400);
  await expect(logo).toHaveAttribute("src", /prime-batch-wordmark-centered\.svg$/);
  const unknown = Buffer.from(JSON.stringify({ layout: "unknown", nickname: "Pilot", nicknameMode: "bad" })).toString("base64url");
  await card.evaluate((el, value) => el.setAttribute("data", value), unknown);
  await expect(card.getByText("Pilot")).toBeVisible();
  await expect(card.getByText("Pilot")).toHaveAttribute("data-fit", "auto");
  await expect(dossier).toHaveAttribute("data-layout", "classic");
  const adaptive = Buffer.from(JSON.stringify({
    nickname: "[FRAGO] 火星先遣队#0721",
    layout: "split",
  })).toString("base64url");
  await card.evaluate((el, value) => el.setAttribute("data", value), adaptive);
  const name = card.locator(".dossier-name");
  await expect(name).toHaveText("[FRAGO] 火星先遣队#0721");
  await card.evaluate((el) => { el.parentElement!.style.width = "343px"; });
  await expect(name).toHaveAttribute("data-wrapped", "");
  await card.evaluate((el) => { el.parentElement!.style.width = "920px"; });
  await expect(name).not.toHaveAttribute("data-wrapped", "");
});

test("长昵称按宽度缩放、换行或保留首尾，三种模式独立导出", async ({ page }) => {
  await page.goto("./");
  await openProfile(page);
  const input = page.getByRole("textbox", { name: "昵称" });
  const name = page.locator(".dossier-name");
  const mode = page.getByRole("button", { name: "昵称适配" });
  const fontSize = () => name.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  await page.getByText("样式设计").click();
  await page.getByRole("button", { name: "分栏证件" }).click();
  await expect(mode).toHaveText("智能适配");
  const normal = await fontSize();
  await input.fill("远征先遣队第七中队长");
  expect(await fontSize()).toBeLessThan(normal);
  await expect(name).toHaveText("远征先遣队第七中队长");
  const full = "[COR3] FragmentaryOrder_Apocalypse#0721";
  await input.fill(full);
  await expect(name).toHaveAttribute("data-wrapped", "");
  expect((await name.innerText()).replace("\n", "")).toBe(full);
  const auto = await downloadCard(page);
  await mode.click();
  await page.getByRole("button", { name: "强制单行" }).click();
  await expect(name).toHaveText(/^\[COR3\].*….*#0721$/);
  expect(await fontSize()).toBe(18);
  const single = await downloadCard(page);
  expect(single.equals(auto)).toBe(false);
  await mode.click();
  await page.getByRole("button", { name: "固定字号" }).click();
  expect(await fontSize()).toBe(normal);
  await expect(name).toHaveAttribute("title", full);
  expect((await downloadCard(page)).equals(single)).toBe(false);
  await page.getByRole("button", { name: "重置全部" }).click();
  await expect(mode).toHaveText("智能适配");
  await expect(name).toHaveText("FREEL");
  await page.getByRole("button", { name: "分栏证件" }).click();
  await page.setViewportSize({ width: 375, height: 812 });
  await input.fill("[FRAGO] 火星先遣队#0721");
  expect(await name.innerText()).toBe("[FRAGO]\n火星先遣队#0721");
  await input.fill("🧑🏽‍🚀银河系远征队第三营远征队第三营远征队#0721");
  expect(await name.innerText()).toMatch(/^🧑🏽‍🚀.*…\n.*#0721$/);
  expect(await name.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await input.fill(full);
  expect((await downloadCard(page)).equals(auto)).toBe(true);
});

test("样式设计默认折叠，Logo 对齐方式影响导出且可以重置", async ({ page }) => {
  await page.goto("./");
  await openProfile(page);
  const logo = page.getByAltText("Fragmentary Order");
  const summary = page.getByText("样式设计");
  const styles = page.getByRole("group", { name: "Logo 样式" });
  await expect(styles).toBeHidden();
  await expect(logo).toHaveAttribute("src", /prime-batch-wordmark-centered\.svg$/);
  await summary.press("Enter");
  const center = styles.getByRole("button", { name: "居中" });
  const left = styles.getByRole("button", { name: "左对齐" });
  await expect(center).toHaveAttribute("aria-pressed", "true");
  const centered = await downloadCard(page);
  await left.click();
  await expect(left).toHaveAttribute("aria-pressed", "true");
  await expect(logo).toHaveAttribute("src", /prime-batch-wordmark\.svg$/);
  await summary.click();
  await expect(styles).toBeHidden();
  expect((await downloadCard(page)).equals(centered)).toBe(false);
  await page.getByRole("button", { name: "重置全部" }).click();
  await expect(logo).toHaveAttribute("src", /prime-batch-wordmark-centered\.svg$/);
  expect((await downloadCard(page)).equals(centered)).toBe(true);
});

test("三种布局保留资料、避开同人标识，手机和桌面导出相同的完整 PNG", async ({ page }) => {
  await page.goto("./");
  await openProfile(page);
  await page.getByRole("textbox", { name: "昵称" }).fill("Long pilot nickname for layout testing");
  await page.getByText("样式设计").click();
  const choices = page.getByRole("group", { name: "名片布局" });
  const card = page.getByRole("region", { name: "名片", exact: true });
  const classic = choices.getByRole("button", { name: "经典档案" });
  await expect(classic).toHaveAttribute("aria-pressed", "true");
  const images: Buffer[] = [];
  for (const [name, id] of [["经典档案", "classic"], ["分栏证件", "split"], ["全景海报", "poster"]] as const) {
    await page.setViewportSize({ width: 1280, height: 900 });
    const button = choices.getByRole("button", { name });
    await button.click();
    await expect(button).toHaveAttribute("aria-pressed", "true");
    await expect(card).toHaveAttribute("data-layout", id);
    await expect(card.getByText(/Long pilot/)).toBeVisible();
    const desktop = await downloadCard(page);
    expect(images.some((image) => image.equals(desktop))).toBe(false);
    images.push(desktop);
    await page.setViewportSize({ width: 320, height: 650 });
    const stamp = card.getByText("非官方同人名片");
    await expect(stamp).toBeVisible();
    const box = (await stamp.boundingBox())!;
    for (const element of [card.locator("img").first(), card.getByAltText("Fragmentary Order")]) {
      const rect = (await element.boundingBox())!;
      expect(rect.x + rect.width < box.x || rect.y + rect.height < box.y || box.y + box.height < rect.y).toBe(true);
    }
    expect((await downloadCard(page)).equals(desktop)).toBe(true);
  }
  await page.getByRole("button", { name: "重置全部" }).click();
  await expect(classic).toHaveAttribute("aria-pressed", "true");
  await expect(card).toHaveAttribute("data-layout", "classic");
});

test("低高度横屏可以滚动到嵌入和复制按钮", async ({ page }) => {
  await page.setViewportSize({ width: 667, height: 320 });
  await page.goto("./");
  await openProfile(page);
  await page.getByText("样式设计").click();
  await page.getByRole("button", { name: "昵称适配" }).click();
  const fixed = page.getByRole("button", { name: "固定字号" });
  await fixed.scrollIntoViewIfNeeded();
  await expect(fixed).toBeInViewport({ ratio: 1 });
  await fixed.click();
  await page.getByRole("button", { name: "嵌入代码" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  const copy = dialog.getByRole("button", { name: "复制" });
  await copy.scrollIntoViewIfNeeded();
  await expect(copy).toBeInViewport({ ratio: 1 });
});

test("语言下拉框支持键盘选择、刷新保留和切回中文", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("./");
  await page.getByRole("tab", { name: "设置" }).click();
  const language = page.getByRole("button", { name: "语言" });
  await expect(language).toHaveText("中文");
  await expect(language).toHaveAttribute("aria-expanded", "false");
  await language.click();
  await expect(page.getByRole("button", { name: "中文" })).toHaveAttribute("data-selected", "true");
  const english = page.getByRole("button", { name: "English" });
  await expect(english).toBeInViewport({ ratio: 1 });
  await page.keyboard.press("Escape");
  await expect(language).toBeFocused();
  await language.press("ArrowUp");
  await expect(english).toBeFocused();
  await page.keyboard.press("Enter");
  const switched = page.getByRole("button", { name: "Language" });
  await expect(switched).toHaveText("English");
  await expect(page.getByText("UNOFFICIAL FAN-MADE")).toBeVisible();
  await expect(switched).toHaveAttribute("aria-expanded", "false");
  await page.reload();
  await page.getByRole("tab", { name: "Settings" }).click();
  await expect(switched).toHaveText("English");
  await switched.click();
  await expect(english).toHaveAttribute("data-selected", "true");
  await page.getByRole("button", { name: "中文" }).click();
  await expect(language).toHaveText("中文");
  await expect(page.locator("html")).toHaveAttribute("lang", "zh-CN");
});

test("存储被禁用时可编辑、切换语言和导出", async ({ page }) => {
  await page.addInitScript(blockStorage);
  await page.goto("./");
  await openProfile(page);
  await page.getByRole("textbox").fill("Pilot");
  await expect(page.getByText("Pilot")).toBeVisible();
  await expect(page.getByRole("status")).toContainText("无法保存");
  await downloadCard(page);
  await page.getByRole("tab", { name: "设置" }).click();
  await page.getByRole("button", { name: "语言" }).click();
  await page.getByRole("button", { name: "English" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await page.getByRole("tab", { name: "About" }).click();
  await expect(
    page.getByRole("link", { name: "Fragmentary Order official site" })
  ).toBeVisible();
});

test("存储空间不足时保留当前编辑并提示", async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException("Full", "QuotaExceededError");
    };
  });
  await page.goto("./");
  await openProfile(page);
  await page.getByRole("textbox").fill("Rover");
  await expect(page.getByText("Rover")).toBeVisible();
  await expect(page.getByRole("status")).toContainText("无法保存");
});

test("头像、导出和剪贴板异常会提示并允许继续操作", async ({ page }) => {
  await page.goto("./");
  await openProfile(page);
  await page.locator("input[type=file]").setInputFiles({
    name: "invalid.png",
    mimeType: "image/png",
    buffer: Buffer.from("invalid"),
  });
  await expect(page.getByRole("alert")).toContainText("无法读取头像");
  await page.evaluate(() => {
    HTMLCanvasElement.prototype.toDataURL = () => "data:,";
    Object.defineProperty(navigator, "clipboard", { value: undefined });
  });
  const button = page.getByRole("button", { name: "导出 PNG" });
  await button.click();
  await expect(page.getByRole("alert")).toContainText("PNG 导出失败");
  await expect(button).toBeEnabled();
  await page.getByRole("alert").getByRole("button").click();
  await page.getByRole("button", { name: "嵌入代码" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "复制" }).click();
  await expect(dialog.getByRole("alert")).toContainText("手动复制");
  await expect(dialog.getByRole("textbox")).toHaveValue(/<frago-card/);
});

test("Blue Mars 侧栏支持悬停、固定、键盘切换和收起", async ({ page }) => {
  await page.goto("./");
  const profile = page.getByRole("tab", { name: "资料" });
  const panel = page.getByRole("tabpanel", { name: "资料" });
  await expect(page.locator("[data-blue-mars]")).toBeVisible();
  await expect(panel).toBeHidden();
  await profile.hover();
  await expect(panel).toBeVisible();
  await page.mouse.move(800, 500);
  await expect(panel).toBeHidden();
  await profile.click();
  await page.mouse.move(800, 500);
  await expect(panel).toBeVisible();
  await page.mouse.click(1000, 80);
  await expect(panel).toBeHidden();
  await profile.hover();
  await expect(panel).toBeVisible();
  await profile.click();
  await profile.press("ArrowDown");
  await expect(page.getByRole("tab", { name: "设置" })).toBeFocused();
  await expect(page.getByRole("button", { name: "语言" })).toHaveText("中文");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("tabpanel")).toHaveCount(0);
  await page.keyboard.press("Home");
  await expect(panel).toBeVisible();
  await page.getByRole("button", { name: "关闭" }).click();
  await expect(panel).toBeHidden();
  await expect(profile).toBeFocused();
});

test("展开和收起时右侧标签全程贴住面板，窄屏也不跳位", async ({ page }) => {
  await page.goto("./");
  const editor = page.locator(".dossier-editor");
  for (const width of [1280, 375]) {
    await page.setViewportSize({ width, height: 812 });
    for (const opening of [true, false]) {
      const frames = await editor.evaluate(async (root, open) => {
        const panel = root.querySelector<HTMLElement>("[data-rail]")!;
        const tab = root.querySelector<HTMLButtonElement>('[role="tab"][aria-selected="true"]')!;
        const trigger = open ? tab : panel.querySelector<HTMLButtonElement>("header button")!;
        const measure = () => {
          const { x, y } = tab.getBoundingClientRect();
          return { x, y, gap: x - panel.getBoundingClientRect().right };
        };
        const start = measure();
        trigger.click();
        await new Promise(requestAnimationFrame);
        const slide = panel.parentElement!.getAnimations().find(
          (animation) => animation instanceof CSSTransition && animation.transitionProperty === "transform",
        )!;
        slide.pause();
        const duration = Number(slide.effect!.getComputedTiming().duration);
        const samples = [0, 0.2, 0.5, 0.8, 1].map((progress) => {
          slide.currentTime = duration * progress;
          return measure();
        });
        slide.finish();
        return { start, samples };
      }, opening);
      expect(frames.samples[0]!.x).toBeCloseTo(frames.start.x);
      for (const [index, frame] of frames.samples.entries()) {
        expect(frame.y).toBe(frames.start.y);
        expect(Math.abs(frame.gap)).toBeLessThanOrEqual(1.01);
        if (index) {
          const dx = frame.x - frames.samples[index - 1]!.x;
          expect(opening ? dx : -dx).toBeGreaterThan(0);
        }
      }
    }
  }
});

test("忽略旧停靠偏好，设置仅保留语言，右侧标签收起后仍可见", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("frago-dossier:rail-side", "left");
    localStorage.setItem("frago-dossier:rail-auto-hide", "true");
  });
  await page.goto("./");
  const tabs = page.getByRole("tablist");
  const panel = page.locator("[data-rail]");
  const settings = page.getByRole("tab", { name: "设置" });
  await expect(settings).toBeVisible();
  expect((await tabs.boundingBox())!.x).toBeLessThan(20);
  await settings.click();
  const options = page.getByRole("tabpanel", { name: "设置" });
  await expect(options.getByRole("button", { name: "语言" })).toBeVisible();
  await expect(options.getByRole("button")).toHaveCount(1);
  await expect(options.getByRole("checkbox")).toHaveCount(0);
  await expect(options).not.toContainText(/标签栏位置|靠边隐藏/);
  await expect(panel.locator("..")).toHaveCSS("transform", "none");
  const box = (await panel.boundingBox())!;
  expect(box.x).toBeLessThan(20);
  expect((await settings.boundingBox())!.x).toBeGreaterThanOrEqual(box.x + box.width - 1);
  for (const pseudo of ["::before", "::after"]) {
    expect(await tabs.evaluate((el, part) => getComputedStyle(el, part).display, pseudo)).not.toBe("none");
    expect(await tabs.evaluate((el, part) => getComputedStyle(el, part).backgroundImage, pseudo)).toContain("gradient");
  }
  await page.mouse.click(1000, 80);
  await expect(panel).toBeHidden();
  await expect(settings).toBeVisible();
  expect((await tabs.boundingBox())!.x).toBeLessThan(20);
});

test("触屏从图标栏向右滑动展开，从面板向左滑动收起", async ({ browser }) => {
  const page = await browser.newPage({ hasTouch: true, locale: "zh-CN", viewport: { width: 375, height: 812 } });
  const session = await page.context().newCDPSession(page);
  async function swipe(from: number, to: number, y: number) {
    await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: from, y }] });
    // 模拟手指逐渐减速，避免浏览器把下一次点按当成停止惯性滑动。
    for (const progress of [0.3, 0.6, 0.8, 0.92, 0.97, 0.99, 1]) {
      const x = from + (to - from) * progress;
      await session.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y }] });
    }
    await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  }
  await page.goto("./");
  const profile = page.getByRole("tab", { name: "资料" });
  const panel = page.locator("[data-rail]");
  await expect(profile).toBeVisible();
  await swipe(25, 160, 65);
  await expect(page.getByRole("textbox", { name: "昵称" })).toBeInViewport({ ratio: 1 });
  await expect(panel.locator("..")).toHaveCSS("transform", "none");
  await swipe(170, 12, 42);
  await expect(panel).toBeHidden();
  await expect(profile).toBeVisible();
  await profile.tap();
  await expect(page.getByRole("tabpanel", { name: "资料" })).toBeVisible();
  await page.close();
});

test("触屏点击面板外收起，重新打开后保留页签和资料", async ({ browser }) => {
  const page = await browser.newPage({ hasTouch: true, locale: "zh-CN", viewport: { width: 375, height: 812 } });
  await page.goto("./");
  const profile = page.getByRole("tab", { name: "资料" });
  const panel = page.getByRole("tabpanel");
  await profile.tap();
  await page.getByRole("textbox", { name: "昵称" }).fill("Pilot");
  await page.getByRole("tab", { name: "设置" }).tap();
  await page.getByRole("button", { name: "语言" }).tap();
  await expect(page.getByRole("button", { name: "English" })).toBeVisible();
  await page.touchscreen.tap(180, 760);
  await expect(panel).toBeHidden();
  await page.getByRole("tab", { name: "设置" }).tap();
  await expect(page.getByRole("button", { name: "语言" })).toHaveAttribute("aria-expanded", "false");
  await profile.tap();
  await expect(page.getByRole("textbox", { name: "昵称" })).toHaveValue("Pilot");
  await page.touchscreen.tap(180, 550);
  await expect(panel).toBeHidden();
  await page.close();
});

test("窄屏军衔菜单保留徽章和键盘选择，弹窗可以取消", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("./");
  await openProfile(page);
  const rank = page.getByRole("button", { name: "军衔" });
  await rank.press("ArrowDown");
  const first = page.getByRole("button", { name: /FORERUNNER/ });
  await expect(first).toBeFocused();
  await first.hover();
  await expect(first).toHaveCSS("background-image", /forerunner\.svg/);
  await expect(page.getByRole("button", { name: /FOUNDATION/ })).toBeInViewport({ ratio: 1 });
  await page.keyboard.press("Enter");
  await expect(page.locator("[data-rank]")).toHaveAttribute("data-rank", "forerunner");
  await page.getByRole("button", { name: "重置全部" }).click();
  await expect(page.locator("[data-rank]")).toHaveAttribute("data-rank", "foundation");

  const embed = page.getByRole("button", { name: "嵌入代码" });
  await embed.click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(embed).toBeFocused();
  await embed.click();
  await page.mouse.click(2, 2);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(embed).toBeVisible();
});
