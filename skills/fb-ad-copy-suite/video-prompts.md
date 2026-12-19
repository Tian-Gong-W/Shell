# 视频模型提示词模板与人物变体矩阵

## 主模板（A1 结构：静止照片 → 活过来，直接粘贴用）

```text
The frame begins as a completely still photograph: [人物+场景描述，upper-body,
looking at the camera, calm expression]. Camera is locked, no motion.
From 1 to 5 seconds the photograph comes to life: she blinks naturally,
a warm smile grows, slight head tilt, hair moves softly.
Realistic, subtle, natural human motion. Fixed camera, no zoom.
No captions, no watermark. --ar 9:16 --duration 5s
```

要点：开场必须是「完全静止的照片」+ 锁定机位，1–5 秒才活过来（这是产品体验的复现，不是普通视频）。时长 5 秒内，9:16 竖版。

## 人物变体矩阵（避免同质化判联，按轴组合批量出首帧）

```text
发型发色: 长直黑 / 波浪棕 / 金色及肩 / 红色中长 / 深棕盘发
场景:     客厅沙发 / 咖啡馆窗边 / 公园长椅 / 厨房岛台 / 卧室书架前 / 街拍墙面
服装:     碎花连衣裙 / 针织毛衣 / 牛仔衬衫 / 白T+外套 / 晚礼服
年龄层:   20s / 30s / 40s / 50s+（情感组用 40s+ 一张，覆盖 25-65 受众老龄端）
动作幅度: 仅眨眼微笑（安全线） / 加头部微侧 / 加抬手理发（实验线，只喂存活号）
```

组合公式：场景 × 服装 × 发型 任取不重复，一次跑 10–20 个首帧；同一首帧只配一个钩子。

## 字幕合成规格

- 位置：上三分之一居中，避开底部 25%（界面遮挡区）
- 出现时机：0.5s 起
- 样式：白字黑描边，ALL CAPS，无 Emoji、无花体
- 一条视频只挂一个钩子（A/B 用，不堆叠）
