"""The Lunch Bell, three original 32-bar variations. Render with FluidSynth and FFmpeg."""
import ctypes as C
from pathlib import Path
import math, subprocess
lib=C.CDLL('libfluidsynth.so.3')
ptr=C.c_void_p
lib.new_fluid_settings.restype=lib.new_fluid_synth.restype=ptr
settings=ptr(lib.new_fluid_settings())
lib.fluid_settings_setnum(settings,b'synth.sample-rate',C.c_double(44100))
lib.fluid_settings_setnum(settings,b'synth.gain',C.c_double(.49))
synth=ptr(lib.new_fluid_synth(settings))
assert lib.fluid_synth_sfload(synth,b'/usr/share/sounds/sf2/TimGM6mb.sf2',1)>=0
# strings, cello, harp, oboe, flute, horns, pizzicato, celesta, violin
for ch,(program,pan) in enumerate(zip([48,42,46,68,73,60,45,8,40],[42,80,28,59,76,92,52,84,36])):
    lib.fluid_synth_program_change(synth,ch,program)
    lib.fluid_synth_cc(synth,ch,10,pan)
    lib.fluid_synth_cc(synth,ch,91,48)
# Keep the solo off center, close enough to hear phrasing, not a heavy wet pad.
lib.fluid_synth_cc(synth,8,10,48)
lib.fluid_synth_cc(synth,8,91,57)
lib.fluid_synth_cc(synth,8,7,95)
lib.fluid_synth_pitch_wheel_sens(synth,8,2)
# Scale degrees. Each space is an eighth note, hyphens hold, dots breathe.
verse=['. 5 6 8 - 7','5 - - 3 - .','4 5 6 5 - 3','2 - - - . .',
       '. 3 5 6 - 5','4 - 3 2 - 1','2 - 3 5 - 2','1 - - - . .']
bridge=['8 - 7 6 5 3','4 - - 6 - .','7 - 6 5 3 2','3 - - - . 5',
        '6 8 9 10 - 9','8 - 7 6 - 4','5 - - 2 3 4','5 - - - . .']
answer=['. 5 6 8 - 9','10 - - 9 8 5','6 - 5 4 3 2','3 - - 5 - .',
        '6 5 4 3 - 1','2 4 6 5 - 3','2 - - 5 - 7','8 - - - . .']
def render(name,root,scale,tempo,bass):
    events=[]
    beat=60/tempo/3
    def pitch(d):
        o,p=divmod(d-1,7)
        return root+scale[p]+12*o
    # Lean slightly into the first pulse of a phrase, then let its cadence
    # breathe. Apply it to the whole arrangement so the solo stays grounded.
    ticks=[0.0]
    for k in range(192):
        phase=k%24
        stretch=1+0.047*math.cos(phase*math.tau/24)+0.10*max(0,(phase-19)/4)**2
        ticks.append(ticks[-1]+beat*stretch)
    def seconds(t):
        k=min(int(t),191)
        return ticks[k]+(t-k)*(ticks[k+1]-ticks[k])
    def event(t,kind,ch,a,b=0):
        events.append((round(44100*t),kind,ch,a,b))
    def play(ch,t,d,l,v):
        start,end=seconds(t),seconds(t+l)
        if ch!=8:
            event(start,3,ch,pitch(d),v)
            event(end,0,ch,pitch(d))
            return
        length=end-start
        # Use the same melody, with phrase-shaped bow pressure. Each onset
        # settles into pitch before vibrato develops, then relaxes at release.
        phrase=(t%48)/48
        weight=.85+.15*math.sin(phrase*math.pi)
        strong=t%3<.15
        lead=min(.019,length*.08)
        first=max(0,start-lead)
        rate=5.08+.30*math.sin(t*.41)+(.18 if name=='terrace' else 0)
        depth=(7.5 if length<.39 else 16.5)*weight
        phase0=.55*math.sin(t*2.31)
        pulses=max(3,round(96*length))
        for j in range(pulses):
            u=j/(pulses-1)
            age=u*length
            delayed=min(1,max(0,(age-.12)/.24))
            delayed=delayed**2*(3-2*delayed)
            drift=(-4 if strong else 2.4)*math.exp(-age/.071)
            cents=drift + delayed*depth*(.83+.17*u)*math.sin(math.tau*(rate*age+.20*age*age)+phase0)
            swell=math.sin(math.pi*min(1,u/.96))**.73
            bow=(.60+.35*swell)*weight
            if u>.83:bow*=1-.40*((u-.83)/.17)**1.5
            event(first+age,1,ch,8192+round(cents*8192/200))
            event(first+age,2,ch,11,round(127*bow))
        event(first,3,ch,pitch(d),max(35,v-4+(4 if strong else 0)))
        event(end-lead,0,ch,pitch(d))
    for bar,row in enumerate(verse+bridge+verse+answer):
        b=bar*6
        r=bass[bar%16]
        amp=round(6*math.sin(bar*.78))+[0,6,-3,9][bar//8]
        # cello changes direction on the second dotted quarter
        play(1,b,r-14,5.78 if bar%2 else 3.32,65+amp)
        if not bar%2:play(1,b+3.36,r-10,2.4,53+amp)
        for n in [r-7,r-5,r-3]:
            play(0,b+.04,n,5.88,40+amp)
        if bar in [6,7,11,14,15,26,28,30,31]:
            play(5,b+.1,r-3,5.3,49+amp)
        for i,d in enumerate([0,4,7,9,7,4] if bar%2==0 else [0,2,4,7,4,2]):
            if i==4 and name=='rain':continue
            play(2,b+i+.024*(i%3),r-7+d,1.83,60+amp-(i%3)*5)
        if name=='terrace' or 8<=bar<16:
            for i,d in [(0,r-7),(3,r-3),(5,r-5)]:
                play(6,b+i,d,.66,58+amp)
        notes=row.split()
        for i,n in enumerate(notes):
            if n in ['.','-']:continue
            j=i+1
            while j<6 and notes[j]=='-':j+=1
            d=int(n)
            voice=([3,8,4,3] if name=='rain' else [4,3,8,4])[bar//8]
            play(voice,b+i+.045,d+(7 if voice==4 else 0),j-i-.068,69+amp-i)
            if bar>=24 or (bar%4==3 and i==0):
                play(7,b+i+.08,d+7,j-i,45+amp)
            if bar>=24:play(0,b+i+.03,d+7,j-i-.08,44+amp)
    out=bytearray()
    frame=0
    last_frame=round(44100*ticks[-1])
    boundary=(last_frame,0,0,0,0)
    for end,kind,ch,k,v in sorted(e for e in events if e[0]<last_frame)+[boundary]:
        size=end-frame
        if size>0:
            buf=C.create_string_buffer(4*size)
            lib.fluid_synth_write_s16(synth,size,buf,0,2,buf,1,2)
            out.extend(buf.raw)
        if kind==3: lib.fluid_synth_noteon(synth,ch,k,v)
        elif kind==2: lib.fluid_synth_cc(synth,ch,k,v)
        elif kind==1: lib.fluid_synth_pitch_bend(synth,ch,k)
        else: lib.fluid_synth_noteoff(synth,ch,k)
        frame=end
    for channel in range(9): lib.fluid_synth_all_sounds_off(synth,channel)
    lib.fluid_synth_pitch_bend(synth,8,8192)
    lib.fluid_synth_cc(synth,8,11,127)
    target=Path('garden/audio')/(name+'.mp3')
    subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar','44100','-ac','2','-i','-','-af',f'loudnorm=I=-18:TP=-2:LRA=10,afade=t=out:st={frame/44100-.42}:d=.42'.replace('d=.42','d=0.42'),'-ar','44100','-b:a','112k',target],input=out,check=True)
    print(target)
render('gate',62,[0,2,3,5,7,9,10],65,[1,3,4,5,6,4,5,1,6,4,5,1,4,2,5,5])
render('rain',60,[0,2,3,5,7,8,10],52,[1,3,4,5,6,4,5,1,6,4,7,3,4,6,5,1])
render('terrace',62,[0,2,4,5,7,9,11],84,[1,3,4,5,6,4,5,1,6,4,5,1,4,2,5,1])

# A single D4 for the responsive interface and the silver buds
def pluck():
    for ch,v in [(2,103),(7,75)]:
        lib.fluid_synth_noteon(synth,ch,62,v)
    buf=C.create_string_buffer(4*44100*3)
    lib.fluid_synth_write_s16(synth,44100*3,buf,0,2,buf,1,2)
    subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar','44100','-ac','2','-i','-','-af','afade=t=out:st=2:d=1,volume=6dB','-b:a','128k','garden/audio/pluck.mp3'],input=buf.raw,check=True)
pluck()
