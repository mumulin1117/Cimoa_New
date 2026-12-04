# Cimoa B 方案补丁 v2：认识新朋友流程先听到人、照片随听渐显 — 给 Codex 的执行提示词（直接粘贴）

版本：v2（2026-12-01）｜v1 作废原因：v1 把这条线叫 Voice Match、满屏“先听声音 / 解锁照片”，像个语音交友功能，与“在校园里慢慢认识一个人”的立意不匹配。
2026-12-01 补：UI 实现规格（index / searching / found 三页各补了布局与动效落点；按 B 设计文档“UI 实现规格”章 U5 执行）。

> 以下整段可直接粘给 Mac 上 Cimoa 项目里的 Codex。本提示词只做一件事：**改代码（认识新朋友补丁）**，不做真机测试、不送审、不改商店截图。真机联调是下一条独立指令。
>
> 背景：P0 只改了 Home 入口按钮文案，`pages/auto-match/*` 还是 11 月的旧流程，点进去标题仍是 Auto Match、found 页仍是全幅大照片直接 Connect。本补丁把这条线补成先听到人、照片随听渐显。
>
> **注意：若已执行 `docs/Cimoa-逻辑闭环-Codex提示词.md`（v2）的阶段 5，本文件与该阶段是同一份工作，不要重复执行。** 本文件是备用单步执行件，只在没跑逻辑闭环提示词时单独用。
>
> 立意（v2）：**在校园里慢慢认识一个人。** 自我介绍是介绍的方式，不是功能名。界面不贴语音标签；照片随听渐显，不是锁住等解锁；校园（同校、同课、同活动）是主线。

---

工作目录：`/Users/linqian/Documents/Cimoa_New`

先完整阅读再动手，顺序不能省：
1. `AGENTS.md`
2. `DEVELOPMENT_CONVENTIONS.md`
3. `INTERACTION_CONVENTIONS.md`
4. `模板项目开发流程.md`（一次只做一个页面；auto-match 有多页，按下面清单顺序 index → searching → found → preferences → guide → presentation → matching，一页做完自查再做下一页；做完先记 local passed，**不要标 verified**）
5. 设计依据：`docs/Cimoa-B-新交互UI流程.md`（v2，重点看 §11；不要凭记忆改）

## 冻结决定（执行中一律不许改，遇到冲突先停下报给用户）

1. 路由与内部名不改：`pages/auto-match/*` 路由、`auto_match_visible` 隐私开关、数据字段名、`data-interaction` ID、`match_sessions` 模型一律不改名；用户看得到的地方改成 Meet someone new 即可。
2. 不新增偏好字段：不改 `validate_match_preferences`，不改 `match_preferences` 数据模型。
3. 不改费用：每天 3 次免费、之后 10 coins、Priority Match 20 coins，一律不动。
4. 不新建录音器：录自我介绍复用已有录音页（`pages/onboarding/ice` 或 `profile/ice` 的录音流程）。
5. 介绍音频判定只写一份：候选人有没有可播放自我介绍的判定，与 `src/stores/voiceFeed.js` 的同一判定复用，不要在 `localMatching.js` 里各写一份；先听后看的判定只用 `src/utils/voiceListening.js` 的 `can_reply`，不要各写一份。
6. 不改 Discover / Events / Home Today on campus；不动 `src/pages.json`、`src/config/navigation.js`、`src/config/theme.json`。
7. 不造假数据：没有真实自我介绍的候选人不进池子；Seed 里 Chloe / Liam / Lina 缺介绍就报阻塞，不要编音频、不要用占位波形。
8. **用户可见文案禁令**：不许出现 Voices / Voice Match / Reply with your voice / 语音交友 / 语音社交 / 先听声音 / 百分比 / 解锁等词；照片用随听渐显，不许做进度条与百分比，不许写“先听完 / 还差多少”这类锁文案。
9. 只做本地 Git 提交，不执行 push，不改远端。

## 改动清单（按顺序做，一次只改一个文件，改完自查再改下一个）

### 1. `src/pages/auto-match/index.vue` — 认识新朋友首页

- 标题 `Auto Match` → `Meet someone new`；主文案保持 `Meet someone new`。
- 副文案改为：`We'll introduce you to someone from your campus — same classes, same events, same interests. Take your time getting to know them.`
- 三步改为：① `Introduce yourself` ② `Meet someone new` ③ `You both decide`。
- 新增“我的自我介绍”行（数据来自 `matchPresentation.js` 新增的 `my_voice_*` 字段，字段名是内部标识，不改名）：
  - 有介绍：显示问题 + 波形 + 时长 + `Re-record`（进已有录音页）。
  - 没有介绍：显示 `Introduce yourself to meet people on campus`，点进已有录音页。
- Join 按钮：没有自我介绍时是柔和的，点它进介绍页，不进池子；有介绍时文案由 `join_pool_label` 给出（见第 6 条）；费用文案不变。
- UI 落点（按 B 设计文档 U5）：标题 56rpx w800，副文案 34rpx w400（行高 1.45）；三步纵向排列，每行高 96rpx（序号圆 64rpx + 步骤文字 34rpx w600），行间距 32rpx；“我的自我介绍”卡宽 686rpx、内边距 32rpx、圆角 32rpx，问题 34rpx w600 + 波形迷你行 64rpx + 时长 28rpx，右侧 `Re-record` 文字链 28rpx；Join 通栏主按钮 100rpx 高，无介绍时 opacity 0.55。

### 2. `src/pages/auto-match/searching.vue` — 匹配中不再提前给脸

- 标题 `Finding your match` → `Looking for someone on your campus`。
- 文案 `Looking for someone who shares your interests.` → `Looking for someone who shares your classes and events.`
- 删掉候选人头像预览 `search_avatar`（匹配前不显示候选人照片）；自己的头像保留，对侧用波形占位，不放真人照片。
- 排队位置、等待时间、目标 / 学校 / 兴趣 chips 保留不动。
- UI 落点（按 B 设计文档 U5）：居中布局——波形占位 240×96rpx（3 条竖条，theme `tinted` 色，600ms 循环呼吸动画）；标题 40rpx w700；副文案 28rpx w400；三者垂直间距各 24rpx；自己的头像 88rpx 保留顶部，对侧只放波形占位；取消文字链 28rpx w600，距底部 Tab 栏 48rpx。

### 3. `src/pages/auto-match/found.vue` — 改动最大：先听到人，照片随听渐显

- 首屏主视觉改成人的卡片：小头像 ≤ 56px + 姓名学校 + 自我介绍问题 + 波形 + 时长，点 ▶ 直接听。复用 `src/components/VoiceFeedCard.vue` / `src/components/IcebreakerAudio.vue` 的播放结构，不要重写播放器。
- 照片 `ProfilePhoto` 下移：初始是柔和的（模糊 + 低透明度），清晰度随实际听过的秒数渐进提高；完全清楚的阈值内部复用 `can_reply`（`voiceListening.js`），界面不显示数字、不写解锁文案。听没听完是本页本地 state，不持久化，不写 Store。
- Connect 按钮：照片清楚之前是柔和的（不是灰锁，不写锁文案）；清楚之后变亮；提前点它只会继续播放介绍，不弹错。Pass 随时可用。
- `View profile` 降为文字链，放在人的卡片下方。
- 新增 `Why you two` 行：同活动（例 `Both going: Sunset Picnic`）+ 共同兴趣 chips；不要再单独出现 `You have a lot in common` 这类通用文案。
- 倒计时 `found_timer`、确认弹窗、离开流程保留不动。
- UI 落点（按 B 设计文档 U1/U2/U5）：与 Discover 同款人的卡片——头像 112rpx + 名字 36–40rpx + 问题 36rpx + 波形行 96rpx；照片区 686×560rpx、圆角 32rpx，随听渐显按 U2（初始清晰度读持久化听过状态，已听过直接清晰；当次播放进度用本页本地 state 驱动）；`Why you two` chips pill 高 56rpx、文字 28rpx w500、间距 16rpx；Connect 与 Pass 并排各 flex 1、高 100rpx、间距 24rpx，Connect 柔和态 opacity 随 p 变化、Pass 随时全亮；`View profile` 文字链 28rpx 居中；倒计时 28rpx w500 右上。

### 4. `src/pages/auto-match/preferences.vue` — 只加一行说明

- 顶部加一行只读说明：`We match by shared classes and events first — take your time getting to know them.`
- 年龄 / 身高 / 距离 / 学校 / 专业 / 兴趣 / MBTI / 宗教 / 饮酒这些筛选器一律不动，不新增字段。

### 5. `src/components/AutoMatchGuide.vue` — 4 步文案重写

- ① `Take your time — meet someone from your campus, starting with how they introduce themselves.`
- ② `Introduce yourself once — say a little about you, in your own words.`
- ③ `You decide after listening — their photo comes into focus as you listen.`
- ④ `A match is only the beginning — you both decide whether to talk.`
- 只改文案，步骤数与组件结构不动。

### 6. `src/stores/matchPresentation.js` — 给页面补介绍音频字段

- 新增只读派生字段（不改数据模型）：`voice_audio_url`、`voice_question_text`、`voice_duration_ms`、`voice_audio_id`、`shared_event_names`、`my_voice_ready`、`my_voice_audio_url`、`my_voice_question_text`（字段名是内部标识，不改名）。
- 介绍音频数据来源与 `src/stores/voiceFeed.js` 同源（候选人是否在 `voice_feed` 里）；`am_img` 字段保留，但 found 页在照片完全清楚之前不许以清晰状态渲染它。
- `shared_event_names`：我与候选人共同报名的活动名（memberships 里双方 status 均为 joined 的 event）。
- 文案：`access_error` 里的 `Auto Match` → 用户可见处改为 `Meet someone new`；历史记录 fallback 名 `'Auto Match'` → `'Meet someone new'`；`join_pool_label` 改为 `Join`（active 时 `Open Active Match` 不变）。
- 费用字段（`am_cost_note`、`free`、余额）不动。

### 7. `src/stores/localMatching.js` + `src/stores/autoMatching.js` — 匹配按活动与学校排

- `match_candidates` 过滤加一条：候选人必须有可播放的自我介绍（有音频 URL + 时长 > 0 + 对应自我介绍问题），判定与 `voiceFeed.js` 复用。
- 评分改为：同活动 > 同校 > 共同兴趣 > 共同目标（同活动权重最高；照片不参与评分）。
- `autoMatching.js` 的 `set_candidate` 不动结构，只换它调的候选人选择结果；入池校验（学生身份、距离、隐私开关）保留，再加一条：本人没有自我介绍时 `start_match` 应被入口按钮拦截（按钮是柔和的，点进介绍页），不要在 Store 里另起一套报错。
- 先自查 Seed：Chloe / Liam / Lina 三人是否各有一条真实自我介绍；缺就停下报阻塞，不要编。

### 8. `src/pages/home/index.vue` — 只查图标，不硬改

- 查 `SourceIcon` 里有没有现成的介绍 / 麦克风图标：有就把顶部认识新朋友入口的闪电图标换掉；没有就保持闪电图标不变，不要编一个不存在的图标名。把查到的结果写进交付说明。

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
- 然后只做本地专项提交（`git add` 只加本次补丁文件，`git commit`，**不 push**）。
- 不要把本页标为 verified：按模板流程记 local passed 即可。

## 交付时只报这些事实（不要写“已完成”“已过审”这类结论）

1. 改了哪些文件（逐个列出）。
2. 三项校验的结果（check / diff / build 各自通过还是失败，失败贴报错原文）。
3. 本地提交 SHA。
4. 按下面清单自测的结果，逐项写通过 / 未通过 / 未测，不要只写“都通过了”：
   - Home 点 Meet someone new：首页标题是 Meet someone new，主文案是慢慢认识一个人的意思，三步里第一步是介绍自己。
   - 没录自我介绍：Join 按钮是柔和的，点它进介绍页，不进池子。
   - 点 Join 后 searching 页：看不到候选人照片，只有正在找校园里的人。
   - found 页：首屏是人的卡片不是大照片；照片随听渐显，界面无数字、无进度条、无解锁文案；照片清楚后 Connect 变亮。
   - found 页能看到为什么匹配到这个人：同活动名 + 共同兴趣。
   - 全流程里用户看得到的地方没有 `Auto Match` / `Voice Match` / `Voices` 字样，只有 Meet someone new（内部标识除外）。
   - 计费不变：每天 3 次免费，之后 10 coins；Priority 20 coins 不变。
   - UI 验收（逐屏对照 B 设计文档“UI 实现规格”章 U5，不凭感觉）：index 标题 56rpx、三步行高 96rpx、自我介绍卡与 Join 按钮 100rpx 高；searching 无候选人照片、波形占位 240×96rpx；found 首屏是人的卡片、照片 686×560rpx 随听渐显（p=0 时 blur 12 CSS px + opacity 0.55，p=1 时全清，600ms ease）、Connect 与 Pass 并排 100rpx 高。
5. 阻塞项（有就写，没有写“无”）：例如 Seed 缺谁的自我介绍、哪个已有测试因此失败。
6. 明确未做的事：真机测试、WKWebView 验收、商店截图重排、App Store 文案提交，本次一律没做；以及是否与逻辑闭环提示词阶段 5 重复执行（若重复，写明以哪一份为准）。
