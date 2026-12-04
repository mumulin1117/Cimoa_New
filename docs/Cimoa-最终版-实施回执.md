# Cimoa 最终版实施回执

实施日期为 2026-12-01，种子资料补充与复验日期为 2026-12-02。只做本地提交，不 push。未修改 pages.json、Tab 顺序、theme.json、计费规则或两份开发约定。用户已确认保留字号表中的 700 / 500，并按阶段 0–7 各提交一次。

代码检查和下述本地检查通过；full_acceptance 保持 pending，没有将页面标为 verified。

## 12 月 2 日补充的测试资料

按用户确认的范围，Jordan、Alex、Zoe 使用虚构的成年学生资料，每人有一条本地合成介绍。三段分别使用 Kokoro 的不同音色，均带 `synthetic: true`，回答本人第一道题 “What’s your ideal Sunday?”。三人的相册各复用三张已登记许可的校园照片，头像继续使用原来的人物图。

| 测试人物 | 年龄 | 身高 | 语言 | 介绍时长 |
| --- | ---: | ---: | --- | ---: |
| Jordan Ellis | 23 | 179 cm | English | 10.416 s |
| Alex | 21 | 174 cm | English、Cantonese | 12.936 s |
| Zoe | 22 | 166 cm | English、Mandarin | 11.760 s |

Liam 的种子身高补为 181 cm，沿用原有英文介绍。按 Ethan 默认偏好，Alex 和 Zoe 直接可匹配，Jordan 受原屏蔽记录约束，Liam 已有一条进行中的样例匹配。回归分别验证了原样排除及解除屏蔽、排除当前已匹配会话后四人的候选资格。

Home 继续取时间最早的两场未结束活动。使用 12 月 2 日香港时间 19:10 的旧版种子存档，Sunset Picnic 进入前两场，Home 与活动详情都显示三位已报名者 Chloe、Alex、Zoe。当天上午前两场是 Robotics Demo Day 和 Jazz on the Piazza，原存档中两场均无可听报名者。人数随活动和报名记录变化。

## 仍待验收

- 设计依据的 UI 规格为 U0–U10。执行文件指定头像与相册分离参照 §12；当前设计文件副本未收录该节，规则可在最终版提示词阶段 2 核对。
- 原 Discover 七步引导依赖旧牌堆和手动选题，新默认页没有挂载旧引导。组件与其他页面引导代码保留，完整新引导适配未验收。

## 图片资源

[36 张图片逐项来源、许可、尺寸、字节数及 SHA-256](seed-image-sources.md)。9 张独立头像与 27 张相册均为本地 JPG；相册依次为校园、饮食、学习日常。全部已解码并查看联系表，宽度不超过 1200px，每张小于 300000 bytes。

## 校验结果

每阶段均依次执行并通过：

1. `corepack pnpm check:conventions`：`Convention checks passed.`，没有警告。
2. `git diff --check`：退出码 0，无空白错误。
3. `corepack pnpm build:h5`：`DONE  Build complete.`；既有 postbuild 随后完成静态资源复制和两个宿主资源包生成。

- 94 项 Node 用例通过。9 个测试文件覆盖种子升级与重复加载、偏好与屏蔽、完整注册 Store 流程、双账号匹配、实听回执、存储失败回滚和计费。12 月 2 日对阶段 5、6、7 的补充版本依次复跑三项规定检查，全部通过。
- Chromium 读取上一版存档，经 Home 打开 Alex、Zoe，经设置解除测试账号对 Jordan 的屏蔽后打开他的资料卡。三条 MP3 均从头播放至 ended，实测时长与种子一致，相册全部渐显至清晰。记录见 [种子回归日志](final-checks/seed-followup.log)。
- 实际音轨浏览器回归通过：快进不产生回执、真实播放渐显、刷新保留清晰、Say hi 到正确人物/问题、Home 指向 Chloe、Photos 保持同一人且画框 860rpx。
- 临时注册账号实际上传头像与 3 张相册，分别写入 IndexedDB；头像地址不同于所有相册地址，完成后可进入下一步。
- Chromium 测试音频输入通过发布、连续重录替换、旧媒体清理和自定义确认删除；没有使用真实麦克风或声称完成真机录音验收。
- 浏览器检查无 pageerror；截图、几何记录和日志保存在 `docs/final-checks/`。所有浏览器检查结束后关闭，没有启动 dev server、watch 或 daemon。

## UI 对照

- U0：沿用原主题 token；字号保留用户确认的 700 / 500。
- U1/U2：375pt 视口实测卡宽 343pt、头像 56pt、相册 343×260pt、主按钮高 50pt。渐显使用真实播放区间，12 CSS px / 0.55 到 0 / 1，600ms ease；快进和刷新已回归。
- U3：活动行 168rpx，人行 112rpx；已在 Sunset Picnic 场景核对 2 场活动与 3 个可播放参加者。
- U4：参加者行 112rpx、头像 88rpx，Join 前只听；复用列表与详情已有的报名流程。
- U5：found 人物介绍在前，画框实测 343×280pt，Connect 高 50pt；Why you two、Pass、资料链和原倒计时/确认/离开保留。
- U6：Profile 介绍、提醒和编辑入口存在，实际录改删通过；简介实测 17pt、400、行高 25.5pt。
- U7：选题与录音两段，复用录音器；Store 级用例已完成全流程注册、保存介绍、重载和登录。完整新账号逐页 UI 验收仍待进行。
- U8：Photos 为文字入口，同一人的画框 686×860rpx；筛选 chip 64rpx。
- U9：200ms 离场、300ms 入场并上移 16rpx；目标缺失 Toast 3 秒，位于 Tab 以上 32rpx。Tab 区实测 83pt、pill 49pt。
- U10：已查看 Home、Discover、Profile、介绍页、Events 详情、found、匹配入口与注册照片页，未将局部结果视为全 App 视觉验收。

## 验收清单

- [x] 阶段 0：R1–R9 呈现返工，src 用户可见文案移除旧模式名和旧 CTA。
- [x] 阶段 1：9 张独立头像、27 张校园相册，来源与大小记录齐。
- [x] 阶段 2：介绍写入、实听持久化、统一 can_reply 和渐显。
- [x] 阶段 3：注册照片分段、Profile 介绍与提醒、Discover 无发布入口。
- [x] 阶段 4：单人 Discover、同人 Photos、Events 唯一活动列表、Home 指定人物。
- [x] 阶段 5：筛选、偏好控件与默认摄影兴趣通过，四位种子在可见且没有进行中匹配时均符合默认条件。
- [x] 阶段 6：人卡优先、随听渐显、Why you two、原计费保持。
- [x] 阶段 7：样式收敛并量测核心页面；700 / 500 按用户选择保留。
- [ ] 全量 U0–U10 及 §12 头像与相册分离口径：当前设计文件副本止于 §11 补丁。逐页注册界面及另行安排的真机检查仍待验收。

## 兼容性说明

- 头像不再随相册首图替换；旧安装只对受控种子静态资源定向升级，不覆盖用户上传的 IndexedDB 媒体。
- 旧 bio_font 和字体资源保留，个人简介展示通过 CSS 使用系统字体。
- 旧简介弹窗保留文字编辑；录音统一从注册和 Profile Your introduction 进入。
- 已被请求或消息引用的旧音频仍受 discard_media 保护，避免破坏历史内容。

## 未做的事

真机测试、WKWebView 验收、商店截图重排、App Store 文案提交、送审、push。本次均未执行。

## 每阶段改动文件


### 阶段 0

旧文案、单人卡、小头像与相册返工。

本地提交：`6bdcbce5093dc80c70e97ed79e41dba73a70ec7a`

- [src/components/AutoMatchAcceptingConfirmDialog.vue](/Users/linqian/Documents/Cimoa_New/src/components/AutoMatchAcceptingConfirmDialog.vue)
- [src/components/AutoMatchBoostConfirmDialog.vue](/Users/linqian/Documents/Cimoa_New/src/components/AutoMatchBoostConfirmDialog.vue)
- [src/components/AutoMatchFoundLeaveConfirmDialog.vue](/Users/linqian/Documents/Cimoa_New/src/components/AutoMatchFoundLeaveConfirmDialog.vue)
- [src/components/AutoMatchGuide.vue](/Users/linqian/Documents/Cimoa_New/src/components/AutoMatchGuide.vue)
- [src/components/AutoMatchHelpConfirmDialog.vue](/Users/linqian/Documents/Cimoa_New/src/components/AutoMatchHelpConfirmDialog.vue)
- [src/components/AutoMatchLeavingConfirmDialog.vue](/Users/linqian/Documents/Cimoa_New/src/components/AutoMatchLeavingConfirmDialog.vue)
- [src/components/AutoMatchResultPage.vue](/Users/linqian/Documents/Cimoa_New/src/components/AutoMatchResultPage.vue)
- [src/components/CampusAlbum.vue](/Users/linqian/Documents/Cimoa_New/src/components/CampusAlbum.vue)
- [src/components/DiscoverGuide.vue](/Users/linqian/Documents/Cimoa_New/src/components/DiscoverGuide.vue)
- [src/components/DiscoverHeroHeader.vue](/Users/linqian/Documents/Cimoa_New/src/components/DiscoverHeroHeader.vue)
- [src/components/RequestAudioPlayer.vue](/Users/linqian/Documents/Cimoa_New/src/components/RequestAudioPlayer.vue)
- [src/components/TodayOnCampus.vue](/Users/linqian/Documents/Cimoa_New/src/components/TodayOnCampus.vue)
- [src/components/VoiceFeedCard.vue](/Users/linqian/Documents/Cimoa_New/src/components/VoiceFeedCard.vue)
- [src/i18n/fr-FR.js](/Users/linqian/Documents/Cimoa_New/src/i18n/fr-FR.js)
- [src/i18n/fr-extra.js](/Users/linqian/Documents/Cimoa_New/src/i18n/fr-extra.js)
- [src/i18n/fr-feedback.js](/Users/linqian/Documents/Cimoa_New/src/i18n/fr-feedback.js)
- [src/i18n/legal-fr.js](/Users/linqian/Documents/Cimoa_New/src/i18n/legal-fr.js)
- [src/pages/auto-match/connected.vue](/Users/linqian/Documents/Cimoa_New/src/pages/auto-match/connected.vue)
- [src/pages/auto-match/expired.vue](/Users/linqian/Documents/Cimoa_New/src/pages/auto-match/expired.vue)
- [src/pages/auto-match/found.vue](/Users/linqian/Documents/Cimoa_New/src/pages/auto-match/found.vue)
- [src/pages/auto-match/history.vue](/Users/linqian/Documents/Cimoa_New/src/pages/auto-match/history.vue)
- [src/pages/auto-match/index.vue](/Users/linqian/Documents/Cimoa_New/src/pages/auto-match/index.vue)
- [src/pages/auto-match/no-match.vue](/Users/linqian/Documents/Cimoa_New/src/pages/auto-match/no-match.vue)
- [src/pages/auto-match/passed.vue](/Users/linqian/Documents/Cimoa_New/src/pages/auto-match/passed.vue)
- [src/pages/auto-match/preferences.vue](/Users/linqian/Documents/Cimoa_New/src/pages/auto-match/preferences.vue)
- [src/pages/auto-match/waiting.vue](/Users/linqian/Documents/Cimoa_New/src/pages/auto-match/waiting.vue)
- [src/pages/connections/received.vue](/Users/linqian/Documents/Cimoa_New/src/pages/connections/received.vue)
- [src/pages/connections/sent.vue](/Users/linqian/Documents/Cimoa_New/src/pages/connections/sent.vue)
- [src/pages/discover/icebreaker/preview.vue](/Users/linqian/Documents/Cimoa_New/src/pages/discover/icebreaker/preview.vue)
- [src/pages/discover/icebreaker/voice.vue](/Users/linqian/Documents/Cimoa_New/src/pages/discover/icebreaker/voice.vue)
- [src/pages/discover/index.vue](/Users/linqian/Documents/Cimoa_New/src/pages/discover/index.vue)
- [src/pages/discover/profile.vue](/Users/linqian/Documents/Cimoa_New/src/pages/discover/profile.vue)
- [src/pages/events/detail.vue](/Users/linqian/Documents/Cimoa_New/src/pages/events/detail.vue)
- [src/pages/home/index.vue](/Users/linqian/Documents/Cimoa_New/src/pages/home/index.vue)
- [src/pages/messages/index.vue](/Users/linqian/Documents/Cimoa_New/src/pages/messages/index.vue)
- [src/pages/onboarding/notif.vue](/Users/linqian/Documents/Cimoa_New/src/pages/onboarding/notif.vue)
- [src/pages/permissions/notif.vue](/Users/linqian/Documents/Cimoa_New/src/pages/permissions/notif.vue)
- [src/pages/profile/edit.vue](/Users/linqian/Documents/Cimoa_New/src/pages/profile/edit.vue)
- [src/pages/profile/reverify.vue](/Users/linqian/Documents/Cimoa_New/src/pages/profile/reverify.vue)
- [src/pages/settings/blocked.vue](/Users/linqian/Documents/Cimoa_New/src/pages/settings/blocked.vue)
- [src/pages/settings/delete/info.vue](/Users/linqian/Documents/Cimoa_New/src/pages/settings/delete/info.vue)
- [src/pages/settings/notif.vue](/Users/linqian/Documents/Cimoa_New/src/pages/settings/notif.vue)
- [src/pages/settings/privacy.vue](/Users/linqian/Documents/Cimoa_New/src/pages/settings/privacy.vue)
- [src/pages/settings/support.vue](/Users/linqian/Documents/Cimoa_New/src/pages/settings/support.vue)
- [src/stores/autoMatching.js](/Users/linqian/Documents/Cimoa_New/src/stores/autoMatching.js)
- [src/stores/coinSelectors.js](/Users/linqian/Documents/Cimoa_New/src/stores/coinSelectors.js)
- [src/stores/discoverFlow.js](/Users/linqian/Documents/Cimoa_New/src/stores/discoverFlow.js)
- [src/stores/homeFeed.js](/Users/linqian/Documents/Cimoa_New/src/stores/homeFeed.js)
- [src/stores/matchPresentation.js](/Users/linqian/Documents/Cimoa_New/src/stores/matchPresentation.js)
- [src/stores/profilePreferences.js](/Users/linqian/Documents/Cimoa_New/src/stores/profilePreferences.js)
- [src/stores/store.js](/Users/linqian/Documents/Cimoa_New/src/stores/store.js)
- [src/stores/voiceFeed.js](/Users/linqian/Documents/Cimoa_New/src/stores/voiceFeed.js)
- [src/utils/legalDocuments.js](/Users/linqian/Documents/Cimoa_New/src/utils/legalDocuments.js)
- [src/utils/stackSurfaceRoutes.js](/Users/linqian/Documents/Cimoa_New/src/utils/stackSurfaceRoutes.js)
- [src/utils/voiceListening.js](/Users/linqian/Documents/Cimoa_New/src/utils/voiceListening.js)

### 阶段 1

替换图片、记录许可、调整焦点。

本地提交：`15fd459df86da0923ccc1f16c484d7559e3c3b14`

- [docs/seed-image-sources.md](/Users/linqian/Documents/Cimoa_New/docs/seed-image-sources.md)
- [src/stores/seed.js](/Users/linqian/Documents/Cimoa_New/src/stores/seed.js)
- [static/assets/discover/anna/avatar.jpg](/Users/linqian/Documents/Cimoa_New/static/assets/discover/anna/avatar.jpg)
- [static/assets/discover/anna/photo-1.jpg](/Users/linqian/Documents/Cimoa_New/static/assets/discover/anna/photo-1.jpg)
- [static/assets/discover/anna/photo-2.jpg](/Users/linqian/Documents/Cimoa_New/static/assets/discover/anna/photo-2.jpg)
- [static/assets/discover/anna/photo-3.jpg](/Users/linqian/Documents/Cimoa_New/static/assets/discover/anna/photo-3.jpg)
- [static/assets/discover/bella/avatar.jpg](/Users/linqian/Documents/Cimoa_New/static/assets/discover/bella/avatar.jpg)
- [static/assets/discover/bella/photo-1.jpg](/Users/linqian/Documents/Cimoa_New/static/assets/discover/bella/photo-1.jpg)
- [static/assets/discover/bella/photo-2.jpg](/Users/linqian/Documents/Cimoa_New/static/assets/discover/bella/photo-2.jpg)
- [static/assets/discover/bella/photo-3.jpg](/Users/linqian/Documents/Cimoa_New/static/assets/discover/bella/photo-3.jpg)
- [static/assets/discover/chloe/avatar.jpg](/Users/linqian/Documents/Cimoa_New/static/assets/discover/chloe/avatar.jpg)
- [static/assets/discover/chloe/photo-1.jpg](/Users/linqian/Documents/Cimoa_New/static/assets/discover/chloe/photo-1.jpg)
- [static/assets/discover/chloe/photo-2.jpg](/Users/linqian/Documents/Cimoa_New/static/assets/discover/chloe/photo-2.jpg)
- [static/assets/discover/chloe/photo-3.jpg](/Users/linqian/Documents/Cimoa_New/static/assets/discover/chloe/photo-3.jpg)
- [static/assets/discover/coco/avatar.jpg](/Users/linqian/Documents/Cimoa_New/static/assets/discover/coco/avatar.jpg)
- [static/assets/discover/coco/photo-1.jpg](/Users/linqian/Documents/Cimoa_New/static/assets/discover/coco/photo-1.jpg)
- [static/assets/discover/coco/photo-2.jpg](/Users/linqian/Documents/Cimoa_New/static/assets/discover/coco/photo-2.jpg)
- [static/assets/discover/coco/photo-3.jpg](/Users/linqian/Documents/Cimoa_New/static/assets/discover/coco/photo-3.jpg)
- [static/assets/discover/evan/avatar.jpg](/Users/linqian/Documents/Cimoa_New/static/assets/discover/evan/avatar.jpg)
- [static/assets/discover/evan/photo-1.jpg](/Users/linqian/Documents/Cimoa_New/static/assets/discover/evan/photo-1.jpg)
- [static/assets/discover/evan/photo-2.jpg](/Users/linqian/Documents/Cimoa_New/static/assets/discover/evan/photo-2.jpg)
- [static/assets/discover/evan/photo-3.jpg](/Users/linqian/Documents/Cimoa_New/static/assets/discover/evan/photo-3.jpg)
- [static/assets/discover/liam/avatar.jpg](/Users/linqian/Documents/Cimoa_New/static/assets/discover/liam/avatar.jpg)
- [static/assets/discover/liam/photo-1.jpg](/Users/linqian/Documents/Cimoa_New/static/assets/discover/liam/photo-1.jpg)
- [static/assets/discover/liam/photo-2.jpg](/Users/linqian/Documents/Cimoa_New/static/assets/discover/liam/photo-2.jpg)
- [static/assets/discover/liam/photo-3.jpg](/Users/linqian/Documents/Cimoa_New/static/assets/discover/liam/photo-3.jpg)
- [static/assets/discover/lina/avatar.jpg](/Users/linqian/Documents/Cimoa_New/static/assets/discover/lina/avatar.jpg)
- [static/assets/discover/lina/photo-1.jpg](/Users/linqian/Documents/Cimoa_New/static/assets/discover/lina/photo-1.jpg)
- [static/assets/discover/lina/photo-2.jpg](/Users/linqian/Documents/Cimoa_New/static/assets/discover/lina/photo-2.jpg)
- [static/assets/discover/lina/photo-3.jpg](/Users/linqian/Documents/Cimoa_New/static/assets/discover/lina/photo-3.jpg)
- [static/assets/discover/linden/avatar.jpg](/Users/linqian/Documents/Cimoa_New/static/assets/discover/linden/avatar.jpg)
- [static/assets/discover/linden/photo-1.jpg](/Users/linqian/Documents/Cimoa_New/static/assets/discover/linden/photo-1.jpg)
- [static/assets/discover/linden/photo-2.jpg](/Users/linqian/Documents/Cimoa_New/static/assets/discover/linden/photo-2.jpg)
- [static/assets/discover/linden/photo-3.jpg](/Users/linqian/Documents/Cimoa_New/static/assets/discover/linden/photo-3.jpg)
- [static/assets/discover/zane/avatar.jpg](/Users/linqian/Documents/Cimoa_New/static/assets/discover/zane/avatar.jpg)
- [static/assets/discover/zane/photo-1.jpg](/Users/linqian/Documents/Cimoa_New/static/assets/discover/zane/photo-1.jpg)
- [static/assets/discover/zane/photo-2.jpg](/Users/linqian/Documents/Cimoa_New/static/assets/discover/zane/photo-2.jpg)
- [static/assets/discover/zane/photo-3.jpg](/Users/linqian/Documents/Cimoa_New/static/assets/discover/zane/photo-3.jpg)

### 阶段 2

音频保存与实听回执、头像相册分离、定向迁移。

本地提交：`6c82562ca7522ab157c8a93f98a1d0b628f1f2d8`

- [scripts/final-voice-state.test.mjs](/Users/linqian/Documents/Cimoa_New/scripts/final-voice-state.test.mjs)
- [src/components/RequestAudioPlayer.vue](/Users/linqian/Documents/Cimoa_New/src/components/RequestAudioPlayer.vue)
- [src/components/VoiceFeedCard.vue](/Users/linqian/Documents/Cimoa_New/src/components/VoiceFeedCard.vue)
- [src/stores/migration.js](/Users/linqian/Documents/Cimoa_New/src/stores/migration.js)
- [src/stores/onboarding.js](/Users/linqian/Documents/Cimoa_New/src/stores/onboarding.js)
- [src/stores/profileEditing.js](/Users/linqian/Documents/Cimoa_New/src/stores/profileEditing.js)
- [src/stores/seed.js](/Users/linqian/Documents/Cimoa_New/src/stores/seed.js)
- [src/stores/store.js](/Users/linqian/Documents/Cimoa_New/src/stores/store.js)
- [src/utils/voiceListening.js](/Users/linqian/Documents/Cimoa_New/src/utils/voiceListening.js)

### 阶段 3

注册与 Profile 介绍闭环、照片分段和门控。

本地提交：`b02c61461c8717cc283401c6c6de8c5b6a5900de`

- [src/components/CampusPhotosEditor.vue](/Users/linqian/Documents/Cimoa_New/src/components/CampusPhotosEditor.vue)
- [src/components/ProfileBioConfirmDialog.vue](/Users/linqian/Documents/Cimoa_New/src/components/ProfileBioConfirmDialog.vue)
- [src/components/ProfileVoiceIntro.vue](/Users/linqian/Documents/Cimoa_New/src/components/ProfileVoiceIntro.vue)
- [src/components/VoiceFeedCard.vue](/Users/linqian/Documents/Cimoa_New/src/components/VoiceFeedCard.vue)
- [src/components/VoiceIntroEditor.vue](/Users/linqian/Documents/Cimoa_New/src/components/VoiceIntroEditor.vue)
- [src/pages/discover/index.vue](/Users/linqian/Documents/Cimoa_New/src/pages/discover/index.vue)
- [src/pages/discover/profile.vue](/Users/linqian/Documents/Cimoa_New/src/pages/discover/profile.vue)
- [src/pages/onboarding/ice.vue](/Users/linqian/Documents/Cimoa_New/src/pages/onboarding/ice.vue)
- [src/pages/onboarding/photos.vue](/Users/linqian/Documents/Cimoa_New/src/pages/onboarding/photos.vue)
- [src/pages/profile/edit.vue](/Users/linqian/Documents/Cimoa_New/src/pages/profile/edit.vue)
- [src/pages/profile/index.vue](/Users/linqian/Documents/Cimoa_New/src/pages/profile/index.vue)
- [src/pages/profile/voice-intro.vue](/Users/linqian/Documents/Cimoa_New/src/pages/profile/voice-intro.vue)
- [src/stores/onboarding.js](/Users/linqian/Documents/Cimoa_New/src/stores/onboarding.js)
- [src/stores/profileEditing.js](/Users/linqian/Documents/Cimoa_New/src/stores/profileEditing.js)
- [src/stores/store.js](/Users/linqian/Documents/Cimoa_New/src/stores/store.js)

### 阶段 4

单人 Discover、Home 目标与同人相册、报名防重。

本地提交：`35171e69f7bb2fa6e7c609fa7107d720dd1fd386`

- [src/components/BrandToastHost.vue](/Users/linqian/Documents/Cimoa_New/src/components/BrandToastHost.vue)
- [src/components/CampusAlbum.vue](/Users/linqian/Documents/Cimoa_New/src/components/CampusAlbum.vue)
- [src/components/VoiceFeedCard.vue](/Users/linqian/Documents/Cimoa_New/src/components/VoiceFeedCard.vue)
- [src/pages/discover/index.vue](/Users/linqian/Documents/Cimoa_New/src/pages/discover/index.vue)
- [src/pages/events/index.vue](/Users/linqian/Documents/Cimoa_New/src/pages/events/index.vue)
- [src/stores/store.js](/Users/linqian/Documents/Cimoa_New/src/stores/store.js)
- [src/stores/transactions.js](/Users/linqian/Documents/Cimoa_New/src/stores/transactions.js)
- [src/utils/toast.js](/Users/linqian/Documents/Cimoa_New/src/utils/toast.js)

### 阶段 5

筛选、偏好、种子资料与本地音频、旧存档迁移及回归用例。

本地提交：`32ed579bb89a54f6191ab9b7ba6a504c3868713f`

- [src/stores/seed.js](/Users/linqian/Documents/Cimoa_New/src/stores/seed.js) 补齐三人的资料、相册和介绍，补 Liam 的身高。
- [src/stores/voiceFeed.js](/Users/linqian/Documents/Cimoa_New/src/stores/voiceFeed.js) 用录音的固定发布时间排序。
- [src/stores/migration.js](/Users/linqian/Documents/Cimoa_New/src/stores/migration.js) 按原种子身份、问题和媒体升级，保留既有账号、已上传照片和删除状态，维持相册顺序。
- [scripts/registration.test.mjs](/Users/linqian/Documents/Cimoa_New/scripts/registration.test.mjs) 注册及完成步骤验证独立头像和三张相册。
- [scripts/social-entities.test.mjs](/Users/linqian/Documents/Cimoa_New/scripts/social-entities.test.mjs) 在双账号匹配与关系用例中使用完整的注册资料。
- [static/assets/discover/jordan/voice-intro.mp3](/Users/linqian/Documents/Cimoa_New/static/assets/discover/jordan/voice-intro.mp3) 本地合成测试介绍。
- [static/assets/discover/alex/voice-intro.mp3](/Users/linqian/Documents/Cimoa_New/static/assets/discover/alex/voice-intro.mp3) 本地合成测试介绍。
- [static/assets/discover/zoe/voice-intro.mp3](/Users/linqian/Documents/Cimoa_New/static/assets/discover/zoe/voice-intro.mp3) 本地合成测试介绍。
- [scripts/voice-loop.test.mjs](/Users/linqian/Documents/Cimoa_New/scripts/voice-loop.test.mjs)
- [src/components/BrandToastHost.vue](/Users/linqian/Documents/Cimoa_New/src/components/BrandToastHost.vue)
- [src/components/ProfileVoiceIntro.vue](/Users/linqian/Documents/Cimoa_New/src/components/ProfileVoiceIntro.vue)
- [src/components/TodayOnCampus.vue](/Users/linqian/Documents/Cimoa_New/src/components/TodayOnCampus.vue)
- [src/components/VoiceFeedCard.vue](/Users/linqian/Documents/Cimoa_New/src/components/VoiceFeedCard.vue)
- [src/components/VoiceIntroEditor.vue](/Users/linqian/Documents/Cimoa_New/src/components/VoiceIntroEditor.vue)
- [src/i18n/fr-final.js](/Users/linqian/Documents/Cimoa_New/src/i18n/fr-final.js)
- [src/i18n/index.js](/Users/linqian/Documents/Cimoa_New/src/i18n/index.js)
- [src/pages/auto-match/preferences.vue](/Users/linqian/Documents/Cimoa_New/src/pages/auto-match/preferences.vue)
- [src/pages/discover/index.vue](/Users/linqian/Documents/Cimoa_New/src/pages/discover/index.vue)
- [src/pages/discover/profile.vue](/Users/linqian/Documents/Cimoa_New/src/pages/discover/profile.vue)
- [src/pages/home/index.vue](/Users/linqian/Documents/Cimoa_New/src/pages/home/index.vue)
- [src/pages/profile/edit.vue](/Users/linqian/Documents/Cimoa_New/src/pages/profile/edit.vue)
- [src/pages/profile/index.vue](/Users/linqian/Documents/Cimoa_New/src/pages/profile/index.vue)
- [src/pages/profile/voice-intro.vue](/Users/linqian/Documents/Cimoa_New/src/pages/profile/voice-intro.vue)

### 阶段 6

认识新朋友介绍、渐显和入池条件。

本地提交：`8119c3549dbb8602ceb7e85d22d4624dd5e7f5af`

- [src/components/AutoMatchGuide.vue](/Users/linqian/Documents/Cimoa_New/src/components/AutoMatchGuide.vue)
- [src/components/AutoMatchHelpConfirmDialog.vue](/Users/linqian/Documents/Cimoa_New/src/components/AutoMatchHelpConfirmDialog.vue)
- [src/components/CampusAlbum.vue](/Users/linqian/Documents/Cimoa_New/src/components/CampusAlbum.vue)
- [src/components/VoiceFeedCard.vue](/Users/linqian/Documents/Cimoa_New/src/components/VoiceFeedCard.vue)
- [src/composables/useAutoMatchPage.js](/Users/linqian/Documents/Cimoa_New/src/composables/useAutoMatchPage.js)
- [src/i18n/fr-extra.js](/Users/linqian/Documents/Cimoa_New/src/i18n/fr-extra.js)
- [src/i18n/fr-final.js](/Users/linqian/Documents/Cimoa_New/src/i18n/fr-final.js)
- [src/pages/auto-match/found.vue](/Users/linqian/Documents/Cimoa_New/src/pages/auto-match/found.vue)
- [src/pages/auto-match/index.vue](/Users/linqian/Documents/Cimoa_New/src/pages/auto-match/index.vue)
- [src/pages/auto-match/searching.vue](/Users/linqian/Documents/Cimoa_New/src/pages/auto-match/searching.vue)
- [src/pages/connections/received.vue](/Users/linqian/Documents/Cimoa_New/src/pages/connections/received.vue)
- [src/pages/discover/profile.vue](/Users/linqian/Documents/Cimoa_New/src/pages/discover/profile.vue)
- [src/stores/autoMatching.js](/Users/linqian/Documents/Cimoa_New/src/stores/autoMatching.js)
- [src/stores/matchPresentation.js](/Users/linqian/Documents/Cimoa_New/src/stores/matchPresentation.js)
- [src/stores/store.js](/Users/linqian/Documents/Cimoa_New/src/stores/store.js)

### 阶段 7

仅样式收敛；纳入本任务需要的既有样式调整。

本地提交 `5fae4e13b24b4a3b532c3fc461ff42fd93e7e0d9`（final: stage 7 typography and UI convergence）。

- [src/App.vue](/Users/linqian/Documents/Cimoa_New/src/App.vue)
- [src/components/AuthPageFrame.vue](/Users/linqian/Documents/Cimoa_New/src/components/AuthPageFrame.vue)
- [src/components/AutoMatchAcceptingConfirmDialog.vue](/Users/linqian/Documents/Cimoa_New/src/components/AutoMatchAcceptingConfirmDialog.vue)
- [src/components/AutoMatchBoostConfirmDialog.vue](/Users/linqian/Documents/Cimoa_New/src/components/AutoMatchBoostConfirmDialog.vue)
- [src/components/AutoMatchConfirmDialog.vue](/Users/linqian/Documents/Cimoa_New/src/components/AutoMatchConfirmDialog.vue)
- [src/components/AutoMatchFoundLeaveConfirmDialog.vue](/Users/linqian/Documents/Cimoa_New/src/components/AutoMatchFoundLeaveConfirmDialog.vue)
- [src/components/AutoMatchHelpConfirmDialog.vue](/Users/linqian/Documents/Cimoa_New/src/components/AutoMatchHelpConfirmDialog.vue)
- [src/components/AutoMatchLeavingConfirmDialog.vue](/Users/linqian/Documents/Cimoa_New/src/components/AutoMatchLeavingConfirmDialog.vue)
- [src/components/AutoMatchPreferenceConfirmDialog.vue](/Users/linqian/Documents/Cimoa_New/src/components/AutoMatchPreferenceConfirmDialog.vue)
- [src/components/BrandRefresh.vue](/Users/linqian/Documents/Cimoa_New/src/components/BrandRefresh.vue)
- [src/components/BrandToastHost.vue](/Users/linqian/Documents/Cimoa_New/src/components/BrandToastHost.vue)
- [src/components/ChatVoiceConfirmDialog.vue](/Users/linqian/Documents/Cimoa_New/src/components/ChatVoiceConfirmDialog.vue)
- [src/components/CimoaBrand.vue](/Users/linqian/Documents/Cimoa_New/src/components/CimoaBrand.vue)
- [src/components/ConfirmDialog.vue](/Users/linqian/Documents/Cimoa_New/src/components/ConfirmDialog.vue)
- [src/components/ConnectionGoalsPopover.vue](/Users/linqian/Documents/Cimoa_New/src/components/ConnectionGoalsPopover.vue)
- [src/components/ConnectionPageHeader.vue](/Users/linqian/Documents/Cimoa_New/src/components/ConnectionPageHeader.vue)
- [src/components/ConnectionRequestProfile.vue](/Users/linqian/Documents/Cimoa_New/src/components/ConnectionRequestProfile.vue)
- [src/components/ContentSkeleton.vue](/Users/linqian/Documents/Cimoa_New/src/components/ContentSkeleton.vue)
- [src/components/CustomTabBar.vue](/Users/linqian/Documents/Cimoa_New/src/components/CustomTabBar.vue)
- [src/components/DeleteAccountConfirmDialog.vue](/Users/linqian/Documents/Cimoa_New/src/components/DeleteAccountConfirmDialog.vue)
- [src/components/DiscoverHeroHeader.vue](/Users/linqian/Documents/Cimoa_New/src/components/DiscoverHeroHeader.vue)
- [src/components/DiscoverProfileCard.vue](/Users/linqian/Documents/Cimoa_New/src/components/DiscoverProfileCard.vue)
- [src/components/EulaConfirmDialog.vue](/Users/linqian/Documents/Cimoa_New/src/components/EulaConfirmDialog.vue)
- [src/components/EvJoinConfirmDialog.vue](/Users/linqian/Documents/Cimoa_New/src/components/EvJoinConfirmDialog.vue)
- [src/components/EventAudio.vue](/Users/linqian/Documents/Cimoa_New/src/components/EventAudio.vue)
- [src/components/EventConfirmDialog.vue](/Users/linqian/Documents/Cimoa_New/src/components/EventConfirmDialog.vue)
- [src/components/EventFilterLoading.vue](/Users/linqian/Documents/Cimoa_New/src/components/EventFilterLoading.vue)
- [src/components/IceLibrarySheet.vue](/Users/linqian/Documents/Cimoa_New/src/components/IceLibrarySheet.vue)
- [src/components/IcebreakerAudio.vue](/Users/linqian/Documents/Cimoa_New/src/components/IcebreakerAudio.vue)
- [src/components/IcebreakerHeader.vue](/Users/linqian/Documents/Cimoa_New/src/components/IcebreakerHeader.vue)
- [src/components/IcebreakerPerson.vue](/Users/linqian/Documents/Cimoa_New/src/components/IcebreakerPerson.vue)
- [src/components/IntroductionConfirmDialog.vue](/Users/linqian/Documents/Cimoa_New/src/components/IntroductionConfirmDialog.vue)
- [src/components/LegalDocumentContent.vue](/Users/linqian/Documents/Cimoa_New/src/components/LegalDocumentContent.vue)
- [src/components/LogoutConfirmDialog.vue](/Users/linqian/Documents/Cimoa_New/src/components/LogoutConfirmDialog.vue)
- [src/components/OnboardingFrame.vue](/Users/linqian/Documents/Cimoa_New/src/components/OnboardingFrame.vue)
- [src/components/ProfileBioConfirmDialog.vue](/Users/linqian/Documents/Cimoa_New/src/components/ProfileBioConfirmDialog.vue)
- [src/components/ProfileFieldSheet.vue](/Users/linqian/Documents/Cimoa_New/src/components/ProfileFieldSheet.vue)
- [src/components/ProfilePhoto.vue](/Users/linqian/Documents/Cimoa_New/src/components/ProfilePhoto.vue)
- [src/components/ProfileVoiceIntro.vue](/Users/linqian/Documents/Cimoa_New/src/components/ProfileVoiceIntro.vue)
- [src/components/RequestAudioPlayer.vue](/Users/linqian/Documents/Cimoa_New/src/components/RequestAudioPlayer.vue)
- [src/components/SpotlightGuide.vue](/Users/linqian/Documents/Cimoa_New/src/components/SpotlightGuide.vue)
- [src/components/VoiceFeedCard.vue](/Users/linqian/Documents/Cimoa_New/src/components/VoiceFeedCard.vue)
- [src/components/campusEventCard.css](/Users/linqian/Documents/Cimoa_New/src/components/campusEventCard.css)
- [src/pages/auth/age.vue](/Users/linqian/Documents/Cimoa_New/src/pages/auth/age.vue)
- [src/pages/auth/auth.css](/Users/linqian/Documents/Cimoa_New/src/pages/auth/auth.css)
- [src/pages/auth/reset/code.vue](/Users/linqian/Documents/Cimoa_New/src/pages/auth/reset/code.vue)
- [src/pages/auth/reset/new.vue](/Users/linqian/Documents/Cimoa_New/src/pages/auth/reset/new.vue)
- [src/pages/auth/signup.vue](/Users/linqian/Documents/Cimoa_New/src/pages/auth/signup.vue)
- [src/pages/auth/verification/code.vue](/Users/linqian/Documents/Cimoa_New/src/pages/auth/verification/code.vue)
- [src/pages/auth/verification/success.vue](/Users/linqian/Documents/Cimoa_New/src/pages/auth/verification/success.vue)
- [src/pages/auth/verification/unsupported.vue](/Users/linqian/Documents/Cimoa_New/src/pages/auth/verification/unsupported.vue)
- [src/pages/auth/welcome.vue](/Users/linqian/Documents/Cimoa_New/src/pages/auth/welcome.vue)
- [src/pages/auto-match/connected.vue](/Users/linqian/Documents/Cimoa_New/src/pages/auto-match/connected.vue)
- [src/pages/auto-match/expired.vue](/Users/linqian/Documents/Cimoa_New/src/pages/auto-match/expired.vue)
- [src/pages/auto-match/found.vue](/Users/linqian/Documents/Cimoa_New/src/pages/auto-match/found.vue)
- [src/pages/auto-match/history.vue](/Users/linqian/Documents/Cimoa_New/src/pages/auto-match/history.vue)
- [src/pages/auto-match/index.vue](/Users/linqian/Documents/Cimoa_New/src/pages/auto-match/index.vue)
- [src/pages/auto-match/no-match.vue](/Users/linqian/Documents/Cimoa_New/src/pages/auto-match/no-match.vue)
- [src/pages/auto-match/passed.vue](/Users/linqian/Documents/Cimoa_New/src/pages/auto-match/passed.vue)
- [src/pages/auto-match/paused.vue](/Users/linqian/Documents/Cimoa_New/src/pages/auto-match/paused.vue)
- [src/pages/auto-match/preferences.vue](/Users/linqian/Documents/Cimoa_New/src/pages/auto-match/preferences.vue)
- [src/pages/auto-match/searching.vue](/Users/linqian/Documents/Cimoa_New/src/pages/auto-match/searching.vue)
- [src/pages/auto-match/waiting.vue](/Users/linqian/Documents/Cimoa_New/src/pages/auto-match/waiting.vue)
- [src/pages/coins/cancelled.vue](/Users/linqian/Documents/Cimoa_New/src/pages/coins/cancelled.vue)
- [src/pages/coins/failed.vue](/Users/linqian/Documents/Cimoa_New/src/pages/coins/failed.vue)
- [src/pages/coins/help.vue](/Users/linqian/Documents/Cimoa_New/src/pages/coins/help.vue)
- [src/pages/coins/history.vue](/Users/linqian/Documents/Cimoa_New/src/pages/coins/history.vue)
- [src/pages/coins/index.vue](/Users/linqian/Documents/Cimoa_New/src/pages/coins/index.vue)
- [src/pages/coins/processing.vue](/Users/linqian/Documents/Cimoa_New/src/pages/coins/processing.vue)
- [src/pages/coins/purchase-detail.vue](/Users/linqian/Documents/Cimoa_New/src/pages/coins/purchase-detail.vue)
- [src/pages/coins/purchasing.vue](/Users/linqian/Documents/Cimoa_New/src/pages/coins/purchasing.vue)
- [src/pages/coins/spend-detail.vue](/Users/linqian/Documents/Cimoa_New/src/pages/coins/spend-detail.vue)
- [src/pages/coins/spend-failed.vue](/Users/linqian/Documents/Cimoa_New/src/pages/coins/spend-failed.vue)
- [src/pages/coins/success.vue](/Users/linqian/Documents/Cimoa_New/src/pages/coins/success.vue)
- [src/pages/connections/accepted.vue](/Users/linqian/Documents/Cimoa_New/src/pages/connections/accepted.vue)
- [src/pages/connections/connections.css](/Users/linqian/Documents/Cimoa_New/src/pages/connections/connections.css)
- [src/pages/connections/declined.vue](/Users/linqian/Documents/Cimoa_New/src/pages/connections/declined.vue)
- [src/pages/connections/received.vue](/Users/linqian/Documents/Cimoa_New/src/pages/connections/received.vue)
- [src/pages/connections/sent.vue](/Users/linqian/Documents/Cimoa_New/src/pages/connections/sent.vue)
- [src/pages/discover/icebreaker/icebreaker.css](/Users/linqian/Documents/Cimoa_New/src/pages/discover/icebreaker/icebreaker.css)
- [src/pages/discover/icebreaker/preview.vue](/Users/linqian/Documents/Cimoa_New/src/pages/discover/icebreaker/preview.vue)
- [src/pages/discover/icebreaker/text.vue](/Users/linqian/Documents/Cimoa_New/src/pages/discover/icebreaker/text.vue)
- [src/pages/discover/icebreaker/voice.vue](/Users/linqian/Documents/Cimoa_New/src/pages/discover/icebreaker/voice.vue)
- [src/pages/discover/profile.vue](/Users/linqian/Documents/Cimoa_New/src/pages/discover/profile.vue)
- [src/pages/events/detail.vue](/Users/linqian/Documents/Cimoa_New/src/pages/events/detail.vue)
- [src/pages/events/event-pages.css](/Users/linqian/Documents/Cimoa_New/src/pages/events/event-pages.css)
- [src/pages/events/group.vue](/Users/linqian/Documents/Cimoa_New/src/pages/events/group.vue)
- [src/pages/events/index.vue](/Users/linqian/Documents/Cimoa_New/src/pages/events/index.vue)
- [src/pages/events/participants.vue](/Users/linqian/Documents/Cimoa_New/src/pages/events/participants.vue)
- [src/pages/events/upcoming.vue](/Users/linqian/Documents/Cimoa_New/src/pages/events/upcoming.vue)
- [src/pages/flow-pages.css](/Users/linqian/Documents/Cimoa_New/src/pages/flow-pages.css)
- [src/pages/home/index.vue](/Users/linqian/Documents/Cimoa_New/src/pages/home/index.vue)
- [src/pages/messages/call/waiting.vue](/Users/linqian/Documents/Cimoa_New/src/pages/messages/call/waiting.vue)
- [src/pages/messages/chat.vue](/Users/linqian/Documents/Cimoa_New/src/pages/messages/chat.vue)
- [src/pages/messages/index.vue](/Users/linqian/Documents/Cimoa_New/src/pages/messages/index.vue)
- [src/pages/onboarding/about.vue](/Users/linqian/Documents/Cimoa_New/src/pages/onboarding/about.vue)
- [src/pages/onboarding/complete.vue](/Users/linqian/Documents/Cimoa_New/src/pages/onboarding/complete.vue)
- [src/pages/onboarding/ice.vue](/Users/linqian/Documents/Cimoa_New/src/pages/onboarding/ice.vue)
- [src/pages/onboarding/interests.vue](/Users/linqian/Documents/Cimoa_New/src/pages/onboarding/interests.vue)
- [src/pages/onboarding/major.vue](/Users/linqian/Documents/Cimoa_New/src/pages/onboarding/major.vue)
- [src/pages/onboarding/notice.css](/Users/linqian/Documents/Cimoa_New/src/pages/onboarding/notice.css)
- [src/pages/onboarding/onboarding.css](/Users/linqian/Documents/Cimoa_New/src/pages/onboarding/onboarding.css)
- [src/pages/onboarding/uni.vue](/Users/linqian/Documents/Cimoa_New/src/pages/onboarding/uni.vue)
- [src/pages/permissions/camera.vue](/Users/linqian/Documents/Cimoa_New/src/pages/permissions/camera.vue)
- [src/pages/permissions/notif.vue](/Users/linqian/Documents/Cimoa_New/src/pages/permissions/notif.vue)
- [src/pages/permissions/photos.vue](/Users/linqian/Documents/Cimoa_New/src/pages/permissions/photos.vue)
- [src/pages/profile/basic.vue](/Users/linqian/Documents/Cimoa_New/src/pages/profile/basic.vue)
- [src/pages/profile/edit.vue](/Users/linqian/Documents/Cimoa_New/src/pages/profile/edit.vue)
- [src/pages/profile/editor.css](/Users/linqian/Documents/Cimoa_New/src/pages/profile/editor.css)
- [src/pages/profile/ice.vue](/Users/linqian/Documents/Cimoa_New/src/pages/profile/ice.vue)
- [src/pages/profile/index.vue](/Users/linqian/Documents/Cimoa_New/src/pages/profile/index.vue)
- [src/pages/profile/prefs.vue](/Users/linqian/Documents/Cimoa_New/src/pages/profile/prefs.vue)
- [src/pages/profile/preview.vue](/Users/linqian/Documents/Cimoa_New/src/pages/profile/preview.vue)
- [src/pages/profile/reverify.vue](/Users/linqian/Documents/Cimoa_New/src/pages/profile/reverify.vue)
- [src/pages/profile/verification.vue](/Users/linqian/Documents/Cimoa_New/src/pages/profile/verification.vue)
- [src/pages/profile/voice-intro.vue](/Users/linqian/Documents/Cimoa_New/src/pages/profile/voice-intro.vue)
- [src/pages/safety/report-detail.vue](/Users/linqian/Documents/Cimoa_New/src/pages/safety/report-detail.vue)
- [src/pages/safety/report-user.vue](/Users/linqian/Documents/Cimoa_New/src/pages/safety/report-user.vue)
- [src/pages/safety/reports.vue](/Users/linqian/Documents/Cimoa_New/src/pages/safety/reports.vue)
- [src/pages/settings/blocked.vue](/Users/linqian/Documents/Cimoa_New/src/pages/settings/blocked.vue)
- [src/pages/settings/delete/delete-pages.css](/Users/linqian/Documents/Cimoa_New/src/pages/settings/delete/delete-pages.css)
- [src/pages/settings/index.vue](/Users/linqian/Documents/Cimoa_New/src/pages/settings/index.vue)
- [src/pages/settings/lang.vue](/Users/linqian/Documents/Cimoa_New/src/pages/settings/lang.vue)
- [src/pages/settings/legal.vue](/Users/linqian/Documents/Cimoa_New/src/pages/settings/legal.vue)
- [src/pages/settings/notif.vue](/Users/linqian/Documents/Cimoa_New/src/pages/settings/notif.vue)
- [src/pages/settings/perm.vue](/Users/linqian/Documents/Cimoa_New/src/pages/settings/perm.vue)
- [src/pages/settings/settings-pages.css](/Users/linqian/Documents/Cimoa_New/src/pages/settings/settings-pages.css)
- [src/pages/settings/support.vue](/Users/linqian/Documents/Cimoa_New/src/pages/settings/support.vue)
- [src/pages/system/index.vue](/Users/linqian/Documents/Cimoa_New/src/pages/system/index.vue)
