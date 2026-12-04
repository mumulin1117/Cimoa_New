# Cimoa 排版字号收敛 — 给 Codex 的执行提示词

> 粘贴说明：新开一个 Codex 会话，把整段提示词粘进去。只做排版与字号收敛，**不动任何业务逻辑、不改路由、不改 Store、不改文案、不改颜色、不改图片资源**。与逻辑闭环那份是两件独立的事，不要混在一个会话里跑。

## 一、背景（已核查的事实，不要重新论证）

- 真机上字显得大、布局显得粗糙，原因已量化核查：**不是 viewport / rpx / WKWebView 被放大**（三处都正常），是设计 token 本身超标。
- 换算基准（375pt 宽 iPhone）：1rpx = 0.5pt。
- 主因 5 项：页面标题 36.3pt w800；人名 25.8–29.6pt w800；字重 700/800 泛滥（占字重声明约 63%）；卡片圆角 22–34pt；主按钮 57–59pt 高 + 18–20pt 字、Tab 栏 97.3pt + 安全区。
- 次因：Profile 简介用 Caveat 手写体 25.8pt 居中；标题字距 -0.035em、行高 1.04 过紧；按钮字号 12pt 与 20pt 并存。
- **正文、次要文字、行高、页边距本身正常，不动**：正文 15–17pt、次要 13–16pt、行高 1.35–1.5、页边距约 19pt。

## 二、目标：收敛成一张字号阶梯（冻结，不许自行发挥）

| 层级 | 目标字号 | 字重 | 行高 | 备注 |
|---|---|---|---|---|
| 导航大标题（仅 1 处） | 68rpx / 34pt | 800 | 1.1 | 只用于一级页面的大标题，不许每页都用 |
| 页面标题 | 56rpx / 28pt | 800 | 1.15 | Home / Events / Discover 顶部标题降到这里 |
| 卡片标题 / 人名 | 36–40rpx / 18–20pt | 700 | 1.2 | Discover 卡片名 59.16rpx、found 人名 51.5rpx 降到这里 |
| 正文 | 34rpx / 17pt | 400 | 1.45 | 已是现状，保持 |
| 次要文字 | 28rpx / 14pt | 400 | 1.4 | 已是现状，保持 |
| 说明 / 标签 / 状态 | 24rpx / 12pt | 500 | 1.3 | 标签、时间、角标统一到这里 |
| 按钮文字 | 34rpx / 17pt | 600 | — | 主按钮 40rpx、通用按钮 24rpx 统一到这里 |
| 主按钮高度 | 100rpx / 50pt | — | — | 118rpx / 114rpx 降到这里 |
| Tab 栏总高 | 166rpx / 83pt（含安全区） | — | — | 194.657rpx 降到这里；pill 高 98rpx / 49pt，圆角 32rpx / 16pt |
| 卡片圆角 | 28–32rpx / 14–16pt | — | — | 45–68rpx 降到这里；气泡圆角 32rpx / 16pt |
| 页面边距 | 32rpx / 16pt | — | — | 现状 38rpx 基本可留，不动也行 |
| 个人简介 Bio | 34rpx / 17pt，系统字体 | 400 | 1.5 | Caveat 手写体改回系统字体，左对齐 |

附加两条：
- 字重全项目只留三档：400 正文、600 强调、800 仅页面标题。删掉 750 这类非标准值；600 以下的次要文字一律降回 400。
- 标题字距从 -0.035em 放到 -0.01em，标题行高从 1.04 放到 1.15。

## 三、改动范围（按优先级，只改样式）

### P0 — 必改

1. **页面标题**：`pages/home/index.vue` 的 `.home-title`、`.home-subtitle`；`pages/events/index.vue` 的 `.events-title`；`pages/discover/index.vue` 顶部标题与 `components/DiscoverHeroHeader.vue` 的 `.discover-title`；`App.vue` 的 `.cimoa-title`。全部按上表“页面标题”档收敛。
2. **人名**：`components/DiscoverProfileCard.vue` 的 `.discover-name`（59.16rpx → 36–40rpx）；`pages/auto-match/found.vue` 的人名与 shared_title；`pages/profile/index.vue` 的人名与 `.profile-section-title`；`pages/messages/chat.vue` 的聊天对象名。全部降到“卡片标题 / 人名”档。
3. **字重收敛**：全项目搜索 `font-weight`，把 700/800 用在正文、次要文字、标签、按钮上的全部降档（正文 400、按钮 600、仅页面标题留 800）；删掉 750。
4. **按钮**：主按钮高度 118rpx / 114rpx → 100rpx，文字 40rpx / 36rpx → 34rpx，字重 700 → 600；`App.vue` 的 `.cimoa-button` 文字 24rpx → 34rpx（与主按钮统一），高度 86rpx → 100rpx。
5. **圆角**：卡片圆角 45–68rpx → 28–32rpx；气泡圆角 → 32rpx；Tab 栏 pill 圆角 → 32rpx。只改数值，不改布局结构。
6. **Tab 栏**：`App.vue` 里 `--app-main-tab-bar-height` 从 194.657rpx → 166rpx（含安全区）；pill 高度 → 98rpx。

### P1 — 同批做

7. **简介**：`pages/profile/index.vue` 的 `.profile-bio`：字体从 `'Caveat', cursive` 改回系统字体，字号 51.527rpx → 34rpx，字重 600 → 400，行高 1.25 → 1.5，对齐方式居中 → 左对齐。
8. **标题字距与行高**：全项目标题类（letter-spacing -0.03em / -0.035em）放到 -0.01em；标题行高 1.04–1.08 放到 1.15。
9. **头像/图标**：连接头像 148.855rpx → 120rpx；资料头像 229.008rpx → 180rpx；顶部圆形按钮 103.053rpx → 88rpx。只改尺寸，不改位置与点击逻辑。

### 不做（冻结）

- 不改任何 JS / Store / 路由 / 文案 / 颜色 / 图片。
- 不改正文、次要文字字号与行高（已正常）。
- 不改页边距以外的布局结构（不重排、不改 flex/grid 结构）。
- 不碰 `touch-policy` 的 `--app-touch-scale`（375 宽机型 +5% 的小幅影响，留待真机验收时再看）。
- 不改 Anton / Permanent Marker / Playfair Display 的字体声明（只核查到 Caveat 被实际使用，其余未确认用途，不动）。
- 不做真机测试、不跑模拟器；只做本地构建验证。

## 四、执行顺序（一次只动一类，改完即验）

1. 标题与人名（P0 第 1、2 条）→ 跑三项检查 → 本地提交。
2. 字重与按钮（P0 第 3、4 条）→ 跑三项检查 → 本地提交。
3. 圆角与 Tab 栏（P0 第 5、6 条）→ 跑三项检查 → 本地提交。
4. 简介、字距、头像（P1 第 7、8、9 条）→ 跑三项检查 → 本地提交。

## 五、收尾检查（每阶段必跑）

```bash
corepack pnpm check:conventions
git diff --check
corepack pnpm build:h5
```

只做本地 Git 提交，不执行 push，不改远端。每阶段结束各提交一次，提交信息写清阶段号与改动类（如 `typography: page titles 72rpx -> 56rpx`）。

## 六、回执格式

改完后按以下格式回我，不要只说“改完了”：

```
改动文件列表：（每阶段列出文件 + 改了哪几处数值）
三项检查结果：（每阶段的 check:conventions / git diff --check / build:h5 各自通过或报错原文）
4 个本地提交 SHA：
验收清单：
- [ ] Home / Events / Discover 标题均为 56rpx / 28pt w800
- [ ] Discover 卡片名、found 人名、Profile 人名均为 36–40rpx / 18–20pt w700
- [ ] 全项目无 750 字重；正文无 700/800
- [ ] 主按钮高 100rpx、文字 34rpx w600；通用按钮与主按钮字号一致
- [ ] 卡片圆角 28–32rpx；气泡 32rpx；Tab 栏总高 166rpx
- [ ] Profile 简介为系统字体 34rpx / 17pt w400 左对齐
- [ ] 标题字距 -0.01em、行高 1.15
- [ ] 构建通过，无新增警告与报错
阻塞项：（如有，写清文件与原因）
```

## 七、参考依据

- 量化核查结论：标题/人名/字重/圆角/按钮五处超标是主因，正文与边距正常，渲染层无放大。
- 主屏实测值（375pt 基准）：Home 标题 36.3pt w800、Discover 卡片名 29.6pt w800、found 人名 25.8pt w800、主按钮 57–59pt、Tab 栏 97.3pt + 安全区、卡片圆角 22–34pt、Profile 简介 Caveat 25.8pt。
