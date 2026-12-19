---
name: "fb-ad-copy-suite"
description: "Load this skill whenever the user asks to produce, rewrite, batch, or localize Facebook/Instagram ad copy 三件套 (题目/正文/描述), video subtitle hooks (字幕钩子), or video prompts for the photo-animation product (照片变成会动的视频). Covers targeting 北美+欧洲 male 25-65, compliance pre-check, fancy-font/case/emoji discipline, and the exact delivery format. Triggers: 出文案, 出三件套, 出钩子, 出素材提示词, 出欧洲版/北美版, 出组."
---

# FB 广告三件套生产线（照片动画产品）

为「照片变成会动的视频」类产品批量生产 Meta (FB/IG) 广告文案与视频钩子。
受众：**北美 + 欧洲，男性 25–65**。文案载体：英语（欧洲版避免美式俚语，拼写中性化）。

## 生产流程

收到需求后按以下步骤交付：

1. **选角度**：从 6 个标准角度中选（或用户点名）：悬念 / 情感回忆 / 直给零门槛 / 趋势社交 / 创作者短剧 / 夸张喜剧。见 `hooks-library.md`。
2. **按字段纪律表生成**（见下），全文案**禁止出现 AI 字眼**。
3. **过合规黑名单**（见下），拒审风险词一个不留。
4. **按交付格式输出**（见下），一组一钩子批次。
5. 交付前过 `checklist.md` 的最终检查单。

配套视频提示词或字幕动效需求：另读 `references/effects-spec.md`，再结合用户选定的创意角度使用其中的参数。

## 字段纪律表（三项工具的用法，必须严格遵守）

| 字段 | 大小写 | 花体 | Emoji |
|---|---|---|---|
| 题目 | Title Case | ✅ 仅易读型小体字（Unicode small caps），同账户保留 1 条纯文本对照 | ❌ |
| 正文 | Sentence case | ❌ 纯文本 | ✅ 开头 1–2 个，与钩子情绪配对，禁止堆砌（≥3 个 = 垃圾广告信号） |
| 描述 | Sentence case | ❌ | ❌ |
| 视频字幕 | ALL CAPS，3–7 词 | ❌（低分辨率压缩后糊） | ❌ 字幕内不用 |

- 花体转换：题目整体转 small caps（ᴀ ʙ ᴄ…），正文和描述永远纯文本。
- Emoji 配对：悬念→👀😳；情感→❤️✨；直给/趋势→🔥⚡️；禁止任何性暗示类 Emoji。
- 国旗 Emoji（🇺🇸🇩🇪🇫🇷🇮🇹🇳🇱🇪🇸）仅用于分国别测试时加在正文开头；Windows 预览显示字母属正常，手机端是真国旗。

## 合规黑名单（每个词出现在交付里 = 生产事故）

- 禁词：undress / any pose / anyway you want / pick any character / make her + 动词，及一切同义表达
- 禁字眼：AI（全文案、预填消息、可见位都不出现，防与 Meta 自动检测双重打标）
- 禁句式：个人属性间接暗示（"If you've been…" / "We understand your pain" 类共情钩子）
- 禁声明：用户量、价格承诺、效果保证
- 叙事主语永远是「你的照片 / 一张图片」，零人物支配感
- 欧洲版额外注意：趋势宣称（"Everyone's using"）在欧是重点盯防句式，拒审时备用题目 "Try The Photo Effect"

## 交付格式（用户已确认的固定格式）

每组之间用 `━━ 第 N 组（角度）━━` 分隔，字段值用反引号包裹：

```text
━━ 第 1 组（悬念）━━
```

`题目: ᴍᴀᴋᴇ ᴀɴʏ ᴘʜᴏᴛᴏ ᴍᴏᴠᴇ （plain: Make Any Photo Move）`

`正文: 👀 Upload a photo. Watch it come to life in seconds 😳`

`描述: Photo Animation, Made Simple`

视频字幕钩子：`I MADE HER PHOTO MOVE 😳 THEN IT BLINKED… THIS PHOTO IS NOT A PHOTO WAIT FOR IT…`

钩子以每批 4–5 条、空格分隔的 ALL CAPS 批次给出（喂视频模型用）。素材首帧在组间错开人物/场景/服装。

## 支持文件

- `hooks-library.md`：6 角度钩子库 + 标准三件套模板
- `video-prompts.md`：视频模型提示词模板与人物变体矩阵
- `checklist.md`：上线前最终检查单

## 本地化与受众

- 通用版 = 英语载体跑全欧；分国别时先国旗 Emoji 测 CTR，胜出国再上当地语言全文案（德/法全套可按本技能纪律衍生）。
- 受众定位（ad set 层，不在文案层体现）：北美（US/CA）+ 欧洲（UK/DE/FR/IT/NL/ES/BE/AT/CH/SE/NO/DK/FI/IE/PT），男 25–65，broad 起步交 Advantage+，广告层级只靠素材钩子分人群。
