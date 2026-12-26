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
    # Soft drop shadow
    shadow = Image.new("RGBA", (tw + 60, th + 60), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    sd.rounded_rectangle((30, 30, tw + 30, th + 30), radius=radius, fill=(0, 0, 0, 175))
    shadow = shadow.filter(ImageFilter.GaussianBlur(22))
    canvas.alpha_composite(shadow, (x - 30, y - 22))
    canvas.alpha_composite(im, (x, y))
    d = ImageDraw.Draw(canvas)
    d.rounded_rectangle((x, y, x + tw, y + th), radius=radius, outline=border_color, width=2)

# Dark obsidian + emerald + electric violet ambient background
base = Image.new("RGBA", (W, H), (7, 13, 18, 255))
glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
gd = ImageDraw.Draw(glow)
gd.ellipse((-260, -180, 920, 940), fill=(20, 180, 128, 70))
gd.ellipse((1120, -240, 2180, 840), fill=(109, 40, 217, 115))
gd.ellipse((700, 480, 1520, 1280), fill=(34, 211, 238, 45))
glow = glow.filter(ImageFilter.GaussianBlur(120))
canvas = Image.alpha_composite(base, glow)

d = ImageDraw.Draw(canvas)

# Subtle brand pill & typography header
f_kicker = load_font(20, bold=True)
f_title = load_font(78, bold=True)
f_sub = load_font(27, bold=False)
f_badge = load_font(18, bold=True)

# SonicWave emblem circle
d.ellipse((86, 62, 138, 114), fill=(34, 229, 139, 255))
d.arc((98, 76, 126, 100), start=205, end=335, fill=(6, 18, 20, 255), width=4)
d.arc((100, 84, 124, 106), start=205, end=335, fill=(6, 18, 20, 255), width=3)
d.arc((103, 92, 121, 110), start=210, end=330, fill=(6, 18, 20, 255), width=3)

d.text((156, 74), "SONICWAVE", font=load_font(26, bold=True), fill=(34, 229, 139, 255))
d.text((86, 146), "Your Music. Your Mood.\nYour World.", font=f_title, fill=(255, 255, 255, 255), spacing=6)
d.text((86, 336), "Full-stack music streaming • Hybrid ML recommendations • Real-time audio visualizer", font=f_sub, fill=(203, 213, 225, 220))

# Feature pills
pills = ["Next.js 15", "FastAPI + ML", "148 Playable Tracks", "35-Table RLS Schema", "Web Audio DSP"]
px = 86
for label in pills:
    bw = int(d.textlength(label, font=f_badge)) + 34
    d.rounded_rectangle((px, 400, px + bw, 442), radius=21, fill=(255, 255, 255, 18), outline=(34, 229, 139, 95), width=1)
    d.text((px + 17, 410), label, font=f_badge, fill=(226, 232, 240, 245))
    px += bw + 14

# Real verified screenshots mosaic
add_glow_card(canvas, ASSETS / "home-hero-desktop.png", 86, 482, 880, 540, radius=24, border_color=(34, 229, 139, 110))
add_glow_card(canvas, ASSETS / "discover.png", 1004, 150, 560, 350, radius=20)
add_glow_card(canvas, ASSETS / "analytics.png", 1004, 534, 560, 350, radius=20)
add_glow_card(canvas, ASSETS / "mobile-home.png", 1598, 220, 254, 550, radius=30, border_color=(167, 139, 250, 140))

# Footer watermark
d.text((1004, 922), "B.Tech CSE Major Project  •  github.com/Codewizard1312/sonicwave", font=load_font(20, bold=False), fill=(148, 163, 184, 210))

out = ASSETS / "sonicwave-portfolio-thumbnail.png"
canvas.convert("RGB").save(out, "PNG", optimize=True)
print(f"Generated {out} ({W}x{H}, {out.stat().st_size} bytes)")
