# TraceMason 文档

- **[Gemini 终极完整版交互原型（单入口 C/S 实时联动）](design/gemini-vision/index.html)**：在一个入口中完整体验客户端（Client Mini）与服务端（Core Service）全功能闭环（设备配对轮换、隐私探针拦截、会话纠偏捕获、A/B 验证实验与 Skill 动态注入）。

[v0.1.2 定版记录与源码基线](design/v0.1.2/release.html) · [真实页面](http://127.0.0.1:8766/privacy.html) · [架构](design/v0.1.2/index.html) · [验证证据](design/v0.1.2/reliability.html)。

v0.1.2 已按用户决定定版；真实厂商与代表性隐私语料的未验收状态保留，不扩大识别效果承诺。

[v0.1.3 C/S交互规划](../TraceMason-App/design/v0.1.3/index.html)：规划阶段，先评审客户端接入、任务关联、拦截处理与结果回传，再实施。

`index.html` 为研究预览宣传页；`design/v0.1.2/prototype/` 为历史交互参考，真实运行能力以服务页面和定版记录为准。静态文档可运行 `python3 -m http.server 8772 --bind 127.0.0.1` 预览。
