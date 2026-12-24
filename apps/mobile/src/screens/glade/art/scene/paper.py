"""Makes paper.png, which lies over the whole scene: the tooth of the paper, pigment settled in its
hollows, and the edges where a wet wash dried. Run `python3 paper.py` (needs numpy and Pillow).
"""

from pathlib import Path

import numpy as np
from PIL import Image

W, H = 1170, 840  # 780 x 560, VIEW in anchors.ts, half as fine again
S = W / 780
rng = np.random.default_rng(11)
fy, fx = np.fft.fftfreq(H)[:, None], np.fft.rfftfreq(W)[None, :]


def noise(size):
    soft = np.exp(-2 * (np.pi * size * S) ** 2 * (fx**2 + fy**2))
    a = np.fft.irfft2(np.fft.rfft2(rng.standard_normal((H, W))) * soft, (H, W))
    return (a - a.mean()) / a.std()


bump = noise(.45) + .5 * noise(.9)
tooth = np.roll(bump, (1, 1), (0, 1)) - bump
tooth /= tooth.std()
pool = noise(26) + .6 * noise(9)
grains = np.clip(-noise(.8) - .3 - .35 * pool, 0, 3)
wet = noise(46) + .32 * noise(14) + .08 * noise(4)
slope = np.hypot(*np.gradient(wet)) + 1e-4


def dried(level):
    """A line where the paint stopped: crisp on the outside, soft on the inside."""
    d = np.clip((wet - level) / slope / S, -20, 60)
    return np.where(d > 0, np.exp(-d / 5), np.exp(d / .7)) * np.clip(noise(30) * .5 + .45, 0, 1)


v = .02 - .02 * tooth - .04 * grains - .04 * pool - .08 * (dried(.5) + dried(-.7))
# Sixteen inks: eight strengths of shadow, eight of bare paper. Small enough to ship.
TOP = .27
step = np.clip(np.round(np.abs(v) / TOP * 7), 0, 7).astype(np.uint8)
im = Image.fromarray(np.where(v < 0, step, step + 8).astype(np.uint8), "P")
im.putpalette([58, 66, 60] * 8 + [255, 250, 236] * 8)
strength = bytes(round(i / 7 * TOP * 255) for i in range(8))
im.save(Path(__file__).with_name("paper.png"), transparency=strength * 2, optimize=True, bits=4)
