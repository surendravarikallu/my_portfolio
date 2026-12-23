"""Turns public/image.webp into the dot portrait used by the hero (public/portrait.bin).

Needs Python with numpy, opencv-python, scipy and Pillow. Run: python scripts/portrait.py [preview.png]
Each dot is three little-endian uint16 values: x, y and tone, each scaled to 0..65535.
The crop box and mask rectangle below are set by hand for the current photo.
"""
import sys

import cv2
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree

DOTS = 11000
LEFT, TOP, SIDE = 305, 120, 740

photo = np.array(Image.open("public/image.webp").convert("RGB"))[:, :, ::-1].copy()

# Separate the person from the background.
mask = np.full(photo.shape[:2], cv2.GC_BGD, np.uint8)
mask[145:1245, 270:1035] = cv2.GC_PR_BGD
hair = np.array([[492, 250], [510, 205], [560, 170], [640, 158], [700, 178], [745, 225], [755, 265], [738, 300], [740, 390], [700, 480], [600, 485], [550, 400], [500, 320]])
body = np.array([[560, 480], [715, 470], [930, 565], [985, 860], [1010, 1080], [420, 1200], [370, 900], [390, 560]])
cv2.fillPoly(mask, [body, hair], cv2.GC_PR_FGD)
for shape, keep in ((hair, 0.9), (body, 0.88)):
    middle = shape.mean(0)
    cv2.fillPoly(mask, [((shape - middle) * keep + middle).astype(np.int32)], cv2.GC_FGD)
cv2.grabCut(photo, mask, None, np.zeros((1, 65)), np.zeros((1, 65)), 5, cv2.GC_INIT_WITH_MASK)
person = np.where((mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)
count, labels, stats, _ = cv2.connectedComponentsWithStats(person)
person = (labels == 1 + np.argmax(stats[1:, cv2.CC_STAT_AREA])).astype(np.uint8) * 255
person = cv2.morphologyEx(person, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))

# The far cheek and ear and the thin glasses frame are too close to the background
# colours to be found automatically, so their edges are traced by hand.
cheek = np.array([[712, 318], [733, 318], [737, 329], [741, 342], [745, 333], [747, 320], [749, 323], [749, 336], [747, 351], [745, 365], [743, 373], [744, 380], [743, 386], [738, 390], [734, 397], [731, 409], [728, 420], [724, 432], [720, 443], [717, 451], [700, 451]])
rim = np.array([[728, 299], [734, 299], [739, 301], [742, 304], [744, 308], [745, 314], [745, 322], [745, 330], [743, 337], [740, 343], [735, 349], [728, 354], [718, 356]])
hinge = np.array([[745, 313], [754, 313]])
cv2.fillPoly(person, [cheek], 255)
frame = np.zeros_like(person)
cv2.polylines(frame, [rim, hinge], False, 255, 3, cv2.LINE_AA)
person = np.maximum(person, frame)

box = (slice(TOP, TOP + SIDE), slice(LEFT, LEFT + SIDE))
# Weighting red keeps skin and lips natural.
gray = np.clip(photo @ np.array([0.2, 0.25, 0.55]), 0, 255).astype(np.uint8)[box]
inside = cv2.GaussianBlur(person, (0, 0), 1.2)[box] / 255.0

# Lift the dark hair and suit so their folds still read on a dark page.
tone = cv2.createCLAHE(clipLimit=1.6, tileGridSize=(4, 4)).apply(gray) / 255.0
fine = cv2.GaussianBlur(gray, (0, 0), 1.0).astype(float) - cv2.GaussianBlur(gray, (0, 0), 7).astype(float)
tone = np.clip(tone * 0.92 + fine / 150.0, 0, 1)
rows, cols = np.mgrid[0:SIDE, 0:SIDE] / SIDE
fade = np.clip((1.0 - rows) / 0.32, 0, 1)
weight = (0.085 + tone**1.6) * inside * fade
face = np.exp(-(((cols - 0.45) / 0.19) ** 2 + ((rows - 0.31) / 0.24) ** 2))
weight *= 1 + 1.3 * face
weight *= 1 + 0.9 * frame[box] / 255.0

# Spread the dots evenly with weighted Voronoi relaxation.
rng = np.random.default_rng(7)
flat = weight.ravel() / weight.sum()
pixels = np.stack(np.unravel_index(np.arange(flat.size), weight.shape), 1).astype(np.float32)
used = flat > 0
pixels, mass = pixels[used], flat[used]
dots = pixels[rng.choice(len(pixels), DOTS, p=mass, replace=False)] + rng.random((DOTS, 2))
for _ in range(14):
    owner = cKDTree(dots).query(pixels, workers=4)[1]
    total = np.bincount(owner, mass, DOTS)
    for axis in (0, 1):
        moved = np.bincount(owner, mass * pixels[:, axis], DOTS)
        dots[:, axis] = np.where(total > 0, moved / np.maximum(total, 1e-12), dots[:, axis])

rng.shuffle(dots)
y, x = np.clip(dots, 0, SIDE - 1).T
level = np.clip((0.25 + 0.75 * tone[y.astype(int), x.astype(int)]) * (0.35 + 0.65 * fade[y.astype(int), x.astype(int)]), 0, 1)
np.round(np.stack([x / SIDE, y / SIDE, level], 1) * 65535).astype("<u2").tofile("public/portrait.bin")

if len(sys.argv) > 1:
    sheet = np.full((900, 900, 3), (15, 17, 17), np.uint8)
    for a, b, c in zip(x / SIDE * 900, y / SIDE * 900, level):
        cv2.circle(sheet, (int(a * 8), int(b * 8)), int(8 * (0.9 + 1.5 * c)), tuple(int(v * (0.35 + 0.65 * c)) for v in (221, 233, 239)), -1, cv2.LINE_AA, 3)
    cv2.imwrite(sys.argv[1], sheet)
