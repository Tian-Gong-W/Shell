# 技能包 · 公开分发版（2026-12-15）

10 个自包含技能，每个一个目录，入口都是 `SKILL.md`（YAML frontmatter: `name` + `description`）。

**本版已脱敏**：真实像素 ID、Cloudflare account ID、客户域名、R2 桶名与本地路径全部替换为 `<...>` 占位符。
使用前把占位符换成你自己的值。逐文件 sha256 见 `MANIFEST.json`。

## 结构

```text
skills/
├── INDEX.md          本文件
├── MANIFEST.json     36 个文件的路径 / 字节 / sha256（脱敏后重算）
└── <name>/
    ├── SKILL.md      技能正文
    └── …             references/ formats/ examples/ templates/ scripts/ assets/
```

## 索引

| 技能 | 定位 | 什么时候用 | 附件 | 外部依赖 |
|---|---|---|---|---|
| `capcut-playbooks` | 剪辑客户端工作流路由：按「需要保留的状态」分 T0/F1/G1/M1/W1/C1，再决定走语音转写、确定性媒体处理、in-app、Web、Desktop | 要字幕、抠像换背景、短片、批量、模板、交付变体、草稿修复 | 6（`formats/`×3，`references/`×3） | 语音转写、ffmpeg/ffprobe、浏览器、桌面控制 |
| `clipify` | 从长视频挑高光剪成短片：对话笑点 **或** 重复击打按声音切；可选 16:9↔9:16、变速、逐词字幕 | 「剪片段」「找好笑的段落」「每个劈砍都切一刀」「转竖版」 | 8（5 个 py 脚本 + LICENSE + preview.png） | whisper、ffmpeg、numpy |
| `cut-the-curve` | 动效技法目录：5 种速度匹配接缝 + 2 种场内技法（入场瀑布、nudge 曲线），含缓动/模糊/位移参数 | 写转场、文字节拍交接、动效入场、群组位移之前 | 2（`examples/gsap-implementation.md`） | 正文引用的 `motion-doctrine`、`seam-craft` 未随包提供 |
| `fb-ad-copy-suite` | Meta 广告三件套 + 字幕钩子 + 视频提示词的生产规范：大小写/花体/emoji 纪律、合规黑名单、固定交付格式 | 「出文案」「出三件套」「出钩子」「出素材提示词」 | 5（钩子库、视频提示词、检查单、`references/effects-spec.md`） | 无（纯规范） |
| `github-gem-seeker` | 先用被验证过的开源方案解决问题；含选型星级标准与致谢义务 | 问题足够通用：格式转换、下载、抓取归档、CLI | 1 | 联网检索、pip/npm/apt |
| `landing-page-variants` | Edge Worker 按 `utm_content` 就地把落地页首屏改写（背景视频 / 钩子 / CTA / 像素），不动源站 | 广告素材一对一首屏、per-UTM 改写、无 A/B 工具 | 5（`templates/`×4） | Cloudflare token、R2、`node --check` |
| `muapi-ugc-video-factory` | 人像图 + 商品图（+ 可选脚本）→ 9:16 UGC 口播广告：导演级提示词 → Hero 图 → 图生视频带原生配音 | 人物+商品的竖版 UGC 播种草片 | 1 | `muapi` CLI、`MUAPI_API_KEY`、图像编辑与图生视频模型 |
| `oversized-cursor` | 放大版光标作为视线载体：画外入场、尖端对位、点击点燃下一拍、物理退场 | 场景有指针动作、UI 场景开场、场景发死 | 1 | GSAP 时间线；与 `cut-the-curve` 同体系 |
| `photo-anim-ad-video` | 照片→会动视频的广告素材流水线：8 个动作变体母片 + 角标/箭头/字幕合成 + 配乐 -14 LUFS 归一 + 逐支实测 | 发照片要素材视频、钩子批、动作变体批 | 5（`references/pipeline.md` + 3 脚本） | 图生视频额度、PIL、ffmpeg（loudnorm） |
| `verification-before-completion` | 说完「完成/修好/通过」之前必须先跑验证并贴证据的铁律 | 任何完成声明前、提交/开 PR 前 | 1 | 无（流程约束） |

## 组合调用

- **广告全链路**：`fb-ad-copy-suite`（三件套+钩子）→ `photo-anim-ad-video` 或 `muapi-ugc-video-factory`（素材）→ `landing-page-variants`（一对一改写首屏）。文案与视频共用同一批钩子。
- **剪辑交付**：`capcut-playbooks` 先定「要保留的状态」→ 纯文件产物用 `clipify` → 要保留工程回客户端。
- **动效**：`cut-the-curve`（技法参数）+ `oversized-cursor`（视线与因果）→ 取 `examples/gsap-implementation.md` 模板。
- **通用工程**：`github-gem-seeker` 先找现成方案 → `verification-before-completion` 收尾必须实测。

## 已知缺口

- `cut-the-curve` 引用的 `motion-doctrine`（接缝法规）与 `seam-craft`（token 表）**未随包提供**，做严格闸门校验前需自补。
- `clipify/assets/preview.png`（280 KB 二进制预览图）未包含在本分发版中。
- 生成类技能依赖各自服务额度与密钥，换平台需重新配置；`clipify` 需要 whisper + ffmpeg 运行时。

## 第三方与许可

- `clipify`：第三方作品，MIT License，© Louise de Sadeleer —— 见 `clipify/LICENSE`，保留原样。
- 其余 9 个为自有内容。

## 装到各家 AI

- **Claude Code / 支持 skills 的客户端**：把 `skills/<name>/` 整个目录放进技能目录（如 `~/.claude/skills/<name>/`），保留 frontmatter。
- **Claude 网页版**：每个技能单独打成一个 zip，zip 内顶层必须是 `<name>/SKILL.md`（不要套两层）。
- **ChatGPT / Gemini**：`SKILL.md` 作为 Knowledge 附件上传；小技能可直接贴进 Instructions。
- **Cursor / Copilot / Codex**：转成 `AGENTS.md`、`.cursor/rules/*.mdc`、`.github/copilot-instructions.md` 提交进目标仓库。
