"""Draws one glass coin around a logo: a tinted lens with a thick round rim, lit by two soft boxes.

Everything that is the same for every coin (shape, normals, reflections) is computed once. A coin then only
costs a few array operations, so all of them are drawn in about a minute.
"""
import numpy as np
from PIL import Image, ImageFilter

SIZE = 192  # pixels of a finished coin
N = SIZE * 2  # drawn at double size, then scaled down
FACE = 0.79  # where the rim starts, as a share of the radius
LOGO = 0.60  # how far a logo may reach

yy, xx = np.mgrid[0:N, 0:N].astype(np.float32)
R = N / 2 - 3
X, Y = (xx - (N - 1) / 2) / R, (yy - (N - 1) / 2) / R
r = np.hypot(X, Y)


def step(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


# The slope of the glass along the radius: a gentle dome in the middle, a half round rim outside.
across = np.clip((r - FACE) / (1 - FACE), 0, 1) * 2 - 1  # -1 at the inner edge of the rim, 1 at the outer
slope = np.where(r < FACE, 0.30 * (r / FACE) ** 2, across / np.sqrt(1.06 - across**2) * 0.9)
unit = np.stack([X, Y], -1) / np.maximum(r, 1e-6)[..., None]
normal = np.dstack([unit * slope[..., None], np.ones_like(r)])
normal /= np.linalg.norm(normal, axis=-1, keepdims=True)
mirror = 2 * normal[..., 2:] * normal - np.array([0, 0, 1], np.float32)

ALPHA = np.clip((1 - r) * R + 0.5, 0, 1)
RIM = step(FACE - 0.012, FACE + 0.012, r)
CREASE = np.exp(-(((r - FACE) / 0.020) ** 2))
FRESNEL = 0.04 + 0.96 * (1 - normal[..., 2]) ** 4


def soft_box(direction, up, width, height, blur):
    """How much of a rectangular light the glass mirrors at each pixel."""
    d = np.array(direction, np.float32)
    d /= np.linalg.norm(d)
    side = np.cross(up, d)
    side /= np.linalg.norm(side)
    top = np.cross(d, side)
    ahead = np.maximum(mirror @ d, 1e-3)
    u, v = np.abs(mirror @ side / ahead), np.abs(mirror @ top / ahead)
    return step(width + blur, width - blur, u) * step(height + blur, height - blur, v) * (mirror @ d > 0)


KEY = soft_box((-0.55, -0.95, 0.75), (0, 0, 1), 0.62, 0.30, 0.05)
STRIP = soft_box((0.95, 0.25, 0.55), (0, 0, 1), 0.34, 0.10, 0.04)
WINDOW = soft_box((-0.26, -0.42, 1.0), (0, 1, 0), 0.60, 0.20, 0.03) * (1 - RIM)
FLOOR = step(-0.1, 1.0, Y * 0.92 + X * 0.38)  # light that went through the glass and gathers at the far side
CAUSTIC = np.exp(-(((r - 0.70) / 0.085) ** 2)) * FLOOR**2 * (1 - RIM)
RIM_GLOW = np.exp(-((across - 0.05) ** 2) / 0.22) * FLOOR**1.5 * RIM
# Glass bends what lies under it, a little more towards the edge.
BEND = 1 + 0.10 * np.clip(r / FACE, 0, 1) ** 4
SU, SV = X * BEND, Y * BEND


def luma(c):
    return float(np.dot(c, (0.2126, 0.7152, 0.0722)))


def sample(image, u, v):
    """Bilinear lookup; `image` is h x w x channels."""
    h, w = image.shape[:2]
    u, v = np.clip(u, 0, w - 1.001), np.clip(v, 0, h - 1.001)
    x0, y0 = u.astype(int), v.astype(int)
    fx, fy = (u - x0)[..., None], (v - y0)[..., None]
    return (image[y0, x0] * (1 - fx) + image[y0, x0 + 1] * fx) * (1 - fy) + (
        image[y0 + 1, x0] * (1 - fx) + image[y0 + 1, x0 + 1] * fx
    ) * fy


def ink(logo, ground):
    """How far each pixel is from the ground colour, 0 to 1."""
    return np.clip((np.abs(logo - ground).max(-1) - 0.03) / 0.16, 0, 1)


def main_colour(logo, mask):
    """The most common strong colour of a logo that stands on white."""
    pixels = logo[mask > 0.9]
    if len(pixels) == 0:
        return np.array([0.6, 0.64, 0.72], np.float32)
    strength = pixels.max(-1) - pixels.min(-1)
    vivid = pixels[strength > 0.25]
    pixels = vivid if len(vivid) > 0.04 * len(pixels) else pixels
    keys = (pixels * 7.99).astype(int) @ (64, 8, 1)
    return pixels[keys == np.bincount(keys).argmax()].mean(0)


def blur(a, radius):
    image = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))
    return np.asarray(image.filter(ImageFilter.GaussianBlur(radius)), np.float32) / 255


def draw(logo, ground):
    """`logo` is an RGB array from 0 to 1 on a flat `ground` colour."""
    ground = np.asarray(ground, np.float32)
    mask = ink(logo, ground)
    ys, xs = np.nonzero(mask > 0.5)
    h, w = mask.shape
    if len(xs):
        cx, cy = (xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2
        reach = np.sqrt((xs - cx) ** 2 + (ys - cy) ** 2).max()
    else:
        cx, cy, reach = w / 2, h / 2, w / 3
    scale = max(reach / LOGO, 0.30 * w)  # source pixels per radius; tiny marks do not get blown up
    # A logo that is itself a filled square or disc may come closer to the rim.
    u, v = cx + SU * scale, cy + SV * scale
    inside = ((u > 0) & (u < w - 1) & (v > 0) & (v < h - 1))[..., None]
    padded = np.dstack([logo, mask])
    face = np.where(inside, sample(padded, u, v), np.append(ground, 0))
    mark, colours = np.clip(face[..., 3], 0, 1), face[..., :3]

    light = luma(ground)
    pale = light > 0.80 and ground.max() - ground.min() < 0.12
    accent = main_colour(logo, mask) if pale else ground
    if pale:
        glass = np.array([0.955, 0.965, 0.985], np.float32)
        colours = glass + (colours - ground) * mark[..., None]
    else:
        glass = np.maximum(ground, 0.055)  # black glass still shows some light
    rim = accent * 0.80 + 0.20 * np.array([1, 1, 1]) if luma(accent) < 0.75 else accent * 0.94
    if luma(accent) < 0.06:
        rim = np.array([0.20, 0.20, 0.23], np.float32)

    out = np.where(pale, 1.0, 0.90) * np.ones((N, N, 1), np.float32) * glass
    out = out * (1.0 - 0.10 * step(0.2, -0.8, Y)[..., None] * (0 if pale else 1))
    out += (np.clip(glass * 1.25 + 0.22, 0, 1) - out) * (0.85 * CAUSTIC)[..., None]
    if pale:
        out += (accent - out) * (0.16 * np.exp(-(((r - FACE) / 0.11) ** 2)))[..., None]

    # The mark sits inside the glass: it throws a soft shadow and has a lit top edge.
    shadow = np.roll(blur(mark, 5), (6, 3), (0, 1)) * (1 - mark)
    out *= 1 - (0.30 if light > 0.12 else 0.5) * shadow[..., None]
    out = out * (1 - mark[..., None]) + colours * mark[..., None]
    edge = np.clip(mark - np.roll(mark, (2, 1), (0, 1)), 0, 1)
    low = np.clip(mark - np.roll(mark, (-2, -1), (0, 1)), 0, 1)
    out += (1 - out) * (0.55 * edge)[..., None]
    out *= 1 - 0.22 * low[..., None]

    ring = rim * (0.86 + 0.14 * (1 - np.abs(across)))[..., None]
    ring = ring + (np.clip(rim * 0.7 + 0.42, 0, 1) - ring) * (0.75 * RIM_GLOW)[..., None]
    ring *= 1 - 0.34 * step(0.80, 1.0, across)[..., None] * (1 - 0.6 * FLOOR)[..., None]
    out = out * (1 - RIM[..., None]) + ring * RIM[..., None]
    out *= 1 - 0.30 * CREASE[..., None] * (1 - 0.75 * FLOOR)[..., None]
    out += (1 - out) * (0.45 * CREASE * FLOOR)[..., None]

    shine = np.clip(0.95 * KEY * RIM + 0.62 * STRIP * RIM + 0.20 * WINDOW + 0.35 * FRESNEL * RIM, 0, 1)
    out += (1 - out) * shine[..., None]
    alpha = ALPHA * (1 - 0.10 * RIM * (1 - shine))
    coin = np.dstack([np.clip(out, 0, 1), alpha])
    return Image.fromarray((coin * 255 + 0.5).astype(np.uint8), "RGBA").resize((SIZE, SIZE), Image.LANCZOS)
