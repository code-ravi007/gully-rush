import numpy as np; from PIL import Image, ImageFilter

def bl(x,r):
    for ax in (0,1):
        c=np.cumsum(np.concatenate([np.repeat(np.take(x,[0],ax),r+1,ax),x,np.repeat(np.take(x,[-1],ax),r,ax)],ax),ax); n=x.shape[ax]; x=(np.take(c,range(2*r+1,n+2*r+1),ax)-np.take(c,range(0,n),ax))/(2*r+1)
    return x
S=1024; A=np.zeros((S,S,4),np.float32)
for i in range(4):
    a=np.asarray(Image.open(f'work/clump/clump{i}.png').convert('RGBA').resize((512,512)),np.float32); A[i//2*512:i//2*512+512,i%2*512:i%2*512+512]=a; print(i,(a[...,3]>128).mean(), a[a[...,3]>200][:,:3].mean(0))
al=A[...,3:]/255
rgb=A[...,:3]*(al>.3); w=(al>.3).astype(np.float32); mean=rgb.sum((0,1))/w.sum()
acc,ww=rgb.copy(),w.copy()   # spread leaf colour outward so cut edges have no dark rim
for r in (1,2,4,8,16):
    b=bl((acc*ww).astype(float),r); bw=bl(ww.astype(float),r); m=(ww<.5)&(bw>1e-3); f=b/np.maximum(bw,1e-3); acc=np.where(m,f,acc); ww=np.where(m,1,ww)
acc=np.where(ww<.5,mean,acc); acc=acc/255; acc=np.clip(acc*np.array([.27,.345,.15])/(mean/255)*1.0,0,1)
out=np.dstack([acc*255,al[...,0]*255]).clip(0,255).astype(np.uint8); im=Image.fromarray(out); im.save('work/leaves.webp',quality=86,alpha_quality=90,exact=True)
p=Image.new('RGB',(S,S),(150,180,215)); p.paste(im,(0,0),im); p.save('work/leaves_check.jpg')
