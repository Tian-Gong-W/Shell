#!/usr/bin/env python3
"""生成广告视频覆盖素材: 9:16 首帧、角标卡、红箭头、字幕 PNG。

用法:
  python3 make_assets.py <photo> <outdir> [--hooks "H1" "H2" ...]
输出到 outdir: gen_first.png / pip.png / arrow.png / cap_1.png ...
"""
import argparse
import math
import os

from PIL import Image, ImageDraw, ImageFilter, ImageFont

FONT_PATH = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
SMALL_CAPS = {'A':'ᴀ','B':'ʙ','C':'ᴄ','D':'ᴅ','E':'ᴇ','F':'ꜰ','G':'ɢ','H':'ʜ','I':'ɪ','J':'ᴊ','K':'ᴋ','L':'ʟ','M':'ᴍ','N':'ɴ','O':'ᴏ','P':'ᴘ','Q':'Q','R':'ʀ','S':'ꜱ','T':'ᴛ','U':'ᴜ','V':'ᴠ','W':'ᴡ','X':'x','Y':'ʏ','Z':'ᴢ'}


def to_smallcaps(s: str) -> str:
    """题目花体转换（文案用；逐字符映射，勿用码点偏移）。"""
    return ''.join(SMALL_CAPS.get(c.upper(), c) if c.isalpha() else c for c in s)


def make_keyframe(src: str, out: str) -> None:
    im = Image.open(src).convert("RGB")
    w, h = im.size
    tw = int(h * 9 / 16)
    if tw > w:  # 源图比 9:16 更方 → 裁高保脸
        th = int(w * 16 / 9)
        top = max((h - th) // 2, 0)
        crop = im.crop((0, top, w, top + th))
    else:
        left = min(max((w - tw) // 2 + 40, 0), w - tw)  # +40 让脸略偏右
        crop = im.crop((left, 0, left + tw, h))
    crop.resize((1080, 1920), Image.LANCZOS).save(out)


def make_card(src: str, out: str) -> None:
    photo = Image.open(src).convert("RGB").crop((120, 0, 960, 1100)).resize((264, 344), Image.LANCZOS)
    pad = 28
    card = Image.new("RGBA", (264 + pad * 2, 344 + pad * 2), (0, 0, 0, 0))
    shadow = Image.new("RGBA", card.size, (0, 0, 0, 0))
    ImageDraw.Draw(shadow).rectangle([pad - 8, pad - 8, pad + 272, pad + 352], fill=(0, 0, 0, 110))
    card = Image.alpha_composite(card, shadow.filter(ImageFilter.GaussianBlur(10)))
    d = ImageDraw.Draw(card)
    d.rectangle([pad - 10, pad - 10, pad + 274, pad + 354], fill=(255, 255, 255, 255))
    card.paste(photo, (pad, pad))
    card.save(out)


def make_arrow(out: str) -> None:
    w, h, s = 420, 330, 3
    ar = Image.new("RGBA", (w * s, h * s), (0, 0, 0, 0))
    d = ImageDraw.Draw(ar)
    pts = [(60 + t / 40 * (w * s - 260), 60 + (t / 40) ** 1.7 * (h * s - 200)) for t in range(41)]
    ex, ey = pts[-1]
    ang = math.atan2(ey - pts[-3][1], ex - pts[-3][0])
    for width, color, scale in ((66, (255, 255, 255, 255), 1.25), (44, (220, 32, 32, 255), 1.0)):
        d.line(pts, fill=color, width=width, joint="curve")
        for x, y in pts[::4]:
            d.ellipse([x - width / 2, y - width / 2, x + width / 2, y + width / 2], fill=color)
        head = [(ex, ey)]
        for a in (150, -150):
            head.append((ex + 120 * scale * math.cos(ang + math.radians(a)),
                         ey + 120 * scale * math.sin(ang + math.radians(a))))
        d.polygon(head, fill=color)
    ar.resize((w, h), Image.LANCZOS).save(out)


def make_caption(text: str, out: str, size: int = 62) -> None:
    font = ImageFont.truetype(FONT_PATH, size)
    img = Image.new("RGBA", (1080, 220), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    bb = d.textbbox((0, 0), text, font=font)
    x = (1080 - (bb[2] - bb[0])) / 2 - bb[0]
    y = (220 - (bb[3] - bb[1])) / 2 - bb[1]
    for dx in range(-6, 7, 3):
        for dy in range(-6, 7, 3):
            if dx * dx + dy * dy <= 42:
                d.text((x + dx, y + dy), text, font=font, fill=(0, 0, 0, 255))
    d.text((x, y), text, font=font, fill=(255, 255, 255, 255))
    img.save(out)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("photo", help="原始照片路径")
    ap.add_argument("outdir", help="输出目录")
    ap.add_argument("--hooks", nargs="*", default=[], help="字幕钩子（ALL CAPS 3-7 词），每条生成一个 cap_N.png")
    args = ap.parse_args()

    os.makedirs(args.outdir, exist_ok=True)
    make_keyframe(args.photo, os.path.join(args.outdir, "gen_first.png"))
    make_card(args.photo, os.path.join(args.outdir, "pip.png"))
    make_arrow(os.path.join(args.outdir, "arrow.png"))
    for i, hook in enumerate(args.hooks, 1):
        make_caption(hook, os.path.join(args.outdir, f"cap_{i}.png"))
        print(f"cap_{i}.png <- {hook}")
    print("assets ready:", args.outdir)


if __name__ == "__main__":
    main()
