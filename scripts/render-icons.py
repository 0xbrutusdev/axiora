from pathlib import Path
from PIL import Image, ImageDraw
import re, xml.etree.ElementTree as ET
root=Path('src/brand')
source=(root/'axiora-mark.svg').read_text(encoding='utf-8-sig')
tree=ET.fromstring(source)
paths=[e for e in tree if e.tag.endswith('path')]
colors={'url(#ivory)':'#fff7e9','url(#green)':'#95d98a','url(#ribbon)':'#48d452'}
svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640"><rect width="640" height="640" rx="128" fill="#103c2d"/>'
for e in paths:
 attrs=dict(e.attrib);attrs['fill']=colors.get(attrs.get('fill'),attrs.get('fill','none'));svg+='<path '+' '.join(f'{k}="{v}"' for k,v in attrs.items())+'/>'
svg+='</svg>'
(root/'favicon.svg').write_text(svg,encoding='utf-8')
scale=2
image=Image.new('RGBA',(640*scale,640*scale));draw=ImageDraw.Draw(image)
draw.rounded_rectangle((0,0,640*scale-1,640*scale-1),radius=128*scale,fill='#103c2d')
for e in paths:
 tokens=re.findall(r'[MmLlHhVvCcSsQqZz]|[-+]?(?:\d*\.\d+|\d+)',e.attrib['d']);i=0;command='';pos=(0.,0.);start=pos;points=[];control=None;previous_command=''
 while i<len(tokens):
  if tokens[i].isalpha(): command=tokens[i];i+=1
  op=command.upper();relative=command.islower()
  if op=='Z':points.append(start);pos=start;command='';continue
  length={'M':2,'L':2,'H':1,'V':1,'C':6,'S':4,'Q':4}[op];v=list(map(float,tokens[i:i+length]));i+=length;x,y=pos
  if op=='H':target=(v[0]+x if relative else v[0],y)
  elif op=='V':target=(x,v[0]+y if relative else v[0])
  else:
   pairs=[(v[j]+(x if relative else 0),v[j+1]+(y if relative else 0)) for j in range(0,len(v),2)];target=pairs[-1]
  if op in ('C','S'):
   if op=='C':a,b,c=pairs
   else:
    b,c=pairs;a=(2*x-control[0],2*y-control[1]) if previous_command in ('C','S') and control else (x,y)
   control=b
   for step in range(1,33):
    t=step/32;u=1-t;points.append((u**3*x+3*u*u*t*a[0]+3*u*t*t*b[0]+t**3*c[0],u**3*y+3*u*u*t*a[1]+3*u*t*t*b[1]+t**3*c[1]))
  elif op=='Q':
   a,b=pairs
   for step in range(1,33):
    t=step/32;u=1-t;points.append((u*u*x+2*u*t*a[0]+t*t*b[0],u*u*y+2*u*t*a[1]+t*t*b[1]))
  else:points.append(target)
  pos=target;previous_command=op
  if op=='M':start=pos;command='l' if relative else 'L'
 coords=[(round(x*scale),round(y*scale)) for x,y in points]
 fill=colors.get(e.attrib.get('fill'),e.attrib.get('fill','none'))
 if fill!='none':draw.polygon(coords,fill=fill)
 if 'stroke' in e.attrib:draw.line(coords,fill=e.attrib['stroke'],width=round(float(e.attrib.get('stroke-width',1))*scale),joint='curve')
for size in [16,32,48,180,192,512]:image.resize((size,size),Image.Resampling.LANCZOS).save(root/f'icon-{size}.png')
image.resize((256,256),Image.Resampling.LANCZOS).save(root/'favicon.ico',format='ICO',sizes=[(16,16),(32,32),(48,48),(64,64)])
print('Created SVG, multi-size ICO, and PNG app icons from the AXIORA mark.')
