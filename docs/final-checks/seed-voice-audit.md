# 六条种子介绍的播放验收与真人录音包

2026-12-04。历史提交 `179046f9661c22cbc0983e63e3ccc2872009a684` 已把这六段重录为六种 Kokoro 英文音色。此次逐文件核验了旧合成输出与仓库 MP3 的 SHA-256，以及运行时题目、逐字脚本、解码时长、文件字节数和听取门槛。六个文件均与重录输出相同。此次在六人的种子介绍中补记可实测的 `byte_size`。

| 人物 | 原录音音色 | 解码 / 种子 / Chrome 播放结束（ms） | 文件 / 种子（bytes） | 80% 实听（秒） | MP3 SHA-256 |
|---|---|---:|---:|---:|---|
| Zane | am_puck | 14328 / 14328 / 14328 | 229248 / 229248 | 11.4624 | `7c94fad27881ac6737da85226baec265bc21ca9726c87605ce2f74c5325fbed0` |
| Linden | bm_george | 15600 / 15600 / 15600 | 249600 / 249600 | 12.4800 | `c15b34db492f0916b376af19e29e81cd5c6b10d444846259f601c9dfeace2aa6` |
| Evan | bm_fable | 13560 / 13560 / 13560 | 216960 / 216960 | 10.8480 | `1525f6423ac1a101ec48ca63be14e5399a3dcc6da616a32e69b776b16a18e4f6` |
| Coco | af_heart | 13944 / 13944 / 13944 | 223104 / 223104 | 11.1552 | `6f0c97a5b180e425f71eef66749d1699d466b67b7aba6ca9047b4369b3274e97` |
| Anna | af_sarah | 15480 / 15480 / 15480 | 247680 / 247680 | 12.3840 | `af9b317d412eedfb47647112eb855c7d12343f03f96c2be74a5fd1e63987e44b` |
| Bella | bf_emma | 15312 / 15312 / 15312 | 244992 / 244992 | 12.2496 | `d081e5f24dae3ac603ed276d9bd68bf73bcd345232adca130bd3debaf3a9261d` |

Chrome 从当前 H5 构建的 Discover 单人卡依次核对题目与资源路径，在六个隔离会话等待每段真实音频触发 ended。每条均在阈值前 1 毫秒不可回复，实听达到阈值时渐显进度为 1。Home Today 显示一条活动且没有语音播放器。活动详情提供参与者列表入口，本页也没有介绍播放器；原验收项所说的三处同播与这两个页面的当前设计不符。

脚本与种子 transcript 逐字比对全部一致。对当前六个 MP3 再做英文语音识别，五条在忽略标点、大小写和数字写法后逐词一致。Zane 的粤语食物词 dai pai dong 在无提示识别中出现同音拼写 die pie dong；同一指纹录音的本地 small.en 词汇提示复核得到原词。音色与听感没有经真人盲听评分。本机已盘点 macOS 系统发音与既有 Kokoro 离线模型，当前环境没有发现已配置的语音服务环境变量。沿用已交付的六种音色与逐句停顿。

## 真人录音交接

如需真人版，每人用自己的自然声线回答，按下列台词原样录制，目标 10–18 秒，句间留短停顿。题目只作提示。交付前可按对应文件名整理原始录音，替换时再测量时长与字节数。

### Zane

What hidden food spot should I try next?

> You have to try the little dai pai dong down the hill from the sports hall. Plastic stools, no menu in English, but the fish ball noodles after training are unreal. I go there every Friday. What is your post-workout spot?

建议时长约 14 秒。目标文件 `static/assets/discover/zane/voice-intro.mp3`。

### Linden

What song have you had on repeat lately?

> Lately it is "Birds of a Feather" on repeat. I put it on every sunset walk and somehow it still hits the same. I have probably played it forty times this week. What song are you stuck on right now?

建议时长约 16 秒。目标文件 `static/assets/discover/linden/voice-intro.mp3`。

### Evan

Which film never gets old for you?

> For me it is Spirited Away. I have watched it maybe six times and I still notice something new every time. The train scene gets me without fail. Which film could you watch on repeat?

建议时长约 14 秒。目标文件 `static/assets/discover/evan/voice-intro.mp3`。

### Coco

What is the funniest thing that happened to you lately?

> Last week I laughed so hard at an exhibition that security actually came over to check on me. It was just a banana taped to a wall. I know, I know. What is the funniest thing that happened to you lately?

建议时长约 14 秒。目标文件 `static/assets/discover/coco/voice-intro.mp3`。

### Anna

Which book stayed with you after you finished it?

> The Midnight Library stayed with me for weeks. I kept thinking about all the lives I did not choose, and it made me look at my own choices differently. Have you read a book that changed how you see things?

建议时长约 15 秒。目标文件 `static/assets/discover/anna/voice-intro.mp3`。

### Bella

What new thing would you try this month?

> This month I want to try surfing. I have never even stood on a board, but I keep watching videos and thinking, why not. If I fall off ten times, at least it will be a good story. What new thing would you try?

建议时长约 15 秒。目标文件 `static/assets/discover/bella/voice-intro.mp3`。
