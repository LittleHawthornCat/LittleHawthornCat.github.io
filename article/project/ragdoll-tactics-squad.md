===布娃娃战术小队 · Ragdoll Tactics Squad===

> 工程编号 05 · 状态：已发布 · 年份：2026 · 类别：Web · Tactical Game

## 概述

一款大学 5 人团队制作的布娃娃战术小游戏。三人小队穿过 30×30m 的低模森林，探雷、排雷、交火，救起倒下的队友，最后站进东北角的电台黄圈读条 10 秒完成占领。

- **我的贡献**：主程 A——负责工程架构与公共接口、相机 / 输入 / 交互、游戏状态与电台占领、敌人 AI 及工程整合：
  - **第 1 天**：初始化 Vite + TS + Three.js + Rapier 工程与目录；定义 EventBus、Data/Types 等公共接口，以及 LevelData（固定雷、随机雷规则与种子、8 名敌人配置）、CaptureManager 接口与事件，跑通 `npm run dev`。
  - **第 2 天**：完成 TacticalCamera、InputManager、InteractionManager 的统一悬停判定与 F 分发；实现 GameState / Reset / Pause / Stats 与 CaptureManager 基础占领读条。
  - **第 3 天**：编写并接入 EnemyAI 状态机、感知与三类敌人参数；完成 8 名敌人布娃娃接入与占领点敌人清空判定。
  - **第 4 天**：参与查漏补缺、接口修复、`npm run build`、线上部署与可玩性测试。
  - **第 5 天**：根据 Playtest 反馈修复影响操作的问题。
  - **第 6 天**：锁定最终版并更新线上 `dist/`，整理 Playtest 迭代改动与代表性 commit 记录。
  - **第 7 天**：参与提交目录结构检查，确认无 `node_modules` 与 `.git`，并核对提交历史。
- **源码仓库**：[github.com/berhbro/ragdoll-tactics-squad](https://github.com/berhbro/ragdoll-tactics-squad)
- **可玩链接**：[berhbro.github.io/ragdoll-tactics-squad](https://berhbro.github.io/ragdoll-tactics-squad/)

## 立即试玩

<a href="https://berhbro.github.io/ragdoll-tactics-squad/" target="_blank" rel="noopener noreferrer">点击这里打开游戏（新标签页） →</a>

游戏已正式发布，直接在浏览器中打开即可，无需安装；如需返回个人网站，切回原标签页即可。

## 操作速览

- **左键点击 / 拖框**：选择单个或多个队员，Shift / Alt 追加、切换选择；**右键点击地面**：移动小队，多选时自动展开队形。
- **1 / 2 / 3**：快速选中工兵、步枪手、机枪手；**Space**：停止当前选中队员的移动。
- **F**：智能交互——攻击悬停敌人、排雷，或救援倒地队友。
- **Q / E** 或中键拖动：旋转视角；**鼠标滚轮**：缩放。
- **M**：静音 / 取消静音；**Esc**：暂停 / 继续。

## 一局怎么打

- **探雷**：工兵前方的探雷器会把地雷从隐藏状态标出来，接近时自动停下；选中工兵对着地雷按 F，读条 3 秒排雷，有 10% 概率失败直接引爆。
- **交火**：敌人会在 8m 内停下开火，不会贴脸；步枪手与机枪手自动索敌，按 F 可集火指定目标。
- **救援**：队友倒地后有 10 秒救援窗口，对着倒地队友按 F 即可拉起；工兵 2 秒、其他角色 4 秒，救起后血量恢复至 20。
- **占领**：电台 6m 内还有存活敌人时无法占领；清空守军后，任意一名存活队员站进黄圈读条 10 秒即可通关。

## 技术栈

TypeScript、Vite、Three.js 与 Rapier3D；纯前端构建，无后端、无外部音频素材（音效由 Web Audio 合成），由 GitHub Actions 自动构建并部署到 GitHub Pages。

## 链接

- 可玩链接：[berhbro.github.io/ragdoll-tactics-squad](https://berhbro.github.io/ragdoll-tactics-squad/)
- 源码仓库：[github.com/berhbro/ragdoll-tactics-squad](https://github.com/berhbro/ragdoll-tactics-squad)
