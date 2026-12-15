# Prepara las fotos que dio el usuario: recorta al Piojo del fondo (rembg) y lo agranda limpio.
#   img/ref-piojo.png  -> img/piojo-cut.png (recorte) -> img/piojo.png (x3, limpio)
import os
from PIL import Image, ImageFilter, ImageEnhance
if not os.path.exists('img/piojo-cut.png'):
    from rembg import remove, new_session
    remove(Image.open('img/ref-piojo.png').convert('RGB'), session=new_session('isnet-general-use')).save('img/piojo-cut.png')
im = Image.open('img/piojo-cut.png').convert('RGBA')
im = im.resize((im.width * 3, im.height * 3), Image.LANCZOS)
rgb, a = im.convert('RGB'), im.getchannel('A')
rgb = rgb.filter(ImageFilter.MedianFilter(3)).filter(ImageFilter.UnsharpMask(3, 60, 2))
rgb = ImageEnhance.Contrast(rgb).enhance(1.12)
Image.merge('RGBA', (*rgb.split(), a.filter(ImageFilter.GaussianBlur(1.2)))).save('img/piojo.png')
