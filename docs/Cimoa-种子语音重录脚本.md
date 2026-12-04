# Cimoa 种子语音重录脚本：6 条问题不符的语音

日期：2026-12-01
背景：Find（Discover）页 Voices 流里的 9 条语音全部来自本地 `seed.js` 的静态文件，不是服务器、不是真人实时录的。其中 Chloe / Liam / Lina 的 3 条基本能对上卡片上显示的问题（都是回答“理想周日”），另外 6 条（Zane、Linden、Evan、Coco、Anna、Bella）是通用自我介绍，和卡片问题对不上，音色是 TTS 合成的，所以听起来死板。

## 重录规则（给录音的人或 TTS 用的统一要求）

1. 第一句必须直接回答卡片上显示的问题，不要先自我介绍。
2. 每条 10–18 秒，约 35–45 个英文词；自然语速，句间停顿，结尾留一个钩子问题。
3. 录完按实际音频更新 `seed.js` 里对应的 `duration_ms`；`transcript` 必须和音频一字不差。
4. `voice_intro` 里补上 `question_id`（现在 6 个人没有这个字段，程序是拿 `icebreaker_ids[0]` 兜底的，补上之后卡片问题与音频就是显式绑定的）。
5. 不要用同一个 TTS 音色一口气生成 6 条；真人录最好，TTS 也要换不同音色、不同语速。

## 6 条脚本（问题 = 卡片上现在显示的 q_0）

### Zane — 问题：What hidden food spot should I try next?
> You have to try the little dai pai dong down the hill from the sports hall. Plastic stools, no menu in English, but the fish ball noodles after training are unreal. I go there every Friday. What is your post-workout spot?

### Linden — 问题：What song have you had on repeat lately?
> Lately it is "Birds of a Feather" on repeat. I put it on every sunset walk and somehow it still hits the same. I have probably played it forty times this week. What song are you stuck on right now?

### Evan — 问题：Which film never gets old for you?
> For me it is Spirited Away. I have watched it maybe six times and I still notice something new every time. The train scene gets me without fail. Which film could you watch on repeat?

### Coco — 问题：What is the funniest thing that happened to you lately?
> Last week I laughed so hard at an exhibition that security actually came over to check on me. It was just a banana taped to a wall. I know, I know. What is the funniest thing that happened to you lately?

### Anna — 问题：Which book stayed with you after you finished it?
> The Midnight Library stayed with me for weeks. I kept thinking about all the lives I did not choose, and it made me look at my own choices differently. Have you read a book that changed how you see things?

### Bella — 问题：What new thing would you try this month?
> This month I want to try surfing. I have never even stood on a board, but I keep watching videos and thinking, why not. If I fall off ten times, at least it will be a good story. What new thing would you try?

## Chloe / Liam / Lina：不用重录

- Chloe：`Hey, I'm Chloe. My ideal Sunday starts with an iced coffee by the window…`——第一句就回答了“理想周日”，对得上。
- Liam：`I'm Liam. On Sunday I'd take my film camera up the trail…`——对得上。
- Lina：`Hi, I'm Lina. I'd put on a podcast and walk down to Kennedy Town for an egg tart…`——对得上。
- 这 3 条只有音色问题：`seed.js` 里明确标了 `synthetic: true`。想改善就用真人声或更自然的 TTS 重录同一段文案，文案不用改。

## 给 Codex 的改动点（执行时对照）

1. 按上面 6 条脚本重新录音，替换 `static/assets/discover/{zane,linden,evan,coco,anna,bella}/voice-intro.mp3`。
2. `seed.js` 里 6 个人的 `voice_intro` 补 `question_id`（对应 `user_<slug>_q_0`），`transcript` 改成上面脚本原文，`duration_ms` 按实际音频更新。
3. 验收：播每一条，先听第一句是不是在回答卡片问题；`transcript` 与音频逐字一致；6 条音色听得出是不同的人。
