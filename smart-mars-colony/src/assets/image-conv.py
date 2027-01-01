from PIL import Image
from scipy import ndimage
import numpy as np
from pathlib import Path

script_dir = Path(__file__).resolve().parent
sheet = Image.open(script_dir / "big_sign.png").convert("RGBA")

visible = np.array(sheet)[:, :, 3] > 20  # non-transparent pixels

labels, _ = ndimage.label(ndimage.binary_dilation(visible, iterations=2))

for i, (rows, cols) in enumerate(ndimage.find_objects(labels)):
    sprite = sheet.crop((cols.start, rows.start, cols.stop, rows.stop))
    if sprite.width > 1:
        sprite.save(f"sprite_{i}.png")
