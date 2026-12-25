from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
BUILD_DIR = ROOT / "build"
PUBLIC_DIR = ROOT / "public"
ANDROID_RES = ROOT / "android" / "app" / "src" / "main" / "res"

BUILD_DIR.mkdir(parents=True, exist_ok=True)
PUBLIC_DIR.mkdir(parents=True, exist_ok=True)


def render_icon(size: int, round_mask: bool = False) -> Image.Image:
    # Supersample 4x for razor-sharp anti-aliased rings.
    scale = 4
    S = size * scale
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    # Background shape (Apple squircle / circle for round Android icon)
    pad = 0 if round_mask else int(S * 0.0)
    bg_color = (16, 16, 15, 255)  # #10100F warm obsidian
    card_color = (23, 22, 20, 255)  # #171614

    if round_mask:
        draw.ellipse([pad, pad, S - pad, S - pad], fill=bg_color)
        inner_pad = int(S * 0.04)
        draw.ellipse(
            [inner_pad, inner_pad, S - inner_pad, S - inner_pad],
            fill=card_color,
            outline=(255, 255, 255, 24),
            width=max(1, int(S * 0.008)),
        )
    else:
        radius = int(S * 0.225)
        draw.rounded_rectangle([pad, pad, S - pad, S - pad], radius=radius, fill=bg_color)
        inner_pad = int(S * 0.045)
        draw.rounded_rectangle(
            [inner_pad, inner_pad, S - inner_pad, S - inner_pad],
            radius=int(radius * 0.85),
            fill=card_color,
            outline=(255, 255, 255, 24),
            width=max(1, int(S * 0.008)),
        )

    cx, cy = S / 2, S / 2

    def draw_ring_arc(r: float, width: float, start_deg: float, end_deg: float, color: tuple[int, int, int, int]):
        bbox = [cx - r, cy - r, cx + r, cy + r]
        draw.arc(bbox, start=start_deg, end=end_deg, fill=color, width=int(width))
        # Rounded endcaps
        import math
        for deg in (start_deg, end_deg):
            rad = math.radians(deg)
            # PIL arc angles run clockwise from 3 o'clock
            ex = cx + r * math.cos(rad)
            ey = cy + r * math.sin(rad)
            cap = width * 0.49
            draw.ellipse([ex - cap, ey - cap, ex + cap, ey + cap], fill=color)

    # Outer track + brushed brass progress arc (#D49A4A)
    outer_r = S * 0.30
    outer_w = S * 0.078
    draw.ellipse(
        [cx - outer_r, cy - outer_r, cx + outer_r, cy + outer_r],
        outline=(239, 236, 230, 26),
        width=int(outer_w),
    )
    draw_ring_arc(outer_r, outer_w, -90, 185, (212, 154, 74, 255))

    # Inner track + muted sage progress arc (#5EA87A)
    inner_r = S * 0.175
    inner_w = S * 0.072
    draw.ellipse(
        [cx - inner_r, cy - inner_r, cx + inner_r, cy + inner_r],
        outline=(239, 236, 230, 20),
        width=int(inner_w),
    )
    draw_ring_arc(inner_r, inner_w, -90, 145, (94, 168, 122, 255))

    return img.resize((size, size), Image.Resampling.LANCZOS)


def main():
    icon_512 = render_icon(512)
    icon_512.save(BUILD_DIR / "icon.png")
    icon_512.save(PUBLIC_DIR / "icon-512.png")

    icon_192 = render_icon(192)
    icon_192.save(PUBLIC_DIR / "icon-192.png")

    # Multi-size Windows ICO
    icon_512.save(
        BUILD_DIR / "icon.ico",
        format="ICO",
        sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)],
    )

    # Update Android mipmap launcher icons if project exists
    if ANDROID_RES.exists():
        densities = {
            "mipmap-mdpi": 48,
            "mipmap-hdpi": 72,
            "mipmap-xhdpi": 96,
            "mipmap-xxhdpi": 144,
            "mipmap-xxxhdpi": 192,
        }
        fg_densities = {
            "mipmap-mdpi": 108,
            "mipmap-hdpi": 162,
            "mipmap-xhdpi": 216,
            "mipmap-xxhdpi": 324,
            "mipmap-xxxhdpi": 432,
        }
        for folder, px in densities.items():
            target = ANDROID_RES / folder
            target.mkdir(parents=True, exist_ok=True)
            render_icon(px, round_mask=False).save(target / "ic_launcher.png")
            render_icon(px, round_mask=True).save(target / "ic_launcher_round.png")
        for folder, px in fg_densities.items():
            target = ANDROID_RES / folder
            target.mkdir(parents=True, exist_ok=True)
            # Adaptive foreground icon with safe-zone padding
            fg = Image.new("RGBA", (px, px), (0, 0, 0, 0))
            inner = render_icon(int(px * 0.62), round_mask=True)
            offset = (px - inner.width) // 2
            fg.paste(inner, (offset, offset), inner)
            fg.save(target / "ic_launcher_foreground.png")
        print(f"Updated Android launcher icons in {ANDROID_RES}")

    print("Generated icons in build/ and public/")


if __name__ == "__main__":
    main()
