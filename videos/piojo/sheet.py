# Hoja de cuadros: python3 sheet.py out/stills salida.jpg [columnas]
import sys, glob, os
from PIL import Image, ImageDraw, ImageFont
fs = sorted(glob.glob(os.path.join(sys.argv[1], '*.png')), key=lambda f: float(os.path.basename(f)[1:-4]))
cols = int(sys.argv[3]) if len(sys.argv) > 3 else 5; w, h = 324, 576; rows = (len(fs) + cols - 1) // cols
sheet = Image.new('RGB', (cols * w + (cols + 1) * 10, rows * (h + 40) + 10), (18, 18, 22)); d = ImageDraw.Draw(sheet)
try: font = ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-Bold.otf', 22)
except Exception: font = None
for i, f in enumerate(fs):
    x, y = 10 + (i % cols) * (w + 10), 10 + (i // cols) * (h + 40)
    sheet.paste(Image.open(f).convert('RGB').resize((w, h)), (x, y))
    t = float(os.path.basename(f)[1:-4]); d.text((x + 4, y + h + 6), f'{int(t // 60)}:{t % 60:04.1f}', fill=(230, 230, 230), font=font)
sheet.save(sys.argv[2], quality=88)
