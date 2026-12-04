# Cimoa 最终版 — 给 Codex 的执行提示词（直接粘贴）

版本：最终版（2026-12-01）｜**本文件是唯一执行件**：它合并了 B 方案 P0、逻辑闭环 5 阶段、认识新朋友补丁与排版收敛四份旧提示词。旧四份（`docs/Cimoa-B-P0-Codex提示词.md`、`docs/Cimoa-逻辑闭环-Codex提示词.md`、`docs/Cimoa-B-P1-VoiceMatch-Codex提示词.md`、`docs/Cimoa-排版字号-Codex提示词.md`）**不要再单独跑**，只作本文件的参考依据；其中 P0 v1 已执行部分的返工清单（R1–R9）在阶段 0 里先做。

> 以下整段可直接粘给 Mac 上 Cimoa 项目里的 Codex。本提示词只做一件事：**改代码**，不做真机测试、不送审、不改商店截图。真机联调与 WKWebView 验收是下一条独立指令。
>
> 工作目录：`/Users/linqian/Documents/Cimoa_New`
>
> 先完整阅读再动手，顺序不能省：
> 1. `AGENTS.md`
> 2. `DEVELOPMENT_CONVENTIONS.md`
> 3. `INTERACTION_CONVENTIONS.md`
> 4. `模板项目开发流程.md`（一次只做一个页面，一页做完自查再做下一页；做完先记 local passed，**不要标 verified**）
> 5. 设计依据：`docs/Cimoa-B-新交互UI流程.md`（v2，含 UI 实现规格 U0–U10；头像与相册分离按 §12 口径，当前仓库副本缺少该节，规则详见本文阶段 2）、`docs/Cimoa-逻辑闭环完善方案.md`（v2）——不要凭记忆改。

## 立意（全篇的标尺，改任何一处先对一下这条）

**在校园里慢慢认识一个人。** 自我介绍是介绍的方式，不是功能名。先听到一个人怎么介绍自己，再慢慢看到他的校园生活长什么样，节奏慢下来，看图选人的感觉就淡了。

五条原则：
1. 人在前，声音在后。Discover 展示的是人（同校、同课、同活动是主线），语音简介只是这个人卡片里的一段介绍，不是独立的语音流、不是内容 feed。
2. 界面不贴语音标签。用户看得到的地方不出现 Voices / Voice Match / Reply with your voice / “语音交友 / 语音社交 / 先听声音”这类词。
3. 门不是锁，是节奏。照片随听渐显，界面无数字、无进度条、无百分比、无解锁文案。
4. 慢，一次一个人。不用无限刷的 feed；Discover 一次一个人，听完再认识下一个。
5. 校园是主线，语音是佐证。排序与介绍的主线是同校、同课、同活动、同社团；语音回答“这个人是谁”，相册回答“他的校园生活长什么样”。

## 功能模块理念总表（每个模块只做一件事）

| 模块 | 它是什么 | 它不是什么 |
|---|---|---|
| Home 首页 | 今天的校园：今天活动 ×2 + 去同一场活动的人 ×3 | 不是推荐流、不是刷人墙 |
| Discover 认识人 | 慢慢认识一个人：听介绍 → 看相册 → 打招呼 | 不是语音流、不是滑动选人、不是照片墙 |
| Events 活动 | 校园生活发生的地方：Join → 线下见面；参加者先听到人 | 不是第二个 Discover、不是活动黄页 |
| Meet someone new 认识新朋友 | 按同活动 > 同校 > 共同兴趣配对，先听到人、照片随听渐显 | 不是 Voice Match、不是按脸配对 |
| Profile 我的 | 我是谁：我的自我介绍 + 我的大学相册 + 我的活动 | 不是相册墙、不是简历页 |
| Messages 聊天 | 从介绍聊到计划：语音介绍是聊天的第一条消息 | 不是陌生人搭讪场 |
| Coins 金币 | 安静的计费：回复 10 coins，界面不喊 | 不是卖点 |

## 冻结决定（执行中一律不许改，遇到冲突先停下报给用户）

1. 不新增路由：`src/pages.json` 不动；Tab 顺序 Home → Discover → Events 不动；不新增顶级 Tab。
2. 内容模型 A：自我介绍，每人一条（1 道问题 + 1 段音频 + 1 个时长）；语音动态（B 模型，一人多条 feed）本次不做，留作 P2。
3. 发布/编辑入口只留两处：注册 onboarding ice 步 + Profile“我的语音简介”区；Discover 不设发布入口、不放录语音横条。
4. 不改计费：文字/语音介绍各 10 coins；认识新朋友每天 3 次免费、之后 10 coins、Priority 20 coins。
5. 不改 Store 核心与数据模型字段名；只加派生字段与一个写入 action。
6. 头像与相册分离（见阶段 1–2）：头像 1 张只认人，相册 3 张讲校园生活；`avatar_url` 不许等于 photo-1。
7. **用户可见文案禁令**：不许出现 Voices / Voice Match / Reply with your voice / 语音交友 / 语音社交 / 先听声音 / 百分比 / 解锁等词；照片用随听渐显，不许做进度条与百分比，不许写“先听完 / 还差多少”这类锁文案。内部标识（路由 `auto-match`、字段名 `voice_intro`、`can_reply` 等）不改名，但绝不出现在用户文案里。
8. 颜色、渐变、阴影只用 `src/config/theme.json` 已有的 token；字号只用排版阶梯表（见阶段 6）；不许新发明颜色与字号。
9. 只做本地 Git 提交，不执行 push，不改远端。每阶段结束各提交一次，提交信息写清阶段号。

---

## 阶段 0 — 先做 P0 v1 返工，再开新活

P0 v1 已执行，文案与照片卡是旧方向。先按 `docs/Cimoa-B-P0-Codex提示词.md` 里的返工清单 **R1–R9** 逐项改（R1 模式名、R2 语音卡按钮与锁文案、R3 `primary.label`、R4 Hero 文案、R5 TodayOnCampus、R6 活动详情区、R7 Home 入口卡、R8 录音页标题、**R9 大头像照片卡改为小头像 + 相册轮播**）。返工完跑三项检查、本地提交一次，再进阶段 1。

**UI 落点**：返工后的每处以 B 设计文档 UI 实现规格（U0–U10）及 §12 头像与相册分离口径为准量，不凭感觉。

## 阶段 1 — 图片资源：Codex 自己找（先找图，再改代码）

现状：种子用户 9 人的 `photo-1/2/3.jpg` 全是人像，且 `avatar_url` 就是 photo-1 原图。先把图换对，再改展示。

1. **找图来源**：只用免费可商用的真实照片——Unsplash、Pexels、Openverse（CC0 / CC-BY，CC-BY 的在 `docs/seed-image-sources.md` 里记作者与链接）。不许用 AI 生成的人脸，不许用随机网图、不许盗链（必须下载到本地，不许留远程 URL）。
2. **头像（9 张）**：每人 1 张独立人像（脸部清晰、自然光、校园感），存为 `static/assets/discover/<slug>/avatar.jpg`；与相册不许是同一张。
3. **大学相册（9 人 × 3 张 = 27 张）**：每人 3 张，内容按 1 张校园风景 + 1 张美食或活动 + 1 张学习或日常配；3 张里最多 1 张以人物为主角，其余 2 张主角必须是场景/食物/活动本身。覆盖 `static/assets/discover/<slug>/photo-1.jpg`、`photo-2.jpg`、`photo-3.jpg`（文件名不动，只换内容）。
4. **规格**：JPG，单张宽度不超过 1200px、大小不超过 300KB（用工具压缩，不过度压缩到模糊）；横构图为主；每张图记录来源 URL 与许可到 `docs/seed-image-sources.md`（新建文件，只记事实）。
5. **校验**：每张图下载后确认能打开、尺寸与大小达标、不是人像特写（相册）/是清晰人像（头像）；`seed.js` 里 `focal_points` 按新图重设（人像脸部约 50% 30%，风景/食物取画面主体）。
6. 跑三项检查、本地提交一次。

**UI 落点**：本阶段只换图文件与来源记录，不改任何页面；换图后 Discover 卡与 found 页的画框尺寸不变（686×520rpx）。

## 阶段 2 — 模型与门控：头像/相册解绑 + 统一判定

### 2.1 Store 写入路径（生产侧闭环的根）

- `src/stores/store.js` 新增一个 action `save_my_voice_intro({ audio_id, question_id })`：校验音频存在、问题属于本人 3 道题之一、时长 > 0，然后写 `users.bio_audio_id`；同时把 `bio_audio_id` 加进 `update_profile` 白名单（目前白名单里没有它）。
- `save_media` 与 `update_profile` 不许再出现“写了音频却不写 `bio_audio_id`”的路径；删除后 `bio_audio_id` 置空，`voice_feed` 立即排除本人。
- 头像与相册的写入分开：头像写 `avatar_url`，相册写 `photo_ids`（3 张，位置 0/1/2 各对一位提示）；不许用头像接口写相册，反之亦然。

### 2.2 读侧与门控唯一入口

- 读侧唯一入口是 `src/stores/voiceFeed.js` 的 `voice_feed()` / `event_voice_feed()`；门控唯一判定是 `src/utils/voiceListening.js` 的 `can_reply(user_id, question_id, audio_id)`。不许各处各写一份过滤或一份 80%。
- `can_reply` 的判定依据是**累计实听秒数**（seek 跳过的不计），阈值为音频时长 × 0.8；听过状态随账号持久化（与 `voice_feed` 同源的 Store 字段，Key 仍是 `[auth_context, user_id, question_id, audio_id]`），切 Tab、杀进程重进后还在；注销账号时清空。
- **呈现为随听渐显**（数字写死）：进度 `p` = 累计实听秒数 ÷（音频时长 × 0.8），clamp [0,1]；照片画框 `filter: blur(12px × (1 − p))` + `opacity: 0.55 + 0.45 × p`，600ms ease；Say hi / Connect 按钮 opacity 同式，背景与文字色不变（柔和≠变灰锁住）；p=1 后保持清晰，已听过的人切 Tab 回来直接清晰，不重新变模糊；只改 `filter` 与 `opacity` 两个 style 绑定。界面无数字、无进度条、无百分比、无解锁文案。
- 改完后全项目 grep `Send shot` 必须零命中（含 `discover/profile.vue` 的 fallback 文案）；grep `ratio >= 0.8` / `>= 0.8` 之类各自写的门控，必须只剩 `can_reply` 一处；grep 用户可见的 `Voices` / `Voice Match` / `Reply with your voice`，必须零命中。
- 跑三项检查、本地提交一次。

**UI 落点**：本阶段无新增界面；随听渐显只动照片画框与按钮的 `filter`/`opacity`，不改布局、不加进度条。

## 阶段 3 — 注册与 Profile：生产侧闭环（发布入口只留两处）

### 3.1 `src/pages/onboarding/ice.vue`：选题 + 录音

- 上段选 3 道文字题（已有逻辑不动），下段录 1 条自我介绍：从刚选的 3 道题里挑 1 道 → 录音（12 秒左右）→ 预览 → 保存（走阶段 2 的 `save_my_voice_intro`）。
- `save_onboarding_step('complete')` 加校验：无 `bio_audio_id` 不能置 `onboarding_status='complete'`，`discoverable` 保持 false；Complete 按钮无语音时禁用，文案 `Record your voice intro to finish`。
- **UI 落点**：选题卡 96rpx 高一行一道题；录音区在选题区下方，录音键 160rpx 圆形、波形行 96rpx；两段之间间距 32rpx。

### 3.2 `src/pages/onboarding/photos.vue`：同一页内分两段（不新增路由）

- 上段“你的头像”：1 张，必填，圆形裁剪预览 160rpx；文案 `Add a photo so people can recognise you`。
- 下段“你的大学相册”：3 张，必填，3 个空位各带一句轻提示（`A corner of your campus` / `The best meal you've had lately` / `What you've been up to`），提示是文案引导、不是强制分类，不做人脸检测。
- 两段都完成才能继续；头像与相册用不同上传入口，互不混用。
- **UI 落点**：两段之间用 48rpx 间距 + 分隔线分开；相册 3 个空位横排三格，每格 200×200rpx、圆角 28rpx；未传显示虚线框 + 提示句，不显示默认人像。

### 3.3 新建 `src/pages/profile/voice-intro.vue`：我的自我介绍页

- 内容：有介绍显示问题 + 波形 + 时长 + 播放；无介绍显示空态 `Record a 12-second intro so people can hear you first`。
- 操作：`Record` / `Re-record` / `Delete`（删除用 `*ConfirmDialog` 确认）；重录替换旧音频，旧 media 行 `discard_media`。
- 入口 ×2（Discover 不设发布入口）：① `src/pages/profile/index.vue` 新增“我的自我介绍”区（目前 `ice|voice` 零命中，必须加；有介绍显示波形 + `Edit`，无介绍显示空态 + `Record`）；② onboarding ice 步（3.1）。不要在 Discover 加 `＋` 按钮、空态发布按钮或录语音横条。
- `src/components/ProfileVoiceIntro.vue` 保持纯展示，只加 `Edit` 透传进 voice-intro 页。
- 存量无介绍账号：进 Profile 时顶部出现不可关闭的横条 `Record your intro to say hi to people`，点进 voice-intro 页；只听不受影响。Discover 不放这条横条。
- 存量无相册账号：进 Profile 时同一位置出现另一条横条 `Add photos from your campus life`，点进照片编辑；两条横条并列显示，不叠加。
- Profile 照片编辑同样分两段：头像编辑 + 相册编辑（可换单张，不必三张一起重传）。
- **UI 落点**：横条 112rpx 高、通栏、圆角 28rpx；自我介绍区卡片圆角 28–32rpx、内边距 32rpx；波形行 96rpx。

### 3.4 门控收口

- `src/components/VoiceFeedCard.vue`、Discover Photos 模式底部主按钮、资料页 `say_hi`、认识新朋友 found 页：全部改为调 `can_reply`，不许各自写判定。
- 跑三项检查、本地提交一次。

## 阶段 4 — Discover / Events 去重与 Home 跳转

### 4.1 Discover：一次一个人（默认）

- `modes` 从 `['Voices','Events','Photos']` 改为 `['People','Photos']`（模式名用户不可见，内部标识保留 `Voices` 不改名——只改展示文案，不改 mode 值与数据流）。默认 People。
- **People 卡布局（从上到下固定顺序，尺寸写死）**：小头像 112rpx + 名字（36–40rpx w700）+ 学校/专业行 → 自我介绍问题（36rpx w700）→ 波形行 96rpx + 时长 → 相册画框 686×520rpx（轮播，横滑切换 3 张 + 小圆点）→ Say hi 通栏按钮 100rpx 高 → `View profile` 文字链 → `Meet the next person`（下一张卡，300ms 淡入 + 上滑 16rpx）。
- 相册画框随听渐显（阶段 2 的数字）；听之前画框柔和、只显示第 1 张；Say hi 提前点不弹错，只继续播放介绍。
- **Photos 次级模式**：改定义为“看他的大学相册”（轮播浏览同一人的 3 张相册），入口安静、不抢戏；不做滑动选人。
- 删掉 Discover 里的 Events 段：列表、卡片、空态文案一并删除；空态 `Explore events` 按钮保留，进 Events Tab。
- **UI 落点**：卡片宽 686rpx、页面边距 32rpx；未播放/播放中/播完/加载中/加载失败/空态六种状态各有样式，写死在 B 设计文档 U1 里，按它实现。

### 4.2 Events Tab 是唯一活动列表

- `My campus` 改名 **Joined**（它本就是已报名的活动，不是校园推荐）。
- Join 流程收口到一处：列表行内 Join 与详情页 Join 都调同一个 `store.join_event` + 同一个 `EvJoinConfirmDialog` + 同一个 `join-success`；删除其中一套重复实现（留详情页 `use_event_page` 的那套）。
- 详情页参加者区改名 **Who's going**：参加者行 112rpx 高（小头像 88rpx + 名字 + 活动名），Join 前只听介绍、不打招呼；Join 后才可打招呼。
- Events 列表卡的“Event group chat / Manage”链接：点进群聊页，不要只进详情页。
- 删掉只写不读的死代码：`event_preferences.filters` 与 `saved_event_ids` / `toggle_event_saved`（本次不做“收藏活动”新功能，直接删，不留假入口）。

### 4.3 Home 跳转与 Today 区

- Home 顶部 Today 区：今天活动 ×2 + 去同一场活动的人 ×3；活动行 168rpx 高、人行 112rpx 高。
- 行为定死：Home 上点一条推荐的人，**整条卡片可点**；跳转目标不变（仍是 Discover），但补齐三件事：① `requested_voice` 从 Discover 本地 `ref` 移到 Store 持有，`select_mode` 切换模式不再清空它；② 跳过去后那张卡自动开始播放（带 `autoplay` 标记，只认 Home 点过来的那一次；若系统不允许自动播放，则该卡高亮 + 播放键脉冲提示，需真机验证）；③ 目标不在 `voice_feed` 里时，Discover 顶部 Toast `We couldn't find that person.`，不要静默落在流顶部。
- 跑三项检查、本地提交一次。

**UI 落点**：Toast 高于 Tab 栏 32rpx，3 秒自动消失；卡片切换 300ms ease-out；播放/暂停图标切换 200ms；按钮按压只变 opacity（100ms），无缩放。

## 阶段 5 — 筛选修真 + Seed 补数据

### 5.1 Discover：新增真筛选（以前根本没有）

- 筛选行 chips：`My university`（只剩同校）、同活动（只剩同活动人）、排序三档（最近 / 同校优先 / 同活动优先）；筛选状态放 Store，切 Tab 回来还在。
- **UI 落点**：筛选 chips 高 64rpx、圆角 32rpx、横排可滑；选中态用主题渐变边框，不用纯色块。

### 5.2 认识新朋友偏好：把有逻辑无 UI 的条件补齐

- preferences 页补齐控件：性别、语言、目标、`interest_mode`；新增“Must share at least one selected interest”开关（默认关）。
- 兴趣只计分不筛选的问题：开关开时才按兴趣过滤，关时只计分。
- 未知即通过：身高 `null`、语言为空的候选人不因未知被排除（Liam、Jordan、Alex、Zoe 因此进池）。
- Seed 补数据：Liam / Jordan / Alex / Zoe 补 `height_cm` 与 `languages`；默认兴趣 `interest_ids: ['kpop']` 改为能匹配到种子用户的兴趣（`photography`）；测试账号 Ethan（me）补一条测试用自我介绍（静态测试音频即可，标 `synthetic: true`），用于验证发布/重录流程。
- 跑三项检查、本地提交一次。

## 阶段 6 — 认识新朋友补丁（先听到人、照片随听渐显）

- `src/pages/auto-match/index.vue`：标题 `Auto Match` → `Meet someone new`；三步改为 `Introduce yourself` → `Meet someone new` → `You both decide`；新增“我的自我介绍”行（有介绍显示问题 + 波形 + 时长 + `Re-record`，无介绍显示 `Introduce yourself to meet people on campus`）；没有介绍时 Join 按钮是柔和的，点它进介绍页，不进池子。
- `src/pages/auto-match/searching.vue`：标题 → `Looking for someone on your campus`；删掉候选人头像预览 `search_avatar`（匹配前不显示候选人照片）；自己的头像保留，对侧用波形占位。
- `src/pages/auto-match/found.vue`（改动最大）：首屏主视觉改成人的卡片——小头像 112rpx + 姓名学校 + 自我介绍问题 + 波形 + 时长，点 ▶ 直接听；相册轮播画框 686×560rpx 下移，随听渐显（阶段 2 的数字）；Connect 按钮照片清楚之前是柔和的（不是灰锁，不写锁文案），清楚之后变亮，提前点只继续播放；`View profile` 降为文字链；新增 `Why you two` 行（同活动名 + 共同兴趣 chips）；倒计时、确认弹窗、离开流程保留不动。
- `matchPresentation.js`：新增只读派生字段 `voice_audio_url`、`voice_question_text`、`voice_duration_ms`、`voice_audio_id`、`shared_event_names`、`my_voice_ready`、`my_voice_audio_url`、`my_voice_question_text`（内部标识，不改名）；`am_img` 保留，但 found 页在照片完全清楚之前不许以清晰状态渲染它；`access_error` 与历史 fallback 名里的 `Auto Match` → 用户可见处改为 `Meet someone new`。
- `localMatching.js` + `autoMatching.js`：候选人必须有可播放的自我介绍（判定与 `voiceFeed.js` 复用）；评分改为同活动 > 同校 > 共同兴趣 > 共同目标（照片不参与评分）。
- **UI 落点**：found 页元素顺序——人卡 → 相册画框 → Why you two → Connect 通栏 100rpx → Pass 文字链；卡片切换与渐显数字与阶段 2 一致。
- 跑三项检查、本地提交一次。

## 阶段 7 — 排版与 UI 收敛（最后做，统一量一遍）

上一版核查结论：不是被整体放大，是设计 token 本身超标——标题 36.3pt w800、人名 25.8–29.6pt w800、字重 700/800 泛滥、卡片圆角 22–34pt、主按钮 57–59pt、Tab 栏 97.3pt + 安全区；次因是 Profile 简介用 Caveat 手写体 25.8pt 居中、标题字距 -0.035em 行高 1.04；正文 15–17pt、次要 13–16pt、行高、页边距本身正常，不动。

按这张阶梯表全项目收敛（375pt 基准，1rpx = 0.5pt）：

| 层级 | 目标字号 | 字重 | 行高 |
|---|---|---|---|
| 导航大标题（仅 1 处） | 68rpx / 34pt | 800 | 1.1 |
| 页面标题 | 56rpx / 28pt | 800 | 1.15 |
| 卡片标题 / 人名 | 36–40rpx / 18–20pt | 700 | 1.2 |
| 正文 | 34rpx / 17pt | 400 | 1.45 |
| 次要文字 | 28rpx / 14pt | 400 | 1.4 |
| 说明 / 标签 / 状态 | 24rpx / 12pt | 500 | 1.3 |
| 按钮文字 | 34rpx / 17pt | 600 | — |
| 主按钮高度 | 100rpx / 50pt | — | — |
| Tab 栏总高 | 166rpx / 83pt（含安全区） | — | — |
| 卡片圆角 | 28–32rpx / 14–16pt | — | — |
| 页面边距 | 32rpx / 16pt | — | — |
| 个人简介 Bio | 34rpx / 17pt，系统字体 | 400 | 1.5 |

- 字重全项目只留三档：400 正文、600 强调、800 仅页面标题；删掉 750 这类非标准值；600 以下的次要文字一律降回 400。
- 标题字距从 -0.035em 放到 -0.01em，标题行高从 1.04 放到 1.15。
- Profile 简介：字体从 `'Caveat', cursive` 改回系统字体，字号 51.527rpx → 34rpx，字重 600 → 400，行高 1.25 → 1.5，对齐方式居中 → 左对齐。
- 头像/图标：连接头像 148.855rpx → 120rpx；资料头像 229.008rpx → 180rpx；顶部圆形按钮 103.053rpx → 88rpx。只改尺寸，不改位置与点击逻辑。
- Tab 栏：`App.vue` 里 `--app-main-tab-bar-height` 从 194.657rpx → 166rpx（含安全区）；pill 高度 → 98rpx，圆角 → 32rpx。
- 通用按钮 `.cimoa-button` 文字 24rpx → 34rpx（与主按钮统一），高度 86rpx → 100rpx。
- **不做**：不改任何 JS / Store / 路由 / 文案 / 颜色 / 图片；不改正文、次要文字字号与行高；不改页边距以外的布局结构；不碰 `touch-policy` 的 `--app-touch-scale`；不改 Anton / Permanent Marker / Playfair Display 的字体声明。
- 跑三项检查、本地提交一次。

## 收尾检查（每阶段必跑）

```bash
corepack pnpm check:conventions
git diff --check
corepack pnpm build:h5
```

只做本地 Git 提交，不执行 push，不改远端。每阶段结束各提交一次，提交信息写清阶段号与改动类（如 `final: stage 2 can_reply + reveal`）。

## 回执格式

改完后按以下格式回我，不要只说“改完了”：

```
改动文件列表：（每阶段列出文件 + 改了什么）
图片资源：（27 张相册 + 9 张头像的文件清单 + 每张的来源 URL 与许可，记在 docs/seed-image-sources.md 里）
三项检查结果：（每阶段的 check:conventions / git diff --check / build:h5 各自通过或报错原文）
7 个本地提交 SHA：
验收清单：
- [ ] 阶段 0：R1–R9 返工完成，用户可见文案无 Voices / Voice Match / Reply with your voice
- [ ] 阶段 1：9 张头像独立、27 张相册非人像为主角、来源记录完整、单张 ≤300KB
- [ ] 阶段 2：save_my_voice_intro 写入通、can_reply 是唯一判定、随听渐显数字与阶段 2 一致、grep 三项零命中
- [ ] 阶段 3：注册 photos 步分两段、Profile 自我介绍区与横条、Discover 无发布入口
- [ ] 阶段 4：Discover 一次一个人 + 相册轮播、Events 段已删、My campus 已改 Joined、Home 跳转三件事齐
- [ ] 阶段 5：Discover 真筛选、偏好控件齐、Liam 等 4 人进池、默认兴趣能匹配到人
- [ ] 阶段 6：found 页先听到人、相册轮播随听渐显、Why you two 可见、计费不变
- [ ] 阶段 7：标题 56rpx、人名 36–40rpx、字重三档、按钮 100rpx、Tab 栏 166rpx、简介系统字体
- [ ] UI 逐屏对照 B 设计文档 U0–U10 及 §12 头像与相册分离口径打勾，逐项量，不凭感觉
阻塞项：（如有，写清文件与原因；例如哪张图找不到合适来源、哪个已有测试因此失败）
未做的事：真机测试、WKWebView 验收、商店截图重排、App Store 文案提交，本次一律没做
```

## 真机验证（下一条独立指令，不在本提示词里做）

- T1：Home 点一个人 → Discover 是否重建页面、重跑 `onLoad`、`?voice=` 是否生效、自动播放是否被系统允许。
- T2：Discover 切到别的 Tab 再回来，`mode` 与筛选是否保留（uni-app Tab 页是否保活）。
