"""Reads a logo file of an issuer as (RGB array from 0 to 1, flat ground colour)."""
import numpy as np
from PIL import Image

W = 400
_y, _x = np.mgrid[0:W, 0:W]
_far = np.minimum.reduce([_y, _x, W - 1 - _y, W - 1 - _x])  # distance to the nearest edge
_along = np.where((_far == _y) | (_far == W - 1 - _y), _x, _y)
# xStocks draws four darker triangles into every logo, one at each edge.
NOTCH = (_far < 65) & (np.abs(_along - (W - 1) / 2) < 65 - _far)


def read_xstocks(path):
    a = np.asarray(Image.open(path).convert("RGB").resize((W, W)), np.float32) / 255
    ground = np.median(np.concatenate([a[2:8, 2:60], a[2:8, -60:-2], a[-8:-2, 2:60], a[-8:-2, -60:-2]]).reshape(-1, 3), 0)
    corners = [np.median(a[y : y + 6, x : x + 6].reshape(-1, 3), 0) for y in (3, -9) for x in (3, -9)]
    if np.abs(np.stack(corners) - ground).max() > 0.05:
        return flatten(a, corners, ground)
    dark = np.median(np.stack([a[4, 200], a[395, 200], a[200, 4], a[200, 395]]), 0)
    ratio = np.clip(dark / np.maximum(ground, 1e-3), 0.05, 1)
    a = a.copy()
    p = a[NOTCH]
    # Only the plain triangle goes. Where a logo runs over it, its own pixels stay.
    is_plain = np.abs(p - dark).max(-1) < 0.05
    lifted = np.where(np.abs(p / ratio - ground).max(-1, keepdims=True) < 0.10, ground, p)
    a[NOTCH] = np.where(is_plain[:, None], ground, lifted)
    # The slanted sides are smoothed into the ground, so clear the pixels right next to them too.
    seam = np.zeros((W, W), bool)
    for d in (-3, -2, -1, 1, 2, 3):
        for axis in (0, 1):
            seam |= np.roll(NOTCH, d, axis) != NOTCH
    between = np.abs(a - ground).max(-1) <= np.abs(dark - ground).max() + 0.02
    line = np.abs((a - ground) - (dark - ground) * (((a - ground) @ (dark - ground)) / max(((dark - ground) ** 2).sum(), 1e-6))[..., None]).max(-1) < 0.03
    a[seam & between & line] = ground
    return a, ground


def flatten(a, corners, ground):
    """A ground that fades from corner to corner becomes one colour, so the glass does the shading."""
    v, u = (_y / (W - 1))[..., None], (_x / (W - 1))[..., None]
    fade = (corners[0] * (1 - u) + corners[1] * u) * (1 - v) + (corners[2] * (1 - u) + corners[3] * u) * v
    a = a - fade + ground
    seam = (_far < 68) & (np.abs(_along - (W - 1) / 2) < 68 - _far)
    a[seam] = ground
    a[np.abs(a - ground).max(-1) < 0.07] = ground
    return np.clip(a, 0, 1), ground


def read_ondo(path):
    """Ondo puts a rounded square of 112 pixels on a pale disc. Only the square is used."""
    a = np.asarray(Image.open(path).convert("RGB").resize((160, 160)), np.float32) / 255
    a = a[25:135, 25:135].copy()
    n = a.shape[0]
    ground = np.median(np.concatenate([a[2, 30:-30], a[-3, 30:-30], a[30:-30, 2], a[30:-30, -3]]), 0)
    y, x = np.mgrid[0:n, 0:n]
    cx, cy = np.clip(x, 24, n - 25), np.clip(y, 24, n - 25)
    a[np.hypot(x - cx, y - cy) > 22] = ground
    a[[0, 1, -1, -2]] = ground
    a[:, [0, 1, -1, -2]] = ground
    big = Image.fromarray((a * 255).astype(np.uint8)).resize((440, 440), Image.LANCZOS)
    return np.asarray(big, np.float32) / 255, ground
