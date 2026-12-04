# Cimoa 收尾三项 Codex 提示词（2026-12-04）

> 一次只做三件事：① Jordan / Alex / Zoe 的相册换成各自的照片；② 6 条种子语音重录；③ 内部验收从 pending 推到 verified。**不改任何原有功能**：不加路由、不改 Store 逻辑、不改计费、不改文案（重录脚本定的文案除外）、不改 UI 布局。只动种子数据、图片文件、音频文件和验收文档。

## 先读（按顺序）

1. `AGENTS.md`、`DEVELOPMENT_CONVENTIONS.md`、`INTERACTION_CONVENTIONS.md`、`模板项目开发流程.md`（阶段 5 分段验收规则）
2. `docs/Cimoa-最终版-Codex提示词.md`（冻结口径：产品主张、文案禁令、随听渐显数字）
3. `docs/Cimoa-最终版-实施回执.md`（最终版 8 阶段的落地状态与 SHA）
4. `docs/seed-image-sources.md`（36 张图的来源与许可记录格式，续写同一文件）
5. `docs/Cimoa-种子语音重录脚本.md`（6 条语音的重录规则与现成脚本）
6. `docs/cimoa-stage5-page-status.md`（验收状态总表：Home / Discover / Events / Profile 为 local passed、full pending、verified 0）

## 冻结决定

- 本次只改种子数据与验收状态，不动产品功能；`pages.json` 不动、Tab 顺序不动、Store 核心字段不动、计费不动。
- 图片与音频只用免费可商用真实素材 / 本机可用方式获得；不热链、不盗图、不编造来源与许可。
- 每个阶段结束跑三项检查（`corepack pnpm check:conventions`、`git diff --check`、`corepack pnpm build:h5`），通过后做一次本地提交；**只本地提交，不 push**。
- 验收不注水：没有证据的页不标 verified；做不到的项写进回执的“未完成与阻塞”里，不许用“基本完成”代替。

---

## 阶段 A：Jordan / Alex / Zoe 相册换成各自的照片

### 现状（已核对 `src/stores/seed.js` 的 `CAMPUS_PARTICIPANTS`）

| 人 | 现在相册（全是复用别人的） |
|---|---|
| Jordan Ellis（HKU，建筑，23 岁） | `linden/photo-1.jpg`、`chloe/photo-2.jpg`、`evan/photo-3.jpg` |
| Alex（CityU，工程，21 岁） | `chloe/photo-1.jpg`、`liam/photo-2.jpg`、`lina/photo-3.jpg` |
| Zoe（PolyU，设计，22 岁） | `bella/photo-1.jpg`、`lina/photo-2.jpg`、`coco/photo-3.jpg` |

三人的 `voice-intro.mp3` 已在各自文件夹 `static/assets/discover/{jordan,alex,zoe}/` 下，只缺相册三张。头像不动（`avatar_url` 已是各自独立头像）。

### 做什么

1. 每人找 3 张新照片，内容按最终版阶段 1 的同一规则：**1 张校园景色 + 1 张美食或活动 + 1 张学习或日常**；3 张里最多 1 张以人物为主角，其余不以脸为主；只用 Unsplash / Pexels / Openverse（CC0 / CC-BY）的免费可商用真实照片，不用 AI 生成图。
2. 下载到本地，不热链：`static/assets/discover/jordan/photo-{1,2,3}.jpg`、`alex/photo-{1,2,3}.jpg`、`zoe/photo-{1,2,3}.jpg`。JPG，宽 ≤1200px，每张 ≤300KB。
3. 把 9 张图的来源 URL、许可、尺寸、SHA-256 续记到 `docs/seed-image-sources.md`，并注明“素材不表示人物真实就读所列学校”（与已有 36 张同一格式）。
4. 改 `src/stores/seed.js` 里三人的 `album` 数组，改成各自文件夹的新图（用已有的 `discover_asset(slug, filename)` 写法）；**只改这三个数组**，不动三人的其他字段（大学、专业、身高、语言、语音文案、时长一律不动）。
5. 校验：对 `static/assets/discover/` 下全部照片跑 SHA 校验，**全库零重复文件**（同一张图不许出现在两个人名下）；三人的新图在 Discover 单人卡与他人主页的相册轮播里能正常显示（浏览器回归截图各一张，存 `docs/final-checks/`）。

### 验收

- [ ] 9 张新图本地存在，尺寸与大小合规，来源与许可已记档
- [ ] `seed.js` 三人 album 全部指向各自文件夹，不再引用他人文件夹
- [ ] 全库照片 SHA 校验零重复
- [ ] 三项检查通过 + 本地提交（1 个 SHA）

---

## 阶段 B：6 条种子语音重录

### 现状与范围

- 重录对象只限 `docs/Cimoa-种子语音重录脚本.md` 里的 6 条（`DISCOVER_PROFILE_CONFIGS` 的 Zane、Linden、Evan、Coco、Anna、Bella）：它们的文案与显示问题不匹配，且音色是死板 TTS。脚本里现成的新文案与规则直接用。
- **不动**：Chloe / Liam / Lina（文案与问题已对上）、Jordan / Alex / Zoe（2026-12-02 新录）、Ethan 测试语音、`static/assets/requests/grace-weekend.mp3`。
- 所有 12 条种子语音在 `seed.js` 里都标着 `synthetic: true`；本次若仍用 TTS 生成，**不许把 `synthetic` 改成 false**，只许改 `duration_ms`、`byte_size` 与 `transcript`。只有真人录音才能改这个标记。

### 做法（按顺序试，试到哪一步够用就停）

1. 先盘点本机可用的发音方式：检查 Mac 上是否已配好可用的 TTS（先看 `say -v` 的语音列表，优先挑自然的英文语音；再看本机是否已有可用的在线 TTS 配置）。**不注册新账号、不花钱、不向用户要新的 key**。
2. 按重录脚本逐条生成：第一句直接回答卡片上显示的问题；时长 10–18 秒、约 35–45 个英文单词；自然语速、有停顿，不赶时间；`transcript` 必须与音频逐字一致。
3. 若本机没有任何方式能做出“明显比现有 6 条更自然”的音频：**停下，不硬做**。把已试过的方式、试听结论写进回执，并按脚本格式输出一份“真人录音包”（每人：脚本、目标时长、文件命名 `static/assets/discover/{slug}/voice-intro.mp3`），等用户录完再由下一轮指令替换。
4. 替换文件：只覆盖 6 个人的 `voice-intro.mp3`，文件名不动；逐条实测音频真实时长，同步更新 `seed.js` 里对应人的 `duration_ms` 与 `byte_size`（`transcript` 按脚本新文案更新）；`question_id`、`audio_id` 不动。
5. 回归：Discover 单人卡、Home Today、Events 详情三处读到的仍是同一条新音频；80% 门控（时长 × 0.8）按新时长重新算对（`voiceListening.js` 的公式不动，只验算）。

### 验收

- [ ] 6 条音频已替换（或已明确阻塞并交付真人录音包）
- [ ] 每条实测时长与 `duration_ms` 一致，`transcript` 与音频逐字一致
- [ ] `synthetic` 标记未被谎报；未动 6 条以外的任何音频
- [ ] 三项检查通过 + 本地提交（1 个 SHA）

---

## 阶段 C：内部验收从 pending 推到 verified

### 现状（已核对 `docs/cimoa-stage5-page-status.md`）

- Home / Discover / Events / Profile：local passed、full pending、**verified 0**；其余页（Messages、认识新朋友、Connection、Auth、Settings、Coins、Safety、System）多为 pending。
- 分段验收规则（该文档末尾）：**local 与 full 均通过、强制检查与本地提交有证据，才能标 verified**；不许把“能打开 / 能截图”当成通过。
- 历史上一直缺的依赖：真实匹配服务、大学认证服务、实体麦克风/相机成功路径；Events 缺举报、主办方拉黑、他人详情；Login 的生产处理待决策。先逐项核对哪些依赖在最终版落地后已经补齐、哪些仍缺——仍缺的写进阻塞清单，不许为凑数跳过。

### 做什么

1. 按页面顺序逐页验收，先做四个主 Tab：Home → Discover → Events → Profile，再做 Messages、认识新朋友、Connection、Auth、Settings、Coins、Safety、System。每页同一时刻只设一个 `in_progress`，按该页的交互契约与十字段检查执行。
2. 每页验收必须包含：浏览器回归 + `dist/build/h5` 构建产物检查 + 关键链路实测（注册→Home、听介绍→Say hi→连接、报名活动→群聊、录自我介绍→Profile 显示、筛选与偏好真实生效）。**Photos 次级模式的入口位置要在这次验收里核实并写进回执**（上次核查未在代码里定位到独立入口）。
3. 顺手清掉两处文档收尾：最终版提示词引用的 **U11 不存在**，把引用改成设计文档 §12（头像与相册分离）；阶段 7 提交 SHA 缺失，从 git log 里找到并补进 `docs/Cimoa-最终版-实施回执.md`。
4. 更新 `docs/cimoa-stage5-page-status.md` 总表：有证据通过的页标 verified（附证据链接与提交 SHA），未通过的页保持 pending 并写明下一门槛；**verified 数量只按证据写，不许凑数**。
5. 回归截图存 `docs/final-checks/`（沿用已有命名），验收记录按已有格式写进对应页的 acceptance 文档。

### 验收

- [ ] 四个主 Tab 逐页验收完成，verified 页数与证据一一对应
- [ ] 其余页逐页有结论（verified 或 pending + 下一门槛）
- [ ] 仍缺的依赖与阻塞清单已列出（真实匹配服务、大学认证、麦克风/相机成功路径等，逐项写“缺 / 已补齐”）
- [ ] U11 引用已改成 §12；阶段 7 SHA 已补进回执
- [ ] Photos 入口位置已核实并写进回执
- [ ] 三项检查通过 + 本地提交（验收记录提交，1 个或按页分开多个 SHA）

---

## 回执格式（写进 `docs/Cimoa-收尾三项-实施回执.md`）

- 每阶段改了哪些文件（路径 + 一句话）
- 阶段 A：9 张新图清单 + 来源与许可（与 `seed-image-sources.md` 一致）+ 全库 SHA 零重复校验结果
- 阶段 B：6 条音频替换情况（或阻塞原因 + 真人录音包位置）+ 每条实测时长与 `duration_ms` 对照
- 阶段 C：验收总表更新前后对照（verified 页数变化）+ 仍缺的依赖与阻塞清单 + U11 / 阶段 7 SHA 的处理结果
- 三项检查结果、3 个本地提交 SHA、未完成项与下一步需要用户做的事（例如：真人录音、真机 T1/T2 验证——**真机验证不属于本次指令**，另行安排）
