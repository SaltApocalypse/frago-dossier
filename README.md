# frago-dossier

Frago / Fragmentary Order 风格名片生成器 —— **FRAGO // DOSSIER GENERATOR**。

## 技术栈

- Vite 8 + React 19 + TypeScript
- TanStack Router（单路由）
- [Blue Mars v0.2.0](https://github.com/SaltApocalypse/salta-theme-blue-mars/tree/v0.2.0) React 组件库 + Tailwind CSS v4
- Web Component 嵌入（`<frago-card>` + `embed.js`，Shadow DOM 隔离）
- i18next / react-i18next（中 / 英）
- Zustand（选项状态 + localStorage 持久化）
- IBM Plex Sans / Mono（`@fontsource`，仅 Latin 子集）

## 名片和设置

- 在「资料」面板编辑昵称、头像、军衔和游戏版本。悬停可预览面板，点击可固定，移动端直接点击打开。点击空白处、名片预览、关闭按钮或按 Esc 可收起面板。横屏时面板内部可以滚动。
- 编辑面板停靠在屏幕左侧，展开时标签随面板滑到右侧，收起后图标栏保留在屏幕左侧。悬停或点击标签可展开，触屏可从标签向右滑动展开、从面板向左滑动收起。设置页仅提供语言选择。
- 军衔支持 Tier I–V，默认为 Tier V / FOUNDATION。徽章、军衔文字与渐变色同步变化。
- 默认版本 FOUNDERS 使用 Prime Batch 背景和徽章。CANDIDATES 使用项目自制的无人机背景和已有的版本徽章。
- 在「游戏版本」下方展开「样式设计」，通过「名片布局」缩略图切换版式。「经典档案」将资料放在飞船上方，「分栏证件」将资料放在左侧，「全景海报」使用全幅背景，资料位于底部。默认、重置和读取缺少布局信息的旧名片时均使用「经典档案」。
- 「Logo 样式」可选择第二行 ORDER 居中或左对齐，默认居中。Logo 在「分栏证件」中位于插图顶部中央，其他布局中位于插图左上角。切换布局会保留资料和 Logo 样式，所有选择会随名片保存，并应用于 PNG 和嵌入代码。
- 「样式设计 → 昵称适配」默认使用「智能适配」，先缩小字号，达到下限仍放不下时尝试分成两行。「强制单行」只缩小字号，「固定字号」始终使用当前布局的默认字号并保持一行。空间仍不足时从中间省略，尽量保留末尾编号。原始昵称保持完整，PNG 导出按标准卡面重新计算。
- 三种布局均按名片自身宽度调整排版，固定显示琥珀色「非官方同人名片」标识。窄栏下「分栏证件」的标识移到卡片底部，「经典档案」省略 FRAGO DOSSIER 署名。
- 「导出 PNG」按 920 × 418 的桌面布局以 2 倍分辨率生成 `frago-dossier.png`（1840 × 836 像素），与当前预览宽度无关。
- 「设置」可切换中文和英文。「关于」包含免责声明、反馈入口和相关链接。
- 浏览器使用 `localStorage` 保存名片（`frago-dossier:v1`）和语言（`frago-dossier:lang`）。存储受限或空间不足时，页面仍可编辑和导出。看到保存提示后，请在刷新前导出名片。

## 开发与测试

建议使用 Node.js 24 和 pnpm。

```bash
pnpm install --frozen-lockfile
pnpm generate     # 生成 src/routeTree.gen.ts
pnpm build:embed  # 本地调试嵌入功能时运行
pnpm dev          # http://localhost:3100/frago-dossier/
```

路由树由 TanStack Router 生成，已加入 `.gitignore`。`pnpm dev` 和 `pnpm build` 均会自动生成它。

```bash
pnpm lint
pnpm exec playwright install chromium --only-shell  # 首次测试时安装浏览器
pnpm test
```

`pnpm test` 构建生产版本，在本地 4173 端口启动预览并运行 Chromium 测试。测试涵盖资料恢复、跨源嵌入、窄栏和横屏布局、PNG 导出、受限存储和失败提示。

## 构建

运行 `pnpm build` 生成路由树、执行类型检查、构建嵌入脚本和主应用。部署目录为 `dist/`，资源前缀为 `/frago-dossier/`。修改前缀时需同步更新 `vite.config.ts` 和 `src/router.tsx`。

## 嵌入（Web Component）

在资料面板点击「嵌入代码」，复制生成的完整代码到宿主页。以下是结构示例。

```html
<script src="https://lab.salta.top/frago-dossier/embed.js" defer></script>
<frago-card data="..."></frago-card>
```

- 嵌入代码保存的是生成时的名片快照。上传的头像会作为 Data URL 包含在代码中，无需单独托管。代码越长，通常意味着头像文件越大。请只使用愿意公开的图片。
- 使用 Shadow DOM 隔离样式。嵌入组件根据浏览器语言显示中英文，不读写宿主站点的本地存储，也不会修改宿主文档的语言。
- CSS 和字体内联在脚本中。默认头像、军衔和版本素材由生成器站点提供。发布到其他站点时，请从已部署的生成器复制代码，以免引用本地开发地址。
- `pnpm build:embed` 生成 `dist-embed/embed.js` 并自动复制到 `public/embed.js`。修改卡面后需重新运行该命令更新本地嵌入预览。全量构建会将其一并打包到 `dist/embed.js`。

## Blue Mars 组件库

项目通过 Git 标签依赖 `@salta/theme-blue-mars`，与 Teriri-Blocks 引用 Papercut 的方式一致。`package.json` 指向 `git+ssh://git@github.com/SaltApocalypse/salta-theme-blue-mars.git#v0.2.0`，`pnpm-lock.yaml` 锁定对应的提交。安装时无需在相邻目录克隆主题仓库，也无需启动 Gallery。

- 生成器从 `@salta/theme-blue-mars/dist` 导入预编译组件和类型声明。`src/main.tsx` 在编辑器样式前加载 `@salta/theme-blue-mars/style.css`。
- Blue Mars v0.2.0 已内置 TabRail 停靠和滑动动画，项目直接使用发布版本，无需本地补丁。
- 根路由使用 `Theme`，编辑区使用 `TabRail`、`Field`、`Input`、`FileButton`、`ToolButton`、`Dropdown`、`ActionRow` 和 `Button`。语言、军衔和游戏版本均使用 `Dropdown`。
- 「样式设计」使用 `Disclosure` 折叠栏，布局和 Logo 缩略图共用 `Choice`。布局选项在 `src/data/dossier.ts` 中定义，卡面布局由 `src/dossier.css` 控制。Logo 资源集中在 `src/data/logoStyles.ts`，首项为缺省样式。
- 嵌入弹窗使用 `Modal`、`Button` 和 `Alert`，配合原生只读多行文本框展示完整代码并保留复制失败提示。
- `src/editor.css` 处理侧栏定位、各页高度和窄屏布局。TabRail 的 `side` 和 `dock` 控制标签方向和开合交互。v0.2.0 的下拉菜单只接收文本，军衔选项的颜色、图标由 `RANKS` 按相同顺序提供。升级组件库后需复测菜单和页签。
- `DossierCard`、军衔牌和游戏版本牌是名片内容。预览、PNG 导出与 `embed.js` 共享卡面样式和字体，嵌入脚本不加载编辑器的组件或主题样式。

升级时修改 `package.json` 中的标签，运行 `pnpm install` 更新锁文件，再运行 `pnpm lint` 和 `pnpm test`。

## 挂载到 lab.salta.top

1. `pnpm build`。
2. 将 `dist/*` 复制到 `SaltLab-Lab/public/frago-dossier/`。
3. 推送 `SaltLab-Lab` 的 `main` → GitHub Actions → `https://lab.salta.top/frago-dossier/`。

主题在构建时已打包进静态资源，Lab 仓库不需要安装主题依赖。

## 素材与版权

- 字体：IBM Plex（SIL OFL，开源），通过 `@fontsource` 打包。
- CANDIDATES 背景 [candidates-art.webp](public/assets/candidates-art.webp) 为本项目用内置 ImageGen 生成的非官方配图。
- 本项目与 Cor3 / Fragmentary Order 官方无任何关联，亦未获得其认可或赞助。游戏及相关商标、素材与知识产权均归原权利人所有（Fragmentary Order / Rant Studio）。

<details>
<summary>CANDIDATES 背景生成提示词</summary>

原创科幻名片横幅背景，超宽 3:1 构图。近黑色背景，左侧三分之一留暗色负空间。画面中心稍偏右，一艘银灰色未来侦察无人机迎面悬浮，左右对称的折角机翼，精密工业机械细节，冰青色细线勾勒轮廓，背后微弱的青色斜向扫描光束和细密斜纹，边缘渐隐入黑。主体紧凑，垂直居中，适合手机居中裁切。克制的军事科幻概念设计，无文字、标志、边框和水印。

</details>
