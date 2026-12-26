from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ASSETS = Path("assets")
W, H = 1920, 1080

def load_font(size, bold=False):
    candidates = [
        r"C:\Windows\Fonts\segoeuib.ttf" if bold else r"C:\Windows\Fonts\segoeui.ttf",
        r"C:\Windows\Fonts\arialbd.ttf" if bold else r"C:\Windows\Fonts\arial.ttf",
    ]
    for p in candidates:
        if Path(p).exists():
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()

def round_corners(im: Image.Image, radius: int) -> Image.Image:
    im = im.convert("RGBA")
    mask = Image.new("L", im.size, 0)
    d = ImageDraw.Draw(mask)
    d.rounded_rectangle((0, 0, im.size[0], im.size[1]), radius=radius, fill=255)
    im.putalpha(mask)
    return im

def add_glow_card(canvas, img_path, x, y, tw, th, radius=24, border_color=(255, 255, 255, 48)):
    im = Image.open(img_path).convert("RGBA").resize((tw, th), Image.Resampling.LANCZOS)
    im = round_corners(im, radius)
    shadow = Image.new("RGBA", (tw + 60, th + 60), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    sd.rounded_rectangle((30, 30, tw + 30, th + 30), radius=radius, fill=(0, 0, 0, 175))
    shadow = shadow.filter(ImageFilter.GaussianBlur(22))
    canvas.alpha_composite(shadow, (x - 30, y - 22))
    canvas.alpha_composite(im, (x, y))
    ov = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    ImageDraw.Draw(ov).rounded_rectangle((x, y, x + tw, y + th), radius=radius, outline=border_color, width=2)
    canvas.alpha_composite(ov)

base = Image.new("RGBA", (W, H), (7, 13, 18, 255))
glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
gd = ImageDraw.Draw(glow)
gd.ellipse((-260, -180, 920, 940), fill=(20, 180, 128, 75))
gd.ellipse((1120, -240, 2180, 840), fill=(109, 40, 217, 120))
gd.ellipse((700, 480, 1520, 1280), fill=(34, 211, 238, 45))
glow = glow.filter(ImageFilter.GaussianBlur(120))
canvas = Image.alpha_composite(base, glow)

overlay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
d = ImageDraw.Draw(overlay)

f_title = load_font(72, bold=True)
f_sub = load_font(23, bold=False)
f_badge = load_font(17, bold=True)

# SonicWave emblem
d.ellipse((86, 62, 138, 114), fill=(34, 229, 139, 255))
d.arc((98, 76, 126, 100), start=205, end=335, fill=(6, 18, 20, 255), width=4)
d.arc((100, 84, 124, 106), start=205, end=335, fill=(6, 18, 20, 255), width=3)
d.arc((103, 92, 121, 110), start=210, end=330, fill=(6, 18, 20, 255), width=3)
d.text((156, 73), "SONICWAVE", font=load_font(26, bold=True), fill=(34, 229, 139, 255))

d.text((86, 146), "Your Music. Your Mood.\nYour World.", font=f_title, fill=(255, 255, 255, 255), spacing=6)
d.text((86, 326), "Full-stack streaming  •  Hybrid ML engine  •  Web Audio visualizer", font=f_sub, fill=(203, 213, 225, 225))

pills = ["Next.js 15", "FastAPI + ML", "148 Tracks", "35-Table RLS", "Web Audio DSP"]
px = 86
for label in pills:
    bw = int(d.textlength(label, font=f_badge)) + 30
    d.rounded_rectangle((px, 386, px + bw, 424), radius=19, fill=(14, 32, 38, 210), outline=(34, 229, 139, 130), width=1)
    d.text((px + 15, 395), label, font=f_badge, fill=(74, 222, 128, 255))
    px += bw + 12

canvas.alpha_composite(overlay)

# Real verified screenshots mosaic
add_glow_card(canvas, ASSETS / "home-hero-desktop.png", 86, 470, 875, 545, radius=24, border_color=(34, 229, 139, 115))
add_glow_card(canvas, ASSETS / "discover.png", 1004, 150, 560, 350, radius=20)
add_glow_card(canvas, ASSETS / "analytics.png", 1004, 534, 560, 350, radius=20)
add_glow_card(canvas, ASSETS / "mobile-home.png", 1598, 220, 254, 550, radius=30, border_color=(167, 139, 250, 145))

footer_ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
ImageDraw.Draw(footer_ov).text((1004, 922), "B.Tech CSE Major Project  •  github.com/Codewizard1312/sonicwave", font=load_font(20, bold=False), fill=(148, 163, 184, 220))
canvas.alpha_composite(footer_ov)

out = ASSETS / "sonicwave-portfolio-thumbnail.png"
canvas.convert("RGB").save(out, "PNG", optimize=True)
print(f"Regenerated {out} ({W}x{H}, {out.stat().st_size} bytes)")
