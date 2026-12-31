===AI 基础学案 · AI Basics===

> 工程编号 08 · 状态：已完成 · 年份：2026 · 类别：Web · Interactive Notes

## 概述

三份自包含、可离线打开的交互式 HTML 学案，分别讲清「大模型是怎么被训练成应用的」「下一个 token 是怎么被预测出来的」以及「DDPM 扩散模型如何训练与生成」。每份都采用浅显类比 + 专业解释 + 可操作演示的方式组织，并附术语表或来源链接。

## 打开学案

- <a href="./projects/ai-basics/llm-intro.html" target="_blank" rel="noopener noreferrer" data-no-swup>从基础大模型到 AI 应用（新标签页） →</a> —— 预训练、基础大模型、后训练与 harness 的分工；用「明天要不要带伞」的日常例子串起来，同时说明类比的局限，附术语表和参考来源。
- <a href="./projects/ai-basics/token-prediction.html" target="_blank" rel="noopener noreferrer" data-no-swup>Next-Token Generation 可视化交互（新标签页） →</a> —— 选择 prompt、查看上下文窗口、下一 token 概率分布、采样控制与生成日志，并明确标注哪些贴近真实解码器、哪些做了简化。
- <a href="./projects/ai-basics/ddpm.html" target="_blank" rel="noopener noreferrer" data-no-swup>用 DDPM 讲清楚扩散模型（新标签页） →</a> —— 翻页式学案，从扩散模型用途、训练前材料、训练时到生成与总结，每节都有专业解释、通俗解释、直观理解与术语清单。

## 技术栈

每份学案都是单文件 HTML，样式与交互脚本内嵌，无外部依赖、无构建步骤；适合直接作为静态页面分享或离线阅读。
