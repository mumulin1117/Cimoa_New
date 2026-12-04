# Cimoa 商店素材重设计与 4.3 预估（2026-12-02）

> 依据：2026-12-02 只读核查 Mac 工程 `/Users/linqian/Documents/Cimoa_New` 的结果。先读现状，再看方案与预估。

## 一、现状核查结论（决定预估的事实）

- **最终版提示词已执行，8 个阶段基本已落地**：P0 v1 返工 R1–R9、图片资源（36 张 + `docs/seed-image-sources.md`）、模型与门控（`save_my_voice_intro`、`can_reply` 唯一判定、随听渐显数字与提示词一致）、注册与 Profile、Discover/Events/Home、筛选 + Seed、认识新朋友、排版收敛。回执在 `docs/Cimoa-最终版-实施回执.md`。
- **商店截图一张都没按 v2 重做**：`商店截图/` 仍是 2026-10-20 的 8 张旧图；1、2 号在 12-02 被重新保存过，画面仍是旧版。
- **核查发现的残留问题**（重提之前必须清掉）：
  1. Discover Hero 副文案残留 `unlock more`，违反 v2 文案禁令——**已修**：2026-12-02 改为 `Listen to campus stories, take your time.`（`src/components/DiscoverHeroHeader.vue`）。
  2. 最终版提示词引用的 **U11 不存在**（设计文档只有 U0–U10）；§12 头像/相册分离就是 U11 的内容，文档引用须改成 §12。
  3. 阶段 7 提交 SHA 缺失（回执写“见聊天最终回执”）；`full_acceptance` 仍 pending，**无 verified 页面**。
  4. 阶段 5 偏好控件与排序、阶段 7 字重口径（回执称“用户确认保留 700 / 500”，与阶梯表“只留 400/600/800”有出入）未逐项验证。
  5. Jordan / Alex / Zoe 在 `static/assets/discover/` 下没有自己的文件夹，相册复用其他人的校园照片——截图里若出现重复照片，会显得像模板。
  6. Photos 次级模式的入口位置代码层面未核实。
  7. 6 条种子语音仍是 TTS 合成（重录脚本已备好，未执行）。

## 二、新商店图：5 张方案（2026-12-04 按实拍 7 张修订）

**已看过的实拍**：`New app截图/` 共 7 张（1、2、2.1、2.2、3、4、5）。结论：2 / 2.1 / 2.2 天生是一组（同一张 Discover 卡的三个时刻），按用户提议合成一张首图；其余 4 张各代表一个特色功能。全套 5 张，顺序即叙事顺序。

**尺寸**：主做 iPhone 6.9 英寸（1290×2796px）与 6.5 英寸（1284×2778px）两套；合成图按 1290×2796 制作，不许为凑尺寸拉伸。画面只用真实截屏，不许用设计稿拼贴。

### 首图：2 + 2.1 + 2.2 合成一张（Listen → Reveal 三步条）

- **为什么能合**：2.1（Linden，刚开始听，波形约 30%，头像与相册重度模糊）→ 2.2（Linden，听到约 70%，头像半清晰，相册已能看清是图书馆场景）是同一人、同一张卡的连续状态；2（Zane，未听）是“没听”的状态。三帧合起来正好讲清核心差异点：先听介绍，相册随听慢慢变清晰。
- **怎么合**：不要并排拼三台手机（竖图塞不下）。竖向三步条：只裁每帧的卡片区（头像 + 波形 + 相册框），从上到下排，标 `1 Listen` / `2 Keep listening` / `3 Say hi`，顶部一句标题 `Take your time.`，副文案 `Listen first. Their campus life comes into focus.`。不要状态栏与 Tab 栏，不要加假 UI。
- **合之前必须重截（直接用原图拼不行）**：
  1. **人要统一**：2 是 Zane，2.1 / 2.2 是 Linden，拼在一起人变了故事就断了。用 Linden 重截三帧（2.1、2.2 已有，只需补一张 Linden 干净的“没听”帧）。
  2. **文案是旧的**：2.1、2.2 截于 12-02 16:47，副文案还是旧版 `unlock more`（禁词）；我 12-02 晚才改的文案，2（12-04 截）已经是新版 `take your time`。三帧必须全部是新文案再拼。
  3. **2 有新手引导卡**：2 中间的 `QUICK START 1/3 — Listen to their story` 盖住了相册区，商店图不能带引导卡；重截前先点 Skip 关掉引导。
- **2026-12-04 已重截并拼好首图**：三帧改用 Anna（2.1 没听 / 2.2 听到一半 / 2.3 听完，新增 2.3；旧 2.png Zane 已删），三帧同人、新文案、无引导卡。成品为竖向三步条（标题 `Take your time.` + `1 · Listen / 2 · Keep listening / 3 · Say hi` + 底部 `Anna · 21 · UC Berkeley` 与 Cimoa）：`商店图-首图-6.9.png`（1290×2796）与 `商店图-首图-6.5.png`（1284×2778），已放在 `New app截图/` 下；制作脚本在 `~/workspace/your_files/Cimoa-store/build_hero.py`。

### 其余 4 张（各代表一个特色功能）

| # | 来源 | 标题 | 处置 |
|---|---|---|---|
| 2 | 1.png Home | Your campus, today. | **直接能用**：Today on campus + People you've met + Find your people，干净无遮挡 |
| 3 | 5.png Events | Make campus plans together. | **已重截，可用**：主卡换成 Karaoke Night（Today 5:00 PM，30 spaces left of 30），不再是满员活动；carousel 仍在滑动中间、主卡完整，轻微瑕疵可接受 |
| 4 | 3.png Say Hi to Zoe | Say hi, your way. | **直接能用**：选题 + Text / Voice + 10 coins，干净无遮挡 |
| 5 | 4.png 认识新朋友 | Meet someone new. | **已重截，可用**：引导卡已去掉，页面干净（Estimated wait、6 students、Your introduction、Join Free · 3/3 left） |

**最终顺序**：① 合成首图（听 → 显现）② Home（1.png）③ Events（5.png 重截）④ Say Hi（3.png）⑤ 认识新朋友（4.png 重截）。5 张够了，App Store 前 5 张最重要；以后再补他人主页、聊天转计划两张。

**2026-12-04 全套已按商店尺寸备好**：除首图外，其余 4 张原图是 1206×2622，已等比缩放到 6.9 英寸 1290×2796 与 6.5 英寸 1284×2778 两版，文件在 `~/workspace/your_files/Cimoa-store/`：`商店图-2-Home`、`商店图-3-Events`、`商店图-4-SayHi`、`商店图-5-MeetNew`（各分 -6.9 / -6.5），与首图一起共 5 张 × 2 尺寸，可直接上传 App Store Connect；Mac 的 `New app截图/` 文件夹里也要放一份。

**逐张验收**：① 首图里看不到滑动卡片、看不到大头像、看不到百分比、看不到 `unlock`；② 三帧是同一个人；③ 5 张里同一张照片不许出现两次（Jordan/Alex/Zoe 的复用照片先换掉再截，见收尾三项提示词阶段 A）；④ 无新手引导卡、无满员活动当主角。

## 三、App Store 描述（英文，照此填）

**副标题（30 字符以内）**：`Take your time on campus`（25 字符）

**宣传文本 Promotional text（170 字符以内）**：`Meet people from your campus — slowly. Listen to how they introduce themselves, see their campus life, and meet at an event.`

**描述 Description**：

```
Cimoa is a campus social app for meeting people from your own university — slowly.

Here's how it works:
• Meet one person at a time. No endless swiping, no photo wall.
• Start by listening. Hear how someone introduces themselves, in their own words.
• See their campus life. As you listen, their photos from campus — a favourite corner, a meal, something they've been up to — come into focus.
• Meet at an event. Join a picnic, a photo walk, a study group, and meet the people who are actually going.
• Say hi when you're ready. A short intro costs 10 coins; listening is always free.

Your profile is you: one voice intro, one photo, and three photos from your campus life.

Built for students, by people who think meeting someone should take a little time.
```

**关键词 Keywords（100 字符以内）**：`campus friends,university,meet people,campus events,study buddies,campus life,voice intro,student social`

**What's New（随重提写）**：`A slower way to meet people on campus: listen to introductions first, see campus life photos as you listen, and meet at events.`

**注意**：描述里不许出现 voice dating / voice social / swipe / match by voice；不许写“语音交友”；不许把 10 coins 写成卖点。年龄分级与隐私政策按现有内容不动。

## 四、4.3 预估

### 先分清：4.3a 还是 4.3b

苹果电话里说的是 4.3a，但电话里列的理由（同质化、无特色、明显 dating、左滑右滑）实质是 **4.3(b)** 的内容。按 2026 年 6 月 8 日重写后的准则：

- **4.3(a)**：同一 App 多 Bundle ID / 重复提交。Cimoa 只有一次提交、一个 Bundle，不存在多包问题——如果苹果真按 4.3(a) 卡，争的是“这是不是换皮重提的模板 App”，靠的是二进制、元数据与截图不再像模板。
- **4.3(b)**：与市面上已大量存在的 App 难以区分，dating 被点名是饱和品类，必须提供“有意义的不同或更优体验”。**这是真正的战场**，也是 v2 改动要证明的事。

### 预估（判断，不是保证）

| 状态 | 预估通过概率 | 理由 |
|---|---|---|
| 改动前（10-20 旧截图 + 滑动卡片） | 低（约 20–30%） | 前 3 张截图全是通用 dating，Discover 代码里真有滑动卡片，差异点埋在后面 |
| **v2 代码落地 + 新商店图 + 新描述全部做完** | **约 70%** | 差异点（先听介绍、相册轮播、同活动配对、一次一个人）从代码、截图、描述三处一致呈现，符合 4.3(b) “有意义的不同” |
| v2 代码落地、但沿用旧截图旧描述提交 | 约 30–40% | 审核员第一眼看的是截图与描述，旧物料仍是 dating 样子，代码改了也白改 |

### 还会扣分的风险点（按严重程度）

1. **Jordan/Alex/Zoe 相册复用他人照片**：截图或真机里出现重复照片，等于告诉审核员这是模板数据。先换掉再截。
2. **full_acceptance 仍为 pending、无 verified 页面**：内部验收没走完就送审，等于把验收交给苹果。
3. **6 条种子语音仍是 TTS**：审核员点开听到的如果是死板合成音，会觉得内容是假的。重录脚本已备好，建议执行。
4. **U11 引用与阶段 7 SHA 缺失**：文档小毛病，不影响审核，但说明执行收尾没闭环；送审前补上。
5. **Photos 次级模式入口未核实**：若审核员点到死入口，会记一笔体验问题。

### 送审前检查单（全部打勾再提）

- [ ] Hero `unlock more` 已改（已修，2026-12-02）
- [ ] 8 张新截图按 §二重拍，逐张验收通过，无重复照片
- [ ] 描述、副标题、关键词按 §三填好
- [ ] Jordan/Alex/Zoe 相册换成各自的校园照片
- [ ] 6 条种子语音按重录脚本重录（或至少确认音色自然）
- [ ] 内部 full_acceptance 走完，至少 Discover / Home / Events / Profile 四页 verified
- [ ] 真机跑一遍主流程（T1/T2），无崩溃、无死入口
- [ ] U11 引用改成 §12，阶段 7 SHA 补进回执
