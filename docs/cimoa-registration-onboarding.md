# 注册与资料引导：2026-10-14 本轮

用户优先要求首次启动到主界面跑通。本轮依次 Age → Community → Signup → Verification Email → Basic → University → Major → Photos → About → Interests → Goal → Icebreakers（含 Library/Custom）→ Notifications → Complete。复用已有 Splash/Welcome/Login/Code/Success，不嵌入原 HTML。

本地注册、固定码009789；不发邮件、不授予学生身份、不启用真实匹配/支付/推送服务。先完成本路径；全App其余依赖仍pending。任一时刻仅一页in_progress，每页检查、三项强制命令、本地提交后转pending待全路径回归。不执行push。

## 来源、骨架与数据（阶段1–4增量）

原HTML SHA256 `6c49411c6868b476ff46cedaa9828ee2ccbfe89d5eaa7ea1f739feb2c8018060`。Age2528–2559、Community2561–2604、Signup2606–2656、Email2709–2732；Basic2893–2943、University2949–2985、Major2991–3013、Photos3019–3051、About3057–3078、Interests3084–3104、Goal3110–3130、Ice3138–3175及4469–4494、Notifications3181–3190、Complete3196–3205。按393基准转换rpx；共享主题；自定义固定头/底部CTA，中间唯一scroll-view，两安全区各一个。返回保留前实例，直达回前一步；首页用reLaunch清栈。

只有Store持久化：注册草稿只保存DOB/同意项；密码只在内存、离开清除。用户实体字段是资料唯一来源；资料进度归当前本地账号，逐步校验并保存，刷新恢复未完成步骤；照片保存真实Blob到IndexedDB，元数据引用media_id。资料完成不复制测试账号关系/币数/学生认证。输入中未提交的文本属于组件内存草稿；Continue成功之后才持久化。缺失/过期/换账号一律失败，不静默重置。

## 十字段交互契约

同一行列出的源interaction_ids共享反馈/持久化规则；逐页使用清单中的准确ID。每个步骤的返回/输入/选择归属如下；专属交互在对应页实现前补充。

| interaction_id | source_screen | trigger | preconditions | visible_feedback | success_result | failure_result | persistence | sync_scope | acceptance |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| age.goBack.click.1 / age.closeUnder.click.1 | Age | Back/Close | 非写入中 | 反向过渡无Loading | 来源Welcome/Login，直达Welcome | 原页英文错误 | none | navigation | 原页恢复、不黑屏 |
| age.onObDob.change.1 | Age | 输入DOB | none | 输入框 | 仅内存草稿 | 格式错误不写入 | none | 当前表单 | YYYY-MM-DD真实日期 |
| age.underage.click.1 | Age | I’m under18 | none | 源拒绝卡片 | 不注册 | 无业务写入 | none | 当前页 | 17岁/未来/不存在日期拒绝 |
| age.goAgree.click.1 | Age | Continue | 合法日期且UTC年龄≥18；无现有会话/待注册账号 | 自定义Loading500ms | 保存DOB/age同意再push Community | 保存失败留原页可重试 | auth_flow | Signup | Loading前零写入；返回/刷新恢复；18岁边界 |
| agree.tTerms.click.1 / agree.tPrivacy.click.1 / agree.tGuides.click.1 | Community | 勾选 | 已通过年龄页 | 源勾选色变化 | 内存同意项 | 不自动同意 | none | 当前表单 | 未全选不能继续 |
| agree.goSignup.click.1 | Community | Continue | 三项明确同意/年龄有效 | Loading500ms | 同意项保存后push Signup | 原页错误/不注册 | auth_flow.agreements | Signup | 存储失败原子回滚 |
| signup.onEmail.change.1 / signup.onPw.change.1 / signup.onPw2.change.1 / signup.togglePw.click.1 | Signup | 输入/Show | none | 源输入/密码强度/不一致提示 | 内存草稿 | 非法不得创建 | none | 表单 | 隐藏/卸载清密码 |
| signup.createAccount.click.1 | Signup | Create Account | 年龄/同意/有效邮箱/8–128位含数字/密码相同 | Loading500ms后PBKDF2 | 原子创建空白本地账号→Email | 重复/取消/容量失败不半创建 | accounts/users/auth_flow | 登录、验证 | 本地登录成功、无明文密码、无伪认证 |
| signup.appleAuth.click.1 / signup.goLogin.click.1 | Signup | Apple/Login | none | Apple明确未配置；Login即时过渡 | 真实Login | 不假Apple成功 | none | auth | 不改认证状态 |
| verEmail.onEmail.change.1 / verEmail.goVerCode.click.1 | Email | 修改邮箱/继续验证 | 当前本地账号，邮箱格式有效且未重复 | 修改时500msLoading；不改邮箱即时导航 | 更正当前邮箱→Code | 冲突/过期不写入 | 当前account.email | Login/Code | 不发送邮件、仍为固定码 |
| ob*.goBack.click.1 | 对应资料页 | Back | 非写入中 | 反向过渡 | 前资料步骤/Basic回Success | 原页错误 | none | 当前账号 | 可返回、不丢已提交字段 |
| ob*.on*.change.1 / ob*.o.pick.click.* / obMajor.m.pick.click.1 | 对应资料页 | 输入/选择 | 有效本地验证账号；不跳过前步骤 | 源字段/选中色 | 内存草稿 | 校验错误 | none | 表单 | 业务目录只从Store getter读取 |
| obBasic.goObUni.click.1 / obUni.goObMajor.click.1 / obMajor.goObPhotos.click.1 / obPhotos.goObAbout.click.1 / obAbout.goObInterests.click.1 / obInterests.goObGoal.click.1 / obGoal.goObIce.click.1 / obIce.goObNotif.click.1 | 对应资料页 | Continue | 步骤字段有效；2照片/3兴趣/≥1目标/3问题 | Loading500ms | 只更新当前用户实体和账号进度→下一步 | 原页可重试，原快照不变 | users、account.onboarding、媒体/问题 | Profile/启动恢复 | 不伪造预填；刷新/跨页一致 |
| obComplete.enterApp.click.1 | Complete | Explore Cimoa | 所有步骤有效且照片仍可解码 | Loading500ms | 完成资料、首次消费Tab骨架资格、reLaunch Home | 未完成/缺媒体错误可返回修复 | onboarding_status | 全局Store/三Tab | 冷启动/再登录不重新引导、不复制关系/币数 |

## 当前执行

2026-10-14最终结果：首次启动→Welcome→Age→Community→Signup→Email→固定009789→Success→Basic→University→Major→真实Photos→About→Interests→Goal→Ice与两Sheet→Notifications→Complete→Home已在Chrome和iPhone17Pro WKWebView跑通。当前无in_progress；本轮新增页面local passed/full pending，整个App不标verified。

最终第13节check:conventions → git diff --check → build:h5按顺序通过，无约定警告；原生正常App构建通过。导出artifacts/cimoaNeapo-ios.zip共195条目/162份H5，逐文件与dist和实际测试App的SHA256一致，含最新原生测试、不含原型或DerivedData，见[打包报告](./evidence/registration-native/package.json)。所有一次性预览均已关闭，诊断失败截图移入忽略的ios/cimoaNeapo/build保留；原有用户服务未清理。

正常App已安装并启动于iPhone17Pro（PID90109，未清除旧账号）；实际18765入口与dist/index.html SHA256均为d08911d2b721da67c68968aa5366e5a85e18f5eff437dce19791130fc9b8b072。[当前模拟器截图](./evidence/registration-native/simulator-current.png)仅显示恢复的原有会话，新注册路径用上方独立测试截图证明。

- 74项单元；[完整注册18组浏览器检查](./evidence/registration/complete-browser.json)；验证码15、Login13、Welcome8、Home22、Discover20、Events19、Profile20项回归通过。
- [原生7/7摘要](./evidence/registration-native/acceptance.json)及[附件](./evidence/registration-native/manifest.json)：RegistrationAcceptance-2.xcresult，iPhone17Pro/iOS26.5，0失败/跳过；安全区62/34，本地H5 origin18765。首轮仅测试按文字查找无文字Tab失败，改为aria-label后完整重跑通过，未跳过断言。
- Chrome用真实文件选择器；WK测试将包内图片作为真实File交给生产输入/解码/IndexedDB链路，未冒称手动系统选图。WK覆盖新用户Not Now、完成资料、三Tab单次骨架、Profile实体头像、刷新；测试后恢复原模拟器快照并删除仅测试新增Blob。
- 已测存储满时Complete不半提交、Review Photos返回、未完成账号不能直接Home/Complete、中断后Splash恢复下一步、完成后实际本地密码再登录、零示例关系/币数且学生身份仍pending。
- 边界：不发送邮件、不证明学生身份、不连接真实推送/Apple/重置；原生通知授权弹窗点击、系统触摸键盘/后台、全部主界面依赖未完整验收。注册路径通过不是整个App完成。

复测：新浏览器隔离数据或新安装时从Splash开始，使用自己的本地邮箱/8–128位含数字密码、固定码009789，选至少2张自己的照片、3兴趣、1目标、3问题；通知可Not Now，Explore Cimoa进Home。已有有效会话会恢复原账号，不自动清空用户数据。

主要文件范围：src/pages/auth/{age,community,signup}.vue及verification/{email,success}.vue、src/pages/onboarding/*.vue及样式、src/pages/permissions/{photos,notif}.vue；OnboardingFrame/Sheet、AgreementSheet、PhotoActionsConfirmDialog、IceLibrary/CustomSheet与MainTabFrame；src/stores/onboarding.js、store/seed/selectors、src/utils/{registrationCatalog,onboardingFlow,authNavigation,nativePermissions,hostBridge,mediaCapabilities}.js与useOnboarding；theme/pages配置、注册/权限/认证测试、原生WebViewController/HostTests、独立H5及文档证据。详细以逐页本地提交为准；原HTML与两份强制约定未改，不push。

以下为逐页历史记录，提及“当前页”仅对应当时阶段，以本节与页面清单最新结果为准。

Complete（当前唯一in_progress）：source3196–3205，固定96图标/31标题/60CTA与单scroll/安全区；obComplete.enterApp.click.1仅当前账号所有步骤及真实媒体仍有效时500ms后完成资料并reLaunch Home。保存失败零写入，Review Photos/Review Profile为真实修复入口，返回恢复Complete；成功后的重复入口只回Home，不再重复提交或准备骨架。MainTab共享守卫阻止未完成本地账号绕过；旧fixture和未登录错误态不改。注册进度目录统一ONBOARDING_FLOW，新增可选元数据严格校验但兼容没有该字段的旧快照。验收包括首启至Home、存储失败/修复返回、三Tab一次骨架/栈深、Profile同实体/头像刷新、重新密码登录；整个App其他依赖不因此verified。

Permissions Notifications本页：4项能力/桥接单元、累计14组H5检查、iPhone17Pro实际1项WK桥接测试通过（RegistrationPermission.xcresult），原生构建成功。Chrome真实granted分支、无API和无宿主Settings失败、返回归属已测；WK只读取真实系统状态，未触发系统授权弹窗，不冒称已测点击Allow。原生请求成功/拒绝的系统弹窗手动验收仍待完成，但不阻塞本地注册“Not Now”路径。三项强制校验通过无警告、临时PID84793关闭；pending待Complete。

Permissions Notifications契约：source3272–3288，route /pages/permissions/notif，来源/返回Notifications（直达fallback该页）。allowNotifs在有效已验证本地账号及前序完成时读取/请求实际Chrome Notification或WK UNUserNotificationCenter；只有granted才经500msLoading写本人account.onboarding/Settings然后Complete。denied/unavailable/not_requested留本页说明与可重试/Settings；denyNotifs保存已观测denied/unavailable，否则skipped，不伪造系统拒绝；关闭/换账号取消后不写。openSettings经既有可信主frame白名单，普通浏览器明确失败。同步账号进度/Settings、刷新重读系统权限；原生响应包括delivery_configured=false，不注册APNs、不发推送。十字段验收包括允许/拒绝/不可用/取消/未知回包/无宿主/刷新/500ms前零写；当前仅此页in_progress。

Notifications本页：累计14组H5检查通过，Not Now在500msLoading后保存skipped且不开启通知，notif.png视觉核对；上一页Ice关闭动画截帧问题也已在本轮证据修正。三项校验通过无警告，PID84095已关闭。pending待权限说明及Complete。

Notifications十字段：source3181–3190，route /pages/onboarding/notif，前页Ice/无历史回Ice；两安全区、唯一scroll、固定双CTA。obNotif.enableNotifs.click.1仅导航首用真实权限说明页，不写权限；skipNotifs仅有效当前账号完成前序步骤后Loading500ms保存notification_permission=skipped、master=false并进入Complete；失败留页可重试，卸载取消；Store为单一读写口、同步Settings/Complete/冷启动。明确本地构建没有推送服务，允许不授权继续，验收初态/500ms前零写/跳过/刷新/错误/小屏固定区域。当前本页in_progress。

Ice：来源锁定与像素修复已完成；浏览器7/7、注册链路14/14、Store 10/10、iPhone17Pro WKWebView专项1/1通过。题库六题、三题限制、移除、自定义过滤/添加、来源编辑行为、刷新实体恢复、失败回滚和离页取消均实测；主页面与两Sheet均已固化双端截图。当前为verified/passed，专项本地提交完成后进入Notifications。

Ice及首用两Sheet契约：obIce.e.tap/browseQuestions→源Library六题；q.edit按来源先移除当前问题再打开Library，q.drop只改内存草稿；writeOwnQuestion→Custom；sheetIceLibrary.q.pick增/去选且不超过3，Sheet仅遮罩关闭且无无来源Done。sheetIceCustom.addCustom校验非空/160字/安全词/重复，成功更新草稿、清空输入并保持Sheet显示来源成功状态，失败留Sheet真实错误；无无来源Cancel/Update。仅goObNotif在3个不同有效问题时Loading500ms后原子更新本人icebreakers和user.icebreaker_ids并前进；刷新从同一实体恢复、Profile同步读取；所有目录从Store。未选齐或异常保持原数据；验收覆盖四题限制、重复、编辑移除、自定义失败/成功、关闭、失败回滚、连点和刷新。

Goal：累计13组H5检查、全套69项单元通过；15项源目标、至少1/多选、共享目标目录原子补齐、刷新恢复与goal.png核对。三项校验通过无警告，PID81236关闭；pending待Ice依赖。

Interests：累计12组H5检查、7项注册引导单元通过；17项源选项及顺序、至少3门槛、选择期间不写入、保存/刷新、缺目录/读取失败边界已测，interests.png核对。三项校验通过无警告，PID80676关闭；pending待Goal依赖。

About：累计11组H5检查通过，300字保存/刷新、空白初态、源卡片尺寸和正常英文换行截图核对。三项校验通过无警告，PID80266关闭；pending待Interests依赖。

Photos + Permissions Photos依赖回归通过：8项单元（注册/媒体与桥接）、累计9组H5检查，真实文件选择器选2张，主图/后移/移除取消及确认/替换/刷新Blob均已执行，photo-access及photos-restored截图核对。当前两页local passed/full pending，原生Settings实际跳转和宿主选图后续验收。三项校验通过无警告，PID79389关闭。此前Photos分段pending记录保留作历史。

Permissions Photos十字段契约：来源3209–3226、/pages/permissions/photos二级说明页，返回原Photos实例/直达fallback Photos；replace_id可选且Store验证归当前账号。permPhotos.allowPhotos.click.1要求已到Photos步骤，系统选图本身不写业务；选择后自定义Loading500ms再真实解码/保存，成功返回Photos，取消/拒绝/容量/过期则本页明确错误不变。Not Now只显示未选择说明，不伪称系统拒绝；Back to Photos取消返回。openSettings在普通浏览器明确不可用，在可信WKWebView白名单桥接调用系统Settings并检查opened结果，不更改权限。持久化/同步范围为本人照片集合、头像和账号进度；验收含真实选择、取消零写、替换/主图/排序/删除/至少2/刷新Blob。当前仅本说明页in_progress，Photos依赖回归不新增并行页面。

Photos分段提交：6项注册/引导单元（含主图/排序/替换/移除、缺Blob、取消、存储失败撤销）及累计8组H5检查通过，photos-empty.png核对。相册选择UI依赖尚未接通，因此local/full均保持pending；先单独补Permissions Photos，不把空态能打开算完成。三项校验通过，PID78528已关闭。

Photos为当前页；Photos完成后先补首用Permissions Photos页再继续About。照片编辑弹层由用户先前授权补齐方案：只选择自己的实际图片，最多3张、至少2张才可完成步骤；主图/前移/后移立即映射当前用户photo_ids和avatar_url，但所有持久化先Loading500ms；移除先独立ConfirmDialog确认，取消零写入。选择/替换经源相册说明页，不直接伪造相册权限。媒体解码、IndexedDB、元数据提交失败或取消时撤销本次新增Blob，不混入测试头像。刷新后从真实Blob恢复，缺文件显示错误且不能完成。此十字段补充适用于obPhotos.p.tap.click.1与photo.replace/primary/earlier/later/remove/confirm-remove，实体为current account/profile_photos/media_files，跨页同步Profile头像，返回归Photos；Loading前无写/取消/失败/至少两张/刷新为验收条件。

Major：累计8组H5检查通过，15项源专业/emoji与三列网格截图核对；无选择报错、保存、刷新选中恢复。三项校验通过无警告，PID77756关闭；pending待Photos依赖。

University：累计7组H5检查通过，uni.png视觉核对；年级/大学/专业字段与可选毕业年份保存和刷新/返回Basic实测。三项校验通过无警告，PID77243关闭；pending待Major依赖。新增大学和毕业年份输入仅替换原型伪造的默认HKUST/2027，不生成认证状态。

Basic功能首轮：13项单元、累计6组H5检查通过，PID75940关闭。截图复核发现slot内容未消费共享auth.css，输入框和说明字号不正确；重新打开本页修复，并新增56高输入框/17字号的自动断言。最新PID76741复测通过，当前basic.png已重新视觉核对；三项强制校验通过无警告。当前恢复pending待依赖，首轮截图不作为视觉证据。

Basic当前唯一in_progress。阶段2/3增量：`account.onboarding.step/completed_steps/notification_permission/completed_at`保存账号级进度；用户实体直接保存已提交字段，DOB归account；`onboarding`和`onboarding_catalog`为唯一页面读口。Success明确点击并500msLoading后，仅为当前已固定码验证的待注册账号建立本地会话，不授予学生认证。重新登录未完成账号恢复步骤；完整账户仍Home。源大学Verified/HKUST改为后续用户自填、自报而非自动确认；流程总数配置10，避免原稿7/8/9矛盾。

Verification Email：12项认证/注册单元、累计4组H5检查通过，原型结构截图检查。重复邮箱不写入；真实更正后Code显示新邮箱，Change email实际返回表单，009789进入Success。PID74945关闭；pending待引导及整条路径回归。

Signup：本地表单创建实测通过；11项认证/注册单元及累计3组H5检查通过，截图核对。取消密码派生后不创建账号；账号创建与空用户原子写入，不自动会话或认证。暂回pending待Email依赖，PID74434关闭。

Community Read补齐：每个Read打开同一常驻AgreementSheet中的对应条款，关闭不勾选、不持久化；数据从registration_catalog getter读取。协议展示明确为本地原型说明，未配置的法律主体/联系方式/真实服务承诺登记发布阻塞，不冒称可上线政策。Community本页3组H5检查通过、截图核对；暂回pending待Signup。临时PID73905关闭。

- Age：本页浏览器2组检查、日期/原子写单元通过；默认及320小屏截图已检查。三项强制命令通过无警告，临时服务73151已关闭。恢复pending待Community依赖；证据`evidence/registration/age-browser.json`。其余新页面pending。

## 2026-12-04 复测

- Auth。从空存储开始接受 EULA、创建账号、填验证码，上传头像和三张相册，选三题并录音后进入 Home。生产 H5 登录页无 TEST STATES。 全模块待验。大学认证无服务；旧 Login 视觉决定尚无用户确认。固定验证码只证明本地流程。 [十字段与证据](./final-checks/close-page-acceptance.md#auth)。
