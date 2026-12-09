# Hoja de contacto de out/stills: python3 tools/sheet.py salida.jpg [columnas]
import sys, glob, os
from PIL import Image, ImageDraw
fs = sorted(glob.glob('out/stills/t*.jpg')); cols = int(sys.argv[2]) if len(sys.argv) > 2 else 3
w, h = 640, 360; rows = (len(fs) + cols - 1) // cols
S = Image.new('RGB', (cols * w, rows * (h + 24)), 'white'); d = ImageDraw.Draw(S)
for i, f in enumerate(fs):
    im = Image.open(f).resize((w, h)); x, y = i % cols * w, i // cols * (h + 24); S.paste(im, (x, y + 24)); d.text((x + 6, y + 6), os.path.basename(f), fill='black')
S.save(sys.argv[1], quality=85)
