# 观象起卦

在 DeepSeek Harness Web UI 的左侧栏增加「起卦」入口。面板分为起卦、卦库、记录、设置四个页面。

- **测字**：野生你盘叔《字有乾坤》64 类 × 8 百位数、512 条断卦诗；输入一字与所问事类出笺并显示卦名。
- **三数起卦**：三数、报字、时间、铜钱六爻、手动排卦、每日一卦。
- **完整盘面**：本卦、互卦、变卦、错卦、综卦、交卦、动爻、体用、应期、八卦类象、八宫纳甲六爻速查。
- **离线小 AI**：问卦方向、置信度、宜/防、追问输入栏、三轮问答生成。
- **学习闭环**：预测→设查证日→到期提醒→标记应验/未应→纠错→同类卦再遇参考纠错。
- **案例库**：150 条内置案例（50 条公版整理 + 100 条 woniu336 授权案例），支持搜索、标签、导入/导出、存为案例。
- **古法规则库**：1263 条原文（ROTl24/wenyao，MIT），解卦自动匹配依据。
- **联网增强**：用户自配 OpenAI 兼容接口与 JSON 搜索接口；支持 Tianwen 本地模型预设；追问自动学习入库，离线命中。
- **记录**：搜索、分类、收藏、应验标记、应验率、两卦对照、CSV 导出、JSON 备份/恢复、加密备份、二维码迁移、自动备份。
- **离线与跨设备**：单文件离线版；PWA 安装版；分享长图；打印；语音朗读；主题/字号/高对比/减少动效。

## 使用说明

1. 在设置或插件页安装本 bundle，或通过 Plugin Manager 安装所在目录。
2. 左侧栏出现「起卦」图标，点击即可使用。
3. 选择起卦方式，填写问题或直接摇卦，点击「起卦」。

## 数据与许可

- 卦爻辞与彖传文本取自 npm 包 [`iching-shifa`](https://www.npmjs.com/package/iching-shifa)（GPL-3.0-or-later），《周易》原文属公有领域；本 bundle 因此以 **GPL-3.0-or-later** 发布，完整许可见 `LICENSE`。
- 汉字笔画数据由 [`cnchar`](https://github.com/theajack/cnchar) 与 `cnchar-trad`（MIT）生成，仅保留起卦需要的笔画数；其 MIT 许可见 `NOTICE`。
- 六十四卦的卦序与阴阳爻结构对照 King Wen 次序校验。
- **代码**：GPL-3.0-or-later。**woniu336/liuyao 的 100 条案例**：作者博客声明 CC BY-NC-SA 4.0，逐条标注来源；商业使用需作者许可。详见 `LICENSE-CONTENT.md` 与 `NOTICE`。

## 离线单文件版

工作区根目录的 `qigua-offline.html` 是同一套起卦与解读的独立版本：所有数据、样式和脚本都在一个文件里，双击即可使用，不需要安装、服务器或网络。可以复制到手机、平板或另一台电脑上打开；历史记录只存在当前浏览器，换设备时用面板里的「备份 / 恢复」迁移。

## 开发

```bash
node build.mjs        # 由 src/ 与 data/ 生成单文件 client.js
node --check client.js
```

`client.js` 是安装时实际运行的产物；修改 `src/client.template.js`、`src/part2.js` 或 `data/*.json` 后需重新构建并重装 bundle。离线版用 `qigua/standalone/entry.js` 打包同一份 `client.js`，再用 `standalone/template.html` 生成。

## 参考项目

本项目参考或使用了以下公开项目，详细署名与许可见 `NOTICE` 与“资料来源与许可”页：

- `ROTl24/wenyao`（MIT）：古法规则库 1263 条、证据链与检索设计
- `woniu336/liuyao`（作者声明 CC BY-NC-SA 4.0）：100 条《增删卜易》案例
- `Sudo-Biao/Chinese-Metaphysics-Platform`（MIT）：计算先行、引文溯源设计
- `HeiGeAi/HeiGe-SuanMing`（PolyForm Noncommercial 1.0）：测试与多术数方法论参考
- `muyen/meihua-yishu`（许可未明）：梅花易数 skill 参考
- `tellang/yeji-iching`（MIT）：64 卦多语言数据参考
- `xichugeek/MysticAtlas`（MIT）：易经引擎与语料参考
- `Tianwen · MiniCPM5-1B`（Apache-2.0）：可选本地白话模型
- `Kaggle Ask Yi I Ching` 与 `iching-shifa`：英文/中文经文来源
- 野生你盘叔的命学开源技能（盘叔盲派八字、徐子平 BOT、梁湘润八字、陆氏八字分析、七大命学经典、命学真典、三命通会、神峰通考、盘叔定时辰、盘叔合婚、盘叔解梦、天命之城、字有乾坤、八字成象等）：仅列入参考来源；MIT 项目标注 MIT，许可未声明/未确认的项目不复制

未复制许可不明确或非商业项目的代码与数据；`HeiGe-SuanMing`、`muyen/meihua-yishu` 仅作参考。

## 说明

本应用依传统易理生成参考文字，仅供观象自省，不构成任何决策依据。
