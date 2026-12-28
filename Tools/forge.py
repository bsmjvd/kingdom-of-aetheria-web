"""Aetheria world source. Units are metres, +X points inland, +Y east."""
from math import sin,cos,pi,tau,hypot,atan2,sqrt,exp,floor,ceil
from random import Random
from pathlib import Path
from collections import defaultdict
import struct
import array

rng=Random(7342)
rand=rng.uniform
pick=rng.choice
chunks=defaultdict(bytearray)
out=Path('Content/World')
out.mkdir(parents=True,exist_ok=True)
record=struct.Struct('<9fI')
rock=0x685f58
stone=0xb4a799
trim=0xe4d2b4
roof=0x465872
gold=0xcd9144
wood=0x653e28
leaf=0x538133
def tint(c,f):
    return sum(min(255,max(0,int(((c>>k)&255)*f)))<<k for k in (0,8,16))
def tri(a,b,c,color,m=0,solid=True):
    key=(0,0,m,solid) if m in (3,7,11,12,13) else (floor(a[0]/160),floor(a[1]/160),m,solid)
    chunks[key].extend(record.pack(*a,*b,*c,color))
def quad(a,b,c,d,color,m=0,solid=True):
    tri(a,b,c,color,m,solid)
    tri(a,c,d,color,m,solid)
def ring(x,y,z,r,n,angle=0):
    return [(x+r*cos(tau*i/n+angle),y+r*sin(tau*i/n+angle),z) for i in range(n)]
def band(a,b,color,m=1,solid=True):
    for i in range(len(a)):
        quad(a[i-1],a[i],b[i],b[i-1],color,m,solid)
def pillar(x,y,z,r,h,color,r2=None,n=12,m=1,solid=True):
    a=ring(x,y,z,r,n)
    b=ring(x,y,z+h,r if r2 is None else r2,n)
    band(a,b,color,m,solid)
    for i in range(2,n):
        tri(b[0],b[i-1],b[i],color,m,solid)
        tri(a[0],a[i],a[i-1],color,m,solid)
def box(x,y,z,w,d,h,c,angle=0,m=1,solid=True):
    a=[(x+u*cos(angle)-v*sin(angle),y+u*sin(angle)+v*cos(angle),z) for u,v in
        [(-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2)]]
    b=[(u,v,z+h) for u,v,_ in a]
    band(a,b,c,m,solid)
    quad(*b,c,m,solid)
    quad(*reversed(a),c,m,solid)
def lump(x,y,z,rx,ry,rz,c,m=0,solid=True,n=8):
    angle=rand(0,tau)
    prev=None
    for ht,r in [(-.93,.48),(-.26,1),(.53,.87),(.91,.52)]:
        points=[]
        for i in range(n):
            a=angle+i*tau/n
            s=r*rand(.78,1.17)
            points.append((x+cos(a)*rx*s,y+sin(a)*ry*s,z+rz*(ht+rand(-.14,.14))))
        if prev:
            band(prev,points,tint(c,1+ht*.09),m,solid)
        else:
            for i in range(2,n):
                tri(points[0],points[i],points[i-1],c,m,solid)
        prev=points
    for i in range(2,n):
        tri(prev[0],prev[i-1],prev[i],c,m,solid)

def clamp(v):
    return min(1,max(0,v))
def smooth(v):
    v=clamp(v)
    return v*v*(3-2*v)
def ground(x,y):
    ripple=sin(x*.063+y*.038)*1.6+cos(y*.085-x*.017)+.52*sin(x*.166+y*.112)
    # Curving beach spit leading to the eastern causeway.
    dune=3.2+.093*(y-.78*x)+ripple*.26-.00086*x*x
    dune=min(dune,7-.00019*(y-110)**2,8-(abs(x+30)/64)**2)
    bay=350+28*sin(y*.016)+8*ripple
    coast=clamp((x-bay+137)/140)
    distance=hypot((x-790)*.9,y-120)
    island=clamp((850-distance+6*ripple)/170)
    massif=65+48*sin(x*.008+y*.005)+28*cos(y*.017-x*.007)+ripple*4
    height=-15+island*(19+max(0,massif)*smooth((x-380)/240))
    shelf=max(abs(x-435)-88,abs(y-46)-132)
    mesa=-15+139*smooth((91-shelf+ripple*5)/90)
    if shelf<3: mesa=124
    height=max(height,mesa)
    if x<360: height=min(height,-15+139*coast)
    if 335<x<535 and -86<y<178: height=124
    # Elevated spine for the ascent and the forest around it.
    trail=clamp((x-66)/315)
    ridge=4+120*trail-1.8-.009*(y-(116+48*sin(trail*pi)))**2
    if 45<x<396: height=max(height,ridge)
    height-=smooth((-y-184)/110)*smooth((620-x)/155)*185
    surface=max(dune,height,-21+3*sin(x*.03)+2*cos(y*.05))
    if 60<x<384:
        distance=abs(y-116-48*sin(trail*pi))
        grade=3.9+119.6*trail
        surface+=smooth((16-distance)/10)*(grade-surface)
    if 130<x<300:
        channel=smooth((x-130)/45)*smooth((295-x)/40)
        surface-=channel*(smooth((37-abs(y-72))/14)*8+smooth((18-abs(y+71))/7)*6)
    return surface
def terrain():
    coords=sorted(set(range(-650,1751,14))|set(range(-80,651,5))|set(range(-24,63,2)))
    ys=sorted(set(range(-1100,1101,14))|set(range(-270,321,5))|set(range(-36,61,2)))
    def row(x): return [(x,y,ground(x,y)) for y in ys]
    a=row(coords[0])
    for x in coords[1:]:
        b=row(x)
        for j in range(1,len(ys)):
            z=b[j][2]
            c=0xdfc7a3 if z<5 else 0x71813b
            if z<.6: c=0xb99c75
            if abs(z-a[j][2])>.74*(x-a[j][0]) and z>5: c=0x766655
            quad(a[j-1],b[j-1],b[j],a[j],tint(c,rand(.96,1.035)),0)
        a=b
    # Ocean with a finer near-field wave grid.
    xs=sorted(set(range(-5400,5401,180))|set(range(-320,441,6))|set(range(-60,100,1)))
    for x,u in zip(xs,xs[1:]):
        for y,v in zip(xs,xs[1:]):
            quad((x,y,0),(u,y,0),(u,v,0),(x,v,0),0xffffff,3,False)
    for i in range(225):
        y=rand(-206,194)
        x=rand(245,353)
        z=ground(x,y)
        if z<0 or abs(y-72)<22 or abs(y+72)<19 or y>104: continue
        size=rand(5,23)
        lump(x,y,z-6,size,size*rand(.6,1.35),size*rand(.85,2),pick([0x685d59,0x817974,0x54525a,0x968877]),n=10)
    for i in range(190):
        x=rand(-12,175)
        y=rand(-76,177)
        if abs(y-x*1.8)<10 or (x>0 and y<30) or (x>60 and abs(y-116-48*sin(pi*(x-66)/315))<8): continue
        s=rand(.18,2.4)
        lump(x,y,ground(x,y)-s*.33,s,s*.78,s*.81,tint(rock,rand(.68,1.35)),n=6)
    for i in range(650):
        x,y=rand(-10,40),rand(-20,64)
        z=ground(x,y)
        s=rand(.017,.16)
        if z>0: lump(x,y,z,s,s*.6,s*.34,tint(rock,rand(.7,1.8)),0,False,4)

def palm(x,y,h,bend):
    z=ground(x,y)-.44
    base=ring(x,y,z,h*.025,9)
    for k in range(1,23):
        f=k/22
        top=ring(x+.13*h*f*f,y+bend*(f*f-1.65*f),z+h*f,h*(.024-.012*f),9)
        band(base,top,tint(0x755039,rand(.78,1.21)),0)
        base=top
    x+=h*.13
    y-=bend*.65
    z+=h
    for i in range(17):
        a=i*2.399
        length=h*rand(.33,.57)
        drop=rand(.16,1.1)
        color=pick([0x3c6925,0x829331,0x668423,0x2b551e,0x98a338]) if i>2 else 0x926834
        def pt(f,w=0,tip=0):
            return (x+length*(f*cos(a)-w*sin(a)),y+length*(f*sin(a)+w*cos(a)),z+length*(.71*f-drop*f*f-tip))
        for k in range(14):
            f=k/14
            g=(k+1)/14
            width=.146*sin(pi*(.04+.92*f))**.63
            for sign in [-1,1]:
                quad(pt(f),pt(f+.11,width*sign,width*rand(.68,1.44)),pt(g+.09,width*sign*.91,width*1.15),pt(g),tint(color,rand(.8,1.14)),2,False)
def tree(x,y,h):
    z=ground(x,y)-1.15
    pillar(x,y,z,h*.053,h*.78,0x433329,h*.021,6,0)
    for k in range(4):
        a=k*2.4
        s=h*rand(.26,.44)
        lump(x+cos(a)*h*.21,y+sin(a)*h*.21,z+h*(.72+k*.071),s,s*.92,s*.59,pick([0x2b5424,0x557322,0x456926,0x365b1c,0x668b2d]),2,False,6)
def fronds(x,y,z,r,color,amount):
    for j in range(amount):
        a=rand(0,tau)
        u,v=cos(a),sin(a)
        dx=rand(.32,1.04)*r
        w=rand(.09,.26)*r
        drop=rand(-.27,.39)*r
        stem=(x,y,z)
        mid=(x+u*dx*.61,y+v*dx*.61,z+r*.19)
        tip=(x+u*dx,y+v*dx,z+drop)
        for side in [-1,1]:
            p=(mid[0]+v*w*side,mid[1]-u*w*side,mid[2]-w*.33)
            quad(stem,p,tip,mid,tint(color,rand(.65,1.32)),2,False)
def gardens():
    # Layer fine leaf clusters over crowns, adding depth at the edge of the canopy.
    for i in range(390):
        x,y=rand(120,354),rand(-205,230)
        if i<190:
            x=rand(116,329)
            y=116+48*sin(pi*(x-66)/315)+pick([-1,1])*rand(6,23)
        center=116+48*sin(pi*clamp((x-66)/315))
        if abs(y-center)<5: y=center+6
        z=ground(x,y)
        if z<3 or min(abs(y-72),abs(y+72))<19: continue
        h=rand(4,13)
        pillar(x,y,z-1,h*.038,h*.86,0x543a27,h*.017,6,0)
        for k in range(5):
            a=k*2.399
            tx=x+cos(a)*h*.205
            ty=y+sin(a)*h*.205
            tz=z+h*(.68+k*.055)
            green=pick([0x456b20,0x637628,0x7f952c,0x476624,0x395e26])
            lump(tx,ty,tz,h*.27,h*.29,h*.135,green,2,False,6)
            fronds(tx,ty,tz+h*.08,h*.374,green,10)
    for i in range(790):
        x=rand(68,363)
        y=116+48*sin(pi*(x-66)/315)+pick([-1,1])*rand(3.5,12)
        fronds(x,y,ground(x,y)-.08,rand(.45,2.2),pick([0x416e18,0x66842b,0x8e9539]),10)
    for i in range(60):
        x=rand(3,35)
        y=rand(x*.84,x*.96+6)
        if abs(y-1.8*x)>4:
            fronds(x,y,ground(x,y)-.04,rand(.52,1.45),0x547421,15)
    # Rock clusters flank the beach and break up the cliff faces.
    for i in range(335):
        x,y=rand(226,326),rand(-172,104)
        z=ground(x,y)
        if z<1 or min(abs(y-72),abs(y+72))<19: continue
        r=rand(1,9)
        lump(x,y,z,r*.91,r,r*1.3,tint(rock,rand(.62,1.64)),n=7)
        if i%3==0: fronds(x,y,z+r,r*.96,leaf,13)
    for i in range(48):
        x,y=rand(2,9),rand(-9,-4)
        s=rand(.26,1.38)
        lump(x,y,ground(x,y)-.15,s,.79*s,.87*s,tint(rock,rand(.58,1.13)),n=7)
    # Subterranean prison under the western shelf, reached through the sea vault.
    for x in range(218,258,4):
        box(x,-79,1.1,.46,7,6.3,0x443f3c)
        box(x,-63,1.1,.46,7,6.3,0x443f3c)
        for i in range(7):
            if i==3 or i==4: continue
            pillar(x+.55*i,-75.5,1,.055,6.4,0x312b2b,n=5)
            pillar(x+.55*i,-66.5,1,.055,6.4,0x312b2b,n=5)
        box(x,-71,7.32,4.1,21,.5,0x59483d)
        lump(x,-74.9,3.4,.21,.15,.36,0xff8033,5,False,5)
    # Lower arched galleries support the front wall.
    for j in range(19):
        y=-50+j*7
        for k in range(9):
            a=k*pi/8
            box(342,y+2.85*cos(a),129+3.7*sin(a),1.45,1.32,1.68,trim)
        pillar(342,y+2.85,123.7,.77,5.8,stone,n=8)
def forest():
    for args in [(5.4,-6.52,9.56,-.4),(8,9.2,10.45,-.35),(15,14.2,12.1,1.6),(24,19.8,14,1),(30,25,13,-3),(19,18,9,2)]:
        palm(*args)
    for i in range(64):
        x=rand(12,160)
        y=rand(x*1.02+16,220)
        if ground(x,y)>.8 and abs(y-116)>10 and abs(y-1.8*x)>6: palm(x,y,rand(6,17),rand(-5,5))
    for i in range(3700):
        x,y=rand(105,1390),rand(-680,850)
        if ground(x,y)<6 or (315<x<548 and -100<y<203): continue
        if abs(y-116-48*sin(pi*clamp((x-66)/315)))<9 or (x<380 and min(abs(y-72),abs(y+72))<22): continue
        tree(x,y,rand(6,23))
    for i in range(470):
        x,y=rand(202,345),rand(-220,240)
        if ground(x,y)>4 and min(abs(y-72),abs(y+72))>26 and y<104:
            tree(x,y,rand(5,14))
    for i in range(2500):
        x,y=rand(10,392),rand(18,232)
        z=ground(x,y)
        if z<3 or (x>65 and abs(y-116-48*sin(pi*clamp((x-66)/315)))<4): continue
        for j in range(5):
            a=rand(0,tau)
            h=rand(.17,.83)
            tri((x-.08,y,z-.09),(x+.08,y+.11,z-.09),(x+h*cos(a),y+h*sin(a),z+h),pick([0x627b2c,0x9d982d,0x416a20]),2,False)


def path(points,width,steps=False):
    for a,b in zip(points,points[1:]):
        x,y,z=a
        u,v,w=b
        angle=atan2(v-y,u-x)
        length=hypot(u-x,v-y)
        count=max(1,ceil(abs(w-z)/.18)) if steps else 1
        for i in range(count):
            f=(i+.5)/count
            top=z+(w-z)*(i+1)/count
            box(x+(u-x)*f,y+(v-y)*f,top-.52,length/count+.045,width,.52,0xa79883,angle,1,False)
        # A continuous collision surface prevents capsule catches between adjacent risers.
        dx,dy=-sin(angle)*width*.5,cos(angle)*width*.5
        quad((x-dx,y-dy,z+.065),(u-dx,v-dy,w+.065),(u+dx,v+dy,w+.065),(x+dx,y+dy,z+.065),0xa79883,8)
        for side in [-1,1]:
            dx,dy=-sin(angle)*side*width*.49,cos(angle)*side*width*.49
            pillar(x+dx,y+dy,z-.45,.18,1.38,trim,.14,6)
            quad((x+dx,y+dy,z),(u+dx,v+dy,w),(u+dx,v+dy,w+.58),(x+dx,y+dy,z+.58),stone)
def tower(x,y,r,h,cap=True,climb=False):
    base=124
    n=16
    sectors=ring(x,y,base,r,n,pi/n)
    side=2*r*sin(pi/n)
    for i in range(n):
        a=i*tau/n
        dx,dy=cos(a),sin(a)
        u,v=x+dx*r*cos(pi/n),y+dy*r*cos(pi/n)
        def wall(offset,z,width,depth,height,col):
            box(u-dy*offset,v+dx*offset,base+z,depth,width,height,col,a)
        wall(-side*.39,0,side*.26,1.25,h,stone)
        wall(side*.39,0,side*.26,1.25,h,stone)
        if i not in (n//2,3*n//4,0): wall(0,0,side*.53,1,4,stone)
        wall(0,4,side*.56,.92,h*.38,stone)
        wall(0,h-6,side*.56,1,6,stone)
        for j in range(5):
            wall(0,h-6-j*.52,side*.53*(1-j/5),1,.56,trim)
        px,py,_=sectors[i]
        pillar(px,py,base,.85,h+1,trim,.4,6)
        pillar(px,py,base+h,.64,4,trim,.012,6)
        for k in range(2):
            wall((k-.5)*side*.5,h,side*.26,1.8,1.65,trim)
    for level,extra in [(7,.8),(h*.36,.4),(h-6,.75),(h-4,1.1),(h-1,1.55)]:
        outer=ring(x,y,base+level,r+extra,n,pi/n)
        band(ring(x,y,base+level-.85,r,n,pi/n),outer,trim)
        band(outer,ring(x,y,base+level+.36,r+extra,n,pi/n),stone)
    if cap:
        pillar(x,y,base+h,r*.86,r*1.96,roof,.28,16)
        for j in range(12):
            a=tau*j/12
            u,v=x+cos(a)*r*.82,y+sin(a)*r*.82
            pillar(u,v,base+h,.42,rand(3,7),trim,.018,6)
        for j in range(1,6):
            f=j/6
            bottom=ring(x,y,base+h+f*r*1.96,r*.86*(1-f)+.39,16)
            top=ring(x,y,base+h+f*r*1.96+.38,r*.86*(1-f)+.21,16)
            band(bottom,top,0x9f9f9b,1,False)
        pillar(x,y,base+h+r*1.96,.31,4,gold,.015,8)
    else:
        if not climb: pillar(x,y,base+h-1,r-.4,.88,stone,n=16)
    if not climb:
        for level in range(7,int(h)-5,9):
            pillar(x,y,base+level,r*.43,.3,0x967458,n=16)
            for i in range(0,16,2):
                a=i*tau/16
                px,py=x+r*.84*cos(a),y+r*.84*sin(a)
                box(px,py,base+level+.3,.12,.5,1.36,0xffb45d,a,5,False)
        # Gallery steps circle a narrow support core.
        rad=r*.64
        turns=ceil((h-1)/(tau*rad*.33))
        for k in range(turns*48):
            def step(i,w):
                a=pi+tau*i/48
                return (x+(rad+w)*cos(a),y+(rad+w)*sin(a),base+(h-1)*i/(turns*48))
            quad(step(k,-1.38),step(k,1.38),step(k+1,1.38),step(k+1,-1.38),0xa69174,1)
    if climb:
        # Helical gallery with a two metre landing at roof level.
        radius=r-3.65
        loops=ceil(h/(tau*radius*.29))
        count=loops*96
        def point(i,rad,zoffset=0):
            a=pi+tau*i/96
            return (x+rad*cos(a),y+rad*sin(a),base+h*i/count+zoffset)
        for i in range(count):
            quad(point(i,radius-1.75),point(i,radius+1.75),point(i+1,radius+1.75),point(i+1,radius-1.75),0xc5ad8a,1)
            if i%3==0:
                px,py,pz=point(i,radius-1.76)
                pillar(px,py,pz,.084,.92,gold,n=5,solid=False)
        pillar(x,y,base,radius-2,h-.3,0x827465,n=20)
        pillar(x,y,base+h-.33,radius-1,.33,trim,n=20)
def palace():
    # Four ranges around the court. The main gate faces the beach.
    box(454,47,123.38,142,251,.76,0xaa997d)
    for y in [-71,167]:
        box(435,y,124,180,3,9,stone)
        for x in range(347,526,4): box(x,y,133,2,3.3,1.9,trim)
    for y,d in [(12,164),(155,24)]:
        box(345,y,119,3,d,17,stone)
        for i in range(int(d/4)): box(345,y-d/2+i*4,136,3.4,2,2,trim)
    for args in [(371,-43,14,61),(393,-20,10,48),(412,-4,12,91),(437,4,13,127),(459,-29,11,133),(450,67,19,181,False,True),(409,54,16,96),(389,29,14,64),(401,94,11,60),(432,119,15,98),(464,148,14,59),(363,90,10,47),(495,-45,13,87),(501,101,12,72)]:
        tower(*args)
    # Great hall and colonnades
    for y in (14,46):
        box(486,y,124,69,1.3,25,stone)
        for x in range(457,516,6):
            pillar(x,y+(2 if y==14 else -2),124,.76,22,trim,n=10)
            pillar(x,y+(2 if y==14 else -2),144,.85,1.9,gold,1.6,10)
    for y in (20,40): box(452,y,124,1,12,22,stone)
    box(452,30,131,1,9,15,trim)
    box(520,30,124,1,33,23,stone)
    box(486,30,146,70,34,1,0x795747)
    for side in (-1,1):
        quad((451,30,162),(521,30,162),(521,30+17*side,147),(451,30+17*side,147),roof,1)
    box(484,30,124.15,63,5,.04,0x872836,m=0,solid=False)
    for y in (27.6,32.4): box(484,y,124.2,63,.13,.02,gold,m=0,solid=False)
    for i in range(4): box(513+i*.3,30,124.14+i*.18,8-i*.6,10-i,.18,trim)
    box(514,30,124.86,1.5,2,.7,gold)
    box(514.7,30,125.5,.26,2,3.8,0x8b2921)
    for y in (29,31): pillar(514.6,y,124.9,.18,5,gold,.02,8)
    for x in range(462,511,6):
        for y in (18,42):
            pillar(x,y,124,.23,3.5,wood,n=6)
            lump(x,y,127.6,.26,.26,.57,0xff8c32,5,False,5)
    # Reading gallery, bunks, and the concealed passage to the rear.
    for x in (475,489,503):
        box(x,-15,124,1,34,8,stone)
        for y in range(-30,0,3):
            for j in range(5):
                box(x-.76,y,124.3+j*.57,.65,3,.08,wood)
                for k in range(9):
                    box(x-.72,y-1.25+k*.3,124.38+j*.57,.36,.26,rand(.32,.49),pick([0x623631,0x294549,0xa87b40,0x424240]),m=0,solid=False)
    box(489,-15,132,30,35,.6,stone)
    for y in range(-28,0,5):
        box(496,y,124.15,2.2,1,.54,wood)
        box(496,y,124.69,2,1,.19,0xcead93)
        box(496.8,y,124.88,.43,.8,.15,trim)
    path([(66+i*3.15,116+48*sin(pi*i/100),4.6+119.6*i/100) for i in range(101)],6,True)
    path([(10,19,4.68),(27,49,6.15),(47,84,6.98),(66,116,4.6)],5,True)
    for i in range(1,99,4):
        x,y,z=66+i*3.15,116+48*sin(pi*i/100),4.6+119.6*i/100
        pillar(x,y,ground(x,y)-3,1.92,max(1,z-ground(x,y)+1.87),stone,n=8)

def veil(y,front,width):
    for i in range(28):
        u=y+width*(i/28-.5)
        def edge(k,v):
            f=k/38
            return (front-101*f**.56+(1.9*sin(v*.23+f*8)+.5*sin(v*2.71+f*16))*sin(pi*f),v,124.6*(1-f**1.37)+.4*sin(v))
        for k in range(38):
            quad(edge(k,u),edge(k,u+width/28),edge(k+1,u+width/28),edge(k+1,u),0xd6f6ff,4,False)
    for i in range(55):
        lump(front-101+rand(-9,7),y+rand(-width*.7,width*.7),rand(0,5),rand(2,6),rand(3,7),rand(1,5),0xc9eaf3,6,False,5)
    for i in range(2):
        a=ring(front+3,y,124.53,14+i*2,32)
        for j in range(32): tri((front+3,y,124.53),a[j-1],a[j],0x228282,3,False)
def grotto():
    # Open rock vault and a passage behind the western falls.
    for i in range(20):
        a=i*pi/19
        lump(214+rand(-2,2),72+cos(a)*27,1+sin(a)*35,13,8,10,tint(rock,rand(.77,1.21)))
    for i in range(22):
        x=201+i*3
        for y in (-85,-58):
            lump(x,y,3,5,6,12,tint(rock,rand(.65,1.15)))
        lump(x,-71,12,6,14,5,rock)
        box(x,-71,.36,3.1,22,.64,rock)
    for i in range(175):
        x,y=rand(73,198),rand(-115,45)
        z=ground(x,y)
        if z>-3: continue
        s=rand(.4,2)
        lump(x,y,z,s,s,s*.77,pick([0x846257,0x897863,0x4b7465]))
        for j in range(4):
            pillar(x+rand(-.6,.6),y+rand(-.6,.6),z+.3,.19,rand(.9,2.5),pick([0xf59568,0xd65349,0xe9b748]),.03,5,0,False)
def surf():
    # Follow the sandbar's signed height for the wash and the outer breaker.
    for offset in [.15,1.2,3.2]:
        last=None
        for i in range(-85,321):
            y=i*.45
            lo,hi=-34,156
            for j in range(14):
                x=(lo+hi)/2
                if ground(x,y)>0: lo=x
                else: hi=x
            x=lo+offset+.28*sin(y*.9)+.31*sin(y*.53)
            now=((x,y,.047),(x+rand(.49,1.35),y,.065))
            if last and abs(last[0][0]-x)<2:
                quad(last[0],last[1],now[1],now[0],0xffffff,10,False)
            last=now
def regalia():
    # Ribbed vaults and pendants along the throne room nave.
    for x in range(457,516,6):
        for i in range(24):
            a=i*pi/24
            b=(i+1)*pi/24
            y0,z0=30+13.8*cos(a),137+8.75*sin(a)
            y1,z1=30+13.8*cos(b),137+8.75*sin(b)
            for dx in [-.32,.32]:
                quad((x+dx,y0,z0),(x+dx,y1,z1),(x+dx,y1,146),(x+dx,y0,146),0xa58c71,1)
            quad((x-.32,y0,z0),(x+.32,y0,z0),(x+.32,y1,z1),(x-.32,y1,z1),trim,1)
        for y in (16,44):
            for z,r in [(124.1,1.22),(124.5,1.09),(125,1),(136,.89),(137,1.07)]:
                pillar(x,y,z,r,.29,gold if z==136 else trim,n=12)
            for j in range(8):
                a=j*pi/4
                pillar(x+.76*cos(a),y+.76*sin(a),125,.09,11,trim,n=5,solid=False)
        if (x-457)%12==0:
            pillar(x,30,140,.058,6,gold,n=6,solid=False)
            wreath=ring(x,30,140,2.8,16)
            band(wreath,ring(x,30,140.26,2.8,16),gold,1,False)
            for a,b,z in wreath:
                pillar(a,b,z,.086,.43,trim,n=6,solid=False)
                pillar(a,b,z+.43,.072,.24,0xffbd68,.005,5,5,False)
        for y in [21.6,38.4]:
            box(x,y,130.6,.14,3.5,9.3,0x731831,m=0,solid=False)
            for offset in [-1.69,1.69]:
                box(x,y+offset,130.6,.17,.1,9.4,gold,m=0,solid=False)
            for side in [-1,1]:
                tri((x-.081,y,132.7),(x-.081,y+side*1.41,137.6),(x-.081,y,136.7),gold,0,False)
    for j in range(24):
        a=j*tau/24
        b=(j+1)*tau/24
        def glass(rad,angle): return (519.17,30+rad*cos(angle),137+rad*sin(angle))
        tri(glass(.1,a),glass(5.5,a),glass(5.5,b),pick([0xbd6446,0x387a90,0x2a597e,0xb0b29f]),5,False)
        for r in [2.8,5.5,6.3]:
            quad(glass(r,a),glass(r,b),glass(r+.24,b),glass(r+.24,a),gold,0,False)
    for y in (21,39):
        box(519,y,126,.56,3,18,0x792135,m=0)
        for dy in (-1.48,1.48): box(518.67,y+dy,126,.16,.14,18,gold)
    # Branching reef fans and luminous polyps.
    for i in range(235):
        x,y=rand(94,153),rand(-49,1)
        z=ground(x,y)
        if z>-3: continue
        color=pick([0xff7638,0xba496a,0xd4a85c,0x995183,0x678435])
        for j in range(7):
            a=j*tau/7
            h=rand(.5,2.7)
            r=rand(.4,1.45)
            p,q=x+cos(a)*r,y+sin(a)*r
            band(ring(x,y,z-.11,.12,5),ring(p,q,z+h,.056,5),color,0,False)
            for k in [-1,1]:
                band(ring(p,q,z+h,.056,5),ring(p+.21*k,q+.12*k,z+h+.44,.026,5),color,0,False)
            if i%5==0: lump(p,q,z+h,.067,.067,.088,0x4cf2cf,5,False,4)
    # Offset the cliff crown with spreading green terraces.
    for i in range(215):
        x,y=rand(247,336),rand(-145,111)
        if min(abs(y-72),abs(y+72))<19: continue
        z=ground(x,y)
        if z<4: continue
        r=rand(3,10)
        lump(x,y,z+1.2,r*1.54,r,r*.49,pick([0x628430,0x415f28,0x4d7218]),2,False,8)
        fronds(x,y,z+r*.45,r,leaf,12)
def furnishings():
    # Lamp-lit reading desks and bed frames.
    for y in range(-28,0,5):
        for x in (479,484):
            box(x,y,124.93,2.62,1.1,.13,wood)
            for dx in (-1.19,1.19):
                for dy in (-.43,.43):
                    pillar(x+dx,y+dy,124.11,.068,.82,wood,n=6)
            box(x,y-.97,124.24,.63,.56,.46,wood)
            box(x,y-1.2,124.5,.61,.1,.83,wood)
            for k in range(4):
                box(x-.65,y+.09,125.06+k*.062,.36,.46,.061,(0x973c26,0x484944,0x897450,0x704832)[k],k*.12)
            pillar(x+.7,y,125.06,.066,.36,trim,n=8)
            lump(x+.7,y,125.46,.04,.04,.11,0xffa146,5,False,5)
        for dx in (-1.06,1.06):
            for dy in (-.51,.51): pillar(496+dx,y+dy,124.16,.066,2.48,wood,n=6)
        box(496,y,126.64,2.32,1.16,.09,0x72332c)
        box(495.73,y,124.91,1.48,1.05,.09,0x803626)
        box(494.1,y,124.14,.64,.94,.44,wood)
        for dy in [-.27,.27]: box(494.1,y+dy,124.58,.66,.066,.055,gold)
    for x in (477,483,490,502):
        box(x,-14,124.18,.18,30,.03,0x8c663e,solid=False)
    for x in (479,493):
        box(x,-14,124.19,1.65,30,.026,0x5c3030,solid=False)
def inhabitants():
    # Hooded traveller, separate material group for the third-person camera.
    pillar(0,0,-.5,.29,1.05,0x67202a,.206,12,11,False)
    lump(.014,0,.675,.18,.172,.212,0x58202a,11,False,8)
    lump(.098,0,.67,.126,.132,.158,0x9e6645,11,False,7)
    pillar(0,0,.36,.25,.056,0xbc8646,n=12,m=11,solid=False)
    for side in [-1,1]:
        pillar(.014,side*.115,-.84,.084,.64,0x332827,.11,8,11,False)
        box(.06,side*.115,-.87,.29,.166,.15,0x302722,m=11,solid=False)
        pillar(0,side*.26,-.006,.075,.456,0x473234,.095,8,11,False)
        lump(0,side*.238,.435,.14,.15,.113,gold,11,False,6)
    # Distinct marine and gull silhouettes.
    lump(0,0,0,.41,.095,.158,0x2693a5,12,False,7)
    tri((.27,0,0),(.64,0,.21),(.64,0,-.2),0xff9357,12,False)
    tri((.13,0,.09),(.25,0,.285),(-.15,0,.11),0xeebb58,12,False)
    for sign in [-1,1]:
        lump(-.23,sign*.078,.04,.033,.02,.033,0x15191f,12,False,4)
        tri((-.13,0,.018),(.18,sign*.31,-.14),(.18,0,.03),0xff8232,12,False)
        quad((-.27,0,.06),(-.19,sign*.52,.21),(.05,sign*.57,.18),(.24,0,0),0xf2f1e1,13,False)
        tri((-.19,sign*.52,.21),(.36,sign*.97,.06),(.05,sign*.57,.18),0xc9d1e3,13,False)
    lump(0,0,.025,.37,.105,.116,0xf8f0dd,13,False,5)
    tri((-.31,0,.06),(-.54,0,.044),(-.28,0,-.01),0xeac061,13,False)
def creature():
    for s in [-1,1]:
        root=(0,0,0)
        wrist=(-.64,s*2.65,.54)
        tip=(1.15,s*6.2,.12)
        for a,b in [(wrist,tip),(tip,(.83,s*3.1,.06)),((.83,s*3.1,.06),(1.48,s*1.43,.1)),((1.48,s*1.43,.1),(1.85,0,0))]:
            tri(root,a,b,0xb14b27,7,False)
        tri(root,(-.96,s*2.65,.52),wrist,0x402638,7,False)
        tri(wrist,(-.96,s*2.65,.52),tip,0x452333,7,False)
        tri(root,(1.8,s*.23,0),(5.6,0,.6),0x522832,7,False)
    lump(0,0,0,1.55,.34,.32,0x4e3140,7,False)
    tri((-1,0,.2),(-2.85,0,.09),(-1,0,-.14),0xb97238,7,False)
def save():
    with (out/'Coast.bin').open('wb') as handle:
        for (x,y,m,solid),data in sorted(chunks.items()):
            handle.write(struct.pack('<iiiiI',x,y,m,solid,len(data)//40))
            handle.write(data)
    print(len(chunks),'batches',sum(map(len,chunks.values()))//40,'triangles')
if __name__=='__main__':
    terrain()
    palace()
    forest()
    veil(-72,340,23)
    veil(72,344,32)
    grotto()
    creature()
    gardens()
    regalia()
    surf()
    inhabitants()
    furnishings()
    save()
