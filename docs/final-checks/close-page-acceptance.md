# 2026-12-04 内部逐页验收

按 Home → Discover → Events → Profile → Messages → 认识新朋友 → Connection → Auth → Settings → Coins → Safety → System 串行执行。首轮结束后按失败原因复测，没有并行登记 in_progress。截图来自当前 dist/build/h5；模拟器使用同一份打包资源。首次宿主安全回归的返回检查赶在路由完成前触发，以下结论使用等待地址稳定后的复测。

十二个模块均保留完整验收门槛。两张有独立路由、来源和完整交互契约的子页达成 verified。浏览器 Chromium / Chrome，普通视口 393 × 852，安全页另测 320 × 568。iPhone 17 Pro 模拟器使用独立验收标识，临时宿主副本加入测试夹具和截图探针，并改用空闲回环端口以避开其他 App。仓库宿主代码未改。

[逐项浏览器与 WK 结果、H5 指纹](close-browser-wk.json) · [状态总表](../cimoa-stage5-page-status.md)

## Home

Home Today → 当日活动 → 返回；EN/FR、空态。Invite → 确认 → 聊天 → Home 已连接。 下一门槛为缺当前宿主对 Home 的各类卡片、请求和匹配返回的完整回归。

| 契约字段 | 本次复核 |
|---|---|
| interaction_id | `home.today.event` |
| source_screen | Home 当日活动 |
| trigger | 点击唯一活动 |
| preconditions | 学生会话，当天有可见活动 |
| visible_feedback | 打开该活动详情 |
| success_result | 详情与卡片 event_id 相同 |
| failure_result | 没有活动时显示空态 |
| persistence | 活动与报名数据由 Store 派生 |
| sync_scope | 活动详情、Home |
| acceptance | Home Today → 当日活动 → 返回；EN/FR、空态。Invite → 确认 → 聊天 → Home 已连接。 |

[本页截图](close-home.png) · [原验收与其余入口契约](../cimoa-stage5-home-acceptance.md)

## Discover

Meet Next 与有效下拉按同一顺序推进；无效下拉不切卡。首次实际听到阈值后 Say hi 可发送介绍。 下一门槛为需完整回归宿主的手势、播放中断、账号切换和所有空态。

| 契约字段 | 本次复核 |
|---|---|
| interaction_id | `voice.card.primary` |
| source_screen | 单人卡右上角 |
| trigger | 先播放再点 Say hi |
| preconditions | 双方可见，实听达到 80%，发送者已有介绍 |
| visible_feedback | 进入选题及发送确认 |
| success_result | 同一收件人收到新请求 |
| failure_result | 尚未听到门槛会提示 |
| persistence | 听取回执与请求按账号保存 |
| sync_scope | 他人主页、请求及聊天 |
| acceptance | Meet Next 与有效下拉按同一顺序推进；无效下拉不切卡。首次实际听到阈值后 Say hi 可发送介绍。 |

[本页截图](close-discover.png) · [原验收与其余入口契约](../cimoa-stage5-discover-acceptance.md)

## Events

确认报名 → 已报名详情 → 活动群聊 → 刷新。名单 → Chloe 主页 → 原名单；举报与主办方屏蔽回归通过。 下一门槛为旧详情用例在返回与刷新交叠时停在报名成功页；需对当前宿主补测取消报名、容量变化及丢失群权限。

| 契约字段 | 本次复核 |
|---|---|
| interaction_id | `evDetail.askJoin.click.1` |
| source_screen | 活动详情 |
| trigger | 确认报名后打开群聊 |
| preconditions | 用户可报名、有名额 |
| visible_feedback | 确认框、报名成功页 |
| success_result | 打开同一 event_id 的群聊并刷新 |
| failure_result | 取消、写失败与容量边界由活动契约规定 |
| persistence | 成员记录、群权限 |
| sync_scope | Home、活动详情、群聊 |
| acceptance | 确认报名 → 已报名详情 → 活动群聊 → 刷新。名单 → Chloe 主页 → 原名单；举报与主办方屏蔽回归通过。 |

[本页截图](close-events.png) · [原验收与其余入口契约](../cimoa-stage5-events-acceptance.md)

## Profile

浏览器模拟麦克风实际生成媒体，发布、重录、删除通过。新注册账号的介绍在 Profile 刷新后仍可见。 下一门槛为实体麦克风、相机成功路径及大学重新认证仍缺。

| 契约字段 | 本次复核 |
|---|---|
| interaction_id | `profile.introduction.save` |
| source_screen | 注册选题 / 我的语音介绍 |
| trigger | 录音后保存 |
| preconditions | 已选本人的问题且存在录音 |
| visible_feedback | 播放器取代编辑态 |
| success_result | 本人 Profile 显示可用介绍 |
| failure_result | 确认删除后旧媒体失效 |
| persistence | IndexedDB 媒体与本人资料 |
| sync_scope | 注册、编辑、Profile |
| acceptance | 浏览器模拟麦克风实际生成媒体，发布、重录、删除通过。新注册账号的介绍在 Profile 刷新后仍可见。 |

[本页截图](close-profile.png) · [原验收与其余入口契约](../cimoa-stage5-profile-acceptance.md)

## Messages

私聊和群聊分别验证长列表、首次到底、延迟安全区及新消息滚动；接受请求后刷新仍为同一私聊。 下一门槛为通话及语音权限的真实成功与中断尚待验收。

| 契约字段 | 本次复核 |
|---|---|
| interaction_id | `chat.openSafety.click.1` |
| source_screen | 私聊详情 |
| trigger | 点击更多并举报 |
| preconditions | 当前会话属于本人 |
| visible_feedback | 弹出安全菜单与举报表单 |
| success_result | 返回原 conversation_id |
| failure_result | 不选原因时提交禁用 |
| persistence | 举报不新增本地历史；会话已读有独立写入 |
| sync_scope | Messages、安全页 |
| acceptance | 私聊和群聊分别验证长列表、首次到底、延迟安全区及新消息滚动；接受请求后刷新仍为同一私聊。 |

[本页截图](close-messages.png) · [原验收与其余入口契约](../cimoa-messaging-acceptance.md)

## 认识新朋友

保存并刷新七组偏好；默认候选 5 人，CityU 只余 Alex，再设最低 190 cm 后为 0。状态机 13 项通过。 下一门槛为生产匹配服务及可信对端事件未验证；需真实双端入池、等待和接受。

| 契约字段 | 本次复核 |
|---|---|
| interaction_id | `amPrefs.savePrefs.click.1` |
| source_screen | 匹配偏好 |
| trigger | 设置条件并保存 |
| preconditions | 本人会话 |
| visible_feedback | 返回匹配入口 |
| success_result | 偏好持久化；候选选择按条件执行 |
| failure_result | 取消编辑保留上次保存值 |
| persistence | match_preferences |
| sync_scope | 候选选择、匹配入口 |
| acceptance | 保存并刷新七组偏好；默认候选 5 人，CityU 只余 Alex，再设最低 190 cm 后为 0。状态机 13 项通过。 |

[本页截图](close-matching.png) · [原验收与其余入口契约](../cimoa-auto-match-acceptance.md)

## Connection

同一新请求从 Zane 卡实听、打招呼、发送，到测试收件账号明确接受；只生成一条双方私聊，刷新仍可进入。 下一门槛为两账号使用同一本地 Store 快照；跨设备投递、并发撤销与接受尚待验证。

| 契约字段 | 本次复核 |
|---|---|
| interaction_id | `reqReceived.accept.click.1` |
| source_screen | 收到的请求 |
| trigger | 点击接受并确认 |
| preconditions | 登录收件人，待处理请求 |
| visible_feedback | 确认框、已连接和聊天入口 |
| success_result | 同一 request_id 为 accepted；唯一私聊 |
| failure_result | 取消不建立关系 |
| persistence | 请求、关系、会话 |
| sync_scope | 双方 Home、Messages |
| acceptance | 同一新请求从 Zane 卡实听、打招呼、发送，到测试收件账号明确接受；只生成一条双方私聊，刷新仍可进入。 |

[本页截图](close-connection.png) · [原验收与其余入口契约](../cimoa-connection-core-acceptance.md)

## Auth

从空存储开始接受 EULA、创建账号、填验证码，上传头像和三张相册，选三题并录音后进入 Home。生产 H5 登录页无 TEST STATES。 下一门槛为大学认证无服务；旧 Login 视觉决定尚无用户确认。固定验证码只证明本地流程。

| 契约字段 | 本次复核 |
|---|---|
| interaction_id | `obComplete.enterApp.click.1` |
| source_screen | 新用户资料完成页 |
| trigger | 完成资料后进入 |
| preconditions | 有效本地验证码、完整资料与已发布录音 |
| visible_feedback | Home 当日活动可见 |
| success_result | 新建账号进入 Home，Profile 刷新仍有同一录音 |
| failure_result | 缺少必要资料按注册契约拦截 |
| persistence | 账号、资料和本人媒体 |
| sync_scope | Home、Profile |
| acceptance | 从空存储开始接受 EULA、创建账号、填验证码，上传头像和三张相册，选三题并录音后进入 Home。生产 H5 登录页无 TEST STATES。 |

[本页截图](close-auth.png) · [原验收与其余入口契约](../cimoa-registration-onboarding.md)

## Settings

切到法语后当页即更新；刷新、返回设置均保留。隐私设置可打开，旧用例仍按 Voice Match only 文案找入口。 下一门槛为隐私页实际文案为 Meet someone new only；仍需逐项验真网络、系统权限及宿主返回。

| 契约字段 | 本次复核 |
|---|---|
| interaction_id | `settings.openReportsSubmitted.click.1` |
| source_screen | 设置的安全分组 |
| trigger | 打开举报历史并返回 |
| preconditions | 已登录 |
| visible_feedback | 显示本人历史或空态 |
| success_result | 返回同一设置页 |
| failure_result | 失效会话转账号恢复 |
| persistence | 读取历史无业务写入 |
| sync_scope | 安全、设置 |
| acceptance | 切到法语后当页即更新；刷新、返回设置均保留。隐私设置可打开，旧用例仍按 Voice Match only 文案找入口。 |

[本页截图](close-settings.png) · [原验收与其余入口契约](../cimoa-profile-settings-coins-acceptance.md)

## Coins

Chrome 与 WK 进入金币中心。当前浏览器没有商品；购买入口禁用，恢复用例无法取得可信交易。 下一门槛为缺可用 StoreKit 商品及沙盒交易的购买、恢复、对账证据。

| 契约字段 | 本次复核 |
|---|---|
| interaction_id | `coinStore.continuePurchase.click.1` |
| source_screen | 金币中心 |
| trigger | 选择可售商品并继续 |
| preconditions | 商店提供商品且选中有效 ID |
| visible_feedback | 无商品时购买禁用 |
| success_result | 实际交易成功路径未验证 |
| failure_result | 当前用例停在不可购买状态 |
| persistence | 本轮未产生购买或余额增加 |
| sync_scope | 商店、钱包、账本 |
| acceptance | Chrome 与 WK 进入金币中心。当前浏览器没有商品；购买入口禁用，恢复用例无法取得可信交易。 |

[本页截图](close-coins.png) · [原验收与其余入口契约](../cimoa-profile-settings-coins-acceptance.md)

## Safety

历史列表、详情及帮助往返已闭环。个人和活动举报均有理由校验、重复点击防护、来源返回及历史无新增证据。 下一门槛为两个历史子页已 verified。模块其余入口仍需统一复核跨模块拉黑失败恢复与举报来源变体。

| 契约字段 | 本次复核 |
|---|---|
| interaction_id | `safetyReport.submitReport.click.1` |
| source_screen | 人物或私聊的举报表单 |
| trigger | 选原因、提交 |
| preconditions | 有权访问目标 |
| visible_feedback | 按钮禁用态、品牌反馈、回来源 |
| success_result | 同一会话返回；报告历史数量不变 |
| failure_result | 未选原因不会提交 |
| persistence | 仅可选拉黑有业务写入 |
| sync_scope | 活动、私聊、黑名单 |
| acceptance | 历史列表、详情及帮助往返已闭环。个人和活动举报均有理由校验、重复点击防护、来源返回及历史无新增证据。 |

[本页截图](close-safety.png) · [原验收与其余入口契约](../cimoa-profile-settings-coins-acceptance.md)

## System

Chrome 断网点击重试留在离线页；WK 进入七种状态，离线可回 Home，会话过期后退出到 Welcome。 下一门槛为缺从真实权限拒绝打开系统设置并返回的完整成功链；兼容路由与分流页也需逐项对照。

| 契约字段 | 本次复核 |
|---|---|
| interaction_id | `sysSessionExpired.goLoginFresh.click.1` |
| source_screen | 会话过期页 |
| trigger | 重新登录 |
| preconditions | 会话已失效或需要重新登录 |
| visible_feedback | 退出 Loading |
| success_result | 当前账号清除并进入 Welcome |
| failure_result | 离线重复重试仍提示离线 |
| persistence | 退出清会话，保留账号资料 |
| sync_scope | 登录、受保护页面 |
| acceptance | Chrome 断网点击重试留在离线页；WK 进入七种状态，离线可回 Home，会话过期后退出到 Welcome。 |

[本页截图](close-system.png) · [原验收与其余入口契约](../cimoa-stage5-dependency-flows.md)

## 两张完成验收的安全页

[举报历史与举报详情的来源、十字段、宿主和浏览器证据](close-safety-acceptance.md)。

## 未通过的旧用例与范围差异

- 注册用例最初被首次 EULA 拦住。按实际首次启动处理后，重新从无数据会话完成注册到 Home；浏览器模拟录音保存并经 Profile 刷新复核。
- 活动旧用例在报名成功页转回详情时刷新过早。独立走通活动详情报名、打开群聊及刷新，也从名单进入实际参加者主页并返回。旧用例的取消报名分支仍未在本轮重跑到末尾。
- 偏好旧用例要求顶部标题 48rpx，与当前二级页统一标题不符。剥离过期字号断言后，重测保存、取消、滑块和刷新。匹配候选的学校、身高在实际选择函数上另行验算。
- 设置隐私用例沿用 Voice Match only；金币旧脚本预期有六种商品，当前环境商品为零。账号、活动举报的旧脚本还依赖旧理由数量或聊天已读前的整库快照。当前提交路径另经 report-submit-label-browser 验证。部分拉黑、消息脚本仍断言原始 Storage full，而界面显示面向用户的存储空间提示。以上未作为全模块通过证据。
- 安全历史及详情旧脚本在返回动画中刷新，曾落在上一地址。复测先等待真实地址及可见页面，两个独立用例全部通过，宿主也验证同一报告和列表。
- Find 单人卡中为 CampusAlbum，点 View Profile 可进同人主页并翻页。当前页面没有独立 Photos/People 切换，与后来移除双模式的产品决定一致。Home Today 只展示活动；活动详情的参与者入口打开名单，不提供直接语音条。
- 兼容边界：已有介绍、旧三图相册已写入本地的 Jordan 等种子不触发占位资料升级。用 Jordan 旧三图实测，重新 hydrate 后仍保留旧地址。新种子读取新图；修复此类既有安装需单独授权受控数据迁移。

## 可复查的产物

[注册到 Home](close-registration-home.png) · [新账号的录音资料](close-registered-profile.png) · [同一介绍请求建立的私聊](close-listen-to-connection.png) · [语音文件核验及录音包](seed-voice-audit.md)
