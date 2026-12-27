from PIL import Image
import numpy as np, math, json
from pathlib import Path

root=Path(__file__).resolve().parent.parent
source=root/'source-assets';target=root/'dist/assets';target.mkdir(parents=True,exist_ok=True)
def rounded(x): return math.floor(x+.5)
def prepare(filename,name,cols,rows,standing,width,height,body,anchor,baseline,cat=False,air=False):
 im=Image.open(source/filename).convert('RGBA');a=np.array(im);r,g,b=a[:,:,0].astype(float),a[:,:,1].astype(float),a[:,:,2].astype(float)
 if cat: fringe=((r>180)&(g<70)&(b<70)&(r-g>120))|((r>180)&(g>180)&(b<75))|((g>140)&(r<g*.75)&(b<g*.6))
 else: fringe=((r>135)&(g<r*.49)&(b<r*.61))|((r>160)&(g>140)&(b<100))|((g>100)&(r<g*.85)&(b<g*.6))
 a[:,:,3]=np.where((a[:,:,3]<144)|fringe,0,255)
 cells=[]
 for row in range(rows):
  for col in range(cols):
   x0=col*im.width//cols;x1=(col+1)*im.width//cols;y0=row*im.height//rows;y1=(row+1)*im.height//rows
   cell=a[y0:y1,x0:x1].copy();ch,cw=cell.shape[:2];mask=cell[:,:,3].astype(bool).ravel();seen=np.zeros(mask.shape,dtype=np.uint8);largest=[]
   for first in np.flatnonzero(mask):
    first=int(first)
    if seen[first]: continue
    queue=[first];seen[first]=1
    for k in queue:
     xx=k%cw;yy=k//cw
     for ay in range(max(0,yy-1),min(ch,yy+2)):
      for ax in range(max(0,xx-1),min(cw,xx+2)):
       j=ay*cw+ax
       if mask[j] and not seen[j]:seen[j]=1;queue.append(j)
    if len(queue)>len(largest):largest=queue
   keep=np.zeros(ch*cw,dtype=bool);keep[largest]=True;keep=keep.reshape(ch,cw);cell[:,:,3]=np.where(keep,255,0)
   yy,xx=np.nonzero(keep);assert len(xx)>200,f'Empty sprite {filename}:{len(cells)}'
   left,right,top,bottom=int(xx.min()),int(xx.max()),int(yy.min()),int(yy.max());feet=xx[yy>=bottom-5];pivot=(int(feet.min())+int(feet.max()))/2
   cells.append((Image.fromarray(cell).crop((left,top,right+1,bottom+1)),left-pivot,bottom-top))
 scale=body/(sum(cells[i][0].height for i in standing)/len(standing));atlas=Image.new('RGBA',(cols*width,rows*height))
 for index,(crop,offset,body_height) in enumerate(cells):
  sprite=Image.new('RGBA',(width,height));resized=crop.resize((rounded(crop.width*scale),rounded(crop.height*scale)),Image.Resampling.NEAREST)
  sprite.alpha_composite(resized,(rounded(anchor+offset*scale),rounded(baseline-body_height*scale)))
  if air and index in [2,3,4]:
   bounds=sprite.getbbox();shift=rounded(224-(bounds[0]+bounds[2]-1)/2);shifted=Image.new('RGBA',sprite.size);shifted.alpha_composite(sprite,(shift,0));sprite=shifted
  atlas.alpha_composite(sprite,((index%cols)*width,(index//cols)*height))
 atlas.save(target/name,optimize=True,compress_level=9)
 return {'file':name,'frames':len(cells),'size':atlas.size,'bytes':(target/name).stat().st_size}

results=[]
results.append(prepare('woman-seat.png','person-ready.png',4,4,[4,13,14,15],224,256,224,112,244))
results.append(prepare('woman-rear.png','rear-ready.png',4,3,[0,11],224,256,224,112,244))
results.append(prepare('cat-groom.png','cat-groom-ready.png',4,2,[0,7],128,128,112,64,120,True))
results.append(prepare('cat-actions.png','cat-actions-ready.png',4,4,[7],448,176,112,224,160,True,True))
bg=Image.open(source/'dusk.png').convert('RGB').resize((960,540),Image.Resampling.NEAREST);bg.save(target/'dusk-ready.png',optimize=True,compress_level=9)
(root/'tests'/'dusk.rgba').write_bytes(bg.convert('RGBA').tobytes())
before=sum((source/f).stat().st_size for f in ['woman-seat.png','woman-rear.png','cat-groom.png','cat-actions.png','dusk.png'])
after=sum(r['bytes'] for r in results)+(target/'dusk-ready.png').stat().st_size
report={'sprites':results,'beforeBytes':before,'afterBytes':after,'reduction':round((1-after/before)*100,1)}
(root/'asset-report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf8');print(json.dumps(report,ensure_ascii=False))
