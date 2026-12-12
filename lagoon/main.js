import './style.css'
import {TideScore} from './score'
import {crossings,coda} from './story'

const ui=document.querySelector('#ui'),loading=document.querySelector('#loading')
const slot='undertone.lagoon.1',prefKey=slot+'.settings'
function read(key){try{return JSON.parse(localStorage.getItem(key))}catch{return null}}
function write(key,value){try{localStorage.setItem(key,JSON.stringify(value))}catch{}}
const prefs={volume:.52,quiet:matchMedia('(prefers-reduced-motion:reduce)').matches,scale:1,...read(prefKey)}
const score=new TideScore()
let game=read(slot),world,page='home',overlay='',index=0,gate=0,point=0
let lineSet=[],callback,ready=false,selected=0,timer
if(!game||!Number.isInteger(game.step)||game.step<0||game.step>7||!Array.isArray(game.answers)||!['intro','fly','scene','end'].includes(game.part)||!crossings[game.id])game=null
const chapter=()=>crossings[game.id]
const save=()=>write(slot,game)
const number=n=>['I','II','III','IV'][n]
const btn=(action,name)=>'<button data-act="'+action+'">'+name+'</button>'
const group=buttons=>'<nav>'+buttons.join('')+'</nav>'
function screen(content){
  ui.innerHTML=content
  ui.className=(overlay||page)+(prefs.quiet?' still':'')
  selected=0
}
function sound(){
  score.begin(prefs.volume).catch(()=>{document.querySelector('#audioStatus')?.replaceChildren('Audio unavailable')})
}
function mix(){
  score.gain(prefs.volume*(overlay?.26:page==='talk'?.6:1))
  document.body.classList.toggle('quiet',prefs.quiet)
}
function show(){
  overlay=''
  clearTimeout(timer)
  world.mode(page==='home'||page==='end'?'title':page)
  mix()
  if(page==='home'||page==='end')document.querySelector('canvas').style.filter='none'
  if(page==='home'){
    screen('<section class="cover"><small>Venezia &nbsp; / &nbsp; A botanical flight</small><h1>Undertone</h1><p>The Water Between Us</p>'+
      group([...(game&&game.part!=='end'?[btn('continue','Continue')]:[]),btn('new','New story'),btn('settings','Settings'),btn('credits','Credits')])+'</section>')
  }
  if(page==='talk')line()
  if(page==='fly')flight()
  if(page==='end'){
    screen('<section class="cover epilogue"><small>Venice &nbsp; / &nbsp; The next morning</small><h2>After the tide</h2>'+
      [...coda(game.answers),...(game.seeds>0?['You kept '+game.seeds+(game.seeds===1?' seed':' seeds')+' for the window box above the shop.']:[])].map(x=>'<p>'+x+'</p>').join('')+group([btn('credits','Credits'),btn('home','Title screen')])+'</section>')
  }
}
async function enter(){
  if(!ready)return
  ready=false
  loading.textContent=page==='home'?'The lagoon':'Crossing to '+chapter().place
  loading.hidden=false
  try{
    await world.load(page==='home'?0:game.id)
    if(page!=='home'){
      score.chapter=game.id
      point=Math.min(game.step||0,world.total()-1)
      world.reset(point)
      if(game.part==='intro')dialogue(chapter().intro,startFlight)
      if(game.part==='fly'){page='fly';show()}
      if(game.part==='scene')dialogue(chapter().scene,choose)
      if(game.part==='end'){page='end';show()}
    }else show()
    ready=true;loading.hidden=true
  }catch(err){failure(err)}
}
function failure(err){
  console.error(err)
  loading.hidden=false
  loading.innerHTML='Unable to open the lagoon. Check your connection and WebGL settings. <button>Retry</button>'
  loading.querySelector('button').onclick=()=>location.reload()
}
function dialogue(lines,done){
  page='talk';index=0;lineSet=lines;callback=done;show()
}
function line(){
  const [who,words]=lineSet[index]
  world.speak(who)
  document.querySelector('canvas').style.filter='saturate('+([.57,.45,.69,1.09][game.id])+')'
  gate=performance.now()+(prefs.quiet?180:Math.min(1300,360+words.length*10))
  screen('<header><small>'+number(game.id)+' &nbsp; '+chapter().place+' &nbsp; / &nbsp; '+chapter().hour+'</small>'+btn('pause','Pause')+'</header>'+
    '<section class="subtitle" aria-live="polite"><small>'+who+'</small><p>'+words+'</p>'+btn('next',index===lineSet.length-1&&callback===startFlight?'Take flight':'Continue')+'</section>')
}
function choose(){
  screen('<section class="subtitle choices"><small>Sonia</small>'+group(chapter().choices.map(([label],i)=>btn('answer'+i,label)))+'</section>')
}
function startFlight(){
  game.part=page='fly';game.step=point=0
  world.reset(0);save();show()
}
function flight(){
  document.querySelector('canvas').style.filter='saturate('+[.78,.62,.84,1.15][game.id]+')'
  screen('<header><div><small>'+number(game.id)+' &nbsp; / &nbsp; '+chapter().place+'</small><h3>'+chapter().mission+'</h3></div>'+btn('pause','Pause')+'</header>'+
   '<div class="bearing"><i id="wind">↑</i><output></output></div>'+
   '<div id="memory" aria-live="polite"></div><footer><span id="count"></span><div><b id="hint">Hold Space to ride the wind</b><br>W S fly · A D turn · Q E descend / rise · Drag to look</div>'+
   '<button id="sail">Hold to glide</button></footer>')
  count()
  const sail=ui.querySelector('#sail')
  sail.onpointerdown=e=>{e.preventDefault();sail.setPointerCapture(e.pointerId);world.guide(true)}
  sail.onlostpointercapture=()=>world.guide(false)
  sail.onkeydown=e=>{if(e.key==='Enter')world.guide(true)}
  sail.onkeyup=()=>world.guide(false)
}
function count(){
  document.querySelector('#count').textContent=(point+1)+' / '+world.total()+'  blooms'
}
function caught(i,golden){
  if(page!=='fly'||overlay)return
  if(golden){
    game.seeds=(game.seeds||0)+1
    score.chime(i+1)
    const n=document.createElement('em')
    n.textContent='Golden seed  ·  '+game.seeds
    ui.append(n);setTimeout(()=>n.remove(),1400)
  }
  score.chime(i)
  if(i===world.total()-1){
    game.part='scene';game.step=i;save()
    dialogue(chapter().scene,choose);return
  }
  if(i%2===0&&i<6){
    const m=ui.querySelector('#memory')
    m.textContent=chapter().memories[i/2]
    clearTimeout(timer);timer=setTimeout(()=>m.textContent='',3400)
  }
  world.advance();game.step=++point;save();count()
}
function panel(name){
  overlay=name;world.mode('pause');mix()
  let body='',title=''
  if(name==='pause'){
    title=chapter().title
    body=group([btn('close','Resume'),...(page==='fly'?[btn('reset','Return to last bloom')]:[]),btn('settings','Settings'),btn('credits','Credits'),btn('home','Save and return to title')])
  }
  if(name==='replace'){
    title='Begin again?';body='<p>Replace this lagoon crossing? Your earlier edition save stays separate.</p>'+group([btn('close','Keep my place'),btn('fresh','Start over')])
  }
  if(name==='settings'){
    title='Settings'
    body='<label>Music <input type="range" min="0" max="1" step=".02" value="'+prefs.volume+'"></label><label>Resolution <select>'+[1,.8,.6].map(v=>'<option value="'+v+'" '+(prefs.scale===v?'selected':'')+'>'+Math.round(v*100)+'%</option>').join('')+'</select></label><label>Reduced motion <input type="checkbox" '+(prefs.quiet?'checked':'')+'></label><p id="audioStatus">Hold Space or the glide control to follow a flower. Release as it glows to catch a seed for your window box. Use W / S to fly, A / D to turn and Q / E to change height. Drag to look around.</p>'
  }
  if(name==='credits'){
    title='Credits'
    body='<p>Original idea by Lynn Gameson · Assirem Benseddik</p><p>The Water Between Us · Original chamber score using <a href="https://github.com/sgossner/VSCO-2-CE">Versilian Studios Community Edition</a> samples (CC0).</p><button id="download" data-act="record">Download the score · WAV</button><p>Venice photography by Greg Zaal. Botanical models by Jenelle van Heerden, James Ray Cock and Rico Cilliers. <a href="https://polyhaven.com/license">Poly Haven · CC0</a>.</p><p>Bodoni Moda and Manrope · <a href="/bodonimoda.txt">OFL</a> / <a href="/manrope.txt">OFL</a></p>'
  }
  screen('<section class="panel" role="dialog" aria-modal="true" aria-label="'+title+'"><small>Undertone</small><h2>'+title+'</h2>'+body+(name==='pause'?'':btn('close','Back'))+'</section>')
  ui.querySelectorAll('a').forEach(el=>{el.target='_blank';el.rel='noopener'})
}
function act(k){
  if(!ready)return
  if(k==='record'){
    const b=document.querySelector('#download')
    b.disabled=true;b.textContent='Rendering the chamber score…'
    import('./record').then(m=>m.record()).then(()=>b.textContent='Download again').catch(()=>b.textContent='Retry the download').finally(()=>b.disabled=false)
  }
  if(k==='home'){page='home';enter()}
  if(k==='pause'||k==='settings'||k==='credits')panel(k)
  if(k==='close'){
    if(['settings','credits'].includes(overlay)&&!['home','end'].includes(page))panel('pause')
    else if(page==='talk'&&index===lineSet.length){overlay='';world.mode('talk');mix();choose()}
    else show()
  }
  if(k==='reset'){world.reset(point);show()}
  if(k==='new'&&game&&game.part!=='end'){panel('replace');return}
  if(['new','fresh','continue'].includes(k)){
    sound()
    if(k!=='continue'){game={id:0,seeds:0,step:0,part:'intro',answers:[]};save()}
    page='start';enter()
  }
  if(k==='next'&&performance.now()>gate){
    if(++index<lineSet.length)line()
    else callback()
  }
  if(k.startsWith('answer')){
    const n=Number(k.at(-1)),[,who,text]=chapter().choices[n]
    dialogue([[who,text]],()=>{
      game.answers[game.id]=n
      if(game.id===3){game.part=page='end';save();show()}
      else{game.id++;game.part='intro';game.step=0;save();enter()}
    })
  }
}
ui.onclick=e=>{const el=e.target.closest('[data-act]');if(el)act(el.dataset.act)}
ui.oninput=e=>{
  const el=e.target
  if(el.type==='range'){prefs.volume=+el.value;sound()}
  if(el.type==='checkbox')prefs.quiet=el.checked
  if(el.tagName==='SELECT')prefs.scale=+el.value
  write(prefKey,prefs);world.settings(prefs);mix()
}
addEventListener('keydown',e=>{
  if(!ready)return
  const k=e.key.toLowerCase()
  if(k==='escape'){if(overlay)act('close');else if(page==='fly'||page==='talk')panel('pause');return}
  if(['INPUT','SELECT','A'].includes(e.target.tagName))return
  if(!overlay&&page==='fly'){if(k===' ')e.preventDefault();world.control(k,true);return}
  const buttons=[...ui.querySelectorAll('button')]
  if(['arrowup','arrowdown'].includes(k)){
    e.preventDefault()
    const i=buttons.indexOf(document.activeElement)
    selected=i<0?0:(i+(k==='arrowup'?-1:1)+buttons.length)%buttons.length
    buttons[selected]?.focus()
  }
  if(['enter',' '].includes(k)){
    e.preventDefault()
    if(!buttons.length)return
    if(!e.repeat)(buttons.includes(document.activeElement)?document.activeElement:buttons[0].dataset.act==='pause'?buttons[1]:buttons[0])?.click()
  }
})
addEventListener('keyup',e=>world?.control(e.key.toLowerCase(),false))
addEventListener('blur',()=>{if(ready&&page==='fly'&&!overlay)panel('pause')})
document.onvisibilitychange=()=>{if(document.hidden)score.ctx?.suspend();else score.ctx?.resume()}
const canvas=document.querySelector('canvas')
canvas.onpointerdown=e=>{if(page==='fly'&&!overlay)canvas.setPointerCapture(e.pointerId)}
canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))world.drag(e.movementX,e.movementY)}
import('./world').then(w=>{
  world=w;world.settings(prefs);world.contact(caught);ready=true;enter()
}).catch(failure)
