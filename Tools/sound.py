import numpy as np
from pathlib import Path
rng=np.random.default_rng(872)
sr=24000
t=np.arange(sr*12)/sr
def noise(freq):
    grid=np.arange(int(freq*12)+1)/freq
    return np.interp(t,grid,rng.standard_normal(len(grid)))
def save(name,wave):
    wave[:1200]*=np.linspace(0,1,1200)
    wave[-1200:]*=np.linspace(1,0,1200)
    (Path('Content/World')/(name+'.pcm')).write_bytes(np.int16(wave/np.max(np.abs(wave))*27150).tobytes())
save('Surf',(.6*noise(940)+noise(210)+.22*noise(8500))*(.55+.33*np.sin(t*1.55)+.12*np.sin(t*4.7)))
save('Wind',noise(170)*(.36+.15*noise(.9))+.08*noise(1600))
save('Cascade',noise(1500)+.63*noise(4700)+.4*noise(180))
save('Shower',noise(10000)*.7+noise(2200)*.5+noise(5800)*(rng.random(len(t))>.985)*3)
save('Thunder',((noise(85)+.4*noise(140))*np.exp(-t*.72)+noise(450)*np.exp(-t*3))*(1+.26*noise(6)))
save('Bird',np.sin(t*2*np.pi*1640+140*np.sin(t*6))*np.exp(-((t%3.93-.36)*8)**2))
save('Embers',.27*noise(520)+noise(8300)*(rng.random(len(t))>.998)*3)
save('Step',(.6*noise(175)+noise(1600)*.2)*np.exp(-t*18))

