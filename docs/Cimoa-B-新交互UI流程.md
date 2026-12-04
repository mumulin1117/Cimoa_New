# Cimoa B 方案 v2：慢慢认识一个人 — 新交互 UI 流程设计

版本：v2（2026-12-01）｜v1 作废原因：v1 把语音当卖点喊（满屏 Voices / Voice Match / Reply with your voice），像个语音交友 App，与“大学交友”主题不匹配。
2026-12-01 补：UI 实现规格（见新增章节“UI 实现规格”，三份 Codex 提示词同步引用它）。
选择：B. 中改 — 把“先听后看、慢慢认识”变成主流程（不改定位、不删 Tab、不重写 Store 核心）
依据：实查 `/Users/linqian/Documents/Cimoa_New` — `src/pages.json`、`src/config/navigation.js`（MAIN_TABS: Home → Discover → Events）、`src/pages/discover/index.vue` + `src/utils/discoverSwipe.js` + `src/config/discoverDeck.js`、`src/pages/events/index.vue`、`src/pages/home/index.vue`、`src/stores/discoverFlow.js`（`introduction_context`，primary 默认 `Send shot`）、`src/pages/discover/icebreaker/{select,text,voice,preview}.vue`、`docs/cimoa-discover-request-flow.md`（文字/语音各 10 coins，2026-10-20 定）

## 一句话定位（重提时第一句就这么讲）

> Cimoa 是在校园里慢慢认识一个人：先听到一个人怎么介绍自己，再慢慢看到他长什么样——节奏慢下来，看图选人的感觉就淡了。

审核 30 秒内必须看到这句话成立：打开 App → 看到校园里的人和今天的活动 → 听到一个人的自我介绍。照片、滑动、金币都退后。

## 立意与五条原则（全篇的标尺，每一处文案与交互都按它验收）

1. **人在前，声音在后。** Discover 展示的是人（同校、专业、兴趣、活动是主线），语音简介只是这个人卡片里的一段介绍，不是独立的“语音流”、不是内容 feed。
2. **界面不贴语音标签。** 用户看得到的地方不出现 Voices / Voice Match / Reply with your voice / “语音交友 / 语音社交 / 先听声音”这类词。功能名用校园自然语言：匹配叫“认识新朋友”（Meet someone new），打招呼就叫“打个招呼”（Say hi），回复用的语音只是打招呼的方式，不在文案里自我介绍。
3. **门不是锁，是节奏。** 照片不搞“听到 80% 解锁”、不显示百分比、不提示“还差多少”。改为随听渐显：听得越多，照片越清楚（内部仍可用 80% 实听时长作为完全清晰的阈值，但用户界面上没有任何数字、进度条或解锁文案）。不要有游戏化、闯关感。
4. **慢，一次一个人。** 不用无限刷的 feed 形态；Discover 一次呈现一个人，听完再认识下一个。不要“刷”字、不要无限滚动感、不要下拉加载更多。
5. **校园是主线，语音是佐证。** 排序与介绍的主线是同校、同课、同活动、同社团；语音回答的是“这个人是谁”，不是“这段音频好不好听”。

## 现状 vs 新流程（对照表）

| 位置 | 现状（被判同质化的样子） | B 方案 v2 新流程 |
|---|---|---|
| Discover 默认 | 全屏照片卡片堆叠，左滑右滑，`discoverSwipe.js` + `DISCOVER_DECK` 三层卡片 | 默认是一次一个人：人名、学校、专业、兴趣在前，自我介绍（音频）在卡片里，照片随听渐显；滑动卡片降为次级 Photos |
| Discover 主 CTA | Send shot（`discoverFlow.js` primary label） | Say hi（打个招呼；打招呼的方式是录一段语音回复，对方 Accept） |
| Home 首屏 | 连接卡片 + Auto Match 卡 | 新增 Today on campus：今天的活动 × 2 + 去同一场活动的人 × 3 |
| Events | 第三个 Tab，独立存在 | 变成认识人的入口之一：活动详情 → Who's going（去的人）→ 听听他们的自我介绍 → 加入后打招呼 → 群聊 |
| 认识新朋友 | 以照片匹配为主的自动配对（Auto Match） | 改名 Meet someone new：按同活动 / 同校 / 共同兴趣匹配，先听到人、照片随听渐显；内部路由 `pages/auto-match/*` 不动 |
| Onboarding | 语音在 ice 步，照片在前 | 自我介绍录制变成认识人之前的一步（已有 `pages/onboarding/ice`，只改顺序与必填）；文案是“介绍一下你自己”，不是“解锁” |
| 听介绍 | 要先点进资料页才听到 | 卡片里直接点播放，听是免费的；只有“打招呼”才花 10 coins |
| 商店截图 | 1–3 张是通用 dating，差异点在 4–7 张 | 重排：7 活动 → 4 自我介绍 → 6 转计划 → 5 资料 → 2 列表 → 8 视频 → 1 拼贴 → 3 滑动卡片最后或撤掉 |

## 新信息架构（Tab 不动，Tab 里面的默认内容动）

```
Tab 栏不变：Home | Discover | Events（src/config/navigation.js MAIN_TABS 不动，
CustomTabBar.vue 仍是 3 列 grid，不改原生 Tab 结构）

Home（pages/home/index.vue）
  ├─ 顶部：Cimoa + 头像（不变）
  ├─ NEW：Today on campus（今天）
  │    ├─ 活动卡 ×2：Sunset Picnic · Today 5:30 PM · Central Lawn · 12 going
  │    └─ 去同一场活动的人 ×3：小头像 + 名字学校 + 自我介绍播放
  ├─ 原有：People you've met 连接卡片（保留，往下移）
  └─ Auto Match 卡 → 改文案为 Meet someone new（入口不变）

Discover（pages/discover/index.vue）— 改动最大的一页
  ├─ 默认：一次一个人（人名、学校、专业、兴趣 + 自我介绍音频 + 随听渐显的照片），见 §2
  └─ 次级：Photos（原滑动卡片，见 §5；经由页面里安静的 Photos 入口进入，不是默认）

Events（pages/events/index.vue）— 基本不动，只加一个入口
  └─ 活动详情页新增：Who's going（去的人，每人一段自我介绍，点播）
```

关键决定：B v2 **不新增顶级路由**。Discover 的默认视图与 Photos 是 `index.vue` 内的本地 state，不是 `pages.json` 的新页面。这样 `pages.json` 不动、Tab 不动、Store 核心不动，改动集中在一页 + 两个新组件。

## §1 启动后 30 秒：审核看到什么

```
Splash → Welcome → 登录/注册（已有流程不动）
  → Home
    1. Today on campus：Sunset Picnic 卡片（时间/地点/名额真实数据）
    2. 去同一场活动的人：Lina 的自我介绍 “How would you spend your ideal weekend?” 0:18，点 ▶ 直接听
    3. 点 Discover（中间 Tab）
  → Discover 默认一次一个人
    4. 第一张不是大照片，是一张人的卡片：名字、学校、专业 + 自我介绍音频 + 柔和的照片
    5. 越听，照片越清楚；听完，Say hi 自然变亮
  → 点 Events
    6. Campus events 列表 → Sunset Picnic → Join event → Who's going → 群聊
```

30 秒内出现的东西：校园里的人、活动、时间地点、真实报名、一段自我介绍。30 秒内不出现的东西：全屏大照片、左滑右滑、Send shot、任何“语音”标签。

## §2 Discover（新默认页，核心设计）

### 2.1 一张人的卡片长什么样

```
┌─────────────────────────────────────┐
│  ○ Lina, 21 · HKU · Business        │  ← 头像小圆 56px，不是全屏照片
│  🎧 “How would you spend your      │
│      ideal weekend?”                │
│  ┌────────────────────────────────┐ │
│  │ ▸ ━━━●━━━━━━━━━━━  0:18        │ │  ← 点 ▶ 直接听，波形实时走
│  └────────────────────────────────┘ │
│  ♪ Good Luck, Babe! · Chappell Roan │  ← 已有歌曲字段，保留
│  [ Say hi ]                         │  ← 照片清楚了自然变亮；之前是柔和的
│  [ View profile ]（文字链，不强调）  │
│  [ Meet the next person → ]         │  ← 听完再认识下一个；一次一个人
└─────────────────────────────────────┘
   ↓ 点“下一个” → 下一个人（一次一个，不是无限滚动）
```

规则（写死，不留模糊）：

- 照片不是主视觉：头像 ≤ 56px 圆角，不放全屏大图；点 View profile 才进原 `profile.vue`。
- **照片随听渐显（本方案唯一的“门”，且没有锁的样子）**：照片初始是柔和的（模糊 + 低透明度），清晰度随实际听过的秒数渐进提高；内部以实听时长达到音频时长 80% 为完全清晰的阈值（判定复用 `src/utils/voiceListening.js` 的 `can_reply`，只改呈现，不另写判定）。界面上不显示百分比、不显示进度条、不写任何“解锁 / 还差多少 / 先听完”文案。Say hi 按钮随照片一起由柔和变清晰——不是“灰掉的锁”，是没有被强调的状态；提前点它不会弹错，只会继续播放这段介绍。
- 听是免费的：播放不扣币、不弹购买；只有点 Say hi、录一段语音并确认发送时才走 10 coins（复用现有 `complete_coin_spend`，不改计费）。
- 一条卡 = 一个人 + 一个问题 + 一段介绍：不混多条，不自动连播；播完停住，等用户点下一条或“下一个”。
- 一次一个人：默认视图一次只呈现一个人；点 `Meet the next person` 再认识下一个。不做无限滚动，不做下拉加载更多，不做“刷”。
- 空态：没有人时显示 `No one here yet — join an event to meet people there`，并给一个去 Events 的按钮；不许用假人、假介绍填充。
- 排序：同校 → 同活动参加者 → 同兴趣；不按颜值、不按照片热度排序（排序字段写进 `discoverFlow` 的派生 selector，不在页面里临时排）。

### 2.2 点 Say hi 之后（复用已有破冰链路，不重写）

```
人的卡片 → Say hi
  → pages/discover/icebreaker/voice.vue（已有，问题与目标人预填，不再经 select 页选人）
  → 录一段语音 → Review（已有预览页）
  → 确认发送 → 10 coins 原子扣费（已有 complete_coin_spend）
  → pages/connections/sent：Waiting for reply（已有）
  → 对方在 Home / connections/received 收到同一 request_id
  → 对方 Accept → 同一 conversation_id 进 messages/chat（已有）
```

改动点只有两处：

1. 入口：从人的卡片直接进 `voice.vue?user_id=…&question_id=…`，跳过 `select.vue` 的选人、选题两步；`text.vue` 降为录音页里的 `Switch to text` 次级入口（截图 4 已有这个按钮，保留）。
2. 文案：`Send shot` → `Say hi`；`Send Request · 10 Coins` 保留金额，但主按钮文案是 `Say hi`。录音页标题不是“录语音介绍”，而是 `Say hi to Lina`（向这个人打招呼）。

### 2.3 数据与 Store（只加派生，不动核心）

- 新增只读派生（建议放 `src/stores/selectors.js` 或新建 `src/stores/voiceFeed.js`，二选一，不要两处各写一份）：
  - `voice_feed(auth, now)`：返回 `[{ user_id, question_id, question_text, audio_id, duration_ms, song, university, event_ids }]`，只含已有自我介绍、已有问题、未拉黑、非本人。
  - `event_voice_feed(event_id)`：参加者自我介绍列表，供活动详情复用。
- `introduction_context`（`src/stores/discoverFlow.js`）改一处：`primary.label` 由 `Send shot` 改为 `Say hi`，`destination` 不变（仍进 icebreaker select，人的卡片走直达 voice 的分支时单独传参）。
- `drafts` / `requests` / `complete_coin_spend` / 金币账本：**不动**。B 方案不改计费、不改数据模型，只改入口与排序。
- Seed：`src/stores/seed.js` 里 Chloe / Liam / Lina 三人必须各有一条真实自我介绍（已有介绍字段的补齐，没有的不要用占位波形假装有）。

## §3 Events：从第三个 Tab 变成认识人的入口

Events 页本身（`pages/events/index.vue`、`detail.vue`、`participants.vue`、`group.vue`、`join-success.vue`）基本不动，只做两处加法：

### 3.1 活动详情页加“Who's going”区

```
Sunset Picnic · Today 5:30 PM · Central Lawn · 12 going · 8 spaces left
[ Join event ]（已有）
  ↓
Who's going（已有头像行）
  ↓ NEW
Who's going（去的人 ×3）
  ○ Lina  0:18  ▶  [ Say hi ]
  ○ Ethan 0:12  ▶  [ Say hi ]
  ○ Chloe 0:15  ▶  [ Say hi ]
  ↓ 点 Say hi → 同 §2.2 的 voice.vue（带 event_id 回跳）
```

规则：

- 只有已报名的人才出现在这里；没报名的人不出现（不要为了凑数把路人放进来）。
- Join event 之前只能听、不能打招呼；Join 之后才能 Say hi。先参与活动，再发起连接——这是活动社交与 dating 的分界线，写进 `event_join_blocker` 的同一校验里，不要只在 UI 上藏按钮。
- Join 成功页（`join-success.vue`）加一行：`See who's going — 3 people`，点进去就是上面这个区；不要只显示“报名成功”就结束。

### 3.2 Home 的 Today on campus（新组件，复用已有数据）

- 新组件建议名：`TodayOnCampus.vue`（放 `src/components/`），数据只读 `store.event_feed` + `voice_feed`，不新建 Store。
- 内容：今天的活动 ×2（按时间最近）+ 去同一场活动的人 ×3；点活动进 `events/detail`，点人进 Discover 的对应卡片（带锚点，不新开页）。
- Home 原有连接卡片与认识新朋友卡保留，位置下移；Today 区在首屏顶部，审核一打开 Home 就看到活动与校园里的人。

## §4 Home 与“认识新朋友”的改动（小，但必须改）

| 位置 | 改动 |
|---|---|
| Home 顶部 | 新增 Today on campus 区（§3.2）；原连接卡片下移一位 |
| 认识新朋友入口 | 文案改为 Meet someone new；副文案改为 `Someone from your campus — same classes, same events, same interests.`；路由 `pages/auto-match/*` 不动（内部名不改），只改入口文案与匹配排序说明 |
| 匹配逻辑 | 排序因子改为：同活动 > 同校 > 共同兴趣；照片不参与排序（`src/stores/autoMatching.js` / `localMatching.js` 的排序处改，不动状态机） |
| Profile 页 | 自我介绍（已有 `ProfileVoiceIntro.vue`）移到资料顶部，照片往后；没有自我介绍的账号在 Discover 里不出现 |

## §5 Discover · Photos（原滑动卡片，降级保留）

不是删掉滑动，而是让它不再是默认、不再是唯一：

- 入口：Discover 页面里安静的 `Photos` 入口；默认不选中；从默认视图点过去才加载卡片堆叠。
- 行为不变：`discoverSwipe.js` + `DISCOVER_DECK`（threshold_ratio 1/3、exit_ms 260、三层卡片）**原样保留**，只在 Photos 模式下启用；默认视图不注册 pointer 手势，不加载卡片层。
- 文案：Photos 模式顶部加一行小字 `Photos are just a part of it — take your time.`；卡片底部主按钮仍是 Say hi（不是 Send shot），点进去走 §2.2。
- 这样改的好处：老代码不删、老测试不全废，但审核默认路径里已经看不到“左滑右滑选人”。

## §6 Onboarding：自我介绍变成认识人之前的一步（只改顺序与必填）

现有 onboarding 路由（`src/pages.json`）：basic → uni → major → photos → about → interests → goal → ice → notif → complete。

B 方案只改两点：

1. `ice`（自我介绍）提前到 photos 之后、about 之前，并且设为必填：没有录好一段自我介绍，不能进入 Discover；提示文案 `Introduce yourself so people can get to know you`。
2. Profile 的自我介绍与 onboarding 的 ice 共用同一条录音（已有 `ProfileVoiceIntro.vue` / `icebreaker/voice.vue`，不要各存一份）。

不改：注册、验证码 009789、学校/专业等字段；不新增 onboarding 页面。

## §7 需要改动的页面 / 代码清单（按文件，可直接给 Codex）

### P0 — 必须做，否则重提仍像 dating

| # | 文件 | 改什么 |
|---|---|---|
| 1 | `src/pages/discover/index.vue` | 默认改成一次一个人（人名、学校、专业、兴趣 + 自我介绍音频 + 随听渐显的照片）；Photos 经由安静入口进入，只在 Photos 模式挂 discoverSwipe 手势；一次一个人，不做无限滚动 |
| 2 | `src/components/VoiceFeedCard.vue`（新建） | 人的卡片：小头像 + 姓名学校专业 + 问题 + 波形播放 + 歌曲 + Say hi 按钮；照片随听渐显（内部复用 `can_reply` 判定，界面无数字、无进度条、无解锁文案）；复用 `IcebreakerAudio.vue` + `RequestAudioPlayer.vue`，不重写播放器 |
| 3 | `src/stores/discoverFlow.js` | `primary.label`：`Send shot` → `Say hi` |
| 4 | `src/stores/selectors.js`（或新建 `voiceFeed.js`） | 新增只读派生 `voice_feed` / `event_voice_feed`；排序：同校 → 同活动 → 同兴趣 |
| 5 | `src/pages/discover/icebreaker/voice.vue` | 支持 `?user_id=&question_id=&event_id=` 直达预填；回跳带 event_id；录音页标题是 `Say hi to <名字>` |
| 6 | `src/pages/home/index.vue` | 顶部新增 Today on campus 区（新组件 `TodayOnCampus.vue`）；认识新朋友卡文案改 Meet someone new |
| 7 | `src/components/TodayOnCampus.vue`（新建） | 今天活动 ×2 + 去同一场活动的人 ×3，只读 event_feed + voice_feed |
| 8 | `src/components/DiscoverHeroHeader.vue` | 文案改掉：不再是 Find Your Campus People，改为 `Take your time` 之类（具体文案见 §9） |
| 9 | `src/pages/events/detail.vue` | 新增 Who's going 区；Join 前只听不打招呼，Join 后可 Say hi |
| 10 | 商店截图 + App Store 文案 | 重排 7 → 4 → 6 → 5 → 2 → 8 → 1 → 3；第一句改定位句（§9），不只换图 |

### P1 — 做完更像校园社交

| # | 文件 | 改什么 |
|---|---|---|
| 11 | `src/pages/events/join-success.vue` | 加 `See who's going` 入口 |
| 12 | `src/stores/autoMatching.js`、`localMatching.js` | 匹配排序：同活动 > 同校 > 共同兴趣；照片不参与排序 |
| 13 | `src/pages/onboarding/ice.vue`（路由 `pages/onboarding/ice`） | 提前 + 必填，认识人之前的一步 |
| 14 | `src/pages/profile/index.vue` / `ProfileVoiceIntro.vue` | 自我介绍移到资料顶部 |
| 15 | `src/pages/discover/profile.vue` | View profile 入口保留，但主按钮改为 Say hi |

### 不动的文件（B 方案明确不碰）

- `src/pages.json`：不新增路由
- `src/config/navigation.js`：MAIN_TABS 顺序与 3 个 Tab 不动
- `src/components/CustomTabBar.vue`：3 列 grid 不动
- `src/utils/discoverSwipe.js`、`src/config/discoverDeck.js`：原样保留，只在 Photos 模式启用
- `src/stores/store.js`、`transactions.js`、`coinPackages.js`：计费 10 coins、账本、购买流程不动
- `src/config/theme.json`：配色不动（B 方案不靠换色过审）
- `docs` 流程文件：按模板项目开发流程走阶段 5 单页验收，Discover 改完先做 local passed，依赖齐了再 verified；不要直接标 verified

## §8 状态与异常（每一条都要有真实现象，不要 Toast 假成功）

| 状态 | 现象 |
|---|---|
| 介绍加载中 | 波形骨架 + `Loading…`，不显示假波形 |
| 介绍加载失败 | 卡片显示 `Couldn't load this introduction` + Retry；不自动跳下一个人假装没事 |
| 没听完点 Say hi | 不弹错、不提示“先听完”；继续播放这段介绍，照片随听渐显 |
| 余额不足点 Say hi | 进 coins 页（已有 `pages/coins/*`），回跳带 user_id + question_id + draft，不丢录音草稿 |
| 对方已拉黑 / 已有待处理请求 | Say hi 按钮不出现，走 `introduction_context` 已有的 primary 决策（Chat / Waiting for reply / View request），不另写分支 |
| 没报名活动点 Say hi | 按钮文案 `Join the event to say hi`，点进 Join 流程；不要直接弹“不能打招呼” |
| 活动满员 | Join 按钮变 `Full`，去的人仍可听、不可打招呼 |
| 刷新 / 切 Tab 再回来 | 列表位置与播放状态不保留也行，但已听过的人要记住“照片已清楚”，不要每次都重新变模糊 |
| 录音被拒 / 无麦克风 | 走已有权限页（`pages/permissions/mic`），不伪造录音成功 |

## §9 文案（直接可用，审核第一眼就看这些）

- App Store 第一句（副标题）：`Take your time. Meet people on your campus.`（不要再写 Your Campus Your Circle / Find Your Campus People）
- Discover 顶部：`Take your time`；副文案：`Meet someone from your campus. Listen to how they introduce themselves, then decide.`
- Photos 模式顶部小字：`Photos are just a part of it — take your time.`
- Home Today 区标题：`Today on campus`；副文案：`Events happening today, and people going.`
- 活动详情 Who's going 区标题：`Who's going`
- Say hi 按钮：`Say hi`；没有“没听完”的锁文案；余额不足时不改按钮文案，进 coins 页再说。
- 删掉 / 降级的词：`Send shot`、`Auto Match`（用户可见处改为 Meet someone new）、`Find Your Campus People`、`Spark a Real Connection`（作截图标题可留，作产品定位句不要）；以及一切 Voices / Voice Match / Reply with your voice / “语音交友 / 语音社交 / 先听声音” / 百分比 / 解锁文案。

## UI 实现规格（2026-12-01 补：提示词里只写“改什么”不够，Codex 实现 UI 会猜；本章把布局、尺寸、状态、动效写死，三份提示词按本章执行，不许自由发挥）

### U0 总则（全篇适用）

- 尺寸一律用 rpx，括号注 pt（375pt 宽 iPhone 基准，1rpx = 0.5pt）。不要用 px 写布局尺寸；`filter: blur()` 例外，写 CSS px 并注明等效 rpx（见 U2）。
- 颜色、渐变、阴影只用 `src/config/theme.json` 已有的 token（`--cimoa-*` CSS 变量），不许新发明颜色、不许手写色值。
- 字号只用排版阶梯表（`docs/Cimoa-排版字号-Codex提示词.md` §二）：页面标题 56rpx/28pt w800、卡片标题/人名 36–40rpx/18–20pt w700、正文 34rpx/17pt w400、次要文字 28rpx/14pt w400、说明/标签 24rpx/12pt w500、按钮文字 34rpx/17pt w600；字重全项目只留 400/600/800 三档。
- 圆角：卡片与照片 28–32rpx，按钮 pill 100rpx（全圆角），chips pill 32rpx；不要用 45–68rpx 的大圆角。
- 页面左右边距 32rpx（16pt），卡片宽 686rpx（343pt）；`.cimoa-scroll` 的 padding 26/32/48rpx（上 13pt / 左右 16pt / 下 24pt）不变；内容底部再留 24rpx，Tab 栏总高 166rpx（含安全区）之上不压内容。
- 触摸目标最小 88rpx × 88rpx（44pt × 44pt）：播放键、文字链、chips、Photos 入口全部满足；小于 88rpx 的视觉元素外扩透明点击区补到 88rpx。
- 元素主次：名字与问题最大最先看到，波形第二，照片第三，按钮最安静——按钮不许比人名大、不许用描边以外的强调色抢戏。

### U1 Discover“一次一个人”卡（`VoiceFeedCard.vue`）

卡片从上到下，固定顺序，不许调换：

| # | 元素 | 尺寸 / 样式 |
|---|---|---|
| 1 | 头像 + 名字行 | 头像直径 112rpx（56pt），圆形；名字 36–40rpx w700，行高 1.2；第二行 `年龄 · 学校 · 专业` 28rpx w400，单行截断；头像与文字间距 24rpx |
| 2 | 自我介绍问题 | 36rpx w700，行高 1.2，最多 2 行；与上一行间距 24rpx |
| 3 | 波形播放行 | 行高 96rpx；播放键 88rpx 圆形（图标 40rpx）；波形轨道 flex 占满，复用 `IcebreakerAudio` / `RequestAudioPlayer`，不重写；时长 28rpx w500，右对齐；与上一行间距 16rpx |
| 4 | 照片区 | 宽 686rpx × 高 520rpx（343pt × 260pt），圆角 32rpx，`object-fit: cover`；初始状态见 U2；与上一行间距 24rpx |
| 5 | 歌曲行（有字段才显示，没有不编） | `♪ 歌名 · 歌手`，28rpx w400，次要文字色；与上一行间距 16rpx |
| 6 | Say hi 主按钮 | 宽 = 卡片内宽（686 − 2×32 = 622rpx），高 100rpx（50pt），全圆角 pill，文字 34rpx w600；状态见 U2；与上一行间距 24rpx |
| 7 | View profile 文字链 | 28rpx w600，居中；与上一行间距 24rpx；点击区 88rpx 高 |
| 8 | Meet the next person | 文字按钮 28rpx w600，右对齐，带 `→`；与上一行间距 16rpx；点击区 88rpx 高 |

- 卡片本身：内边距 32rpx，圆角 32rpx，背景 `--cimoa-card`，阴影用 theme `card` token；卡片之间无间距（一次只显示一张卡）。
- 状态：
  - 未播放：波形静止，播放键 ▶，照片柔和（U2 初始态）。
  - 播放中：播放键变 ❚❚（200ms 淡入淡出切换图标），波形实时走，照片随听渐显（U2）。
  - 播完：播放键回到 ▶，照片与按钮保持清晰（不回弹），停住等用户点下一个。
  - 加载中：波形区显示 3 条骨架条（theme `skeleton` 色），不显示假波形；`Loading…` 24rpx w500。
  - 加载失败：卡片内显示 `Couldn't load this introduction`（34rpx w400）+ `Retry` 文字按钮（28rpx w600），不自动跳下一个人。
  - 空态（无人）：卡片不出现，整页居中显示 `No one here yet — join an event to meet people there`（34rpx w400）+ 去 Events 的主按钮（100rpx 高）。
- 切换到下一个人：整卡 300ms ease-out，opacity 0→1 + translateY 16rpx→0；旧卡先淡出 200ms 再换新卡，不许两张卡同时出现、不许闪白。

### U2 随听渐显（写死数字，全项目同一套）

- 进度 `p` = 累计实听秒数 ÷ （音频时长 × 0.8）， clamp 到 [0, 1]。累计实听秒数按 `voiceListening.js` 的防快进规则计（seek 跳过的段不计），不要用 `currentTime / duration`。
- 照片：`filter: blur(12px × (1 − p))`（12 CSS px ≈ 24rpx，p=0 时最模糊，p=1 时 0 模糊）+ `opacity: 0.55 + 0.45 × p`；`transition: filter 600ms ease, opacity 600ms ease`。只改这两个 style 属性，不许重渲染整卡；`timeupdate` 每次触发只更新 style 绑定。
- Say hi / Connect 按钮：`opacity: 0.55 + 0.45 × p`，`transition: opacity 600ms ease`；背景与文字色不变（不许变灰、不许改色），柔和态只是“没被强调”，不是“被锁住”。
- p=1 后：照片与按钮保持清晰，状态写入持久化听过状态；之后再进这张卡（切 Tab 回来、杀进程重进、Home 跳过来），照片直接清晰，**不重新变模糊**。
- 全程界面无数字、无进度条、无百分比、无“解锁 / 还差多少 / 先听完”文案；提前点 Say hi / Connect 不弹错、不弹提示，只继续播放这段介绍。
- 例外：认识新朋友 found 页当次播放的清晰度用本页本地 state 驱动（与 P1 提示词一致），但初始清晰度仍读持久化听过状态——已听过的人进 found 页照片直接清晰，不重新变模糊（与 §8“已听过的人要记住照片已清楚”一致）。

### U3 Home Today on campus 区（`TodayOnCampus.vue`）

- 区标题 `Today on campus` 36rpx w700，副文案 `Events happening today, and people going.` 28rpx w400；标题与副文案间距 8rpx，与下方内容间距 24rpx。
- 活动卡 ×2（按时间最近）：每行高 168rpx，圆角 32rpx，背景 `--cimoa-card`，阴影 theme `card`；左封面缩略图 160rpx × 120rpx，圆角 24rpx；右侧标题 34rpx w600（1 行截断）+ 元信息 `时间 · 地点 · N going` 28rpx w400（1 行截断）；行与行间距 24rpx；整行可点进 `events/detail`，无 Join 按钮。
- 去同一场活动的人 ×3：每行高 112rpx；头像 88rpx 圆形；名字 34rpx w600 + 学校 28rpx w400（各 1 行截断）；右侧播放键 88rpx 圆形；行与行间距 16rpx；整行可点进 Discover 对应卡片（带锚点），播放键点按是内联播放、不跳转。
- 区底留白 48rpx，再接原有 People you've met 连接卡片（下移一位，样式不动）。

### U4 Events 详情 Who's going 区（`events/detail.vue`）

- 区标题 `Who's going` 36rpx w700，与上方 Join 按钮间距 32rpx。
- 参加者行 ×3：每行高 112rpx，行间 1px 分隔线（`--cimoa-border`）；头像 88rpx 圆形；名字 34rpx w600；时长 `0:18` 28rpx w500；播放键 72rpx 圆形（点击区外扩到 88rpx）；右侧 Say hi 文字按钮：文字 28rpx w600，最小宽 88rpx、高 64rpx。
- Join 前：行内不放 Say hi 按钮；区底部放一个通栏 ghost 按钮 `Join the event to say hi`（高 100rpx，文字 34rpx w600），点进 Join 流程。
- Join 后：行内 Say hi 出现；活动满员时 Join 按钮变 `Full`（文字不变色、不点），去的人仍可听、不可打招呼。

### U5 认识新朋友三页（`pages/auto-match/*`）

**index（认识新朋友首页）**
- 标题 `Meet someone new` 56rpx w800；副文案 34rpx w400，行高 1.45；与下方间距 32rpx。
- 三步纵向排列，每行高 96rpx：序号圆 64rpx（文字 28rpx w600）+ 步骤文字 34rpx w600；行间距 32rpx。
- “我的自我介绍”卡：宽 686rpx，内边距 32rpx，圆角 32rpx；问题 34rpx w600 + 波形迷你行（高 64rpx）+ 时长 28rpx w500；右侧 `Re-record` 文字链 28rpx w600；无介绍时显示 `Introduce yourself to meet people on campus`（34rpx w400）+ `Record` 主按钮（100rpx 高）。
- Join 按钮：通栏主按钮，高 100rpx，文字 34rpx w600；无介绍时 opacity 0.55（柔和态，点进介绍页，不进池子）。

**searching（正在找人）**
- 居中布局：波形占位 240rpx × 96rpx（3 条竖条，theme `tinted` 色，600ms 循环呼吸动画）；标题 `Looking for someone on your campus` 40rpx w700；副文案 `Looking for someone who shares your classes and events.` 28rpx w400；三者垂直间距各 24rpx。
- 不显示候选人照片、不显示候选人名字；自己的头像 88rpx 保留在顶部，对侧只放波形占位。
- 取消用文字链（28rpx w600），距底部 Tab 栏 48rpx。

**found（先听到人）**
- 与 U1 同款人的卡片：头像 112rpx + 名字 36–40rpx + 问题 36rpx + 波形行 96rpx；照片区 686rpx × 560rpx（343pt × 280pt），圆角 32rpx，随听渐显按 U2。
- `Why you two` 行：标题 28rpx w600（次要文字色）+ chips：pill 高 56rpx，文字 28rpx w500，间距 16rpx，可横向滚动。
- Connect 与 Pass 并排：各 flex 1，高 100rpx，间距 24rpx；Connect 是主按钮（34rpx w600），Pass 是 ghost 按钮；Connect 柔和态按 U2（opacity 随 p 变化），Pass 随时全亮。
- `View profile` 文字链 28rpx w600，居中，距按钮 24rpx。
- 倒计时 `found_timer`：28rpx w500，右上，不抢戏。

### U6 Profile 自我介绍区与自我介绍页（`profile/index.vue`、`pages/profile/voice-intro.vue`）

- Profile 区标题 `Your introduction` 36rpx w700，位于资料顶部（照片之前）；区卡内边距 32rpx，圆角 32rpx。
- 有介绍：问题 34rpx w600 + 波形行（高 96rpx，播放键 88rpx）+ 时长 28rpx w500；右上角 `Edit` 文字链 28rpx w600。
- 无介绍：空态文字 `Introduce yourself — say a little about you, in your own words.` 34rpx w400 + `Record` 主按钮（通栏，100rpx 高）。
- 存量无介绍账号横条（Profile 顶部，不可关闭）：全宽，高 112rpx，圆角 28rpx，背景 `--cimoa-tinted`；文字 `Introduce yourself so you can say hi to people` 28rpx w500，左对齐；右侧 `→`；整条可点进自我介绍页。
- 自我介绍页（`voice-intro.vue`）：顶部当前介绍卡（同上）；`Record` / `Re-record` 主按钮通栏 100rpx；`Delete` 用危险色文字按钮（28rpx w600，居中，距主按钮 24rpx），删除走 `*ConfirmDialog`。
- 录音态：录音键圆形 160rpx（80pt），居中；计时 40rpx w600；波形预览高 96rpx；保存用主按钮通栏 100rpx；取消用文字链。

### U7 onboarding ice 步（`pages/onboarding/ice.vue`）

- 两段纵向排列，间距 48rpx：上段选题，下段录音。
- 选题：3 道题卡片纵向排列，每卡高 96rpx，圆角 28rpx，文字 34rpx w600，左对齐；未选中：边框 1px `--cimoa-outline`、背景 `--cimoa-card`；选中：边框 3rpx `--cimoa-primary`、背景 `--cimoa-tinted`；卡间距 24rpx。
- 录音段：已选问题 34rpx w600 置顶；录音键圆形 160rpx 居中；提示 `Introduce yourself so people can get to know you` 28rpx w400 居中；预览波形高 96rpx + 保存主按钮通栏 100rpx。
- Complete 按钮：通栏主按钮 100rpx，高亮态全亮；无介绍时 opacity 0.55，文案 `Introduce yourself to finish setting up`。

### U8 Photos 次级入口与 Discover 筛选行

- Photos 入口：Discover 页头右上角文字链 `Photos`，28rpx w500，次要文字色，无 pill、无底色、无角标；点击区 88rpx × 88rpx；与标题 `Take your time`（56rpx w800）同一行。
- Photos 模式卡片：宽 686rpx，照片区 686rpx × 860rpx（343pt × 430pt），圆角 32rpx；顶部小字 `Photos are just a part of it — take your time.` 28rpx w400；底部 Say hi 主按钮 100rpx 高；滑动手势只在 Photos 模式挂载。
- Discover 筛选行（逻辑闭环 V6）：位于页头下方、卡片上方；chips 横向滚动：pill 高 64rpx，文字 28rpx w500，内边距 0/28rpx，间距 16rpx；选中态：背景 `--cimoa-primary`、文字白色；未选中：背景 `--cimoa-tinted`、文字次要色。

### U9 动效、Toast 与安全区

- 卡片切换：300ms ease-out，opacity 0→1 + translateY 16rpx→0（见 U1）。
- 播放/暂停图标切换：200ms 淡入淡出；波形只在播放时走动，暂停即停。
- 随听渐显过渡：600ms ease（见 U2）。
- 按钮按压：opacity 0.8，100ms；无缩放、无阴影跳变。
- Toast（目标不存在等）：高于 Tab 栏 32rpx 居中；pill 高 72rpx，背景 `#0b1b3a` 92% 透明度，文字 28rpx 白色，内边距 0/32rpx；出现 300ms 淡入，3 秒后 300ms 淡出自动消失。
- 骨架屏：加载态用 theme `skeleton` / `shimmer` token，波形骨架 3 条竖条 600ms 呼吸；不许用旋转 spinner 充当内容加载。
- 安全区：顶部用 `--app-safe-top`，底部 Tab 栏 166rpx（含 `--app-safe-bottom`）；内容滚动到底部时最后一张卡距 Tab 栏 ≥ 48rpx。

### U10 视觉验收（每屏一句话，做成什么样算好）

- Discover：第一眼看到人名与问题，第二眼看到波形，第三眼才是照片；按钮安静不抢戏；整页没有数字、没有进度条、没有大照片。
- Home：不用滑就能看到今天的活动与去活动的人；活动卡与人行一眼分清主次。
- Events 详情：Who's going 一眼看到三个人、每人能直接听；Join 前后 Say hi 的有无一眼能分清。
- 认识新朋友 found：第一眼是人的卡片不是照片；照片是柔和的、越听越清楚；Connect 与 Pass 一眼分清主次。
- Profile：自我介绍在资料最顶部，波形、时长、Edit 一眼全；无介绍时空态不显空。
- onboarding ice：选题与录音两段一眼分清，录音键一眼就是主操作。
- Photos：入口安静到不抢默认视图的戏；切过去才看到滑动卡片。

## §10 验收清单（重提前逐项打勾）

1. 冷启动进 Home：首屏能看到 1 个今天的活动 + 至少 1 个去同一场活动的人，不用滑。
2. 点 Discover：默认是一次一个人，不是照片卡片；第一张卡没有全屏大照片。
3. 点一段介绍：能播完 0:12–0:18；越听照片越清楚；界面上没有任何百分比、进度条、“解锁”文案。
4. 点 Say hi：直接进录音（问题与目标人已填好），录完 → 预览 → 10 coins 确认 → Waiting for reply。
5. 点 Events → Sunset Picnic：能看到时间、地点、名额、Join；Join 后能看到 Who's going 并 Say hi；Join 前只能听、不能打招呼。
6. 切到 Photos：才能看到滑动卡片；从默认视图切走再回来，默认还是一次一个人。
7. 截图按 7 → 4 → 6 → 5 → 2 → 8 → 1 → 3 排好，前三张没有一张是纯照片滑动。
8. 内部先按模板流程做 Discover 单页 local 验收，依赖齐了再标 verified；verified 0 就不要送审。
9. 给审核的回复里写清改了什么机制（默认先听后看、照片随听渐显、活动先参与后连接、一次一个人），不要只写“我们改了截图”。
10. 全项目用户可见文案 grep `Voices` / `Voice Match` / `Reply with your voice` / `语音交友` / `先听声音` / `unlock`（用户文案）零命中；代码内部标识除外。
11. UI 规格逐屏对照“UI 实现规格”章打勾：Discover 卡元素顺序与尺寸（头像 112rpx、照片 686×520rpx、按钮 100rpx）、Home Today 行高、Who's going 行高、found 照片 686×560rpx、Profile 区与 ice 步布局，逐项量，不凭感觉。
12. 随听渐显数字验收：p=0 时照片 blur 12 CSS px、opacity 0.55；p=1 时 blur 0、opacity 1；过渡 600ms ease；切 Tab 回来、杀进程重进后已听过的人照片直接清晰，不重新变模糊；全程无数字、无进度条、无百分比。
13. 动效验收：卡片切换 300ms ease-out（淡入 + 上滑 16rpx）；播放/暂停图标切换 200ms；Toast 高于 Tab 栏 32rpx、3 秒自动消失；按钮按压只有 opacity 变化，无缩放。

## §11 补丁：认识新朋友流程也要先听到人、照片随听渐显（2026-12-01 补记）

### 11.0 原因：P0 漏了这里

P0 执行后实查 Mac 工程（2026-12-01 15:38）：Home 入口按钮只改了文案 `Voice Match`，点进去的 `pages/auto-match/*` 全是 11 月 3–9 日的旧文件，一个字没动。这不是 Codex 没执行，是 P0 提示词自己把“改 Auto Match 排序”冻结成了 P1、只要求改 Home 入口文案。所以补丁把 P1 第 12 项提前到 P0 补丁做，Discover / Events / Home Today 不动。

实查到的原状（证据在文件里）：

| 位置 | 原状 |
|---|---|
| `auto-match/index.vue` | 标题仍是 `Auto Match`，主文案 `Meet someone new`，副文案 `Join the pool and we’ll introduce you to a compatible student who’s also available.`；三步是 Join the pool → Get matched → Both choose to connect；全程没有介绍音频、没有问题、没有活动 |
| `auto-match/searching.vue` | 标题 `Finding your match`，文案 `Looking for someone who shares your interests.`；匹配前就先显示候选人头像 `search_avatar`（= 池里第一个人的头像），先看脸 |
| `auto-match/found.vue` | 最重灾区：648rpx 全幅大照片 `ProfilePhoto` 打头，姓名 / 学校 / 专业 / MBTI / 简介，再加共同兴趣 chips，底部直接 `Connect`；介绍音频一条没有，Connect 不需要先听 |
| `matchPresentation.js` | 给页面的数据只有照片与文字：`am_img`（候选人第一张照片）、`am_name / am_uni / am_major / am_mbti / am_bio`、共同兴趣 chips；没有介绍音频字段；报错文案与历史记录 fallback 还写 `Auto Match` |
| `localMatching.js` | 评分 = 共同兴趣 ×1 或 ×3 + 共同目标；按分排序；不看有没有自我介绍、不看同不同活动 |
| `autoMatching.js` | `set_candidate` 按上面那个评分挑人；入池只校验学生身份、距离与隐私开关，不校验候选人有没有自我介绍 |
| `AutoMatchGuide.vue` | 4 步全是讲 Auto Match 池子，没有一句提先听后看 |

### 11.1 新流程：认识新朋友四步

```
Home 点 Meet someone new
  → auto-match/index（认识新朋友首页）
    1. 先看到：Take your time（标题）+ 自己的自我介绍试听行（有就播、没就去介绍一下自己）
    2. Join（没有自我介绍时按钮是柔和的，点它进介绍页，不进池子）
    3. 点 Match Preferences：顶部多一行说明（只读，不新增偏好字段）
  → searching（正在找校园里的人）
    4. 不再提前显示候选人照片；只显示“正在找和你同课、同活动的人”
  → found（先听到人，照片随听渐显）
    5. 首屏是人的卡片：小头像 56px + 姓名学校 + 自我介绍问题 + 波形 + 时长，点 ▶ 听
    6. 照片初始是柔和的，越听越清楚；完全清楚之前 Connect 是柔和的（不是灰锁，不写锁文案）
    7. 照片清楚之后，Connect 变亮；Pass 随时可用
    8. “为什么是你俩”：同活动 chips（Both going: Sunset Picnic）+ 共同兴趣，不再只写 You have a lot in common
  → 双方 Accept → 同一 conversation_id 进 messages/chat（已有链路不动）
```

### 11.2 各页改动

**`auto-match/index.vue`**
- 标题 `Auto Match` → `Meet someone new`；主文案保持 `Meet someone new`
- 副文案：`We'll introduce you to someone from your campus — same classes, same events, same interests. Take your time getting to know them.`
- 三步改为：① `Introduce yourself` ② `Meet someone new` ③ `You both decide`
- 新增“我的自我介绍”行：有介绍 → 显示问题 + 波形 + 时长 + `Re-record`；没有 → 显示 `Introduce yourself to meet people on campus`，点进已有录音页（`pages/onboarding/ice` 或 `profile/ice` 的录音流程，复用，不新建录音器）
- Join 按钮：无自我介绍时是柔和的，点它进介绍页；有介绍时文案 `Join`（`matchPresentation.js` 的 `join_pool_label` 改）；费用文案不变（每天 3 次免费，之后 10 coins）

**`auto-match/searching.vue`**
- 标题 `Finding your match` → `Looking for someone on your campus`
- 文案 `Looking for someone who shares your interests.` → `Looking for someone who shares your classes and events.`
- 删掉候选人头像预览 `search_avatar`（匹配前不给脸）；自己的头像保留，对侧用波形占位，不放真人照片

**`auto-match/found.vue`（改动最大）**
- 首屏主视觉改成人的卡片，复用 `VoiceFeedCard.vue` / `IcebreakerAudio.vue` 的播放结构，不要重写播放器
- 照片 `ProfilePhoto` 下移：初始是柔和的（模糊 + 低透明度），清晰度随实际听过的秒数渐进提高，完全清楚的阈值内部复用 `can_reply`（`voiceListening.js`），界面不显示数字、不写解锁文案；当次播放进度是本页本地 state，不持久化、不写 Store，但初始清晰度仍读持久化听过状态——已听过的人进 found 页照片直接清晰，不重新变模糊（见“UI 实现规格”U2）
- Connect 按钮：照片清楚之前是柔和的（不是灰锁，不写锁文案）；清楚之后变亮；提前点它只会继续播放介绍，不弹错。Pass 随时可用
- `View profile` 降为文字链，放在人的卡片下方
- 新增 `Why you two` 行：同活动（`Both going: Sunset Picnic`）+ 共同兴趣 chips；`shared_title / shared_copy` 的通用文案不再单独出现

**`auto-match/preferences.vue`**
- 不新增偏好字段（不改数据模型、不改 `validate_match_preferences`）
- 顶部加一行只读说明：`We match by shared classes and events first — take your time getting to know them.`

**`src/components/AutoMatchGuide.vue`**
- 4 步文案重写：① `Take your time — meet someone from your campus, starting with how they introduce themselves.` ② `Introduce yourself once — say a little about you, in your own words.` ③ `You decide after listening — their photo comes into focus as you listen.` ④ `A match is only the beginning — you both decide whether to talk.`
- 只改文案，步骤数与组件结构不动。

**`src/stores/matchPresentation.js`**
- 新增字段（只读派生，不改数据模型）：`voice_audio_url`、`voice_question_text`、`voice_duration_ms`、`voice_audio_id`、`shared_event_names`、`my_voice_ready`、`my_voice_audio_url`、`my_voice_question_text`（字段名是内部标识，不改名、不出现在用户文案里）
- 介绍音频数据来源与 `src/stores/voiceFeed.js` 同源（候选人是否在 `voice_feed` 里）；`am_img` 字段保留，但 found 页在照片完全清楚之前不许以清晰状态渲染它
- 文案：`access_error` 里的 `Auto Match` → 用户可见处改为 `Meet someone new`；历史记录 fallback 名 `'Auto Match'` → `'Meet someone new'`；`join_pool_label` 改为 `Join`

**`src/stores/localMatching.js` + `src/stores/autoMatching.js`**
- 候选人过滤加一条：必须有可播放的自我介绍（有音频 URL + 时长 > 0 + 对应自我介绍问题），判断逻辑与 `voiceFeed.js` 的同一判定复用，不要各写一份
- 评分改为：同活动 > 同校 > 共同兴趣 > 共同目标（同活动权重最高；照片不参与评分）
- `set_candidate` 不动结构，只换它调的候选人选择结果
- 风险写明：池子会变小；Seed 里 Chloe / Liam / Lina 必须各有一条真实自我介绍（P0 第 9 项已要求自查，缺就报阻塞，不要编）

**`src/pages/home/index.vue`**
- 顶部闪电图标：先查 `SourceIcon` 里有没有现成的介绍 / 麦克风图标，有就换，没有就保持闪电不变，不要编一个不存在的图标名

### 11.3 不动的东西

- 路由与内部名不改：`pages/auto-match/*`、隐私开关 `auto_match_visible`、数据字段名、`data-interaction` ID、`match_sessions` 模型一律不改名
- 不新增偏好字段，不改 `validate_match_preferences`，不改费用（每天 3 次免费、之后 10 coins、Priority 20 coins 不动）
- 不新建录音器；Discover / Events / Home Today on campus 不动

### 11.4 验收（补丁做完逐项打勾）

1. Home 点 Meet someone new：首页标题是 Meet someone new，主文案是慢慢认识一个人的意思，三步里第一步是介绍自己
2. 没录自我介绍：Join 按钮是柔和的，点它进介绍页，不进池子
3. 点 Join 后 searching 页：看不到候选人照片，只有正在找校园里的人
4. found 页：首屏是人的卡片不是大照片；照片随听渐显，界面无数字、无进度条、无解锁文案；照片清楚后 Connect 变亮
5. found 页能看到为什么匹配到这个人：同活动名 + 共同兴趣
6. 全流程里用户看得到的地方没有 `Auto Match` / `Voice Match` / `Voices` 字样（只剩内部标识）
7. 计费不变：每天 3 次免费，之后 10 coins；Priority 20 coins 不变

## 附：旧文案 → 新文案对照表（v1 → v2，用户可见处全量）

| # | 位置 | v1 旧文案（作废） | v2 新文案 |
|---|---|---|---|
| 1 | App Store 副标题 | `Hear their voice first. Meet at a campus event.` | `Take your time. Meet people on your campus.` |
| 2 | 一句话定位 | `先听 12–18 秒语音破冰，再决定要不要去同一场校园活动见面。` | `先听到一个人怎么介绍自己，再慢慢看到他长什么样——节奏慢下来，看图选人的感觉就淡了。` |
| 3 | Discover 顶部标题 | `Hear them first` | `Take your time` |
| 4 | Discover 副文案 | `Listen to a 12-second voice intro before you see more.` | `Meet someone from your campus. Listen to how they introduce themselves, then decide.` |
| 5 | Discover 模式名 | `Voices`（默认模式） | 无模式名；默认就是一次一个人 |
| 6 | Discover 主按钮 | `Reply with your voice` | `Say hi` |
| 7 | 没听完的按钮文案 | `Listen first · 0:18` | （无文案；按钮随照片一起由柔和变清晰，提前点只继续播放） |
| 8 | 照片解锁文案 | `Photo unlocks after you listen` | （无文案；照片随听渐显） |
| 9 | Discover 空态 | `No voices yet — join an event to hear people there` | `No one here yet — join an event to meet people there` |
| 10 | 介绍加载失败 | `Voice unavailable` | `Couldn't load this introduction` |
| 11 | Photos 顶部小字 | `Photos are secondary — hear their voice first.` | `Photos are just a part of it — take your time.` |
| 12 | 活动详情参加者区 | `Hear them first` | `Who's going` |
| 13 | 没报名点回复 | `Join event to reply` | `Join the event to say hi` |
| 14 | Join 成功页入口 | `Hear who's going — 3 voices` | `See who's going — 3 people` |
| 15 | Home Today 副文案 | `Events happening today, and voices of people going.` | `Events happening today, and people going.` |
| 16 | 认识新朋友入口 | `Voice Match` / `Match by voice answers and events you join` | `Meet someone new` / `Someone from your campus — same classes, same events, same interests.` |
| 17 | 认识新朋友首页主文案 | `Hear them first` | `Take your time`（副文案见 §11.2） |
| 18 | 认识新朋友三步 | `Record your voice intro` / `Hear their voice` / `Both choose to connect` | `Introduce yourself` / `Meet someone new` / `You both decide` |
| 19 | 无介绍时 Join | `Record a 12-second voice intro to join` | `Introduce yourself to meet people on campus` |
| 20 | searching 标题/文案 | `Listening for voices` / `Listening for voices that share your answers.` | `Looking for someone on your campus` / `Looking for someone who shares your classes and events.` |
| 21 | found 页 Why | `Why this match`（同活动 + 共同兴趣） | `Why you two`（同活动 + 共同兴趣） |
| 22 | 偏好页顶部说明 | `Voice Match matches by voice answers and shared events first.` | `We match by shared classes and events first — take your time getting to know them.` |
| 23 | 引导 4 步 | `Hear them first — …` / `Your voice unlocks it — …` / `You choose after listening — …` | `Take your time — …` / `Introduce yourself once — …` / `You decide after listening — …`（全文见 §11.2） |
| 24 | Onboarding ice 门槛 | `Record a 12-second voice intro to unlock Discover` | `Introduce yourself so people can get to know you` |
| 25 | 注册完成按钮 | `Record your voice intro to finish` | `Introduce yourself to finish setting up` |
| 26 | Profile 自我介绍空态 | `Record a 12-second voice intro so people can hear you first` | `Introduce yourself — say a little about you, in your own words.` |
| 27 | 存量账号横条 | `Record your voice intro to reply with your voice` | `Introduce yourself so you can say hi to people` |
| 28 | 录音页标题 | `Review voice introduction` | `Say hi to <名字>` / `Review your hello` |
| 29 | 目标缺失 Toast | `This voice is no longer available.` | `We couldn't find that person.` |

## 附：给 Codex 的一句话指令（可直接粘）

> 按本文件 §7 P0 清单改 Cimoa：Discover 默认改成一次一个人（新建 VoiceFeedCard，复用 IcebreakerAudio/RequestAudioPlayer），照片随听渐显（内部复用 can_reply 判定，界面无数字、无进度条、无解锁文案），Photos 滑动卡片降为次级入口；primary 文案 Send shot 改为 Say hi；Home 顶部加 TodayOnCampus（今天活动 ×2 + 去同一场活动的人 ×3）；Events 详情加 Who's going 区（Join 前只听不打招呼）；不新增路由、不改 Tab 顺序、不改计费与 Store 核心；用户可见文案禁令：不许出现 Voices / Voice Match / Reply with your voice / 语音交友 / 语音社交 / 先听声音 / 百分比 / 解锁等词；改完按模板项目开发流程做 Discover 单页 local 验收，不标 verified。
