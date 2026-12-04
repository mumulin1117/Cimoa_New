# Cimoa 逻辑闭环完善方案 v2：自我介绍 → 认识人 → 活动 → 匹配，全链路补洞

版本：v2（2026-12-01）｜v1 作废原因：v1 文案与交互过度强调“语音交友”，把语音当卖点喊，与“在校园里慢慢认识一个人”的立意不匹配。
日期：2026-12-01
背景：P0（Discover 改为先听后看）与 P1 补丁（认识新朋友流程）之后，Qian 反馈 5 个问题：① 语音条没有闭环、没有发布入口；② 注册时没有发布语音介绍的入口；③ Finder（Discover）里的 Event 与 Events 模块重复；④ 首页顶部推荐的人点进去落在 Discover（find）而不是那个人；⑤ 筛选页面的条件不起作用。
核查方式：三路并行只读核查 Mac 工程 `/Users/linqian/Documents/Cimoa_New`（未改代码），结论全部以文件 + 函数名为据；凡写“需真机验证”的，都是静态代码证实不了的。

## 立意（v2 全篇的标尺）

**在校园里慢慢认识一个人。** 语音简介不是功能名，是介绍的方式——先听到一个人怎么介绍自己，再慢慢看到他长什么样，节奏慢下来，看图选人的感觉就淡了。五条原则：① 人在前，声音在后；② 界面不贴语音标签（用户可见处不出现 Voices / Voice Match / Reply with your voice / “语音交友 / 语音社交 / 先听声音”）；③ 门不是锁，是节奏（照片随听渐显，界面无数字、无进度条、无解锁文案）；④ 慢，一次一个人；⑤ 校园是主线，语音是佐证。

## 一、核查结论总表（先认清现实，再动手）

| # | 用户反馈 | 核查结论 | 证据 |
|---|---|---|---|
| 1 | 自我介绍没有闭环、没有发布入口 | 属实。消费侧通、生产侧全断 | 全 App 无发布录音组件（88 个 components 里没有）；唯一录音 UI `icebreaker/voice.vue` 只写 introduction 草稿；`store.js` 的 `save_media` 从不写 `bio_audio_id` / `voice_intro` |
| 2 | 注册时没有发布自我介绍的入口 | 属实。注册 ice 步只是选 3 道文字题 | `onboarding/ice.vue`：选 3 道题，Continue 只要求 `selected.length===3`；`onboarding.js save_onboarding_step('ice')` 只写 `icebreakers` 文字行 |
| 3 | Discover 的 Event 与 Events 重复 | 属实。同一份数据，两套列表 | Discover Events 段写死 `event_feed(…, 'Upcoming')`，无筛选、无 Join；Events Tab 跟随 `active_event_tab`（默认 Today），有 Today / This week / My campus 三 tab 与行内 Join；详情页是同一个 |
| 4 | 首页推荐的人点进 Discover 而不是那个人 | 属实一半。跳转只做到滚动定位，不自动播放；且 `?voice=` 能否生效需真机验证 | Home `navigate('voice')` → `switch_tab_route('/pages/discover/index?voice=<user_id>')`；Discover `onLoad` 读 `options.voice` 做 `scroll-into-view` 锚点；`VoiceFeedCard` 无 autoplay，`RequestAudioPlayer` 只在点播放键时播 |
| 5 | 筛选条件不起作用 | 属实，多处 | 见 §5 清单：Events `My campus` 名不副实、`filters` 与 `saved_event_ids` 只写不读、Auto Match 性别/语言/目标/`interest_mode` 有逻辑无 UI、兴趣只计分不筛选、身高未知者被默认偏好静默排除、默认兴趣 `kpop` 匹配不到任何种子用户、Discover 根本无筛选 |

另外两条核查中发现的绕过点，也一并列入本次修复（v2 表述：先听后看的“门”只在两处生效，且是硬锁形态；本次改为统一判定 + 随听渐显）：

- 先听后看的门控只在 `VoiceFeedCard` 两处（Discover、Events 详情）生效；`discover/profile.vue` 的 `say_hi`（fallback 文案仍是 `Send shot`）与 Photos 模式底部按钮直跳，不查听过状态；认识新朋友 found 页（P1 未执行）全程无介绍音频。
- 门控按播放进度（`currentTime / duration`）计，波形条可 ±5 秒跳播，代码层面可快进满足门控；听过状态只存 `sessionStorage` + 内存 Set，换会话即失效。

## 二、统一模型（先定死，否则越补越乱）

**一段自我介绍 = 1 道问题 + 1 段音频 + 1 个时长。只此一种，不搞多条。**

- 正式唯一写源：`users.bio_audio_id` → `media_files` 里 `kind='audio'` 的行（含 `media_url`、`duration_ms`）。所有新写的发布、重录、删除都只走这条路。
- `users.voice_intro` 内联对象只作 seed 兼容只读：`voiceFeed.js` 读侧保留 `media?.media_url || intro?.audio_url` 的 fallback，不删；但任何新代码不许再写 `voice_intro`。
- 读侧唯一入口：`voiceFeed.js` 的 `voice_feed()` / `event_voice_feed()`。Discover、Events 详情、Home、认识新朋友四处消费同一份数据，不许各写一份过滤。
- 听过状态唯一入口：`utils/voiceListening.js`。门控判定只写一份：`can_reply(user_id, question_id, audio_id)`（内部名，不出现在用户文案里），所有 Say hi / Connect 按钮都调它。
- 计费不变：听免费；打招呼（语音回复）10 coins；认识新朋友每天 3 次免费、之后 10 coins、Priority 20 coins。

## 三、闭环总图（修完后用户走一遍是这样）

```
注册 onboarding
  basic → uni → major → photos → about → interests → goal
  → ice：选 3 道文字题（已有）＋ 录 1 段自我介绍（新增，见 §四 V2）
  → notif → complete（无自我介绍不能 complete，见 V2）
      ↓
我的自我介绍（1 条，bio_audio_id → media_files）
  发布入口 ×2：onboarding ice 步 / Profile 我的自我介绍区（Discover 不设发布入口，见 §七补记）
  改 / 重录：Profile 我的自我介绍区（重录替换旧音频，旧 media 行 discard）
      ↓
认识人（Discover 一次一个人 / Home Today / Events 详情 Who's going / 认识新朋友 found）
  听免费 → 照片随听渐显（实听时长计，见 V3；界面无数字、无进度条、无解锁文案）
  → Say hi / Connect 随照片一起由柔和变清晰
      ↓
打招呼：录一段语音 → 预览 → 10 coins 确认 → connections/sent
      ↓
对方 received：先听对方的自我介绍（同随听渐显）→ Accept / Decline
      ↓
Accept → 同一 conversation_id → messages/chat（首条为自我介绍）
      ↓
活动：Events Tab 是唯一活动列表 → Join → Who's going → 群聊
      ↓
认识新朋友：先介绍自己才能入池 → 先听到人、照片随听渐显 → 再 Connect
```

## 四、修复清单（按模块，分 P0 必须做 / P1 顺带做）

### V1 发布入口：补上“我的自我介绍”生产页（P0，断点 B1/B4/B5）

新建 `src/pages/profile/voice-intro.vue`（我的自我介绍页；文件与路由名是内部标识，不改名），复用 `icebreaker/voice.vue` 的录音 machinery（`use_event_media`、`persist_recording`、`save_media`），不要重写录音器：

- 页面内容：当前介绍（问题 + 波形 + 时长 + 播放）／无介绍时显示空态 `Introduce yourself — say a little about you, in your own words.`
- 操作：`Record`（选问题 → 录音 → 预览 → 保存）、`Re-record`（重录后替换旧音频，旧 `media_files` 行走 `discard_media`）、`Delete`（删 `bio_audio_id`，用 `*ConfirmDialog` 确认）。
- Store 新增一个 action（`src/stores/store.js`）：`save_my_voice_intro({ audio_id, question_id })`——校验音频存在、问题属于本人 3 道题之一、时长 > 0，然后写 `users.bio_audio_id`；同时把 `bio_audio_id` 加进 `update_profile` 白名单（目前白名单里没有它）。action 名是内部标识，不改名。
- 入口 ×2（缺一不可，否则还是断；Discover 不设发布入口）：
  1. Profile 页新增“我的自我介绍”区（`profile/index.vue` 目前 `ice|voice` 零命中，必须加；有介绍显示波形 + `Edit`，无介绍显示空态 + `Record`）。
  2. onboarding ice 步（见 V2）。
- `ProfileVoiceIntro.vue` 保持纯展示，只加一个 `Edit` 透传（点进自我介绍页），不把录音逻辑塞进展示组件。

### V2 注册：ice 步改成“选题 + 录音”，无自我介绍不能完成注册（P0，断点 B2/B3）

- `pages/onboarding/ice.vue` 改成两段：上段选 3 道文字题（已有逻辑不动），下段录 1 段自我介绍——从刚选的 3 道题里挑 1 道 → 录音（12 秒左右）→ 预览 → 保存（走 V1 的 `save_my_voice_intro`）。
- 门控：`save_onboarding_step('complete')` 加校验——无 `bio_audio_id` 不能置 `onboarding_status='complete'`、`discoverable` 保持 false；Complete 按钮在无介绍时是柔和的，文案 `Introduce yourself to finish setting up`。
- 存量账号（已完成注册、但无自我介绍的老用户）：下次进 Profile 时顶部出现不可关闭的横条 `Introduce yourself so you can say hi to people`，点进自我介绍页；只听不受影响（听免费），Say hi / 认识新朋友入池仍须有自我介绍。Discover 不放这条横条、不放发布入口。

### V3 先听后看：收口到一处，照片随听渐显，不做锁的样子（P0，断点 B6/B9）

- `utils/voiceListening.js` 增加唯一判定 `can_reply(user_id, question_id, audio_id)`；所有入口的 Say hi / Connect 都调它，不许各自写 `ratio >= 0.8`：
  - `VoiceFeedCard`（Discover、Events 详情）——已有，改为调统一判定。
  - `discover/profile.vue` 的 `say_hi` 与主按钮——补判定；fallback 文案 `Send shot` 全项目删除（grep 确认零命中）。
  - Discover Photos 模式底部主按钮——补判定（与认识新朋友 found 页同规则）。
  - 认识新朋友 `found.vue` 的 Connect——P1 补丁已定，同样调统一判定。
- **呈现改为随听渐显**：照片初始是柔和的（模糊 + 低透明度），清晰度随实际听过的秒数渐进提高；内部以实听时长达到音频时长 80% 为完全清晰的阈值（判定就是 `can_reply`，不另写一份）。界面上不显示百分比、不显示进度条、不写任何“解锁 / 还差多少 / 先听完”文案。Say hi / Connect 按钮随照片一起由柔和变清晰——不是“灰掉的锁”，是没有被强调的状态；提前点它不会弹错，只会继续播放这段介绍。
- 防快进：进度不再用 `currentTime / duration`。改为累计实听秒数：`timeupdate` 时只累计本次播放实际经过的秒数（seek 跳过的段不计），累计 ≥ 时长 × 80% 才算听过。实现放在 `RequestAudioPlayer` / `voiceListening.js` 一处。
- 听过状态持久化：从 `sessionStorage` + 内存 Set 改为随账号持久化（与 `voice_feed` 同源的 Store 字段，Key 仍是 `[auth_context, user_id, question_id, audio_id]`）；换会话、切 Tab 回来不再失效；注销账号时清空（复用 `store.js` 已有的注销置空逻辑）。

### V4 首页推荐的人点击：点哪个人，听到哪个人（P0，断点 §三问题 4）

- 行为定死：Home 上点一个推荐的人，**整条卡片可点**（现在只有头像 + 名字 + 问题那行可点，播放键在点击区外，改成整卡可点；播放键点按仍是内联播放，不跳转）。
- 跳转目标不变（仍是 Discover），但补齐三件事：
  1. `requested_voice` 从 Discover 本地 `ref` 移到 Store 持有；`select_mode` 切换模式不再清空它；切回默认视图时锚点还在。
  2. 跳过去后那张卡自动开始播放（带 `autoplay` 标记，只认 Home 点过来的那一次；若系统不允许自动播放，则该卡高亮 + 播放键脉冲提示，需真机验证，验证方法见 §六）。
  3. 目标不在 `voice_feed` 里时，Discover 顶部 Toast `We couldn't find that person.`，不要静默落在流顶部。
- 另：Home 上“听过再跳过去，Discover 不用重听”这个已通的逻辑保留（`voiceListening.js` 的 key 格式一致，不要改 key）。

### V5 Discover 与 Events 去重：活动列表只留一个（P0）

- **删掉 Discover 里的 Events 段**：`modes` 从 `['Voices','Events','Photos']` 改为默认一次一个人 + Photos 次级入口；Events 段的列表、卡片、空态文案一并删除。Discover 空态 `Explore events` 按钮保留，进 Events Tab。
- Events Tab 是唯一活动列表：列表、筛选 tabs、行内 Join、详情、Who's going 都在这里。
- 顺带修两处文案与事实不符：
  - Events Tab 的 `My campus` 改名 `Joined`（实际内容就是“已报名的活动”，`eventSelectors.js` 注释自己也承认）；空态文案同步为已报名为空的文案。
  - Discover Events 空态文案 `No events match this filter. Try another option.` 随 Events 段一起删除（该段本无筛选器）。
- Join 流程收口到一处：Events 列表行内 Join 与详情页 Join 都调同一个 `store.join_event` + 同一个 `EvJoinConfirmDialog` + 同一个 `join-success`；删除其中一套重复实现（留详情页 `use_event_page` 的那套，列表页改调它）。
- Events 列表卡片上的 `Event group chat / Manage` 修好：已报名 → 点进群聊 `pages/events/group`；未报名 → 点进详情页；不要让文案与目的地不符。

### V6 筛选：每一项要么生效，要么删掉，不许留假控件（P0）

**Events：**
- `My campus` → `Joined`（见 V5）；Today / This week 逻辑已通，不动。
- 删掉只写不读的死代码：`event_preferences.filters`（`store.js update_event_preferences` 可写、无人读）与 `saved_event_ids` / `toggle_event_saved`（无读取方、无按钮调用）——本次不做“收藏活动”新功能，直接删，不留假入口。

**Discover（新增真筛选，以前根本没有）：**
- 默认视图顶部加筛选：大学（`My university / All`）、同活动（`Going to the same event / All`）、排序（`Same campus first / Same event first / Newest`）。
- 筛选状态放 Store（不要放本地 `ref`，切 Tab 回来不丢失）；筛选直接作用在 `voice_feed()` 的派生上，不要在页面里临时排。
- Photos 模式复用同一套筛选（作用于 `discover_people`）。

**认识新朋友偏好（逐项修，见核查表）：**
| 条件 | 修法 |
|---|---|
| 性别、语言 | 偏好页补上两个控件（选项与 `localMatching.js` 已有逻辑一致：性别 `Everyone / …`、语言与 `person.languages` 一致） |
| 目标 goal_id | 偏好页补上目标选择器（从 `data.goals` 选）；`validate_match_preferences` 仍要求非空 |
| interest_mode | 偏好页补上 `Similar interests / A mix / Surprise me` 三档 |
| 兴趣只计分不筛选 | 加一个开关 `Must share at least one selected interest`，默认关；开时无共同兴趣者直接排除，关时保持现状只计分 |
| 身高未知者被静默排除 | `height_cm == null` 时该条件直接通过（不排除），不要因为没填身高就踢出池子；语言为空数组时同理通过 |
| 默认兴趣 `kpop` 匹配不到任何人 | 默认 `interest_ids` 改为种子用户里真实共有的兴趣（Codex 在 `seed.js` 里核对后选，不要凭空编一个）；默认身高范围改为 140–200（即不过滤）或按上条修法处理 |

**Seed 数据补齐（与筛选修法同批做）：**
- Liam Park、Jordan、Alex、Zoe 补 `height_cm` 与 `languages`（用种子里已有的人设合理值，不要编造与已有资料矛盾的值；实在没有的填 `null` 并走上条“未知即通过”逻辑）。
- 测试账号 Ethan（me）补一条测试用自我介绍（静态测试音频即可，标 `synthetic: true`），用于验证发布/重录流程；`voice_feed` 本来就排除本人，不影响列表。

### V7 认识新朋友 found 页（P1 补丁未执行，并入本次一起做）

- 按已交付的 `docs/Cimoa-B-P1-VoiceMatch-Codex提示词.md`（v2 版）执行（found 页人的卡片首位、照片随听渐显、入池须有自我介绍、匹配按同活动 > 同校 > 共同兴趣排）。本次不再重写，只要求与 V3 的统一门控（`can_reply`）共用同一判定，不要各写一份 80%。
- 呈现要求与 V3 一致：照片随听渐显，界面无数字、无进度条、无解锁文案；Connect 随照片一起由柔和变清晰。

## 五、筛选失效清单（核查原文，修完逐项打勾）

1. Events `My campus` 名不副实 → 改名 `Joined`。
2. Events `filters` 只写不读 → 删除。
3. Events `saved_event_ids` 只写不读且无入口 → 删除。
4. 认识新朋友性别有逻辑无 UI → 补控件。
5. 认识新朋友语言有逻辑无 UI → 补控件。
6. 认识新朋友兴趣只计分不筛选 → 加 `Must share` 开关。
7. 认识新朋友目标改不了也不过滤 → 补目标选择器。
8. 认识新朋友 `interest_mode` 被 seed 默认锁死 → 补三档控件。
9. 身高未知者被默认偏好静默排除（Liam、Jordan、Alex、Zoe）→ 未知即通过 + Seed 补数据。
10. 默认兴趣 `kpop` 匹配不到任何种子用户 → 改默认兴趣。
11. Discover Events 空态文案提到不存在的 filter → 随 Events 段删除。
12. Discover 本无筛选 → 按 V6 新增真筛选。

## 六、验收清单 v2（重提前逐项打勾，含两项真机验证）

**自我介绍闭环：**
1. 新账号走完注册：必须录过 1 段自我介绍才能 complete；complete 后 Profile 里能看到自己的自我介绍区（Discover 流里不出现本人，`voice_feed` 本来就排除本人）。
2. Profile → 我的自我介绍：能录、能播、能重录（重录后旧音频失效）、能删除；删除后 Discover 的 Say hi 入口重新变柔和。
3. Discover 不设发布入口：默认视图里无 `＋` 按钮、无空态发布按钮、无录介绍横条；发布后新介绍出现在流内（同校/同活动排序内），发布动作本身只在 Profile / 注册里完成。
4. 存量无自我介绍账号进 Profile：顶部横条提示介绍自己；只听不受影响，Say hi 仍是柔和的。

**先听后看：**
5. 任意入口（人的卡片、资料页、Photos 卡、认识新朋友 found）照片都随听渐显；快进跳播不能让照片变清楚；切 Tab、杀进程重进后听过状态还在；界面上没有任何百分比、进度条、“解锁 / 先听完”文案。
6. 全项目用户可见文案 grep `Send shot` / `Voices` / `Voice Match` / `Reply with your voice` / `语音交友` / `先听声音` / `unlock`（用户文案）零命中；`Auto Match` 只剩内部标识，用户看得到的地方都是 Meet someone new。

**路由与去重：**
7. Discover 只有默认视图 + Photos 次级入口，没有 Events 段；活动列表只在 Events Tab。
8. Home 点一个人：落在 Discover 对应卡片并开始播放（或高亮 + 播放键脉冲，若系统不允许自动播放）；目标不存在时有 Toast，不静默落顶部；切模式再切回，锚点还在。
9. Events `Joined` tab 只显示已报名的活动；列表卡片 `Event group chat` 已报名进群聊、未报名进详情。
10. 列表 Join 与详情 Join 是同一套确认 + 同一个 join-success。

**筛选：**
11. Events 三个 tab（Today / This week / Joined）点一个变一个，Joined 为空时有正确空态。
12. Discover 筛选：选 `My university` 后列表只剩同校；选同活动后只剩同活动人；排序三档切了真的换顺序；切 Tab 回来筛选还在。
13. 认识新朋友偏好：性别、语言、目标、`interest_mode` 四个新控件保存后真的改变候选人；`Must share` 开时无共同兴趣者被排除；Liam 在默认偏好下能进候选池。
14. Seed 默认兴趣改完后，默认状态下兴趣分不再全为 0。

**真机验证（静态代码证实不了，Codex 跑完必须真机确认）：**
- T1：Home 点一个人 → Discover 是否重建页面、重跑 `onLoad`、`?voice=` 是否生效、自动播放是否被系统允许。
- T2：Discover 切到别的 Tab 再回来，默认视图与筛选是否保留（uni-app Tab 页是否保活）。

## 七、补记：发布入口是内容模型的试金石（2026-12-01）

Qian 定的原则：**Discover 上展示的自我介绍，不管它是什么内容，都必须有发布入口。**

- 如果它是用户自我介绍：发布入口就是“我的自我介绍”（一人一条，录、改、删），见 §四 V1/V2。
- 如果它不是自我介绍，而是用户发的动态（语音动态、语音帖子）：那也必须有发布入口——“发一条动态”（一人多条，选问题或不选问题、录音、发布、进流），而不是只有消费、没有生产。
- 两种模型，发布入口长得不一样，Store 模型也不一样（一条简介 vs 多条动态），所以必须先定模型再动手。定模型的问题已抛给 Qian，见下表，定完再补进 Codex 提示词。

| 模型 | 语音列表是什么 | 发布入口 | 一人几条 |
|---|---|---|---|
| A. 自我介绍 | 每人的自我介绍 | Profile“我的自我介绍” + onboarding ice 步 | 1 条 |
| B. 语音动态 | 用户发的语音帖子 | Discover 顶部“发语音” + Profile 动态区 | 多条，按时间排 |

**已定（2026-12-01）：选 A，自我介绍，每人一条。** 同日又定：**Discover 不设发布/编辑入口**，发布和编辑只留在注册（onboarding ice 步）与个人中心（Profile 我的自我介绍区）两处；Discover 只做消费（听、照片随听渐显、打招呼），不放 `＋` 按钮、空态发布按钮与录介绍横条；存量无自我介绍账号的横条改到 Profile 顶部。理由：B 方案整套设计就是按“在校园里慢慢认识一个人”搭的（先听到一个人怎么介绍自己，再慢慢看到他，认识新朋友按同活动 / 同校匹配，注册录一次），A 模型下一人一条，门控、排序、发布入口只写一遍；B 模型是另一个产品（多条 feed、删帖、举报、每条门控），工作量翻倍且会把“慢慢认识人”的差异点冲淡；种子数据本身就是自我介绍独白，A 模型下内容不用换。B 留作 P2（过审后若需留存再做），录音器与发布链路可复用，不白写。Codex 执行时以 A 为准，B 不做。

**v2 补记（2026-12-01）：** 上一版（v1）把自我介绍当卖点喊，文案与交互过度强调“语音”，与大学交友主题不匹配。v2 的立意是：自我介绍是介绍的方式，不是功能名；界面不贴语音标签，照片随听渐显而不是锁住等解锁，校园（同校、同课、同活动）是主线。机制（一条介绍、两处发布入口、统一门控 `can_reply`、10 coins）全部不变，只改呈现与文案。

## 附：给 Codex 的一句话指令（可直接粘）

> 按 `docs/Cimoa-逻辑闭环完善方案.md`（v2）分阶段改 Cimoa：先补 Store 写入路径与统一门控（save_my_voice_intro、can_reply、实听秒数、防快进、持久化听过状态；呈现为照片随听渐显，界面无数字、无进度条、无解锁文案），再改 onboarding ice 步（选题 + 录音，无自我介绍不能 complete）与新建 profile/voice-intro 自我介绍页，然后做 Discover/Events 去重（删 Discover Events 段、My campus 改 Joined、Join 收口、修 group chat 链接）与 Home 跳转（Store 持锚点、自动播放、目标缺失 Toast），最后修筛选（Discover 真筛选、认识新朋友补性别/语言/目标/interest_mode、兴趣 Must share 开关、身高与语言未知即通过、Seed 补数据与默认兴趣）并执行认识新朋友 P1 补丁；不改计费、不新增路由、不改 Tab 顺序；用户可见文案禁令：不许出现 Voices / Voice Match / Reply with your voice / 语音交友 / 语音社交 / 先听声音 / 百分比 / 解锁等词；每阶段跑 check:conventions + git diff --check + build:h5，本地提交不 push。
