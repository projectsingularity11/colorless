import './style.css'
import {passages,valid,objective} from './passages'
import {TideScore} from './score'
import {crossings,coda,jobs,check} from './story'

const ui=document.querySelector('#ui'),loading=document.querySelector('#loading')
const legacy='undertone.lagoon.1',slot='undertone.riva.2',prefKey=legacy+'.settings'
function read(key){try{return JSON.parse(localStorage.getItem(key))}catch{return null}}
function write(key,value){try{localStorage.setItem(key,JSON.stringify(value))}catch{}}
const prefs={volume:.52,quiet:matchMedia('(prefers-reduced-motion:reduce)').matches,scale:1,...read(prefKey)}
const score=new TideScore()
let game=read(slot)||read(legacy),world,page='home',overlay='',index=0,gate=0,stopIndex=-1
let picks=[],result='',study=false
let lineSet=[],callback,ready=false,selected=0,timer
if(!game||!Number.isInteger(game.step)||game.step<0||game.step>7||!Array.isArray(game.answers)||!['intro','fly','scene','end','job','brief','farewell'].includes(game.part)||!crossings[game.id])game=null
if(game&&!Array.isArray(game.visits)){
  game.visits=[]
  game.step=0
  if(game.part==='fly'||game.part==='job')game.part='intro'
}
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
    screen('<section class="cover"><h1>Undertone</h1><p>The Water Between Us</p>'+
      group([...(game&&game.part!=='end'?[btn('continue','Continue')]:[]),btn('new','New story'),btn('settings','Settings'),btn('credits','Credits')])+'</section><a class="byline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenFreeMap · OpenMapTiles · © OpenStreetMap contributors</a>')
  }
  if(page==='talk')line()
  if(page==='brief')brief()
  if(page==='visit')visit()
  if(page==='atlas')atlas()
  if(page==='job')task()
  if(page==='fly')flight()
  if(page==='farewell'){
    screen('<section class="subtitle choices"><small>Sonia</small><p>One seed caught in the fold of my scarf. I could feel it against my neck the whole way here.</p>'+group([btn('plant','Save it for the shop window.'),btn('release','Let it go with the others.')])+'</section>')
  }
  if(page==='end'){
    screen('<section class="cover epilogue"><small>Venice &nbsp; / &nbsp; The next morning</small><h2>After the tide</h2>'+
      [...coda(game.answers),game.seeds?'Mina found you a pot. On the label, in her terrible handwriting, she put both your names.':'All the way back, your hand kept going to the empty fold in your scarf.'].map(x=>'<p>'+x+'</p>').join('')+group([btn('credits','Credits'),btn('home','Title screen')])+'</section>')
  }
}
async function enter(){
  if(!ready)return
  ready=false
  loading.textContent=page==='home'?'Opening Venice':chapter().place
  loading.hidden=false
  try{
    await world.load(page==='home'?0:game.id)
    if(page!=='home'){
      score.chapter=game.id
      world.reset(game.visits)
      if(game.part==='brief'||game.part==='job'){page=game.part;picks=[];result='';study=game.id===3;show()}
      if(game.part==='intro')dialogue(chapter().intro,startFlight)
      if(game.part==='fly'){page='fly';show()}
      if(game.part==='scene')dialogue(chapter().scene,choose)
      if(['farewell','end'].includes(game.part)){page=game.part;show()}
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

  gate=performance.now()+(prefs.quiet?180:Math.min(1300,360+words.length*10))
  screen('<header><small>'+number(game.id)+' &nbsp; '+chapter().place+' &nbsp; / &nbsp; '+chapter().hour+'</small>'+btn('pause','Pause')+'</header>'+
    '<section class="subtitle" aria-live="polite"><small>'+who+'</small><p>'+words+'</p>'+btn('next',index===lineSet.length-1&&callback===startFlight?'Take flight':'Continue')+'</section>')
}
function choose(){
  screen('<section class="subtitle choices"><small>Sonia</small>'+group(chapter().choices.map(([label],i)=>btn('answer'+i,label)))+'</section>')
}
function startFlight(){
  game.part=page='fly';game.step=0;game.visits=[]
  world.reset();save();show()
}
function brief(){
  screen('<video autoplay muted playsinline preload="auto" src="/riva.mp4"></video><section class="prologue"><small>Venice &nbsp; / &nbsp; The night before</small><h2>The last delivery</h2>'+
    '<p>Tomorrow, Sonia and her friends will scatter her father’s sunflower seeds from a boat on the Grand Canal.</p>'+
    '<p>At the family flower shop, she keeps saying “I’m fine.” Everyone believes her. Now she has one night to finish the orders, arrange the crossing and find the words to say goodbye.</p>'+
    '<p>Fly to the bakery and ferry office for two order slips. Then find Mina. You can follow the canal in either direction.</p>'+btn('begin','Begin the crossing')+'</section>')
  if(prefs.quiet)ui.querySelector('video').pause()
}
function task(){
  const j=jobs[game.id],solved=result==='done'
  const options=j.pieces.flatMap((text,i)=>picks.includes(i)?[]:[btn('pick'+i,text)])
  const memory=game.id===3
  screen('<section class="panel work"><small>'+number(game.id)+' &nbsp; / &nbsp; '+chapter().title+'</small><h2>'+j.name+'</h2><p>'+
   (solved?j.finish:study||!memory?j.note:'Undo the knot in reverse order.')+'</p>'+
   (study?'<p class="thread">'+j.pieces.join(' → ')+'</p>'+btn('hide','Turn the wreath over'):
    solved?btn('deliver','Meet '+(game.id===3?'the others':chapter().name)):
    '<p class="thread">'+(picks.length?picks.map(k=>j.pieces[k]).join(' · '):'Choose '+j.order.length)+'</p>'+
    (result==='retry'?'<p role="status">'+j.hint+'</p>':'')+group(options)+
    (picks.length?btn('undo','Undo last'):'')+(memory?btn('study','See the knot again'):''))+'</section>')
}
function flight(){
 const boat=game.id===1,level=game.id===2
 screen('<header><div><small>'+number(game.id)+' &nbsp; / &nbsp; '+chapter().place+'</small><h3 id="mission">'+objective(game.id,game.visits)+'</h3></div><div class="tools">'+btn('chart','Route')+btn('pause','Pause')+'</div></header>'+
  '<span id="aim"></span><div id="memory" aria-live="polite"></div>'+
  '<div class="course"><button id="use" hidden data-act="use"></button><strong id="hint"></strong>'+
  '<span class="desktop">W forward &nbsp; S reverse &nbsp; '+(boat?'A D steer':'Arrows steer'+(level?' & climb':'' )+' &nbsp; Shift gust')+' &nbsp; Space interact &nbsp; M route</span>'+
  '<span class="touch">'+(boat?'Drag pad to steer':'Drag pad to steer & climb')+'</span></div>'+
  '<div class="throttle"><button id="sail">'+(boat?'Ahead':'Glide')+'</button><button id="astern">Back</button></div><button id="pad" aria-label="Steer">✥</button>')
  const sail=ui.querySelector('#sail'),pad=ui.querySelector('#pad')
  for(const button of [sail,ui.querySelector('#astern')]){
    button.onpointerdown=e=>{e.preventDefault();button.setPointerCapture(e.pointerId);world.guide(true,button!==sail)}
    button.onlostpointercapture=()=>world.guide(false)
  }
  const move=e=>{
    const b=pad.getBoundingClientRect()
    if(pad.hasPointerCapture(e.pointerId)){
      const x=(e.clientX-b.x-b.width/2)/28,y=(e.clientY-b.y-b.height/2)/28
      world.stick(x/Math.max(1,Math.abs(x)),y/Math.max(1,Math.abs(y)))
    }
  }
  pad.onpointerdown=e=>{e.preventDefault();pad.setPointerCapture(e.pointerId);move(e)}
  pad.onpointermove=move
  pad.onlostpointercapture=()=>world.stick(0,0)
}
function caught(i){
 if(overlay||page!=='fly')return
 stopIndex=i
 page='visit';show()
}
function visit(){
 const [, , ,name,action,words]=passages[game.id][stopIndex]
 const ok=valid(game.id,stopIndex,game.visits)
 const blocked=game.id===1&&(stopIndex===1||stopIndex===2)?words:objective(game.id,game.visits)+' first.'
 screen('<section class="panel landing"><small>'+chapter().place+'</small><h2>'+name+'</h2><p>'+(ok?words:blocked)+'</p>'+
 group([...(ok?[btn('accept',action)]:[]),btn('return','Back to the canal')])+'</section>')
}
function atlas(){
 const id=game.id
 const items=passages[id].map(([u,x,y,name],i)=>{
   const got=game.visits.includes(i),available=valid(id,i,game.visits)
   const caption=(got?'✓  ':'')+name+'<small>'+(x<0?'Left':'Right')+(id===2?' · '+Math.round(y)+' m high':'')+'</small>'
   return available?btn('focus'+i,caption):'<div>'+caption+'</div>'
 })
 screen('<section class="panel map"><small>'+chapter().place+'</small><h2>'+objective(id,game.visits)+'</h2><p>'+
 ['Choose either order first. Fly low near the striped posts and take both slips to Mina.',
 'Pilot the boat. Bring the four friends, then a family of six. Leave the choir and neighbors for the second trip.',
 'Find three loose pages. Climb and descend to catch each one before meeting Iris.',
 'Ask all three friends for a hand. You can meet them in any order.'][id]+
 '</p><nav>'+items.join('')+'</nav>'+btn('return','Back to the canal')+'</section>')
}
function panel(name){
  overlay=name;world.mode('pause');mix()
  let body='',title=''
  if(name==='pause'){
    title=chapter().title
    body=group([btn('close','Resume'),...(page==='fly'?[btn('reset','Return to last stop')]:[]),btn('settings','Settings'),btn('credits','Credits'),btn('home','Save and return to title')])
  }
  if(name==='replace'){
    title='Begin again?';body='<p>Replace the current adventure? Your progress in this story will be lost.</p>'+group([btn('close','Keep my place'),btn('fresh','Start over')])
  }
  if(name==='settings'){
    title='Settings'
    body='<label>Music <input type="range" min="0" max="1" step=".02" value="'+prefs.volume+'"></label><label>Resolution <select>'+[1,.8,.6].map(v=>'<option value="'+v+'" '+(prefs.scale===v?'selected':'')+'>'+Math.round(v*100)+'%</option>').join('')+'</select></label><label>Reduced motion <input type="checkbox" '+(prefs.quiet?'checked':'')+'></label><label>Guided steering <input id="assist" type="checkbox" '+(prefs.assist?'checked':'')+'></label><p id="audioStatus">Use W and S to move. Steer with the arrows, then press Space to interact. On touch, hold Glide and drag the pad. Guided steering follows the selected stop while you hold forward.</p>'
  }
  if(name==='credits'){
    title='Credits'
    body='<p>Original idea by Lynn Gameson · Assirem Benseddik</p><p>The Water Between Us · Original chamber score using <a href="https://github.com/sgossner/VSCO-2-CE">Versilian Studios Community Edition</a> samples (CC0).</p><button id="download" data-act="record">Download the score · WAV</button><p>Opening film made with HappyWan. Rialto and the boats modeled in Blender. Map via OpenFreeMap and OpenMapTiles, © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> (ODbL). Plaster, tile and paving textures from <a href="https://polyhaven.com/license">Poly Haven · CC0</a>.</p><p><a href="/anton.txt">Anton</a> · <a href="/caveat.txt">Caveat</a> · <a href="/dmsans.txt">DM Sans</a> · <a href="/barlowcondensed.txt">Barlow Condensed</a> (OFL)</p>'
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
  if(k==='plant'||k==='release'){
    game.seeds=+(k==='plant');score.chime(3);game.part=page='end';save();show()
  }
  if(k==='begin'){game.part='intro';save();dialogue(chapter().intro,startFlight)}
  if(k==='study'||k==='undo'||k==='hide'){
    if(k==='undo')picks.pop();else picks=[]
    result='';study=k==='study';task()
  }
  if(k.startsWith('pick')){
    picks.push(+k.at(-1));result=check(jobs[game.id],picks)
    if(result==='retry')picks.pop()
    else score.chime(picks.length)
    task()
  }
  if(k==='deliver'){game.part='scene';save();dialogue(chapter().scene,choose)}
  if(k==='home'){page='home';enter()}
  if(k==='pause'||k==='settings'||k==='credits')panel(k)
  if(k==='close'){
    if(['settings','credits'].includes(overlay)&&!['home','end'].includes(page))panel('pause')
    else if(page==='talk'&&index===lineSet.length){overlay='';world.mode('talk');mix();choose()}
    else show()
  }
  if(k==='reset'){world.reset(game.visits);show()}
  if(k==='chart'){page='atlas';show()}
  if(k==='return'||k.startsWith('focus')){
    if(k.startsWith('focus'))world.select(+k.at(-1))
    page='fly';show()
  }
  if(k==='use')world.interact()
  if(k==='accept'){
    game.visits.push(stopIndex);game.step=game.visits.length
    score.chime(game.step)
    if(stopIndex===world.total()-1){
      game.part=page='job';picks=[];result='';study=game.id===3
    }else{
      world.advance(stopIndex);page='fly'
    }
    save();show()
    if(page==='fly'&&chapter().memories[game.step-1]){
      const memory=ui.querySelector('#memory')
      memory.textContent=chapter().memories[game.step-1]
      timer=setTimeout(()=>memory.textContent='',3800)
    }
  }
  if(k==='new'&&game&&game.part!=='end'){panel('replace');return}
  if(['new','fresh','continue'].includes(k)){
    sound()
    if(k!=='continue'){game={id:0,seeds:0,step:0,visits:[],part:'brief',answers:[]};save()}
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
      if(game.id===3){game.part=page='farewell';save();show()}
      else{game.id++;game.visits=[];game.part='intro';game.step=0;save();enter()}
    })
  }
}
ui.onclick=e=>{const el=e.target.closest('[data-act]');if(el)act(el.dataset.act)}
ui.oninput=e=>{
  const el=e.target
  if(el.type==='range'){prefs.volume=+el.value;sound()}
  if(el.type==='checkbox')prefs[el.id==='assist'?'assist':'quiet']=el.checked
  if(el.tagName==='SELECT')prefs.scale=+el.value
  write(prefKey,prefs);world.settings(prefs);mix()
}
addEventListener('keydown',e=>{
  if(!ready)return
  const k=e.key.toLowerCase()
  if(k==='escape'){if(page==='visit'||page==='atlas')act('return');else if(overlay)act('close');else if(page==='fly'||page==='talk'||page==='job')panel('pause');return}
  if(['INPUT','SELECT','A'].includes(e.target.tagName))return
  if(!overlay&&page==='fly'){
    if(k==='m'){act('chart');return}
    if(k===' '||k.startsWith('arrow'))e.preventDefault()
    if(k===' '&&e.repeat)return
    world.control(k,true);return
  }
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
