from PIL import Image
names=['run0','run1','run2','run3','run4','run5','windup','up','top','down','slide','roll','land']
ims=[Image.open(f'/tmp/a-{n}.png') for n in names]
w,h=ims[0].size; cols=5; rows=(len(ims)+cols-1)//cols
sheet=Image.new('RGB',(w*cols,h*rows))
for i,im in enumerate(ims): sheet.paste(im,((i%cols)*w,(i//cols)*h))
sheet.save('/tmp/sheet.png')
