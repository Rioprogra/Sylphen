import sys,glob
from PIL import Image
part=sys.argv[1]; fs=sorted(glob.glob(f'out/p{part}_*.png'),key=lambda f:float(f.split('_')[1][:-4]))
ims=[Image.open(f).resize((960,540)) for f in fs]
S=Image.new('RGB',(1920,540*((len(ims)+1)//2)))
for i,im in enumerate(ims): S.paste(im,((i%2)*960,(i//2)*540))
S.save(f'out/sheet{part}.jpg',quality=85); print(len(fs))
