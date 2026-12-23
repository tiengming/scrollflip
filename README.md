# ScrollFlip

在任意网页上，一键在顶部与底部之间往返的 Firefox 悬浮按钮。

大多数「回到顶部」按钮只做单向。ScrollFlip 是一个双向的小控件：页面在顶部时，它指向下方，点一下滑到底部；只要你离开了顶部，它就翻转为向上，点一下平滑回到顶部。它还会根据你的阅读方向自动隐藏、显示阅读进度，并记住你对每个站点的偏好。

## 特性

- **双向按钮**：一键到底 / 一键回顶，状态随滚动实时翻转
- **六套自绘主题**：Aurora 极光、Ink 墨、Ember 余烬、Mint 薄荷、Neon 霓虹、Paper 纸，每套有成对的上下图标与明暗配色
- **三档动效强度**：克制、流动、鲜活；尊重系统的「减少动态效果」
- **四种滚动动画**：立即、干脆、顺滑、悠然
- **自动隐藏**：常显、智能、极简三种模式，可选「顶部也隐藏」
- **位置自定义**：四角锚定 + 水平/垂直偏移
- **细节**：进度环、悬停提示、长按去另一端、键盘快捷键、分站点开关
- **轻**：无网络请求、无分析、无远程代码，只申请 `storage` 权限

## 开发

```bash
pnpm install
pnpm dev        # 启动 Firefox 并加载扩展
pnpm build      # 产出 .output/firefox-mv3
pnpm test       # Vitest
pnpm lint       # Biome
pnpm typecheck
pnpm check:tokens   # 反硬编码：组件 CSS 只能用设计令牌
```

手动加载：`about:debugging` → 「此 Firefox」→ 「临时载入附加组件」→ 选择 `.output/firefox-mv3/manifest.json`。

## 设计与令牌

所有颜色、间距、圆角、时长、缓动都定义在 `src/styles/tokens/` 与 `src/styles/themes/`，组件 CSS 只允许引用 `--sf-*` 变量。主题与强度不写特效分支，只切换令牌：

- `src/styles/themes/`：六套主题的语义色（`light-dark()` 自动适配明暗）
- `src/styles/tokens/intensity.css`：三档强度覆盖动效令牌
- `scripts/check-tokens.ts` 在 CI 中阻止硬编码

图标全部自绘（`src/fab/icons/`），动画只用 `transform` / `opacity` / `stroke-dashoffset`。

## 结构

```
entrypoints/   content / background / popup / options
src/core/      设置、滚动引擎、状态机、i18n（纯 TS，可单测）
src/fab/       悬浮按钮、图标、Shadow DOM 宿主、控制器
src/ui/        设置页与弹窗共用的 Preact 组件
src/styles/    令牌、主题、强度与页面样式
docs/          设计与实现计划（docs/superpowers）、AMO 材料
```

## 隐私

不收集、不传输任何数据。设置保存在浏览器本地（如启用 Firefox Sync 则只同步到用户自己的账户）。详见 [PRIVACY.md](./PRIVACY.md)。

## 发布

```bash
pnpm icons
pnpm build
pnpm web-ext:lint
pnpm check:size
pnpm zip
```

把 `.output/*.zip` 上传到 [AMO 开发者中心](https://addons.mozilla.org/developers/)。扩展 ID 为 `scrollflip@tieng.dev`（首次上传前可改，上传后不可变）。商店文案、隐私问卷与截图清单见 `docs/amo/listing.md`。
