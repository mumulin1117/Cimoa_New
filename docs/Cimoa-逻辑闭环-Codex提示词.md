# Cimoa 逻辑闭环完善 v2 — 给 Codex 的执行提示词（直接粘贴）

版本：v2（2026-12-01）｜v1 作废原因：v1 文案与交互过度强调“语音交友”，把语音当卖点喊，与“在校园里慢慢认识一个人”的立意不匹配。
2026-12-01 补：UI 实现规格（每阶段补了 UI 落点；冻结决定新增第 10 条 UI 规格；UI 尺寸、动效、状态按 B 设计文档“UI 实现规格”章执行）。

> 以下整段可直接粘给 Mac 上 Cimoa 项目里的 Codex。本提示词只做一件事：**改代码**，不做真机测试、不送审、不改商店截图。真机验证（T1、T2）是下一条独立指令，见设计文档 §六。
>
> 背景：三路只读核查已确认——消费侧（听、先听后看、打招呼、扣费、Accept、进聊天）基本通，断点全在生产侧（注册不录自我介绍、资料页改不了自我介绍、Store 没有写入路径、App 内没有发布入口），另有 Discover/Events 重复、Home 跳转只定位不播放、多处筛选假控件。设计依据在 `docs/Cimoa-逻辑闭环完善方案.md`（v2），先读它，再按下面阶段动手。
>
> 立意（v2）：**在校园里慢慢认识一个人。** 自我介绍是介绍的方式，不是功能名。界面不贴语音标签；照片随听渐显，不是锁住等解锁；校园（同校、同课、同活动）是主线。

---

工作目录：`/Users/linqian/Documents/Cimoa_New`

先完整阅读再动手，顺序不能省：
1. `AGENTS.md`
2. `DEVELOPMENT_CONVENTIONS.md`
3. `INTERACTION_CONVENTIONS.md`
4. `模板项目开发流程.md`（一次只做一个页面；多页改动按阶段内顺序一页做完自查再做下一页；做完先记 local passed，**不要标 verified**）
5. 设计依据：`docs/Cimoa-逻辑闭环完善方案.md`（v2 全文，重点 §二统一模型、§四修复清单、§六验收清单）
6. 已交付的认识新朋友补丁：`docs/Cimoa-B-P1-VoiceMatch-Codex提示词.md`（v2；阶段 5 用；若已执行过，跳过阶段 5，只做门控共用改造）

## 冻结决定（执行中一律不许改，遇到冲突先停下报给用户）

1. 一段自我介绍 = 1 道问题 + 1 段音频 + 1 个时长。正式唯一写源是 `users.bio_audio_id` → `media_files`（`kind='audio'`）；`users.voice_intro` 内联对象只作 seed 兼容只读，任何新代码不许再写它。
2. 读侧唯一入口是 `src/stores/voiceFeed.js` 的 `voice_feed()` / `event_voice_feed()`；门控唯一判定是 `src/utils/voiceListening.js` 的 `can_reply(user_id, question_id, audio_id)`。不许各处各写一份过滤或一份门控。
3. 不改计费：听免费；打招呼（语音回复）10 coins；认识新朋友每天 3 次免费、之后 10 coins、Priority 20 coins。
4. 不新增路由：`src/pages.json` 不动；Tab 顺序 Home → Discover → Events 不动；不新增顶级 Tab。
5. 不新建录音器：录音复用 `icebreaker/voice.vue` 的录音 machinery（`use_event_media`、`persist_recording`、`save_media`）。
6. 不造假数据：没有真实自我介绍的候选人不进池子；Seed 缺字段就按 §四 V6 补真实合理值，实在没有的填 `null` 并走“未知即通过”逻辑，不要编音频、不要用占位波形。
7. 内容模型已定为 A：自我介绍，每人一条。语音动态（B 模型，一人多条、按时间排的 feed）本次不做，留作 P2；不要顺手建动态发布入口、动态列表或多条介绍的数据结构。
8. **用户可见文案禁令**：不许出现 Voices / Voice Match / Reply with your voice / 语音交友 / 语音社交 / 先听声音 / 80% / 解锁等词；照片用随听渐显，不许做进度条与百分比，不许写“先听完 / 还差多少”这类锁文案。内部标识（路由 `auto-match`、字段名 `voice_intro`、`can_reply` 等）不改名，但绝不出现在用户文案里。
9. 只做本地 Git 提交，不执行 push，不改远端。每阶段结束各提交一次，提交信息写清阶段号。
10. **UI 规格**：按 `docs/Cimoa-B-新交互UI流程.md`（v2）“UI 实现规格”章（U0–U10）执行，尺寸、动效、状态缺一不可；不许用默认样式糊。每阶段的 UI 落点见各阶段末尾的“UI 落点”行；回执验收清单里逐屏对照打勾。

## 阶段 1 — Store 写入路径与统一门控（先做，后面阶段都依赖它）

### 1.1 `src/stores/store.js`：新增 `save_my_voice_intro({ audio_id, question_id })`

- 校验：音频存在（`media_files` 里有该行且 `kind='audio'`）、问题属于本人 3 道题之一、时长 > 0；任一不满足返回明确错误，不静默成功。
- 写入：`users.bio_audio_id = audio_id`；同时把 `bio_audio_id` 加进 `update_profile` 白名单。
- 重录/删除：重录时新音频写完后，旧 `media_files` 行走已有 `discard_media`；删除时 `bio_audio_id` 置空（复用注销置空逻辑的同一写法）。

### 1.2 `src/utils/voiceListening.js`：统一门控 + 防快进 + 持久化（呈现：照片随听渐显）

- 新增 `can_reply(user_id, question_id, audio_id)`，Key 仍是 `[auth_context, user_id, question_id, audio_id]`，不要改 key 格式。
- 进度不再用 `currentTime / duration`：`timeupdate` 时只累计本次播放实际经过的秒数（seek 跳过的段不计），累计 ≥ 时长 × 80% 才算听过。实现放在 `RequestAudioPlayer` / `voiceListening.js` 一处。
- 呈现：照片初始柔和（模糊 + 低透明度），清晰度随累计实听秒数渐进提高，达到阈值时完全清晰；Say hi / Connect 按钮随照片一起由柔和变清晰。界面上不许出现百分比、进度条、“解锁 / 先听完 / 还差多少”文案；提前点按钮不弹错，只继续播放这段介绍。
- 听过状态改为随账号持久化（与 `voice_feed` 同源的 Store 字段）；注销账号时清空。
- 改完后全项目 grep `Send shot`，必须零命中（含 `discover/profile.vue` 的 fallback 文案）；grep `ratio >= 0.8` / `>= 0.8` 之类各自写的门控，必须只剩 `can_reply` 一处；grep 用户可见的 `Voices` / `Voice Match` / `Reply with your voice`，必须零命中。
- UI 落点（按 B 设计文档 U2）：随听渐显写死——`p` = 累计实听秒数 ÷ （时长 × 0.8）；照片 `blur(12px × (1 − p))` + `opacity 0.55 + 0.45 × p`，600ms ease；Say hi / Connect 按钮 opacity 同式；p=1 后保持清晰，切 Tab、杀进程重进后不重新变模糊；只改 `filter` 与 `opacity` 两个 style 绑定，不许重渲染整卡。

### 1.3 `src/stores/localMatching.js`：身高与语言未知即通过

- `height_cm == null` 时身高条件直接通过；`languages` 为空数组时语言条件直接通过。不要因为没填就踢出池子。

## 阶段 2 — 注册与发布入口（生产侧闭环）

### 2.1 `src/pages/onboarding/ice.vue`：选题 + 录音

- 上段选 3 道文字题（已有逻辑不动），下段录 1 段自我介绍：从刚选的 3 道题里挑 1 道 → 录音 → 预览 → 保存（走阶段 1 的 `save_my_voice_intro`）。
- `save_onboarding_step('complete')` 加校验：无 `bio_audio_id` 不能置 `onboarding_status='complete'`，`discoverable` 保持 false；Complete 按钮无介绍时是柔和的，文案 `Introduce yourself to finish setting up`。
- ice 步文案：`Introduce yourself so people can get to know you`；不写“解锁 Discover”。
- UI 落点（按 B 设计文档 U6/U7）：自我介绍页顶部当前介绍卡（问题 34rpx w600 + 波形行 96rpx + 时长 28rpx）；`Record` / `Re-record` 主按钮通栏 100rpx 高；`Delete` 危险色文字按钮 28rpx 居中；录音键圆形 160rpx 居中，计时 40rpx w600。onboarding ice 步两段纵向排列、间距 48rpx：选题卡每卡高 96rpx、圆角 28rpx、文字 34rpx w600，选中态边框 3rpx `--cimoa-primary` + 背景 `--cimoa-tinted`；Complete 按钮通栏 100rpx，无介绍时 opacity 0.55。

### 2.2 新建 `src/pages/profile/voice-intro.vue`：我的自我介绍页

- 内容：有介绍显示问题 + 波形 + 时长 + 播放；无介绍显示空态 `Introduce yourself — say a little about you, in your own words.`
- 操作：`Record` / `Re-record` / `Delete`（删除用 `*ConfirmDialog` 确认）；重录替换旧音频，旧 media 行 `discard_media`。
- 入口 ×2（Discover 不设发布入口）：① `src/pages/profile/index.vue` 新增“我的自我介绍”区（目前 `ice|voice` 零命中，必须加；有介绍显示波形 + `Edit`，无介绍显示空态 + `Record`）；② onboarding ice 步（2.1）。不要在 Discover 加 `＋` 按钮、空态发布按钮或录介绍横条。
- `src/components/ProfileVoiceIntro.vue` 保持纯展示，只加 `Edit` 透传进自我介绍页。
- 存量无自我介绍账号：进 Profile 时顶部出现不可关闭的横条 `Introduce yourself so you can say hi to people`，点进自我介绍页；只听不受影响。Discover 不放这条横条。
- UI 落点（按 B 设计文档 U6）：Profile 自我介绍区标题 `Your introduction` 36rpx w700，位于资料顶部；区卡内边距 32rpx、圆角 32rpx；有介绍显示波形行 + 右上角 `Edit` 文字链（28rpx w600），无介绍显示空态 + `Record` 主按钮；横条全宽、高 112rpx、圆角 28rpx、背景 `--cimoa-tinted`，文字 28rpx w500 左对齐、右侧 `→`。

### 2.3 门控收口（配合阶段 1 的 `can_reply`）

- `src/components/VoiceFeedCard.vue`：改为调 `can_reply`，呈现为照片随听渐显。
- `src/pages/discover/profile.vue` 的 `say_hi` 与主按钮：补 `can_reply` 判定；Photos 模式底部主按钮同样补判定。主按钮文案一律是 `Say hi`。

## 阶段 3 — Discover / Events 去重与 Home 跳转

### 3.1 删 Discover Events 段

- `src/pages/discover/index.vue`：`modes` 从 `['Voices','Events','Photos']` 改为默认一次一个人 + Photos 次级入口；Events 段的列表、卡片、空态文案（`No events match this filter. Try another option.`）一并删除。空态 `Explore events` 按钮保留，进 Events Tab。

### 3.2 Events Tab 修名与 Join 收口

- `src/stores/eventSelectors.js`：`My campus` tab 改名 `Joined`（内容就是已报名的活动）；空态文案同步。
- Join 收口到一处：Events 列表行内 Join 与详情页 Join 都调同一个 `store.join_event` + 同一个 `EvJoinConfirmDialog` + 同一个 `join-success`；删除其中一套重复实现（留详情页 `use_event_page` 的那套，列表页改调它）。
- Events 列表卡片 `Event group chat / Manage`：已报名 → 点进群聊 `pages/events/group`；未报名 → 点进详情页。

### 3.3 Home 跳转：点哪个人，听到哪个人

- `src/components/TodayOnCampus.vue`：整条人的卡片可点（现在只有头像 + 名字 + 问题那行可点，改成整卡可点；播放键点按仍是内联播放，不跳转）。
- `requested_voice` 从 Discover 本地 `ref` 移到 Store 持有；`select_mode` 切换模式不再清空它；切回默认视图时锚点还在。
- 跳过去后那张卡自动开始播放（带 `autoplay` 标记，只认 Home 点过来的那一次；若系统不允许自动播放，则该卡高亮 + 播放键脉冲提示——实现时按此 fallback 写，不要假装一定能自动播）。
- 目标不在 `voice_feed` 里时，Discover 顶部 Toast `We couldn't find that person.`，不要静默落在流顶部。
- UI 落点（按 B 设计文档 U8/U9）：Discover 筛选行位于页头下方、卡片上方，chips 横向滚动，pill 高 64rpx、文字 28rpx w500，选中态背景 `--cimoa-primary` 白字、未选中背景 `--cimoa-tinted`；Toast 高于 Tab 栏 32rpx 居中，pill 高 72rpx、背景 `#0b1b3a` 92% 透明度、文字 28rpx 白色，300ms 淡入、3 秒后 300ms 淡出；目标卡自动播放失败时高亮 + 播放键脉冲（播放键 88rpx 圆形，600ms 呼吸一次，只脉冲 3 次）。

## 阶段 4 — 筛选全部修成真的

### 4.1 Events：删死代码

- 删除只写不读的 `event_preferences.filters` 与 `saved_event_ids` / `toggle_event_saved`（本次不做“收藏活动”新功能，直接删）。Today / This week 逻辑已通，不动。

### 4.2 Discover：新增真筛选

- 默认视图顶部加筛选：大学（`My university / All`）、同活动（`Going to the same event / All`）、排序（`Same campus first / Same event first / Newest`）。
- 筛选状态放 Store（不要放本地 `ref`，切 Tab 回来不丢失）；筛选直接作用在 `voice_feed()` 的派生上，不要在页面里临时排。Photos 模式复用同一套筛选（作用于 `discover_people`）。

### 4.3 认识新朋友偏好：补齐缺的控件

- `src/pages/auto-match/preferences.vue` 补四个控件：性别、语言、目标（从 `data.goals` 选）、`interest_mode`（`Similar interests / A mix / Surprise me` 三档）；选项与 `localMatching.js` 已有逻辑一致。
- 加一个开关 `Must share at least one selected interest`，默认关；开时无共同兴趣者直接排除，关时保持现状只计分。
- `validate_match_preferences` 仍要求目标非空；保存链路（`savePrefs` → `update_match_preferences`）不动。
- UI 落点：偏好页四个新控件与原有筛选器同款式——每行高 96rpx，标签 34rpx w600、选项 chips pill 高 64rpx、文字 28rpx w500；`Must share at least one selected interest` 开关行与偏好行同高同字号，开关本身 88rpx 宽；顶部只读说明行 28rpx w400，距首个控件 24rpx。

### 4.4 Seed 数据补齐（`src/stores/seed.js`）

- Liam Park、Jordan、Alex、Zoe 补 `height_cm` 与 `languages`（用人设合理值；实在没有的填 `null`，走阶段 1 的“未知即通过”逻辑）。
- 默认偏好 `interest_ids: ['kpop']` 改为种子用户里真实共有的兴趣（在 `seed.js` 里核对后选，不要凭空编一个）；默认身高范围改为不过滤的值。
- 测试账号 Ethan（me）补一条测试用自我介绍（静态测试音频，标 `synthetic: true`），用于验证发布/重录流程；`voice_feed` 本来就排除本人，不影响列表。

## 阶段 5 — 认识新朋友 found 页（执行 P1 补丁 v2）

- 按 `docs/Cimoa-B-P1-VoiceMatch-Codex提示词.md`（v2）执行；若已执行过，跳过本阶段，只做一件事：把 found 页 Connect 的判定改为调阶段 1 的 `can_reply`，呈现为照片随听渐显，不要各写一份。
- 验收按该补丁的清单，另加：全项目用户看得到的地方无 `Auto Match` / `Voice Match` 字样（只剩内部标识），只有 Meet someone new。
- UI 落点（按 B 设计文档 U5）：found 页用 U1 同款人的卡片，照片区 686×560rpx、圆角 32rpx，随听渐显按 U2（初始清晰度读持久化听过状态，已听过直接清晰）；`Why you two` chips pill 高 56rpx、文字 28rpx w500；Connect 与 Pass 并排各 flex 1、高 100rpx、间距 24rpx；倒计时 28rpx w500 右上。

## 约定（违反就返工）

- Vue 3 `<script setup>`、uni-app 组件/API、`rpx` 尺寸；安全区 `env(..., 0px)` 回退值除外。
- 主题颜色、文本颜色、按钮色、图标色只来自 `src/config/theme.json`。
- 业务数据只通过 Pinia Store 或 `src/utils` 的业务接口读写；页面和组件不得直接写入浏览器 storage。
- 涉及 localStorage、IndexedDB 或业务状态写入的交互，先显示对应的自定义 Loading 400–600ms（点赞、收藏、复选框等低交互类型除外），Loading 结束后再执行写入，卸载时清理定时器。
- 所有确认操作用 `src/components/*ConfirmDialog.vue`，不得用浏览器原生 `confirm`。
- 所有可点击入口必须完成真实数据闭环；不要只做静态跳转或局部假状态。
- 不要修改 `DEVELOPMENT_CONVENTIONS.md`、`INTERACTION_CONVENTIONS.md`。

## 每阶段结束必须跑的校验（按顺序，全部通过才提交该阶段）

```bash
corepack pnpm check:conventions
git diff --check
corepack pnpm build:h5
```

- `check:conventions` 的警告要在交付说明里列出来；新增代码不得引入新的警告。
- 每阶段只做本地专项提交（`git add` 只加本阶段文件，`git commit`，**不 push**）。
- 不要把任何页标为 verified：按模板流程记 local passed 即可。

## 交付时只报这些事实（不要写“已完成”“已过审”这类结论）

1. 五个阶段各改了哪些文件（逐个列出）。
2. 每阶段三项校验的结果（check / diff / build 各自通过还是失败，失败贴报错原文）。
3. 五个本地提交 SHA（每阶段一个）。
4. 按设计文档 §六验收清单（v2）逐项写通过 / 未通过 / 未测，不要只写“都通过了”；其中 T1、T2 两项真机验证明确写“未验证，需真机跑”，不要写通过。另加 UI 验收行：逐屏对照 B 设计文档“UI 实现规格”章（U1–U10）打勾——Discover 卡元素顺序与尺寸、随听渐显数字（p=0 时 blur 12 CSS px + opacity 0.55，p=1 时全清，600ms ease）、Profile 区与 ice 步布局、筛选行 chips、Toast 位置、found 页布局与动效。
5. 阻塞项（有就写，没有写“无”）：例如 Seed 缺谁的数据、哪个已有测试因此失败。
6. 明确未做的事：真机测试、WKWebView 验收、商店截图重排、App Store 文案提交，本次一律没做。
