# Realistic Video Prompting

![HiAPI Realistic Video Prompting](assets/realistic-video-prompting-hero.png)

一个面向 AI Agent 的真实拍摄感视频提示词 Skill。

它不负责给画面堆“电影感、8K、大片质感”，而是先定义一次可信的拍摄事件：

- 谁在录；
- 为什么录；
- 使用什么设备；
- 设备怎样响应运动、光线和声音；
- 这段记录如何开始、推进和结束。

默认只写提示词并自动核对，不产生模型费用。提示词层不绑定 Seedance：用户明确要求出片时，可交给 Veo、Kling、Runway、Sora、Seedance 或其他视频模型对应的 Skill/API。

English: [README.en.md](README.en.md)

## 适用场景

- 手机随拍、家庭录像、消费级摄像机
- 模拟磁带、小规格胶片、运动相机
- 监控、网络摄像头、观察式纪录片、found footage
- 去掉过稳运镜、商业调色、摆拍表演和无来源镜头

普通视频生成不需要经过本 Skill。只有用户要“真实拍摄感、纪实感、手机/DV/VHS/监控质感、减少 AI 味”时才启用。

## 安装

单独安装真实感提示词 Skill：

```bash
npx -y github:HiAPIAI/realistic-video-prompting -y
```

如果常用 Seedance，可同时安装真实感 Skill 和 Seedance 执行 Skill：

```bash
npx -y github:HiAPIAI/hiapi-realistic-video-workflow -y
```

组合安装后仍然是两个独立 Skill：

![HiAPI model-agnostic realistic video workflow](assets/realistic-video-model-routing.png)

| 用户需求 | 实际路线 |
| --- | --- |
| 普通任意模型出片 | 直接使用对应模型 Skill/API |
| 改成手机、DV、VHS、监控或纪录片感，不出片 | 只用 Realistic Video Prompting |
| 真实感 + Veo/Kling/Runway/Sora 等 | Realistic preflight → 通用交接包 → 对应模型执行器 |
| 真实感 + Seedance 2.0 | Realistic preflight → 显式 Seedance 适配器 |

## 三种模式

| 模式 | 行为 | 付费任务 |
| --- | --- | --- |
| `prompt-only` | 写提示词并运行结构核对 | 永不创建 |
| `review-and-render` | 首次只返回审核结果，等待确认 | 带 `--approved` 后才创建 |
| `direct-render` | 当前请求已明确要求出片时核对并交接 | 通用交接本身不创建；选定执行器后才可能创建 |

工作流不会隐式选择 Seedance，也不会静默选择 `4k`、persistent storage 等高成本选项。

## TRACE 方法

```text
T — Take provenance：谁录、为何录、设备、年代
R — Real-world evidence：空间、天气、时间与时代证据
A — Acquisition physics：对焦、曝光、运动、信号、压缩
C — Continuity and causality：动作推进、环境反应、记录边界
E — Environmental sound：可见声源和设备真实收音
```

最终提示词使用七段结构：

```text
Character → Location → Visual Style → Camera Style → Timeline → Audio → Goal
```

## 自动核对

```bash
node scripts/realistic-video-workflow.mjs \
  --prompt-file /absolute/path/to/prompt.txt \
  --mode prompt-only
```

核对内容包括：

- 七段是否完整；
- 是否写清拍摄者与设备；
- 是否有明确时间推进；
- 是否存在符合设备的物理行为；
- 是否至少包含三项排除约束；
- 是否有合理收束；
- 显式内置执行器的参数是否合法；通用模式不套用 Seedance 参数规则。

## 审核后出片

第一次只审核：

```bash
node scripts/realistic-video-workflow.mjs \
  --prompt-file /absolute/path/to/prompt.txt \
  --mode review-and-render
```

输出 `awaitingApproval: true`，不会调用任何视频模型。用户确认后，可生成通用模型交接包：

```bash
node scripts/realistic-video-workflow.mjs \
  --prompt-file /absolute/path/to/prompt.txt \
  --mode review-and-render \
  --approved \
  --renderer external \
  --target-model "Veo"
```

该命令不会创建付费任务；Agent 应再按目标模型当前参数规范调用对应的 Skill/API。

如果目标明确是 Seedance 2.0：

```bash
node scripts/realistic-video-workflow.mjs \
  --prompt-file /absolute/path/to/prompt.txt \
  --mode review-and-render \
  --approved \
  --renderer seedance-2.0 \
  --seconds 5 \
  --resolution 720p \
  --ratio 16:9
```

只有显式选择 `seedance-2.0` 时，本 Skill 才调用已安装 Seedance Skill 的参数校验器和 CLI，不复制第二套 HiAPI 请求代码。

## 项目结构

```text
.
├── SKILL.md
├── README.md
├── README.en.md
├── evals/
├── references/
├── scripts/
├── tests/
├── package.json
└── LICENSE
```

## 验证

```bash
npm test
npx -y skills-ref validate .
```

固定评测覆盖手机、消费级摄像机、模拟磁带、小规格胶片、运动相机、CCTV、专业纪录片、通用模型交接和显式 Seedance 出片。

## License

MIT
