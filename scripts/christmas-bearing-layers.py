"""Inspect actual first-layer bearing toolpaths from an unarranged maximum-gap slice."""
import argparse
import json
import math
from pathlib import Path
import re
import defusedxml.ElementTree as ET
import zipfile
from PIL import Image, ImageDraw

parser=argparse.ArgumentParser()
parser.add_argument('slice_directory',type=Path)
args=parser.parse_args()
root=args.slice_directory
ns={'m':'http://schemas.microsoft.com/3dmanufacturing/core/2015/02'}
with zipfile.ZipFile(root/'positioned-tower.3mf') as archive:
    model=ET.fromstring(archive.read('3D/3dmodel.model'))
transform=list(map(float,model.find('m:build/m:item',ns).get('transform').split()))
objects=[o for o in model.findall('m:resources/m:object',ns) if o.find('m:mesh',ns) is not None]
ring=objects[1]
vertices=[[float(v.get(a))+transform[9+i] for i,a in enumerate(['x','y','z'])] for v in ring.findall('m:mesh/m:vertices/m:vertex',ns)]
cx=max(v[0] for v in vertices)-3
cy=(min(v[1] for v in vertices)+max(v[1] for v in vertices))/2
segments={0.2:[],0.4:[]}
x=y=z=0.
for line in (root/'plate_1.gcode').read_text(errors='replace').splitlines():
    if not re.match(r'G[0123] ',line):continue
    p={k:float(v) for k,v in re.findall(r'([XYZEIJ])(-?[\d.]+)',line.split(';')[0])}
    nx,ny,nz=p.get('X',x),p.get('Y',y),p.get('Z',z)
    key=round(nz,2)
    points=[(x,y),(nx,ny)]
    if line.startswith(('G2 ','G3 ')) and ('I' in p or 'J' in p):
        ox,oy=x+p.get('I',0),y+p.get('J',0)
        start=math.atan2(y-oy,x-ox);end=math.atan2(ny-oy,nx-ox)
        sweep=(end-start)%(2*math.pi)
        if line.startswith('G2 '):sweep-=2*math.pi
        radius=math.hypot(x-ox,y-oy)
        steps=max(2,math.ceil(abs(sweep)*radius/0.05))
        points=[(ox+radius*math.cos(start+sweep*i/steps),oy+radius*math.sin(start+sweep*i/steps)) for i in range(steps+1)]
    if key in segments and p.get('E',0)>0:
        for a,b in zip(points,points[1:]):
            if max(abs(a[0]-cx),abs(a[1]-cy),abs(b[0]-cx),abs(b[1]-cy))<6:segments[key].append((a,b))
    x,y,z=nx,ny,nz
image=Image.new('RGB',(1200,650),'white')
draw=ImageDraw.Draw(image)
counts={}
for i,(layer,lines) in enumerate(segments.items()):
    draw.text((i*600+20,15),f'Maximum 0.5 mm bearing gap: Z={layer} mm',fill='black')
    scale=46
    point=lambda p:(i*600+300+(p[0]-cx)*scale,330-(p[1]-cy)*scale)
    for a,b in lines:draw.line([point(a),point(b)],fill='#166b78',width=5)
    draw.ellipse([point((cx-3,cy+3)),point((cx+3,cy-3))],outline='#aa3344',width=2)
    # An extrusion crosses the head-center section on both retaining sides.
    offsets=[]
    for a,b in lines:
        if min(a[0],b[0])<=cx<=max(a[0],b[0]) and abs(b[0]-a[0])>1e-8:
            offsets.append(a[1]+(b[1]-a[1])*(cx-a[0])/(b[0]-a[0])-cy)
    counts[str(layer)]={'segments':len(lines),'sectionOffsets':offsets,
                       'positiveLip':any(2.5<o<3.4 for o in offsets),
                       'negativeLip':any(-3.4<o<-2.5 for o in offsets)}
image.save(root/'bearing-first-layers.png')
(root/'bearing-layer-inspection.json').write_text(json.dumps({'headCenter':[cx,cy],'layers':counts},indent=2)+'\n')
assert all(v['positiveLip'] and v['negativeLip'] for v in counts.values()),counts
print(json.dumps({'headCenter':[cx,cy],'segments':{k:v['segments'] for k,v in counts.items()}}))
