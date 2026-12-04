# Cimoa 收尾三项实施回执

2026-12-04。三个种子人物现在各有三张独立相册照片。六条目标语音已在先前的重录提交中交付，本次校正字节数并逐条播放核验。全模块 verified 数仍为 0；新增 verified 的独立子页为举报历史、举报详情。

## 本地提交

| 阶段 | 本地 SHA | 内容 |
|---|---|---|
| A | `a28def8473da82450be784cb1d45db70317be224` | 九张相册、三处引用、来源与两种页面的截图 |
| B | `e49e5816f4722ae3633d2aa1f13da79c3b213911` | 核验六条已重录的 MP3，补齐六条 byte_size 及录音包 |
| C · 独立页面验收 | `67c0c5878f2946877018efff72cb31542362b433` | 举报历史与详情的完整验收、原生及浏览器证据 |

C 按页面分两批提交。其余十个模块、Safety 与 System 总表、历史文档修正及本回执随同最后一批归档。最后一批可用 `git log -1 --diff-filter=A --format=%H -- docs/Cimoa-收尾三项-实施回执.md` 精确定位。所有提交仅在本地。

## 阶段 A · 独立相册

三组依次为校园景色、饮食或活动、学习或日常。均为 Pexels 真实照片、本地 JPEG，采用 [Pexels License](https://www.pexels.com/license/)。素材不表示人物真实就读所列学校。

| 相册文件（static/assets/discover/ 下） | 内容与作品页 | 宽 × 高 | 字节 | SHA-256 |
|---|---|---:|---:|---|
| `jordan/photo-1.jpg` | [校园拱廊](https://www.pexels.com/photo/arched-courtyard-at-the-university-of-southern-california-campus-11914681/) | 800 × 1200 | 181738 | `9fba8b6b5d1ef54db0f52cc5eaca489ec1b6b55da3918a4f41b2e0bc4773fec0` |
| `jordan/photo-2.jpg` | [咖啡与可颂](https://www.pexels.com/photo/a-croissant-and-an-iced-coffee-served-in-a-cafe-16550821/) | 1000 × 667 | 96190 | `77f7c90fd29d890dc296dfce34fe833946a5ae7fb311e584c33141ce35468d0b` |
| `jordan/photo-3.jpg` | [书本与书桌](https://www.pexels.com/photo/work-desk-with-laptop-and-book-in-light-room-7147666/) | 769 × 1200 | 128707 | `131ce3641773dac9f54c4619f44fb3d9a1dc9e6a051437fe6062371059c388dc` |
| `alex/photo-1.jpg` | [现代校园庭院](https://www.pexels.com/photo/modern-campus-building-with-green-courtyard-32140177/) | 900 × 1200 | 278498 | `f6424071b1eec660742acb63336a184ac2043199a839489bfcd76ef9cd768e90` |
| `alex/photo-2.jpg` | [午餐拉面](https://www.pexels.com/photo/top-view-of-ramen-in-bowl-4224211/) | 1000 × 667 | 165033 | `b80c1b8d9e614c1658f129fbe02fbc7fd87226d59113e7825f62234066b4aaf4` |
| `alex/photo-3.jpg` | [笔记本电脑与书](https://www.pexels.com/photo/laptop-and-book-on-table-3782130/) | 800 × 1200 | 191707 | `25b8621cfa76c900dd8be265e32ab01cb110adbf20f9b8fbdc7afc2fed023c4e` |
| `zoe/photo-1.jpg` | [校园公共雕塑](https://www.pexels.com/photo/modern-sculpture-at-university-campus-courtyard-31389994/) | 900 × 1200 | 249844 | `52ea3586e40aa30a3818c14ea495032ebb237720b7bfaa63e66671cb7a00e439` |
| `zoe/photo-2.jpg` | [咖啡馆点心](https://www.pexels.com/photo/delicious-iced-coffee-with-pastries-at-cafe-29353008/) | 676 × 1200 | 143281 | `8db24d6af79c895060d3dedbd6a4ea322663442c93edf8d4831f13f771ad7ec7` |
| `zoe/photo-3.jpg` | [速写本与设计桌](https://www.pexels.com/photo/artistic-workspace-with-sketchbook-and-laptop-30812808/) | 800 × 1200 | 82596 | `e67fec13f5da93b6b9ed426b587b1e6d661e957e0863e554020e30d88af3d7c6` |

[来源清单与每张下载地址](seed-image-sources.md)。从 static/assets/discover 递归核对全部 45 个图片文件，有 45 个不同的 SHA-256。三组在 Discover 卡片与通过 View Profile 打开的主页各解码三图，主页可切换到各自的第二、第三张。截图使用隔离测试账号的已听回执；Jordan 仅在测试夹具中解除屏蔽。

- `src/stores/seed.js` 的 A 提交只改三行 album；原头像、学校、语言和语音资料均保留。
- `static/assets/discover/{jordan,alex,zoe}/photo-{1,2,3}.jpg` 是本地照片；`docs/seed-image-sources.md` 记录来源；`docs/final-checks/album-{jordan,alex,zoe}-{discover,profile}.png` 为六张浏览器证据。
- 旧安装边界：已持久化三张旧图、已有介绍的参与者不会被现有占位迁移覆盖。用旧 Jordan 数据实测仍读出 Linden、Chloe、Evan 的旧地址。当前种子与新会话已通过；覆盖旧缓存需要后续授权修改数据迁移。

## 阶段 B · 六条语音

`179046f9661c22cbc0983e63e3ccc2872009a684` 已按指定脚本重录。再次比对六个合成输出与仓库 MP3，指纹逐人相同。对应生成脚本使用六种不同音色。此次只补 `src/stores/seed.js` 六条介绍的字节数；题目、音频 ID、台词、时长与 synthetic: true 均已符合。六条以外的录音也没有本轮改动。

| 人物 | MP3 实测 ms | 种子 ms | Chrome ended 秒 | 实测 / 种子字节 |
|---|---:|---:|---:|---:|
| Zane | 14328 | 14328 | 14.328 | 229248 / 229248 |
| Linden | 15600 | 15600 | 15.600 | 249600 / 249600 |
| Evan | 13560 | 13560 | 13.560 | 216960 / 216960 |
| Coco | 13944 | 13944 | 13.944 | 223104 / 223104 |
| Anna | 15480 | 15480 | 15.480 | 247680 / 247680 |
| Bella | 15312 | 15312 | 15.312 | 244992 / 244992 |

六条的 transcript 与指定脚本文字一致。无提示识别将 Zane 台词中的 dai pai 拼成同音词；带词汇提示的既有复核与原文一致。语音质量沿用已有重录，没有新增真人试听评分。实听阈值逐条验证为时长 × 0.8。本次 Chrome 在 Discover 完播六条。Home Today 本次测到 1 条活动、0 个播放器，活动详情也没有介绍播放器。完整哈希、识别说明和按人分好的真人录音包见[语音验收](final-checks/seed-voice-audit.md)。

## 阶段 C · 内部验收

| 范围 | 验收前 | 验收后 |
|---|---|---|
| 12 个整模块 | verified 0 | verified 0，12 个分别有待补条件 |
| 举报历史、举报详情两个独立路由 | pending 2 | verified 2 |
| in_progress | 0 | 0 |

[状态总表、已通过页与 SHA](cimoa-stage5-page-status.md) · [12 个模块的逐页十字段、截图与下一门槛](final-checks/close-page-acceptance.md) · [两个独立路由的全量交互验收](final-checks/close-safety-acceptance.md)。

- 新注册账号从首次 EULA 到 Home，录制的介绍经过 Profile 刷新仍可见。浏览器使用模拟麦克风，实测本次样本约 2.69 秒。
- 测试发送账号实听 Zane 的介绍，Say hi 进入选题、写介绍并发送；测试收件账号明确接受同一个 request_id，刷新后两人仍只有一条私聊。这是本地两账号测试。
- 已从活动详情报名进入同一活动的群聊并刷新；参加者名单、主办方屏蔽、举报原因校验和返回来源分别实测。
- 匹配偏好保存后刷新仍在。实际候选选择从默认 5 人，到 CityU 只剩 Alex，再加身高下限 190 cm 后为 0。Find 卡片中的相册可切图，也可进入同人主页；独立 Photos/People 入口已按此前产品决定移除。
- 修正 `docs/Cimoa-最终版-Codex提示词.md` 的 U11 引用，改为 U0–U10 和指定的 §12 头像与相册分离口径。仓库内设计文件只有 §11 补丁和附录，缺 §12 正文；提示词阶段 2 提供可核对的现行规则。
- `docs/Cimoa-最终版-实施回执.md` 已补阶段 7 的完整提交 `5fae4e13b24b4a3b532c3fc461ff42fd93e7e0d9`。

### 验收文档与产物

- `docs/cimoa-stage5-page-status.md` 为当前总表，历史快照仍保留。
- `docs/final-checks/close-page-acceptance.md`、`close-browser-wk.json` 记录模块级范围、运行结果和旧脚本差异。
- `docs/final-checks/close-safety-acceptance.md`、`close-safety-evidence.json` 与 `close-safety-*-{browser,wk}.png` 为完成验收的两页取证。
- `docs/final-checks/close-*.png` 含十二模块、注册后 Home / Profile、同一介绍转私聊及安全页双端截图。
- [更新本页复测记录](cimoa-stage5-home-acceptance.md) · `docs/cimoa-stage5-home-acceptance.md`。
- [更新本页复测记录](cimoa-stage5-discover-acceptance.md) · `docs/cimoa-stage5-discover-acceptance.md`。
- [更新本页复测记录](cimoa-stage5-events-acceptance.md) · `docs/cimoa-stage5-events-acceptance.md`。
- [更新本页复测记录](cimoa-stage5-profile-acceptance.md) · `docs/cimoa-stage5-profile-acceptance.md`。
- [更新本页复测记录](cimoa-messaging-acceptance.md) · `docs/cimoa-messaging-acceptance.md`。
- [更新本页复测记录](cimoa-auto-match-acceptance.md) · `docs/cimoa-auto-match-acceptance.md`。
- [更新本页复测记录](cimoa-connection-core-acceptance.md) · `docs/cimoa-connection-core-acceptance.md`。
- [更新本页复测记录](cimoa-registration-onboarding.md) · `docs/cimoa-registration-onboarding.md`。
- [更新本页复测记录](cimoa-profile-settings-coins-acceptance.md) · `docs/cimoa-profile-settings-coins-acceptance.md`。
- [更新本页复测记录](cimoa-stage5-dependency-flows.md) · `docs/cimoa-stage5-dependency-flows.md`。

## 未完成与阻塞

| 依赖 / 项目 | 本轮结论 | 后续门槛 |
|---|---|---|
| 真实匹配与双端投递 | 缺。已有本地候选选择、状态机、两账号请求闭环 | 接入真实服务后验证可信匹配事件和跨设备投递 |
| 大学认证 | 缺。固定验证码可走通本地注册，重新认证接口返回服务不可用 | 提供大学认证服务的成功及失败环境 |
| 实体麦克风与相机 | 缺。浏览器模拟输入已覆盖录制、保存、发布；测试照片来自本地文件选择 | 真机 T1/T2 另行安排 |
| StoreKit | 缺真实商品与交易成功证据。此次浏览器无可售商品 | 在沙盒核对购买、恢复、账本与回调 |
| Events 举报、屏蔽主办方、参加者主页 | 当前本地入口及指定交互已补齐 | 模块完整验收仍有取消报名、群权限与宿主边界 |
| Login 的 TEST STATES | 源码仅在 DEV 构建启用；本轮生产 H5 不展示 | 若要求按旧原型验收登录视觉，需明确最终取舍 |
| 旧相册、三处同播与 §12 正文 | 旧安装可能保留旧图；Home/Events 无所述播放器；设计原件缺 §12 | 数据迁移需另行授权；要逐字核对原设计需提供含该节的版本 |

## 强制检查

A、B 及 C 均按顺序运行 `corepack pnpm check:conventions`、`git diff --check`、`corepack pnpm build:h5`，全部通过。约定检查无警告。另有 61 项专项测试通过。模拟器所测资源包与最终 dist/build/h5 的 490 个 H5 文件逐文件相同，按文件路径与内容哈希排序所得摘要为 `2f27ce53875c1170c80c2181954806dcde3cab4e3e98f5d24cdd2f18dc708431`。

本次手工改动集中在种子资料、照片和验收文档。业务交互仍经既有 Store 和组件；原型来源、十字段、普通浏览器与 WKWebView 证据分别登记。构建自动产生的打包件及工作区原有改动未纳入本轮提交。
