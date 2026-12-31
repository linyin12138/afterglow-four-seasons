"""Build the 15 second lake firework bank with NumPy and FFmpeg.
Use the reviewed Sound WAVs (field, lift, wave, spark) in the source folder.
The app and its offline build use the finished MP3 and need no source WAVs.
"""
import os
import sys
import wave
from pathlib import Path
import subprocess as sp
import numpy as n
sr = 48000
if len(sys.argv) not in (2,3):
    raise SystemExit("Usage: python build-firework-sounds.py OUTPUT.mp3 [SOURCE_FOLDER]")
def find_source():
 if len(sys.argv)==3:return Path(sys.argv[2])
 for parent in Path(__file__).resolve().parents:
  folder=parent/'work'/'sound-reprise-30'
  if (folder/'field.wav').is_file():return folder
 return Path.cwd()
source=find_source()
def load(name,seconds):
 file=source/(name+'.wav')
 if not file.is_file():
  raise SystemExit('Supply SOURCE_FOLDER containing field.wav, lift.wav, wave.wav and spark.wav')
 with wave.open(str(file)) as clip:
  if clip.getparams()[:4]!=(2,2,sr,seconds*sr):
   raise ValueError('Expected the original 48 kHz stereo PCM16 '+name+' take')
  return n.frombuffer(clip.readframes(clip.getnframes()),'<i2').reshape(-1,2).astype(float)/32768
field=load('field',18)
lift=load('lift',9)
water=load('wave',7)
spark=load('spark',7)
def take(data,start,t,rate=1,channel=.5):
 v=data[:,0]*channel+data[:,1]*(1-channel)
 return n.interp((start+t*rate)*sr,n.arange(len(v)),v)
def unit(x):
 return x/(n.max(abs(x))+1e-12)
g=n.random.default_rng(13101)
out=n.zeros(15*sr)
def norm(x):return x/(n.mean(x**2)**.5+1e-14)
def env(t,points):return n.interp(t,points[::2],points[1::2])
def trim(t,start=0,a=.002,r=.035):return n.minimum(1,n.maximum(0,(t-start)/a))*n.minimum(1,(t[-1]-t)/r)
def shape(x,flo,fhi,order=3):
 f=n.fft.rfftfreq(len(x),1/sr)+.0001
 return n.fft.irfft(n.fft.rfft(x)/n.sqrt((1+(f/fhi)**(order*2))*(1+(flo/f)**(order*2))),len(x))
def band(t,a,b,order=3):
 return norm(shape(g.normal(size=len(t)),a,b,order))
def ed(t,at,rate,a=.002):
 return n.exp(-n.maximum(0,t-at)/rate)*n.maximum(0,n.minimum(1,(t-at)/a))
def put(name,t,a,x,k,peak=.869):
 y=shape(n.tanh(x*k),32,16370)
 y=y*trim(t,0,.001,.05)
 y*=peak/n.max(abs(y));i=round(sr*a);out[i:i+len(y)]=y

def front(t,tw,at=.002):
 u=n.maximum(0,(t-at)/tw)
 return (1-u)*n.exp(-u)*n.clip((t-at)/.00015,0,1)

def snaps(t,at,dt,body,top,thin=1):
 # One pressure front propagating over many short, unequal paths.
 x=n.zeros_like(t)
 for t0,w,gain in zip(at,dt,body):
  i=round(t0*sr)
  count=min(round(.15*sr),len(t)-i)
  if count<10:continue
  u=t[:count]
  hump=front(u,.0015*w,.00045)*2.5+g.uniform(.28,.84)*front(u,.0026*w,.0027*w)
  air=band(u,235/w,650/w)*ed(u,.0005,.015*w,.0003)
  blast=band(u,840/w,5750/w)*ed(u,.00039,.006*w,.00021)
  edge=band(u,3900/w,11500/w)*ed(u,.00039,.0019*w,.00011)
  lower=band(u,77/w,198/w)*ed(u,.001,.042*w,.002)
  x[i:i+count]+=gain*trim(u,0,.00039,.016)*(hump*.48+air*.48+top*(blast*.56+edge*.62)+lower*.57*thin)
 return x
# Each capture lends one dominant pressure front. A separate, uneven
# low-frequency wave fills the body without retriggering the attack.
# Slot, duration, take onset, playback ratio, stereo balance, scale, air.
fronts=[
 (.02,1.06,.122,1.01,.48,1.08,.88),
 (1.11,.73,12.158,.79,.22,1.14,.73),
 (1.86,.56,15.661,.94,.58,1.05,.67),
 (2.44,.50,6.123,1.06,.26,1.19,.56),
 (2.96,.47,.123,1.22,.93,.86,1.27),
 (3.45,.43,12.159,1.21,.85,.79,1.15),
 (3.90,.48,9.132,.93,.86,1.04,.91)
]
for j,(slot,duration,start,rate,channel,size,top) in enumerate(fronts):
 t=n.arange(round(sr*duration))/sr
 hit=unit(shape(take(field,start,t,rate,channel),42,13700))
 reflection=unit(hit*ed(t,.026,.42,.061))
 # Vary the pressure-to-air ratio, especially for neighbouring mid-sized
 # shells. The two large crowns retain their broad individual attacks.
 edge=[1,1,.63,.31,.53,.89,.39][j]
 x=1.08*edge*hit+.31*reflection
 x+=1.16*edge*front(t,.0026*size,.002)
 x+=(.40+.26*(1-edge))*top*band(t,920,7800)*ed(t,.002,.016/edge**.42,.0006)
 # Very short, uneven echoes of the shell split across the opening crack.
 scatter=g.uniform(.001,.033,12)
 x+=snaps(t,scatter,g.uniform(.36,.85,12),g.uniform(.06,.23,12),top,.62)
 x+=(.21+.09*(1-edge))*band(t,158,685)*ed(t,.003,.058/edge**.5,.003)
 x+=.33*band(t,51/size,113/size)*ed(t,.002,.158*size,.009)
 x+=.17*band(t,94/size,232/size)*ed(t,.006,.156,.014)
 haze=.85+.16*band(t,3,17)
 x+=.117*band(t,42,142)*ed(t,.028,.309,.053)*haze
 x+=.081*band(t,147,563)*ed(t,.016,.205,.029)*haze
 x+=(.075+.082*(1-edge))*top*band(t,820,4010)*ed(t,.021,.147,.011)
 # Keep the rolled, lumpy decay below the peak even for short bright shells.
 x=1.45*unit(x)
 late=min(1,.548/n.max(abs(x[t>=.062])))
 x*=n.interp(t,[.029,.062],[1,late])
 put('main'+str(j),t,slot,x,1.14,.925)
def rise(j,t):
 # Unequal mortar charge and the rising irregular noise of the plume.
 thump=unit(shape(take(lift,[.284,6.311,.286][j],t,[.94,.91,1.2][j]),65,5700))
 x=thump*.83+snaps(t,[.003,.016,.042],[.89,1,1.07],[.39,.133,.055],.31)
 x+=.21*band(t,92,175)*ed(t,.006,.097,.009)
 x+=.164*band(t,56,105)*ed(t,.004,.077,.014)
 x+=.15*band(t,179,430)*ed(t,.021,.108,.01)
 x+=.066*band(t,435,1200)*ed(t,.014,.094,.008)
 a=t/t[-1]
 opening=.1+.81*n.sqrt(a)
 # The propulsion is broadband, changing resonance and air turbulence.
 # The upper partials gather as the lower roar rolls off into the distance.
 hiss=.036*band(t,161,712)*env(a,[0,.98,.2,.8,.55,.36,.81,.14,1,.1])
 hiss+=.018*band(t,901,2374)
 hiss+=.017*band(t,2010,7130)*opening
 wind=.83+.115*band(t,1.5,11)+.054*band(t,17,36)
 glide=[env(a,[0,460,.17,754,.49,1420,.8,2230,1,2460]),
        env(a,[0,1430,.13,1880,.41,1450,.81,1080,1,680]),
        env(a,[0,354,.27,640,.49,987,.82,1460,1,1800])][j]
 phase=n.cumsum(glide*(1+.023*band(t,.65,5)+.01*band(t,7,21)))/sr*2*n.pi
 for ratio,k,w in [(1,.024,155),(1.8,.017,329),(.71,.016,143)]:
  u=phase*ratio
  hiss+=k*(n.sin(u)*band(t,3,w)+n.cos(u)*band(t,3,w))*env(a,[0,.03,.078,.44,.23,1,.73,.84,.92,.66,1,.19])
 rush=unit(shape(take(lift,.397,t,[.73,.86,.59][j],.85),250,10500))
 whistle=unit(shape(take(lift,3.053,t,[1.11,.85,1.19][j],.92),740,5280))
 flame=.54*hiss*wind+(.056*rush+[.043,.006,.014][j]*whistle)
 x+=flame*trim(t,.016,.095,.3)*env(a,[0,.44,.083,1.52,.32,1.29,.6,1.05,.8,.78,1,.48])
 t0=g.uniform(.053,1.79,127)
 x+=snaps(t,t0,g.uniform(.29,.7,len(t0)),g.uniform(.004,.032,len(t0))*n.exp(-t0/1.1),.92,.43)
 return x
for j in range(3):
 t=n.arange(round(sr*1.95))/sr
 put('rise'+str(j),t,4.42+j*2,rise(j,t),1.33)
# Split the texture into seven separately triggerable popping grains.
# Each starts with a different little pressure tick, followed by a few
# irregular much quieter flecks. Their actual arrivals follow the stars.
t=n.arange(round(sr*.107))/sr
for j,a in enumerate([.494,.746,.90,1.237,1.774,2.038,2.466]):
 width=[.29,.51,.41,.23,.34,.67,.28][j]
 grain=unit(shape(take(spark,a,t,.69+.48*g.random(),.7),590,14500))
 x=snaps(t,[.002],[width],[.59],1.14,.22)
 x+=1.13*grain*ed(t,.001,.069,.001)
 x+=.071*band(t,706,2890)*ed(t,.003,.026,.002)
 u=g.uniform(.005,.078,g.integers(3,13))
 x+=snaps(t,u,g.uniform(.15,.53,len(u)),g.uniform(.023,.27,len(u)),1.21,.16)
 put('grain'+str(j),t,10.42+.12*j,shape(x,393+114*(j%4),14400),1.11)
# The soft sustained element is reserved for long trailing stars. Slowing
# it down brings out the individual embers and leaves room for the pops.
t=n.arange(round(sr*.705))/sr
x=unit(shape(take(spark,1.025,t,1.63,.91),375,12500))
x+=.41*unit(shape(take(spark,2.28,t,1.23,.04),295,11900))
x+=.011*band(t,240,689)+.006*band(t,1250,7400)
put('trail',t,11.265,shape(x,295,12100),2.14)
t=n.arange(round(sr*1.16))/sr
x=.36*band(t,60,180)+.17*band(t,156,425)+.048*band(t,230,1320)
x+=band(t,53,111)*.24
x*=ed(t,.003,.40,.063)*(.68+.22*band(t,1,9))
x+=.075*band(t,94,300)*ed(t,.07,.62,.067)
x+=.37*unit(shape(take(field,.244,t,1.07,.1),48,934))*trim(t,0,.03,.16)
put('roll',t,12.02,x,1.03)
t=n.arange(round(sr*1.76))/sr
x=.11*band(t,115,496)*(.86+.15*band(t,.6,6))
x+=.17*band(t,72,220)+.068*band(t,1120,3900)
for at in [.047,.63,1.09,1.17]:
 x+=.22*band(t,321,1242)*ed(t,at,.25,.076)+.117*band(t,1453,4493)*ed(t,at,.15,.047)
for i in range(163):
 at=g.uniform(.089,1.59)
 freq=g.uniform(880,3400)
 x+=n.sin(t*freq*2*n.pi+810*(t-at)**2)*ed(t,at,.0035,.0001)*g.uniform(.015,.157)
lap=unit(shape(take(water,1.85,t,1.37,.2),112,6390))
put('water',t,13.22,(.38*x+.53*lap)*trim(t,0,.27,.30),.76,.64)
sp.run([os.environ.get("FFMPEG_PATH","ffmpeg"), "-v", "error", "-y",
        "-ar","48000","-ac","1","-f","f32le","-i","pipe:0","-map_metadata","-1",
        "-c:a","libmp3lame","-b:a","128k",sys.argv[1]],
       input=out.astype("<f4").tobytes(), check=True)
