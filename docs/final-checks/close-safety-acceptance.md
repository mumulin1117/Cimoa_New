# 举报历史与举报详情验收

2026-12-04。两个独立路由的 local、full 均通过。iPhone 17 Pro（iOS 26.5 模拟器）使用当前 H5 资源包；验收副本使用独立标识、独立回环端口及测试夹具。小屏 Chrome 与 WK 均核对页头、返回入口、内容宽度和底部操作；详情底部的 Contact Support 可见。回归包含本人旧数据及无权访问的 ID。

[本次结构化结果](close-safety-evidence.json)

### 举报历史

| interaction_id / source_screen | trigger / preconditions | visible_feedback / success_result | failure_result | persistence / sync_scope / acceptance |
|---|---|---|---|---|
| `reportsSubmitted.r.open.click.1` / 举报历史 | 点击历史记录；本人旧报告存在 | 页间过渡；详情与所选 report_id 一致 | 失效账号不展示私有内容 | 历史记录只读；设置及帮助；从设置进入；空态、按时间排序、屏蔽后保留历史主体、小屏长内容、失效会话、返回与刷新。 |
| `reportsSubmitted.goBack.click.1` / 页头 | 点击返回；当前页可见 | 返回原设置或历史列表 | 无效 ID 的详情只显示恢复入口 | 返回与刷新保留历史；两端核对原路由 |

[来源、区域与全部 interaction_id](../ui-restoration/account-reports/source-contract.json) · [Chrome](close-safety-history-browser.png) · [WKWebView](close-safety-history-wk.png)

### 举报详情

| interaction_id / source_screen | trigger / preconditions | visible_feedback / success_result | failure_result | persistence / sync_scope / acceptance |
|---|---|---|---|---|
| `reportDetail.openSetSupport.click.1` / 举报详情 | 打开 Contact Support 并返回；报告归属当前账号 | 页间过渡；回到同一 report_id 的详情 | 失效账号不展示私有内容 | 历史记录只读；设置及帮助；用户与活动两种主体、空描述、长文案、伪造 ID、失效会话、帮助返回、刷新与原列表。 |
| `reportDetail.goBack.click.1` / 页头 | 点击返回；当前页可见 | 返回原设置或历史列表 | 无效 ID 的详情只显示恢复入口 | 返回与刷新保留历史；两端核对原路由 |

[来源、区域与全部 interaction_id](../ui-restoration/account-report-detail/source-contract.json) · [Chrome](close-safety-detail-browser.png) · [WKWebView](close-safety-detail-wk.png)
