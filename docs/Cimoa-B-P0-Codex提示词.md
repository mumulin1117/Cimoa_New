# Cimoa B 方案 P0 v2 — 给 Codex 的执行提示词（直接粘贴）

版本：v2（2026-12-01）｜v1 作废原因：v1 把语音当卖点喊（Voices / Voice Match / Reply with your voice），像个语音交友 App，与“在校园里慢慢认识一个人”的立意不匹配。
2026-12-01 补：UI 实现规格（新增“UI 规格总则”一节；有界面的 P0 项（第 1/2/6/7/8 项）与返工项（R1/R2/R4–R8）各补了 UI 落点；纯逻辑项如 Store 派生、Seed 自查无 UI 可写，不硬补）。

> 以下整段可直接粘给 Mac 上 Cimoa 项目里的 Codex。本提示词只做一件事：**按 v2 方向返工并补齐 P0**，不做真机测试、不送审、不改商店截图。真机联调与 WKWebView 验收是下一条独立指令。

---

工作目录：`/Users/linqian/Documents/Cimoa_New`

先完整阅读再动手，顺序不能省：
1. `AGENTS.md`
2. `DEVELOPMENT_CONVENTIONS.md`
3. `INTERACTION_CONVENTIONS.md`
4. `模板项目开发流程.md`（只看阶段 5：一次只做一个页面，Discover 是当前唯一 in_progress；做完先记 local passed，**不要标 verified**）
5. 设计依据：`docs/Cimoa-B-新交互UI流程.md`（v2，已放在项目 docs 目录下，就是这份设计全文；不要凭记忆改，不要按 v1 的文案改）

## 背景（一句话）

Cimoa 送审被判 4.3a，苹果电话说物料同质化、明显 dating、左滑右滑，4.3b 因素也有。本次 P0 v2 的目标不是换色换图，是把默认流程从“先看照片、左滑右滑”改成“**在校园里慢慢认识一个人：先听到一个人怎么介绍自己，再慢慢看到他长什么样**”。审核打开 App 30 秒内必须看到校园里的人和活动，看不到全屏大照片和滑动选人，也看不到任何“语音”标签。

## 冻结决定（执行中一律不许改，遇到冲突先停下报给用户）

1. 不新增路由：`src/pages.json` 不动。
2. Tab 不动：`src/config/navigation.js` 的 MAIN_TABS 顺序 Home → Discover → Events 不动；`src/components/CustomTabBar.vue` 不动。
3. 不改计费与核心数据：文字 / 语音介绍各 10 coins 不变；`complete_coin_spend`、金币账本、`src/stores/store.js`、`src/stores/transactions.js`、`src/stores/coinPackages.js` 不动；`drafts` / `requests` 数据模型不动。
4. 不删滑动代码：`src/utils/discoverSwipe.js`、`src/config/discoverDeck.js` 原样保留，只在 Photos 模式启用；默认视图不注册 pointer 手势、不加载卡片层。
5. 不改配色：`src/config/theme.json` 不动；主题色只来自 `src/config/theme.json` 映射的 CSS 变量。
6. 介绍音频派生只写一份：新建 `src/stores/voiceFeed.js`，**不要**同时往 `src/stores/selectors.js` 里再写一份。
7. 只做 P0（下面清单 1–9），P1 一律不做：不改 `join-success.vue`、不改认识新朋友排序、不改 onboarding 顺序与必填、不动 Profile 页自我介绍位置、不改 `profile.vue` 主按钮。
8. 不造假数据：没有真实自我介绍就不显示人的卡片，不许用占位波形、假音频、假报名人数填充；Seed 里 Chloe / Liam / Lina 若缺介绍，先报阻塞，不要自己编一条。
9. **用户可见文案禁令**：不许出现 Voices / Voice Match / Reply with your voice / 语音交友 / 语音社交 / 先听声音 / 百分比 / 解锁等词；照片用随听渐显，不许做进度条与百分比，不许写“先听完 / 还差多少”这类锁文案。内部标识（路由 `auto-match`、字段名 `voice_intro` 等）不改名，但绝不出现在用户文案里。
10. 只做本地 Git 提交，不执行 push，不改远端。

## UI 规格总则（本次新增：按设计文档执行，尺寸、动效、状态缺一不可）

设计依据 `docs/Cimoa-B-新交互UI流程.md`（v2）新增的“UI 实现规格”章（U0–U10）是本提示词的 UI 执行标准，与下面每项的 UI 落点一起读，不许凭感觉、不许用默认样式糊：

- 尺寸一律 rpx（括号注 pt，375 宽基准 1rpx = 0.5pt）；颜色/渐变/阴影只用 `theme.json` token；字号只用排版阶梯表（页面标题 56rpx、卡片人名 36–40rpx、正文 34rpx、按钮文字 34rpx + 按钮高 100rpx）；圆角 28–32rpx；触摸目标最小 88rpx。
- 随听渐显写死：`p` = 累计实听秒数 ÷ （时长 × 0.8）；照片 `blur(12px × (1 − p))` + `opacity 0.55 + 0.45 × p`，600ms ease；Say hi 按钮 opacity 同式；p=1 后保持清晰，切 Tab、杀进程重进后不重新变模糊；全程无数字、无进度条、无百分比。
- 动效写死：卡片切换 300ms ease-out（淡入 + 上滑 16rpx）；播放/暂停图标切换 200ms；按钮按压只变 opacity（100ms），无缩放。
- 视觉主次：名字与问题最先看到，波形第二，照片第三，按钮最安静；按钮不许比人名大。

## P0 v1 已执行部分的返工清单（先做这节，再做下面清单里没做过的项）

v1 的 P0 代码已在 Mac 工程里落地。返工只改呈现与文案，机制保留。逐项核对，逐项改：

| # | v1 已落地的内容 | v2 返工动作 | 保留不用返工的 |
|---|---|---|---|
| R1 | Discover 顶部三段切换 `[ Voices ●默认 ] [ Events ] [ Photos ]` | 删掉 `Voices` 模式名与 Events 段；默认就是一次一个人，无模式名；Photos 只留一个安静的入口。UI 落点：Photos 入口是页头右上角文字链 `Photos`（28rpx w500，次要文字色，无 pill、无底色，点击区 88×88rpx），与标题 `Take your time`（56rpx w800）同一行；删掉三段切换 pill 栏 | 顶部切换的本地 state 写法、Photos 模式的滑动挂载逻辑 |
| R2 | `VoiceFeedCard.vue` 主按钮 `Reply with your voice`，没听完显示 `Listen first · 0:18` | 主按钮改为 `Say hi`；删掉 `Listen first · 0:18` 与一切锁文案；照片改为随听渐显（初始柔和，越听越清楚，内部复用 `can_reply` 判定；界面无数字、无进度条）；提前点 Say hi 不弹错，只继续播放。UI 落点：按设计文档 U1/U2 重排卡片——头像 112rpx + 名字 36–40rpx + 问题 36rpx + 波形行 96rpx + 照片 686×520rpx（圆角 32rpx）+ Say hi 通栏 100rpx 高；照片初始 blur 12 CSS px、opacity 0.55，随 p 线性变清晰，600ms ease；按钮 opacity 同式 | 卡片结构、波形播放、复用的 `IcebreakerAudio` / `RequestAudioPlayer`、10 coins 扣费链路 |
| R3 | `discoverFlow.js` 的 `primary.label` 是 `Reply with your voice` | 改为 `Say hi` | `destination` 与 primary 决策分支一律不动 |
| R4 | `DiscoverHeroHeader.vue` 主文案 `Hear them first`，副文案 `Listen to a 12-second voice intro before you see more.` | 主文案改为 `Take your time`；副文案改为 `Meet someone from your campus. Listen to how they introduce themselves, then decide.`。UI 落点：主文案 56rpx w800、副文案 28rpx w400，两行间距 8rpx；Photos 文字链放同一行右端 | 组件结构不动 |
| R5 | `TodayOnCampus.vue` 内容是“今天的活动 + 同活动人的语音”，副文案含 voices | 内容不变（活动 ×2 + 去同一场活动的人 ×3），文案里的 voices 表述去掉；人的卡片与 §2 同款（小头像 + 自我介绍播放 + 随听渐显）。UI 落点：按设计文档 U3——活动行高 168rpx（封面缩略图 160×120rpx，圆角 24rpx），人行高 112rpx（头像 88rpx，播放键 88rpx），区标题 36rpx w700；人行是 U1 卡片的紧凑行版（同元素、更小尺寸），不是整张卡 | 数据只读 `event_feed` + `voice_feed`，不新建 Store |
| R6 | `events/detail.vue` 参加者区标题 `Hear them first` | 改为 `Who's going`；区内每人一行是自我介绍播放 + `Say hi`。UI 落点：按设计文档 U4——区标题 36rpx w700；每行高 112rpx（头像 88rpx、名字 34rpx、时长 28rpx、播放键 72rpx、Say hi 文字按钮 28rpx），行间 1px 分隔线；Join 前区底部放通栏 ghost 按钮 `Join the event to say hi`（100rpx 高） | Join 前只听不打招呼、Join 后可 Say hi 的校验逻辑不动 |
| R7 | `home/index.vue` 认识新朋友卡文案 `Voice Match` / `Match by voice answers and events you join` | 改为 `Meet someone new` / `Someone from your campus — same classes, same events, same interests.`。UI 落点：卡片标题 36–40rpx w700、副文案 28rpx w400；卡片位置不变（Today 区下方），只改文案 | 路由 `pages/auto-match/*` 不动（认识新朋友流程本身是 P1 补丁，见 `docs/Cimoa-B-P1-VoiceMatch-Codex提示词.md` v2） |
| R8 | `icebreaker/voice.vue` 直达入口文案与预览页标题含语音标签 | 录音页标题改为 `Say hi to <名字>`；预览页标题改为 `Review your hello`。UI 落点：录音页标题 56rpx w800；录音键圆形 160rpx 居中，计时 40rpx w600；预览波形高 96rpx + 保存主按钮通栏 100rpx | 直达预填 `?user_id=&question_id=&event_id=`、回跳、余额不足回跳逻辑不动 |

**保留不用返工的（v1 已落地且 v2 不变）：** `voiceFeed.js` 的 `voice_feed` / `event_voice_feed` 派生与排序（同校 → 同活动 → 同兴趣）；`can_reply` 判定与实听秒数、防快进、听过状态持久化（只改呈现为随听渐显）；10 coins 计费；`Send shot` 已删除的状态；Seed 自查结论。

## P0 改动清单（按顺序做，一次只改一个文件，改完自查再改下一个）

### 1. `src/pages/discover/index.vue` — Discover 默认改成一次一个人

- 默认视图：一次一个人（人名、学校、专业、兴趣 + 自我介绍音频 + 随听渐显的照片），点 `Meet the next person` 再认识下一个；不做无限滚动，不做下拉加载更多。
- Photos 模式：原滑动卡片堆叠原样保留，只有经由安静的 Photos 入口切过去才挂 `discoverSwipe.js` 手势、才加载卡片层。
- 从默认视图切到 Photos 再切回来，默认还是一次一个人（不要记住 Photos 为默认）。
- 保留 `MainTabFrame`、安全区、滚动容器等现有骨架模式；不要另起一套页面结构。
- UI 落点（按设计文档 U1/U8）：页头行左侧标题 `Take your time`（56rpx w800），右端 Photos 文字链（28rpx w500，点击区 88×88rpx）；卡片区左右边距 32rpx，内容底部距 Tab 栏 ≥ 48rpx；切到下一个人用 300ms ease-out（淡入 + 上滑 16rpx）。

### 2. 新建 `src/components/VoiceFeedCard.vue` — 人的卡片（若 v1 已建，按 R2 返工，不新建）

- 结构（按设计稿，不要自由发挥）：
  - 小头像圆 ≤ 56px + 姓名、年龄、学校、专业（不放全屏大图）
  - 自我介绍问题一行（例：`How would you spend your ideal weekend?`）
  - 波形播放条 + 时长（0:12–0:18），点 ▶ 直接播；不自动连播，播完停住
  - 歌曲行（已有字段才显示，没有不编）：例 `♪ Good Luck, Babe! · Chappell Roan`
  - 主按钮 `Say hi`；次级文字链 `View profile`；底部 `Meet the next person →`
- 机制（必须实现，不是文案）：
  - 照片随听渐显：初始柔和（模糊 + 低透明度），清晰度随实际听过的秒数渐进提高；内部以实听时长达到音频时长 80% 为完全清晰（复用 `can_reply`，不另写判定）；界面无数字、无进度条、无解锁文案
  - Say hi 按钮随照片一起由柔和变清晰；提前点它不弹错，只继续播放这段介绍
  - 听是免费的：播放不扣币、不弹购买；只有点 Say hi、录一段语音并确认发送时才走现有 10 coins 流程
- 复用已有播放器：`src/components/IcebreakerAudio.vue` + `src/components/RequestAudioPlayer.vue`，不要重写播放器。
- 空态：没有人时显示 `No one here yet — join an event to meet people there` + 去 Events 的按钮；不许用假人、假介绍填充。
- 失败态：介绍加载失败显示 `Couldn't load this introduction` + Retry；不自动跳下一个人假装没事。
- UI 落点（按设计文档 U1/U2，逐项量）：卡片从上到下固定顺序——头像 112rpx + 名字 36–40rpx w700 + `年龄 · 学校 · 专业` 28rpx；问题 36rpx w700；波形行 96rpx（播放键 88rpx 圆形）；照片 686×520rpx、圆角 32rpx；歌曲行 28rpx（有字段才显示）；Say hi 通栏 100rpx 高、文字 34rpx w600；View profile 文字链 28rpx 居中；Meet the next person 文字按钮 28rpx 右对齐。卡片内边距 32rpx、圆角 32rpx、元素间距 24rpx（波形与问题之间 16rpx）。随听渐显：照片初始 `blur(12px)` + opacity 0.55，`p` = 累计实听秒数 ÷ （时长 × 0.8），blur 与 opacity 随 p 线性变化，600ms ease；Say hi 按钮 opacity 同式；p=1 后保持清晰不回弹。

### 3. 新建 `src/stores/voiceFeed.js` — 只读派生（只写这一份；若 v1 已建，跳过）

- 导出 `voice_feed(auth, now)`，返回 `[{ user_id, question_id, question_text, audio_id, duration_ms, song, university, event_ids }]`。
- 导出 `event_voice_feed(event_id)`，返回该活动参加者的自我介绍列表，供活动详情复用。
- 过滤规则：只含已有自我介绍 + 已有问题 + 未拉黑 + 非本人；没有自我介绍的账号不出现在默认视图里。
- 排序：同校 → 同活动参加者 → 同兴趣；不按照片、不按热度排序；排序写在派生里，不要在页面里临时排。

### 4. `src/stores/discoverFlow.js` — 只改一行文案（若 v1 已改，按 R3 返工）

- `introduction_context` 的 `primary.label`：`Send shot` → `Say hi`。
- `destination`、primary 决策分支（Chat / Waiting for reply / View request / View match）一律不动；拉黑、已有待处理请求时 Say hi 按钮不出现，走已有 primary 决策，不要另写分支。

### 5. `src/pages/discover/icebreaker/voice.vue` — 支持直达预填

- 支持 `?user_id=&question_id=&event_id=` 直达：问题与目标人预填，跳过 `select.vue` 的选人、选题两步。
- `text.vue` 降为录音页里的 `Switch to text` 次级入口（保留已有按钮，不删）。
- 流程不变：录音 → `preview.vue` Review → 确认发送 → 10 coins 原子扣费（`complete_coin_spend`）→ `pages/connections/sent` 显示 Waiting for reply。
- 回跳带 `event_id`；余额不足进 `pages/coins/*`，回跳时带 `user_id` + `question_id` + draft，不丢录音草稿。
- 录音被拒 / 无麦克风走已有权限页 `pages/permissions/mic`，不伪造录音成功。

### 6. 新建 `src/components/TodayOnCampus.vue` + 改 `src/pages/home/index.vue`（若 v1 已建，按 R5/R7 返工）

- 新组件 `TodayOnCampus.vue`（放 `src/components/`）：只读 `store.event_feed` + `voice_feed`，不新建 Store。
- 内容：今天的活动 ×2（按时间最近）+ 去同一场活动的人 ×3。
- 点活动进 `events/detail`；点人进 Discover 的对应卡片（带锚点，不新开页）。
- `home/index.vue`：把 Today on campus 区放到首屏顶部；原有 People you've met 连接卡片下移一位；认识新朋友卡文案改为 `Meet someone new`，副文案 `Someone from your campus — same classes, same events, same interests.`（只改文案，路由 `pages/auto-match/*` 不动）。
- UI 落点（按设计文档 U3）：区标题 36rpx w700 + 副文案 28rpx w400；活动行高 168rpx（封面缩略图 160×120rpx，圆角 24rpx；标题 34rpx w600，元信息 28rpx），行间距 24rpx；人行高 112rpx（头像 88rpx，名字 34rpx w600，播放键 88rpx），行间距 16rpx；整行可点，播放键内联播放；区底留白 48rpx。

### 7. `src/components/DiscoverHeroHeader.vue` — 改文案（若 v1 已改，按 R4 返工）

- 主文案改为 `Take your time`；副文案 `Meet someone from your campus. Listen to how they introduce themselves, then decide.`
- 不要再出现 `Find Your Campus People` 这类定位句。
- UI 落点：主文案 56rpx w800，副文案 28rpx w400，两行间距 8rpx；Photos 文字链与标题同一行右端（见 R1）。

### 8. `src/pages/events/detail.vue` — 活动详情加 Who's going 区（若 v1 已加，按 R6 返工）

- 在已有 `Who's going` 头像行下方新增 `Who's going` 区：去的人 ×3（头像小圆 + 时长 + ▶ + Say hi）。
- 规则写进校验，不只藏按钮：
  - 只有已报名的人才出现；没报名的人不出现。
  - Join 之前只能听、不能打招呼；Join 之后才能 Say hi（复用 `event_join_blocker` 的同一校验）。
  - 没报名点 Say hi 时按钮文案是 `Join the event to say hi`，点进 Join 流程；不要只弹“不能打招呼”。
  - 活动满员时 Join 按钮变 `Full`，去的人仍可听、不可打招呼。
- 点 Say hi 走第 5 条的 `voice.vue` 直达（带 `event_id` 回跳）。
- UI 落点（按设计文档 U4）：区标题 `Who's going` 36rpx w700；每行高 112rpx（头像 88rpx、名字 34rpx w600、时长 28rpx、播放键 72rpx、Say hi 文字按钮 28rpx），行间 1px 分隔线；Join 前区底部通栏 ghost 按钮 `Join the event to say hi`（100rpx 高）。

### 9. 自查 Seed 自我介绍（只查，不编）

- 查 `src/stores/seed.js`：Chloe / Liam / Lina 三人是否各有一条真实自我介绍（问题 + 音频 ID + 时长）。
- 有就用，没有就停下报阻塞：缺谁的介绍、缺什么字段。不要自己编音频、不要用占位波形。

## 约定（违反就返工）

- Vue 3 `<script setup>`、uni-app 组件/API、`rpx` 尺寸；安全区 `env(..., 0px)` 回退值除外。
- 主题颜色、文本颜色、按钮色、图标色只来自 `src/config/theme.json`。
- 业务数据只通过 Pinia Store 或 `src/utils` 的业务接口读写；页面和组件不得直接写入浏览器 storage。
- 涉及 localStorage、IndexedDB 或业务状态写入的交互，先显示对应的自定义 Loading 400–600ms（点赞、收藏、复选框等低交互类型除外），Loading 结束后再执行写入，卸载时清理定时器。
- 所有确认操作用 `src/components/*ConfirmDialog.vue`，不得用浏览器原生 `confirm`。
- 所有可点击入口必须完成真实数据闭环；不要只做静态跳转或局部假状态。
- 不要修改 `DEVELOPMENT_CONVENTIONS.md`、`INTERACTION_CONVENTIONS.md`。

## 完成前必须跑的校验（按顺序，全部通过才算做完）

```bash
corepack pnpm check:conventions
git diff --check
corepack pnpm build:h5
```

- `check:conventions` 的警告要在交付说明里列出来；新增代码不得引入新的警告。
- 然后只做本地专项提交（`git add` 只加本次 P0 文件，`git commit`，**不 push**）。
- 不要把本页标为 verified：按模板流程记 local passed 即可，full 验收等依赖齐了再说。

## 交付时只报这些事实（不要写“已完成”“已过审”这类结论）

1. 改了哪些文件（逐个列出，含返工的 8 项各改了哪个文件）。
2. 三项校验的结果（check / diff / build 各自通过还是失败，失败贴报错原文）。
3. 本地提交 SHA。
4. 按下面清单自测的结果，逐项写通过 / 未通过 / 未测，不要只写“都通过了”：
   - 冷启动进 Home：首屏能看到 1 个今天的活动 + 至少 1 个去同一场活动的人，不用滑。
   - 点 Discover：默认是一次一个人，不是照片卡片；第一张卡没有全屏大照片；界面上没有任何百分比、进度条、“解锁”文案。
   - 点一段介绍：能播完 0:12–0:18；越听照片越清楚；提前点 Say hi 不弹错，只继续播放。
   - 点 Say hi：直接进录音（问题与目标人已填好），录完 → 预览 → 10 coins 确认 → Waiting for reply。
   - 点 Events → Sunset Picnic：能看到时间、地点、名额、Join；Join 后能看到 Who's going 并 Say hi；Join 前只能听、不能打招呼。
   - 切到 Photos：才能看到滑动卡片；从默认视图切走再回来，默认还是一次一个人。
   - 全项目用户可见文案 grep `Voices` / `Voice Match` / `Reply with your voice` / `语音交友` / `先听声音` 零命中（代码内部标识除外）。
   - UI 验收（逐屏对照设计文档“UI 实现规格”章，不凭感觉）：Discover 卡元素顺序与尺寸（头像 112rpx、照片 686×520rpx、按钮 100rpx 高）；Photos 入口是安静文字链（28rpx，无 pill）；Home Today 活动行 168rpx、人行 112rpx；Who's going 行 112rpx；随听渐显数字（p=0 时 blur 12 CSS px + opacity 0.55，p=1 时全清，600ms ease）；卡片切换 300ms ease-out。
5. 阻塞项（有就写，没有写“无”）：例如 Seed 缺谁的自我介绍、哪个已有测试因此失败。
6. 明确未做的事：真机测试、WKWebView 验收、商店截图重排、App Store 文案提交，本次一律没做。
