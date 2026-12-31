===炼题工坊 · ItemForge===

> 工程编号 06 · 状态：已完成 · 年份：2026 · 类别：Python · AI Agent

## 概述

五人课程项目，一款面向高中数学命题的 AI 出题与验题工具：给一份人工填写的出题要求，系统生成一道数学题；多个模型只看题面独立盲做；评审再独立解一遍、把答案代回条件，最后给出判定与证据。

流程：**出题要求 → 约束 → 出题 → 盲解 → 独立评审与回代 → 题目、判定、日志**。

- **我的贡献**：B（主程 / 接口 + 骨架）——定模块接口与数据文件路径，写 `run.py` 步骤骨架、`config/models.yaml` 模型池与预算、token / 调用次数 / 耗时日志，负责整体联调；后段实现 `web/app.py` FastAPI 服务（接口、后台运行与状态管理）。
- **源码仓库**：[github.com/GBU-GEC019F/ItemForge](https://github.com/GBU-GEC019F/ItemForge)

## 在线演示

<a href="https://gbu-gec019f.github.io/ItemForge/demo/" target="_blank" rel="noopener noreferrer">打开在线演示（模拟界面，新标签页） →</a>

无需安装、无需 API Key：界面与真实工作台一致，使用预置样例数据模拟「出题要求 → 模型阵容 → 运行判定 → 导出」全流程，不调用真实模型。

## 下载发布包

<a href="https://github.com/GBU-GEC019F/ItemForge/releases/tag/v1.0.0" target="_blank" rel="noopener noreferrer">下载 ItemForge v1.0.0（Windows x64 免安装包，新标签页） →</a>

发布包自带 Python 与全部依赖，解压后双击 `ItemForge.exe` 即可启动本地 Web 界面；在连接配置页填入自己的 OpenAI 兼容端点 URL 与 API Key 即可使用。

## 主要功能

- **三步 Web 界面**：出题要求（知识点、题型分值、难度与条件结构，实时生成出题简报）→ 模型阵容（出题、2–4 个盲做池、评审，模型与档位去重）→ 运行与判定进度。
- **盲做与独立评审**：盲做模型只能看到题面，看不到规格和参考答案；评审独立解题并回代验证，指出坏题具体坏在哪条条件。
- **判定与多轮重出**：八分类判定区分通过、可用与真错题；遇到题面级 / 范围级坏题会带着评审意见自动重出，最多 3 轮。
- **导出与日志**：题面与公式用 KaTeX 渲染，可下载单文件 HTML；每轮产物、运行日志与判定证据保留在 `out/`，有完整命令行模式。
- **数据底**：81 个知识点、134 条公式；本地完整版另含五册教材转换与插图、123 道广东近年高考真题解析及结构指纹（公开仓库已按版权要求移除教材与真题原件，流程照常运行）。

## 技术栈

Python 3.12、FastAPI、OpenAI 兼容模型接口（支持多模型与不同 reasoning 档位）、原生 HTML/CSS/JS 前端、KaTeX。模型池、输出预算与日志策略集中在 `config/models.yaml`。
