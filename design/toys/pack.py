"""Turns the renders in out/ into the pictures of the web app."""
import json, sys
from PIL import Image, ImageChops
P = sys.argv[1] + "/public/"
SHADOW = (58, 52, 70)

def put(im, name, q=88): im.save(P + name, quality=q, method=6)

def o(n):
    """The render, with its floor shadow made lighter and gone before the edge of the picture."""
    im = Image.open(f"out/{n}.png").convert("RGBA")
    alpha = im.getchannel("A")
    solid = alpha.point(lambda a: 255 if a > 235 else 0)
    w, h = im.size
    edge = Image.new("L", (w, 1)); edge.putdata([round(255 * min(1, min(x, w - 1 - x) / (w * 0.09))) for x in range(w)])
    down = Image.new("L", (1, h)); down.putdata([round(255 * min(1, (h - 1 - y) / (h * 0.05))) for y in range(h)])
    fade = ImageChops.multiply(edge.resize((w, h)), down.resize((w, h)))
    soft = ImageChops.multiply(alpha.point(lambda a: max(0, round((a - 40) * 0.8))), fade)
    # Only dark, half clear pixels are shadow. Light ones are the soft outline of a character.
    dark = im.convert("L").point(lambda v: 255 if v < 40 else 0)
    is_shadow = ImageChops.multiply(ImageChops.invert(solid), dark)
    tinted = Image.new("RGBA", (w, h), (*SHADOW, 0)); tinted.putalpha(soft)
    im.paste(tinted, (0, 0), is_shadow)
    return im

def card(n):
    bg = json.load(open(f"out/{n}.json"))["bg"]
    im = o(n)
    flat = Image.new("RGBA", im.size, (bg >> 16, bg >> 8 & 255, bg & 255, 255)); flat.alpha_composite(im)
    return flat.convert("RGB").resize((960, 496), Image.LANCZOS)

for n in ["cast", "trio", "hush-hi", "hush-shh", "hush-yay", "hush-look", "hush-wrap", "givers", "opens", "jump", "mail", "gift", "star", "heart", "coin", "coin-mint"]: put(o(n), f"toys/{n}.webp")
def strip(n, frames=7):
    """The frames of a moving toy beside each other."""
    ims = [o(f"live-{n}-{i}") for i in range(frames)]
    w, h = ims[0].size
    whole = Image.new("RGBA", (w * frames, h))
    for i, im in enumerate(ims): whole.paste(im, (w * i, 0))
    put(whole, f"toys/live-{n}.webp", 82)

for n in ["cast", "trio", "hush-hi", "hush-shh", "hush-yay", "hush-look", "hush-wrap", "jump", "mail"]: strip(n)
for n in ["gift-base", "gift-lid"]: put(o(n), f"{n}.webp")
c = Image.new("RGBA", (1600, 400))
for i, n in enumerate(["apple", "nvidia", "tesla", "microsoft"]): c.paste(o("stock-" + n), (400 * i, 0))
put(c, "coins.webp")
c = Image.new("RGB", (960, 1984))
for i, n in enumerate(["birthday", "new-year", "wedding", "thanks"]): c.paste(card("card-" + n), (0, 496 * i))
put(c, "cards.webp", 86)
