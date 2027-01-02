"""Generate original cutout sprays. The white corner is reserved for opaque surfaces."""
from PIL import Image,ImageDraw
from math import cos,sin,pi
from random import Random
rng=Random(76)
im=Image.new('RGBA',(1024,512),(255,255,255,0))
d=ImageDraw.Draw(im)
d.rectangle([0,0,30,30],fill='white')
def leaf(x,y,a,r,l):
    c=rng.randrange(148,256)
    d.polygon([(x+cos(a)*l*f+sin(a)*r*g,y+sin(a)*l*f-cos(a)*r*g) for f,g in [(0,0),(.29,1),(.68,.84),(1,0),(.68,-.84),(.29,-1)]],fill=(c,c,c,255))
def grow(x,y,a,l,k):
    x2=x+l*cos(a);y2=y+l*sin(a)
    d.line((x,y,x2,y2),fill=(128,105,72,255),width=k+1)
    if k:
        for j in [-1,0,1]:
            f=.77 if j else .99
            grow(x+(x2-x)*f,y+(y2-y)*f,a+j*.75+rng.uniform(-.32,.32),l*.65,k-1)
    else:
        for _ in range(15):
            leaf(x2+rng.uniform(-29,29),y2+rng.uniform(-25,25),a+rng.uniform(-2,2),rng.uniform(5,12),rng.uniform(21,52))
for a in [-2.22,-1.6,-.9]:grow(256,465,a,135,3)
for j in range(5):
    for i in range(1,40):
        x=768+4*sin(i*.3+j)+j-2;y=492-i*10
        length=5*(42-i)
        for k in [-1,1]:
            for t in range(8):
                a=rng.uniform(.18,.84);l=length*rng.random()
                leaf(x+k*l*cos(a),y+l*sin(a),pi-a if k<0 else a,3,23)
d.line((768,490,768,70),fill=(120,115,86,255),width=7)
im.save('public/land/sprays.webp',quality=87)
