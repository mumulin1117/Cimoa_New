# Cimoa 语音闭环本地验收

2026-12-01。状态为 `local passed`。五个阶段分别运行 `corepack pnpm check:conventions`、`git diff --check`、`corepack pnpm build:h5`。每阶段三项均通过，约定检查警告均为 0。本地提交的 H5 与 iOS 资源来自独立构建。工作区另有并行排版构建，保留其生成的资源；两套构建分别核对两份 iOS 包和对应 H5 文件。

## 验收清单

| 项目 | 结果 | 本地证据 |
|---|---|---|
| 1 注册与发布状态 | 通过 | 注册测试在没有录音时拒绝完成。在选题、存入录音及完成注册后开放发现。本人不进入自己的流，Profile 显示语音与 Edit。 |
| 2 个人语音管理 | 通过 | Chrome 测试麦克风重录、保存、回播、确认删除。旧媒体行被移除，删除后回复再次锁定。 |
| 3 个人简介入口与 Discover 排序 | 通过 | 注册时录制，个人中心可录制或编辑。Find 的语音列表与空列表均无发布入口。Store 测试从另一账号查看同组内刚发布的录音，排序第一。 |
| 4 存量无语音账号 | 通过 | 删除本人的语音后，Find 仍可播放对方的录音，Reply 保持锁定。Voice Match 提示去个人中心录制，加入匹配保持禁用。 |
| 5 共用收听门控 | 通过 | Chrome 覆盖 Voices、Photos、资料页和 found，快进至末尾仍锁定，实际达标后解锁。浏览器重载与 Store 重新实例化后保留回执。 |
| 6 用户可见文案 | 通过 | 运行时源码与最终 H5 构建无两个旧英文名称，当前回复断言已更新。历史资料及原约定按用户确认保留。 |
| 7 Discover 分段 | 通过 | Chrome 切换 Voices 与 Photos，通过 Events Tab 打开活动列表。 |
| 8 Home 定位和播放 | 通过 | Chrome 点卡内播放键留在 Home，点卡片其余区域跳至相应语音并实播。目标缺失显示提示。切换模式后保留锚点。 |
| 9 Joined 与群入口 | 通过 | 已报名活动进入群聊，未报名时同一入口到详情。Joined 仅显示已报名活动。 |
| 10 Join 收口 | 通过 | 列表行内和详情参加者入口共用确认弹窗、Store action 和 join-success 页。Chrome 跑通两条路径。 |
| 11 活动分段和空态 | 通过 | Chrome 切换 Today、This week、Joined。首次 Joined 为空，报名后出现对应活动。 |
| 12 Discover 筛选 | 通过 | Store 比较同校、同活动、三档排序及 Photos。Chrome 通过滚轮选择大学，跨 Tab 回来后筛选仍生效。 |
| 13 匹配偏好 | 通过 | Store 保存性别、语言、目标、三档兴趣模式及共同兴趣开关，候选集合或顺序随之改变。Liam 符合默认条件，已有活跃匹配会去重。 |
| 14 默认兴趣 | 通过 | Photography 同时属于 Ethan 和可用候选人，默认兴趣得分有非零值。 |
| T1 真机 Home 跳转与自动播放 | 未验证，需真机跑 | 待检查 iOS 实际页面生命周期与系统播放许可。 |
| T2 真机 Tab 保活 | 未验证，需真机跑 | 待检查 iOS 实际 Tab 切换后模式与筛选的保留。 |

本地专项回归共 217 项。浏览器脚本为 `scripts/voice-feed-browser.test.mjs` 和 `scripts/voice-profile-match-browser.test.mjs`。运行成本断言覆盖免费试听及一次语音回复扣 10 coins，匹配规则保留每日 3 次免费、超额 10 coins、Priority 20 coins。

## 资源与范围

- 两份 iOS 资源包逐字节相同，包内 463 个 H5 文件逐一与工作区构建比对。Ethan 的测试录音为 13.824 秒，标为合成，存入 media_files 并绑定本人问题。
- 阶段 2 按确认新增独立路由 `pages/profile/voice-intro`。Home 顶部 Voice Match 使用 SourceIcon 已有的 `mic`。
- Liam 的英语来自现有英文录音。四位没有来源的身高均保留未知，Jordan、Alex、Zoe 的语言也保留未知。筛选放行未知值。种子音频的发布时间取两批文件首次以当前内容入库的 Git 时间。
- 本地阻塞项为无。真机测试、WKWebView 验收、商店截图重排和 App Store 文案提交均未执行。提交仅保存在本地。

## 每阶段改动文件

路径相对于项目根目录。构建更新产生的旧文件移除和新文件写入均列入阶段 5。

### 阶段 1　语音写入与收听门控

本地提交 `76f0ec2d`，共 17 个文件。

```text
scripts/discover-request-browser.test.mjs
scripts/lib/discover-browser.mjs
scripts/profile-voice-overlay-browser.test.mjs
scripts/settings-safety-browser.test.mjs
scripts/sync-recovery-browser.test.mjs
src/components/DiscoverGuide.vue
src/components/RequestAudioPlayer.vue
src/components/TodayOnCampus.vue
src/components/VoiceFeedCard.vue
src/i18n/fr-extra.js
src/i18n/fr-feedback.js
src/pages/discover/profile.vue
src/stores/localMatching.js
src/stores/store.js
src/stores/voiceFeed.js
src/utils/audioPlayback.js
src/utils/voiceListening.js
```

### 阶段 2　注册录音与个人发布入口

本地提交 `cd41ccd9`，共 13 个文件。

```text
scripts/registration.test.mjs
src/components/ProfileVoiceIntro.vue
src/components/VoiceIntroEditor.vue
src/composables/useEventMedia.js
src/pages.json
src/pages/discover/icebreaker/voice.vue
src/pages/discover/index.vue
src/pages/discover/profile.vue
src/pages/onboarding/complete.vue
src/pages/onboarding/ice.vue
src/pages/profile/index.vue
src/pages/profile/voice-intro.vue
src/stores/onboarding.js
```

### 阶段 3　Discover、Events 与 Home 导航

本地提交 `d3750d0e`，共 18 个文件。

```text
scripts/event-covers.test.mjs
scripts/event-data-browser.test.mjs
scripts/events.test.mjs
scripts/lib/event-data-regression.mjs
scripts/lib/event-filter-loading-regression.mjs
scripts/lib/events-browser.mjs
scripts/voice-feed-browser.test.mjs
src/components/RequestAudioPlayer.vue
src/components/TodayOnCampus.vue
src/components/VoiceFeedCard.vue
src/pages/discover/index.vue
src/pages/events/index.vue
src/pages/home/index.vue
src/stores/eventSelectors.js
src/stores/migration.js
src/stores/seed.js
src/stores/selectors.js
src/stores/store.js
```

### 阶段 4　筛选、偏好与测试语音

本地提交 `14698014`，共 19 个文件。

```text
scripts/data.test.mjs
scripts/discover-cursor.test.mjs
scripts/match-preferences-range.test.mjs
scripts/social-entities.test.mjs
scripts/voice-loop.test.mjs
src/composables/useAutoMatchPage.js
src/pages/auto-match/preferences.vue
src/pages/discover/index.vue
src/stores/accountDefaults.js
src/stores/autoMatching.js
src/stores/eventMessaging.js
src/stores/localMatching.js
src/stores/matchPresentation.js
src/stores/migration.js
src/stores/seed.js
src/stores/selectors.js
src/stores/store.js
src/stores/voiceFeed.js
static/assets/discover/ethan/voice-intro.mp3
```

### 阶段 5　Voice Match 与最终资源同步

共 65 个源码、测试、清单与 iOS 包文件，另有 436 个 H5 构建路径变化。

```text
Cimoa/CimomusicOrientationPathfinder/campusHeritagePathway.cimoa
CimomusicOrientationPathfinder/campusHeritagePathway.cimoa
docs/cimoa-page-inventory.json
docs/cimoa-voice-loop-acceptance.md
scripts/auto-match-browser.test.mjs
scripts/auto-match-flow-browser.test.mjs
scripts/auto-match-paused-exit-browser.test.mjs
scripts/auto-match-surface-wiring.test.mjs
scripts/auto-match-waiting-return-browser.test.mjs
scripts/lib/home-tail-match-regression.mjs
scripts/settings-safety-browser.test.mjs
scripts/spotlight-guide.test.mjs
scripts/voice-feed-browser.test.mjs
scripts/voice-loop.test.mjs
scripts/voice-profile-match-browser.test.mjs
src/components/AutoMatchAcceptingConfirmDialog.vue
src/components/AutoMatchBoostConfirmDialog.vue
src/components/AutoMatchFoundLeaveConfirmDialog.vue
src/components/AutoMatchGuide.vue
src/components/AutoMatchHelpConfirmDialog.vue
src/components/AutoMatchLeavingConfirmDialog.vue
src/components/AutoMatchResultPage.vue
src/components/RequestAudioPlayer.vue
src/components/TodayOnCampus.vue
src/components/VoiceFeedCard.vue
src/composables/useAutoMatchPage.js
src/i18n/fr-FR.js
src/i18n/fr-extra.js
src/i18n/fr-feedback.js
src/i18n/legal-fr.js
src/pages/auto-match/connected.vue
src/pages/auto-match/expired.vue
src/pages/auto-match/found.vue
src/pages/auto-match/history.vue
src/pages/auto-match/index.vue
src/pages/auto-match/no-match.vue
src/pages/auto-match/passed.vue
src/pages/auto-match/preferences.vue
src/pages/auto-match/searching.vue
src/pages/connections/received.vue
src/pages/discover/icebreaker/voice.vue
src/pages/discover/index.vue
src/pages/discover/profile.vue
src/pages/home/index.vue
src/pages/messages/index.vue
src/pages/onboarding/notif.vue
src/pages/permissions/notif.vue
src/pages/profile/edit.vue
src/pages/profile/reverify.vue
src/pages/settings/blocked.vue
src/pages/settings/delete/info.vue
src/pages/settings/notif.vue
src/pages/settings/privacy.vue
src/pages/settings/support.vue
src/stores/autoMatching.js
src/stores/coinSelectors.js
src/stores/homeFeed.js
src/stores/localMatching.js
src/stores/matchPresentation.js
src/stores/profilePreferences.js
src/stores/store.js
src/stores/transactions.js
src/stores/voiceFeed.js
src/utils/legalDocuments.js
src/utils/stackSurfaceRoutes.js
```

<details>
<summary>H5 构建改动逐文件清单</summary>

```text
dist/build/h5/assets/AgreementSheet.9Nhwe7Md.js
dist/build/h5/assets/AgreementSheet.CDCPaHGW.js
dist/build/h5/assets/AuthActionLoading.BZPR7-VR.js
dist/build/h5/assets/AuthActionLoading.BsWsdyul.js
dist/build/h5/assets/AuthPageFrame.C6sSfyqq.js
dist/build/h5/assets/AuthPageFrame.VlMGwJOo.js
dist/build/h5/assets/AutoMatchConfirmDialog.Bw4sIQEn.js
dist/build/h5/assets/AutoMatchConfirmDialog.CQSApNj3.js
dist/build/h5/assets/AutoMatchFoundLeaveConfirmDialog-Ct1JfV5Q.css
dist/build/h5/assets/AutoMatchFoundLeaveConfirmDialog-RH8DmPF5.css
dist/build/h5/assets/AutoMatchFoundLeaveConfirmDialog.Dra_lwlx.js
dist/build/h5/assets/AutoMatchFoundLeaveConfirmDialog.iQgF-mnv.js
dist/build/h5/assets/AutoMatchLeavingConfirmDialog-C_9iI0y1.css
dist/build/h5/assets/AutoMatchLeavingConfirmDialog-D9_q8DNO.css
dist/build/h5/assets/AutoMatchLeavingConfirmDialog.C6Shmta-.js
dist/build/h5/assets/AutoMatchLeavingConfirmDialog.DrABpeLd.js
dist/build/h5/assets/BottomSafeArea.BDi-L_Og.js
dist/build/h5/assets/BottomSafeArea.Bd2lot7f.js
dist/build/h5/assets/ChatVoiceConfirmDialog.BN0kcTPN.js
dist/build/h5/assets/ChatVoiceConfirmDialog.DIRySxJM.js
dist/build/h5/assets/CimoaBrand.Bx_ltv88.js
dist/build/h5/assets/CimoaBrand.DXtofUVD.js
dist/build/h5/assets/ConfirmDialog.BdluCOfq.js
dist/build/h5/assets/ConfirmDialog.BsK5-p5Y.js
dist/build/h5/assets/ConnectionIcon.F853JC_-.js
dist/build/h5/assets/ConnectionIcon.iHfElIXj.js
dist/build/h5/assets/ConnectionPageHeader.DU_b1Riy.js
dist/build/h5/assets/ConnectionPageHeader.DUpTxoHX.js
dist/build/h5/assets/ContentSkeleton.BgqokrdI.js
dist/build/h5/assets/ContentSkeleton.qv_0Rk2H.js
dist/build/h5/assets/DiscoverProfileCard-Ca5w07Om.css
dist/build/h5/assets/EvCancelConfirmDialog.DRRSceCY.js
dist/build/h5/assets/EvCancelConfirmDialog.DnmujO0g.js
dist/build/h5/assets/EvJoinConfirmDialog.Bs7w2MEg.js
dist/build/h5/assets/EvJoinConfirmDialog.DADCKsOG.js
dist/build/h5/assets/EventActionLoading.BPGku35o.js
dist/build/h5/assets/EventActionLoading.BpUDOysC.js
dist/build/h5/assets/EventAudio.Bv-UGwiM.js
dist/build/h5/assets/EventAudio.DiJZvcE0.js
dist/build/h5/assets/EventConfirmDialog.BByTfbgk.js
dist/build/h5/assets/EventConfirmDialog.BfhPsbCh.js
dist/build/h5/assets/EventPageHeader.Bcne9oHm.js
dist/build/h5/assets/EventPageHeader.CLNMhJCt.js
dist/build/h5/assets/IcebreakerAudio.B9-kqQtb.js
dist/build/h5/assets/IcebreakerAudio.BJix1S_1.js
dist/build/h5/assets/IcebreakerHeader.CDcZuFWc.js
dist/build/h5/assets/IcebreakerHeader.DHm70W36.js
dist/build/h5/assets/IcebreakerIcon.DblYPK-3.js
dist/build/h5/assets/IcebreakerIcon.FQiWRAX3.js
dist/build/h5/assets/IntroductionConfirmDialog.C5v0-u8s.js
dist/build/h5/assets/IntroductionConfirmDialog.DZ8mtt6Q.js
dist/build/h5/assets/LegalDocumentContent.BBj0kFHa.js
dist/build/h5/assets/LegalDocumentContent.BsGSd7vZ.js
dist/build/h5/assets/LogoutConfirmDialog.BVbB4kc3.js
dist/build/h5/assets/LogoutConfirmDialog.C4srAGH9.js
dist/build/h5/assets/MainTabFrame-DXeBNL2J.css
dist/build/h5/assets/MainTabFrame-DyaGRuEu.css
dist/build/h5/assets/MainTabFrame.C3VTv9WU.js
dist/build/h5/assets/MainTabFrame.DQrlCjU_.js
dist/build/h5/assets/OnboardingFrame.872X72oO.js
dist/build/h5/assets/OnboardingFrame.CSi2yQo4.js
dist/build/h5/assets/OnboardingSheet.70D7MXio.js
dist/build/h5/assets/OnboardingSheet.DkqDuHtm.js
dist/build/h5/assets/PageTransition.Bpnlvw6k.js
dist/build/h5/assets/PageTransition.CCgz-sJh.js
dist/build/h5/assets/PhotoActionsConfirmDialog.DEl8ftgK.js
dist/build/h5/assets/PhotoActionsConfirmDialog.Dc9hvH8g.js
dist/build/h5/assets/ProfileActionLoading.DzwsnZYT.js
dist/build/h5/assets/ProfileActionLoading.XTjHW7mG.js
dist/build/h5/assets/ProfileChoiceEditor.BIflpA6Y.js
dist/build/h5/assets/ProfileChoiceEditor.BSh9qIlH.js
dist/build/h5/assets/ProfileEditorFrame.C2ikrJgi.js
dist/build/h5/assets/ProfileEditorFrame.DMJUzDt4.js
dist/build/h5/assets/ProfilePhoto.BVCXmUXe.js
dist/build/h5/assets/ProfilePhoto.DAuOhD4A.js
dist/build/h5/assets/ProfileVoiceIntro-DFgoEwsa.css
dist/build/h5/assets/ProfileVoiceIntro.-pqvJKVb.js
dist/build/h5/assets/RequestAudioPlayer-C8fwNfAK.css
dist/build/h5/assets/RequestAudioPlayer.DMkQNlch.js
dist/build/h5/assets/SafetyActionsMiniSheet.BqiFSNM6.js
dist/build/h5/assets/SafetyActionsMiniSheet.IDxNszCt.js
dist/build/h5/assets/SecondaryPageFrame.Altc4Dst.js
dist/build/h5/assets/SecondaryPageFrame.tyEsCpzm.js
dist/build/h5/assets/SettingsSwitch.BfcQulFg.js
dist/build/h5/assets/SettingsSwitch.BrqnKoiP.js
dist/build/h5/assets/SpotlightGuide.CUXOHEWZ.js
dist/build/h5/assets/SpotlightGuide.DhzktVkj.js
dist/build/h5/assets/SystemStatePage.DPW-0Qkp.js
dist/build/h5/assets/SystemStatePage.DUdNZoSV.js
dist/build/h5/assets/TopSafeArea.3-JkBAmX.js
dist/build/h5/assets/TopSafeArea.uq8tj2mU.js
dist/build/h5/assets/UserAvatar.BT3gsqxu.js
dist/build/h5/assets/UserAvatar.DsLtHAZC.js
dist/build/h5/assets/VoiceFeedCard-BafpXrbE.css
dist/build/h5/assets/VoiceFeedCard.Coo_1jx7.js
dist/build/h5/assets/VoiceIntroEditor-BPyzyWKR.css
dist/build/h5/assets/VoiceIntroEditor.Dpy3f8ST.js
dist/build/h5/assets/audioPlayback.BwJTQeID.js
dist/build/h5/assets/audioPlayback.C2JIr8kc.js
dist/build/h5/assets/authNavigation.D07gNFby.js
dist/build/h5/assets/authNavigation.DNnuYC9k.js
dist/build/h5/assets/blocked-4_5LfeD1.css
dist/build/h5/assets/blocked-DeaZLvaQ.css
dist/build/h5/assets/coinHistory.CsSoXnQ7.js
dist/build/h5/assets/coinHistory.DL4ieFCn.js
dist/build/h5/assets/coinReturnContext.BuylSUtB.js
dist/build/h5/assets/coinReturnContext.DW47AJLY.js
dist/build/h5/assets/complete-Cbt64siS.css
dist/build/h5/assets/complete-DGMpfIi0.css
dist/build/h5/assets/components-DiscoverProfileCard.DyUpWQ4L.js
dist/build/h5/assets/connected-Cz63Eln-.css
dist/build/h5/assets/connected-hcWXwD_v.css
dist/build/h5/assets/detail-CTi4yAiD.css
dist/build/h5/assets/detail-reMwHAe2.css
dist/build/h5/assets/edit-DO7B4Ws3.css
dist/build/h5/assets/edit-DZD51wi6.css
dist/build/h5/assets/eventsNavigation.C7WNW5V4.js
dist/build/h5/assets/eventsNavigation.DT0Tn94i.js
dist/build/h5/assets/expired-Cv0rYxqA.css
dist/build/h5/assets/expired-KMABt-rs.css
dist/build/h5/assets/found-G3ZEzzFD.css
dist/build/h5/assets/found-wEus8Dot.css
dist/build/h5/assets/frameScope.CzJzpufU.js
dist/build/h5/assets/frameScope.DwAcC76Q.js
dist/build/h5/assets/history-Du1EnzPJ.css
dist/build/h5/assets/history-dN62J-lD.css
dist/build/h5/assets/ice-BQyZ4LD-.css
dist/build/h5/assets/ice-BmDWCjRE.css
dist/build/h5/assets/index-BHIoZkK7.css
dist/build/h5/assets/index-BJTslOJ8.js
dist/build/h5/assets/index-Bf0_Mob7.css
dist/build/h5/assets/index-BtHLKc3x.css
dist/build/h5/assets/index-Bx0lDWaR.css
dist/build/h5/assets/index-C2FoPXnn.css
dist/build/h5/assets/index-C8D4uwQI.css
dist/build/h5/assets/index-CGrwLgJl.css
dist/build/h5/assets/index-COj7cioj.css
dist/build/h5/assets/index-CrEfuD3A.css
dist/build/h5/assets/index-JJyv0oIi.js
dist/build/h5/assets/index-Q_OWAzzx.css
dist/build/h5/assets/index-lb-J1VnE.css
dist/build/h5/assets/index-oIG_mBuu.css
dist/build/h5/assets/info-umLz6UJk.css
dist/build/h5/assets/info-zAtAOV7f.css
dist/build/h5/assets/legalNavigation.CWsL1Yvu.js
dist/build/h5/assets/legalNavigation.DxUeIGD5.js
dist/build/h5/assets/nativePermissions.CuPM5YRj.js
dist/build/h5/assets/nativePermissions.DpSWAUKG.js
dist/build/h5/assets/no-match-CHWoxrac.css
dist/build/h5/assets/no-match-OXq_7QY-.css
dist/build/h5/assets/notif-2Co72_vk.css
dist/build/h5/assets/notif-CoTMmuRY.css
dist/build/h5/assets/notif-DcXfza2N.css
dist/build/h5/assets/notif-DqgmkBST.css
dist/build/h5/assets/notif-Dr7It8En.css
dist/build/h5/assets/notif-bitplyOT.css
dist/build/h5/assets/pages-auth-age.BPvJQ0CG.js
dist/build/h5/assets/pages-auth-age.Ccb1Ccmo.js
dist/build/h5/assets/pages-auth-community.B4xvpnjx.js
dist/build/h5/assets/pages-auth-community.W361h5UF.js
dist/build/h5/assets/pages-auth-index.DQHtMqXR.js
dist/build/h5/assets/pages-auth-index.OLhY0OzK.js
dist/build/h5/assets/pages-auth-login.BLS_7AV5.js
dist/build/h5/assets/pages-auth-login.CAzuagNA.js
dist/build/h5/assets/pages-auth-reset-code.6eQ4wptJ.js
dist/build/h5/assets/pages-auth-reset-code.zPtTFWoF.js
dist/build/h5/assets/pages-auth-reset-email.Baxb65aY.js
dist/build/h5/assets/pages-auth-reset-email.CsGqGZAF.js
dist/build/h5/assets/pages-auth-reset-new.CFdXMhCw.js
dist/build/h5/assets/pages-auth-reset-new.pPjrCUts.js
dist/build/h5/assets/pages-auth-signup.BIK3h105.js
dist/build/h5/assets/pages-auth-signup.Do0LNuwS.js
dist/build/h5/assets/pages-auth-splash.C2o7Jxbe.js
dist/build/h5/assets/pages-auth-splash.DfQL637v.js
dist/build/h5/assets/pages-auth-verification-code.BmYmRZF5.js
dist/build/h5/assets/pages-auth-verification-code.hr_r76g3.js
dist/build/h5/assets/pages-auth-verification-email.D7wGGLc1.js
dist/build/h5/assets/pages-auth-verification-email.DAAMeFuN.js
dist/build/h5/assets/pages-auth-verification-success.CjOspGJO.js
dist/build/h5/assets/pages-auth-verification-success.Doa2dSh0.js
dist/build/h5/assets/pages-auth-verification-unsupported.D0O3jefn.js
dist/build/h5/assets/pages-auth-verification-unsupported.D2zqG6Yo.js
dist/build/h5/assets/pages-auth-welcome.8hKFb2ch.js
dist/build/h5/assets/pages-auth-welcome.Bppu8gqo.js
dist/build/h5/assets/pages-auto-match-connected.DU8aO17b.js
dist/build/h5/assets/pages-auto-match-connected.qoGrQCAA.js
dist/build/h5/assets/pages-auto-match-expired.DBjV-lvU.js
dist/build/h5/assets/pages-auto-match-expired.QNPMEHql.js
dist/build/h5/assets/pages-auto-match-found.D-Qptv8X.js
dist/build/h5/assets/pages-auto-match-found.D9dcDpAg.js
dist/build/h5/assets/pages-auto-match-history.CyYFLkgU.js
dist/build/h5/assets/pages-auto-match-history.DBw0o30O.js
dist/build/h5/assets/pages-auto-match-index.DGBMg_ii.js
dist/build/h5/assets/pages-auto-match-index.o-_wCXv3.js
dist/build/h5/assets/pages-auto-match-no-match.CAjq3IHo.js
dist/build/h5/assets/pages-auto-match-no-match.CyoahGqk.js
dist/build/h5/assets/pages-auto-match-passed.BFJrDuEq.js
dist/build/h5/assets/pages-auto-match-passed.Chfn-YaT.js
dist/build/h5/assets/pages-auto-match-paused.BZ7Uk6sh.js
dist/build/h5/assets/pages-auto-match-paused.Dh15oyc5.js
dist/build/h5/assets/pages-auto-match-preferences.Bp7XUkio.js
dist/build/h5/assets/pages-auto-match-preferences.DXyO3YPQ.js
dist/build/h5/assets/pages-auto-match-searching.CM7sEfaY.js
dist/build/h5/assets/pages-auto-match-searching.DwDgVrdn.js
dist/build/h5/assets/pages-auto-match-waiting.BesHSpnL.js
dist/build/h5/assets/pages-auto-match-waiting.BjGIpMSN.js
dist/build/h5/assets/pages-coins-cancelled.Dto1zBri.js
dist/build/h5/assets/pages-coins-cancelled.vF7m4Sww.js
dist/build/h5/assets/pages-coins-failed.CpW-Gi15.js
dist/build/h5/assets/pages-coins-failed.JJh4I9_5.js
dist/build/h5/assets/pages-coins-help.DgI31G0u.js
dist/build/h5/assets/pages-coins-help._U4OmgIT.js
dist/build/h5/assets/pages-coins-history.BZ2dBBva.js
dist/build/h5/assets/pages-coins-history.e0PSMyDZ.js
dist/build/h5/assets/pages-coins-index.HPRx2WAM.js
dist/build/h5/assets/pages-coins-index.YPIhBRrc.js
dist/build/h5/assets/pages-coins-processing.CCeHxG4I.js
dist/build/h5/assets/pages-coins-processing.ukIFaMJe.js
dist/build/h5/assets/pages-coins-purchase-detail.DGT4-Hdk.js
dist/build/h5/assets/pages-coins-purchase-detail.Dn7rJ7yj.js
dist/build/h5/assets/pages-coins-purchasing.DOyD36op.js
dist/build/h5/assets/pages-coins-purchasing.DhEy_xqE.js
dist/build/h5/assets/pages-coins-spend-detail.B8owL0wQ.js
dist/build/h5/assets/pages-coins-spend-detail.DP3ECPDX.js
dist/build/h5/assets/pages-coins-spend-failed.CUC9zq_m.js
dist/build/h5/assets/pages-coins-spend-failed.Dh7ko1EO.js
dist/build/h5/assets/pages-coins-success.C26gvG3I.js
dist/build/h5/assets/pages-coins-success.DfqMhP7q.js
dist/build/h5/assets/pages-connections-accepted.B_BchN1r.js
dist/build/h5/assets/pages-connections-accepted.Bbr84kR1.js
dist/build/h5/assets/pages-connections-declined.BPlojnPE.js
dist/build/h5/assets/pages-connections-declined.CPtxKhsy.js
dist/build/h5/assets/pages-connections-received.D4ls2JsL.js
dist/build/h5/assets/pages-connections-received.fJrfkG1J.js
dist/build/h5/assets/pages-connections-sent.CF-E5Uqj.js
dist/build/h5/assets/pages-connections-sent.CL8KBsoh.js
dist/build/h5/assets/pages-discover-icebreaker-preview.DRCX7JmG.js
dist/build/h5/assets/pages-discover-icebreaker-preview.zkb0n7Cb.js
dist/build/h5/assets/pages-discover-icebreaker-select.B_lirB7r.js
dist/build/h5/assets/pages-discover-icebreaker-select.DRiXEkD6.js
dist/build/h5/assets/pages-discover-icebreaker-text.BioKLIiZ.js
dist/build/h5/assets/pages-discover-icebreaker-text.CTdzR9zs.js
dist/build/h5/assets/pages-discover-icebreaker-voice.CGSbMh8Z.js
dist/build/h5/assets/pages-discover-icebreaker-voice.DKP8xvgV.js
dist/build/h5/assets/pages-discover-index.BCCBLYDu.js
dist/build/h5/assets/pages-discover-index.CA8vxEgP.js
dist/build/h5/assets/pages-discover-profile.B-kqxVVk.js
dist/build/h5/assets/pages-discover-profile.BJRhv5t9.js
dist/build/h5/assets/pages-events-detail.CmWXirmO.js
dist/build/h5/assets/pages-events-detail.CycPK_lY.js
dist/build/h5/assets/pages-events-group.BEQZu6jy.js
dist/build/h5/assets/pages-events-group.D1fJchJf.js
dist/build/h5/assets/pages-events-index.BuZ_5ow4.js
dist/build/h5/assets/pages-events-index.CxaHVjtj.js
dist/build/h5/assets/pages-events-join-success.CaIzt3i1.js
dist/build/h5/assets/pages-events-join-success.DHJe7PTE.js
dist/build/h5/assets/pages-events-participants.CyzYeG-b.js
dist/build/h5/assets/pages-events-participants.Tk75IGaJ.js
dist/build/h5/assets/pages-events-report.BgIjSbmv.js
dist/build/h5/assets/pages-events-report.BhEsqjOr.js
dist/build/h5/assets/pages-events-upcoming.Ca1RJETa.js
dist/build/h5/assets/pages-events-upcoming.DkIah5Zs.js
dist/build/h5/assets/pages-home-index.D8TbtwKH.js
dist/build/h5/assets/pages-home-index.DXXFbvIh.js
dist/build/h5/assets/pages-legal-privacy.BbWAIq8A.js
dist/build/h5/assets/pages-legal-privacy.CwwB7NhU.js
dist/build/h5/assets/pages-legal-terms.C83wrvi9.js
dist/build/h5/assets/pages-legal-terms.CxbqDCk-.js
dist/build/h5/assets/pages-messages-call-waiting.CPUwMgOz.js
dist/build/h5/assets/pages-messages-call-waiting.Dkn58tPz.js
dist/build/h5/assets/pages-messages-chat.DGqly-iT.js
dist/build/h5/assets/pages-messages-chat.HJUjkzEX.js
dist/build/h5/assets/pages-messages-index.C843L2G7.js
dist/build/h5/assets/pages-messages-index.CJXLOFEB.js
dist/build/h5/assets/pages-onboarding-about.BfsbH0H6.js
dist/build/h5/assets/pages-onboarding-about.DFZpOy6q.js
dist/build/h5/assets/pages-onboarding-basic.BAUHP312.js
dist/build/h5/assets/pages-onboarding-basic.ChRsu6bf.js
dist/build/h5/assets/pages-onboarding-complete.BnwBj9tm.js
dist/build/h5/assets/pages-onboarding-complete.C-5APrXP.js
dist/build/h5/assets/pages-onboarding-goal.Bd05zGFv.js
dist/build/h5/assets/pages-onboarding-goal.DKELhcVU.js
dist/build/h5/assets/pages-onboarding-ice.BMk0Y5TG.js
dist/build/h5/assets/pages-onboarding-ice.X5KFX_uv.js
dist/build/h5/assets/pages-onboarding-interests.BbbZ4ioB.js
dist/build/h5/assets/pages-onboarding-interests.ZuvkpK70.js
dist/build/h5/assets/pages-onboarding-major.BWPRNM-o.js
dist/build/h5/assets/pages-onboarding-major.QQct1aAb.js
dist/build/h5/assets/pages-onboarding-notif.LBoRk3bt.js
dist/build/h5/assets/pages-onboarding-notif.yPU0hlaC.js
dist/build/h5/assets/pages-onboarding-photos.Dj6mXIJp.js
dist/build/h5/assets/pages-onboarding-photos.nfRhw03h.js
dist/build/h5/assets/pages-onboarding-uni.BSxa2rMC.js
dist/build/h5/assets/pages-onboarding-uni.DKhE7_Ul.js
dist/build/h5/assets/pages-permissions-camera.C2QrgKQS.js
dist/build/h5/assets/pages-permissions-camera.D9pZ6j4q.js
dist/build/h5/assets/pages-permissions-mic.CORvZGKB.js
dist/build/h5/assets/pages-permissions-mic.D_MgzvS5.js
dist/build/h5/assets/pages-permissions-notif.CtsMvQ0p.js
dist/build/h5/assets/pages-permissions-notif.gXD9Gs6s.js
dist/build/h5/assets/pages-permissions-photos.DQULH8Bz.js
dist/build/h5/assets/pages-permissions-photos.DcNGaxVa.js
dist/build/h5/assets/pages-profile-basic.C-y0w0xD.js
dist/build/h5/assets/pages-profile-basic.CsPhaSwD.js
dist/build/h5/assets/pages-profile-edit.C-oxJxGY.js
dist/build/h5/assets/pages-profile-edit.O2mi_WqV.js
dist/build/h5/assets/pages-profile-goals.DbJYwIdF.js
dist/build/h5/assets/pages-profile-goals.DxVzDj32.js
dist/build/h5/assets/pages-profile-ice.13sMEXEr.js
dist/build/h5/assets/pages-profile-ice.B_bady9L.js
dist/build/h5/assets/pages-profile-index.CiKO9eDd.js
dist/build/h5/assets/pages-profile-index.D1LxR895.js
dist/build/h5/assets/pages-profile-interests.78rzjFr6.js
dist/build/h5/assets/pages-profile-interests.DCoKDehX.js
dist/build/h5/assets/pages-profile-prefs.Cvp9YTUG.js
dist/build/h5/assets/pages-profile-prefs.Cw5xIdSz.js
dist/build/h5/assets/pages-profile-preview.BhrAsfZl.js
dist/build/h5/assets/pages-profile-preview.DB8hSpNx.js
dist/build/h5/assets/pages-profile-reverify.B_zLJUra.js
dist/build/h5/assets/pages-profile-reverify.Szb-dPME.js
dist/build/h5/assets/pages-profile-verification.B45zOg6r.js
dist/build/h5/assets/pages-profile-verification.COElFsUG.js
dist/build/h5/assets/pages-profile-voice-intro.Ded5AAE0.js
dist/build/h5/assets/pages-safety-report-detail.CbkKnuqE.js
dist/build/h5/assets/pages-safety-report-detail.Cvrre4fo.js
dist/build/h5/assets/pages-safety-report-user.CXqCXhfD.js
dist/build/h5/assets/pages-safety-report-user.DyiZa2WM.js
dist/build/h5/assets/pages-safety-reports.b8BPu51q.js
dist/build/h5/assets/pages-safety-reports.r6ziFjdg.js
dist/build/h5/assets/pages-settings-blocked.Bdsd_lVY.js
dist/build/h5/assets/pages-settings-blocked.Ce9zL-zP.js
dist/build/h5/assets/pages-settings-delete-final.BxP33ozU.js
dist/build/h5/assets/pages-settings-delete-final.DAlrpVnb.js
dist/build/h5/assets/pages-settings-delete-info.Csb6RYn7.js
dist/build/h5/assets/pages-settings-delete-info.oqpO4jBt.js
dist/build/h5/assets/pages-settings-delete-reason.CBJkQVw3.js
dist/build/h5/assets/pages-settings-delete-reason.o-0H1wUD.js
dist/build/h5/assets/pages-settings-delete-success.C0hAoQN6.js
dist/build/h5/assets/pages-settings-delete-success.D2PU6Tqo.js
dist/build/h5/assets/pages-settings-index.BJALMwfZ.js
dist/build/h5/assets/pages-settings-index.DWSevZXD.js
dist/build/h5/assets/pages-settings-lang.BMKK4Fwk.js
dist/build/h5/assets/pages-settings-lang.DqG7jFJJ.js
dist/build/h5/assets/pages-settings-legal.52FrUODk.js
dist/build/h5/assets/pages-settings-legal.Bhwiufx4.js
dist/build/h5/assets/pages-settings-notif.B6Nknbxv.js
dist/build/h5/assets/pages-settings-notif.D06n4LTG.js
dist/build/h5/assets/pages-settings-perm.BLw4QnjI.js
dist/build/h5/assets/pages-settings-perm.CRWFCJwA.js
dist/build/h5/assets/pages-settings-privacy.DMvXNoua.js
dist/build/h5/assets/pages-settings-privacy.noO2VQTQ.js
dist/build/h5/assets/pages-settings-support.BfWtdTS_.js
dist/build/h5/assets/pages-settings-support.CLUJEb5t.js
dist/build/h5/assets/pages-system-empty.DRr42BdK.js
dist/build/h5/assets/pages-system-empty.Dkg_jk0r.js
dist/build/h5/assets/pages-system-error.DMCZcLvL.js
dist/build/h5/assets/pages-system-error.aB6_vqRv.js
dist/build/h5/assets/pages-system-index.BeUj0kpn.js
dist/build/h5/assets/pages-system-index.CTZnXYDM.js
dist/build/h5/assets/pages-system-loading.CF2J7PN4.js
dist/build/h5/assets/pages-system-loading.DjIz3_QL.js
dist/build/h5/assets/pages-system-maintenance.CLXmlUV0.js
dist/build/h5/assets/pages-system-maintenance.CqQ1nRG3.js
dist/build/h5/assets/pages-system-offline.BJb-VVeI.js
dist/build/h5/assets/pages-system-offline.CXryp03V.js
dist/build/h5/assets/pages-system-perm-denied.BNARiRyI.js
dist/build/h5/assets/pages-system-perm-denied.GmvYpuNx.js
dist/build/h5/assets/pages-system-session-expired.C1MivnL7.js
dist/build/h5/assets/pages-system-session-expired.YzRWS2Pt.js
dist/build/h5/assets/passed-BClIS0AX.css
dist/build/h5/assets/passed-D7zQqNyn.css
dist/build/h5/assets/preferences-B_ltIt5J.css
dist/build/h5/assets/preferences-CoQaVSba.css
dist/build/h5/assets/preview-B-gVDczn.css
dist/build/h5/assets/preview-DAe6clrE.css
dist/build/h5/assets/privacy-9vQ7mU8A.css
dist/build/h5/assets/privacy-Bxe84xfH.css
dist/build/h5/assets/processing-B2l8NWkZ.css
dist/build/h5/assets/processing-BpcAEfU1.css
dist/build/h5/assets/profile-BbJXAeSz.css
dist/build/h5/assets/profile-CvZCyLcL.css
dist/build/h5/assets/received-BdQLhWYd.css
dist/build/h5/assets/received-DZiRJCTu.css
dist/build/h5/assets/reportPresentation.BX5MfOv2.js
dist/build/h5/assets/reportPresentation.DRrdrAjG.js
dist/build/h5/assets/reverify-D2Eu6efE.css
dist/build/h5/assets/reverify-DC9YOY7e.css
dist/build/h5/assets/searching-Bq1Jdgqa.css
dist/build/h5/assets/searching-J-nI5v8c.css
dist/build/h5/assets/sent-19RZkBfH.css
dist/build/h5/assets/sent-DvMm5WiB.css
dist/build/h5/assets/support-BTHgxH8O.css
dist/build/h5/assets/support-CEpM7heE.css
dist/build/h5/assets/text-BTOlTee2.css
dist/build/h5/assets/text-DaDXUuJE.css
dist/build/h5/assets/uni.2b832c5e.css
dist/build/h5/assets/uni.e472e6f7.css
dist/build/h5/assets/useAccountScope.BocusimE.js
dist/build/h5/assets/useAccountScope.b-D-4vgK.js
dist/build/h5/assets/useAutoMatchGuide.0zDpBmlj.js
dist/build/h5/assets/useAutoMatchGuide.CgtueYlv.js
dist/build/h5/assets/useDiscoverGuide.CHwofH1b.js
dist/build/h5/assets/useDiscoverGuide.CcDWYLA_.js
dist/build/h5/assets/useEntitySkeleton.CkCacl-i.js
dist/build/h5/assets/useEntitySkeleton.MiUVI-KF.js
dist/build/h5/assets/useEventMedia.CjbTha4q.js
dist/build/h5/assets/useEventMedia.DdKM_PdB.js
dist/build/h5/assets/useEventPage.9xsR-a0c.js
dist/build/h5/assets/useEventPage.CrXY60u3.js
dist/build/h5/assets/useEventViewport.DodqJUPH.js
dist/build/h5/assets/useEventViewport.DpXAkLA7.js
dist/build/h5/assets/useIcebreakerMotion.D9HDP_4V.js
dist/build/h5/assets/useIcebreakerMotion.zubCC6eO.js
dist/build/h5/assets/useNotificationPermission.3lOia8Vt.js
dist/build/h5/assets/useNotificationPermission.BJ17owpH.js
dist/build/h5/assets/useOnboarding.CDxwvoMg.js
dist/build/h5/assets/useOnboarding.D7kp0mFY.js
dist/build/h5/assets/useProfileEditor.7CpmP-5r.js
dist/build/h5/assets/useProfileEditor.C9km-MzI.js
dist/build/h5/assets/useSendSurface.BOr4PRQS.js
dist/build/h5/assets/useSendSurface.DUQXb1sJ.js
dist/build/h5/assets/voice-BfbgLpFb.css
dist/build/h5/assets/voice-DwOwbHrV.css
dist/build/h5/assets/voice-intro-BEINFis9.css
dist/build/h5/assets/voiceListening.CFbDOD93.js
dist/build/h5/index.html
dist/build/h5/static/assets/discover/anna/voice-intro.mp3
dist/build/h5/static/assets/discover/bella/voice-intro.mp3
dist/build/h5/static/assets/discover/chloe/voice-intro.mp3
dist/build/h5/static/assets/discover/coco/voice-intro.mp3
dist/build/h5/static/assets/discover/ethan/voice-intro.mp3
dist/build/h5/static/assets/discover/evan/voice-intro.mp3
dist/build/h5/static/assets/discover/liam/voice-intro.mp3
dist/build/h5/static/assets/discover/lina/voice-intro.mp3
dist/build/h5/static/assets/discover/linden/voice-intro.mp3
dist/build/h5/static/assets/discover/zane/voice-intro.mp3
```

</details>
