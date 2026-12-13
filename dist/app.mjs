import {startRun,tick,standings,setLane,settle,hydrate,encode,price,upgrade} from './engine.mjs'
import {renderer,short} from './scene.mjs'
const $=id=>document.getElementById(id)
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>'
const flag=mode=>mode==='rush'?'冲锋关':'普通关'
const num=n=>String(n).padStart(2,'0')
const track=$('track'),home=$('homeView'),dlg=$('dialog'),overlay=$('overlay')
const key='sky-sum.1'
let save,canSave=true
try {save=hydrate(JSON.parse(localStorage.getItem(key)||'{}'))}catch{save=hydrate();canSave=false}
const scene=renderer($('race'))
let run,phase='home',previous=0,delay=0,notice=0,popup,gesture,playing=false,sound,autoClock=0
let mathTime=0, hintTime=0,activeSeed,displayRank='',displayGoal=''
const tips=$('tip')
function toast(msg){
  clearTimeout(notice);tips.hidden=false;tips.textContent=msg
  notice=setTimeout(()=>{tips.hidden=true},2050)
}
function persist(){
  try {localStorage.setItem(key,encode(save))}catch{if(canSave)toast('当前浏览器无法保存进度');canSave=false}
}
function unlockAudio(){
  if(!save.sound)return
  try {
    sound ||= new (window.AudioContext||window.webkitAudioContext)()
    if(sound.state==='suspended')sound.resume().catch(()=>{})
  }catch{}
}
function note(frequency,offset=0,span=.13,gain=.05,wave='sine',end=frequency){
  if(!save.sound||!sound||sound.state!=='running')return
  const t=sound.currentTime+offset,o=sound.createOscillator(),v=sound.createGain()
  o.type=wave;o.frequency.setValueAtTime(frequency,t);o.frequency.exponentialRampToValueAtTime(end,t+span)
  v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(gain,t+.009)
  v.gain.exponentialRampToValueAtTime(.0001,t+span)
  o.connect(v);v.connect(sound.destination);o.start(t);o.stop(t+span+.02)
}
const chime=(f)=>f.forEach((n,i)=>note(n,.085*i,.3,.065,'triangle'))
const pip=()=>note(570,0,.13,.034,'sine',830)
function soundIcon(){
  $('audio').innerHTML=icon(save.sound?'sound':'mute')
  $('audio').title=save.sound?'关闭声音':'开启声音'
  $('audio').setAttribute('aria-label',$('audio').title)
}
function refresh(){
  $('goldText').textContent=short(save.coins);$('keyText').textContent=save.key?'1':'0'
  $('stageNum').textContent=num(save.normal)
  $('available').hidden=save.coins<price(save)
  $('charge').className='action small '+(save.key?'cyan':'steel')
  $('charge').innerHTML='<span>'+icon(save.key?'bolt':'lock')+'冲锋关</span>'
  $('charge').setAttribute('aria-label',save.key?'冲锋关，第 '+save.rush+' 关':'冲锋关，尚未解锁')
  soundIcon()
}
function bind(id,fn){$(id).onclick=()=>{unlockAudio();pip();fn()}}
function clearPopup(){
  overlay.hidden=true;dlg.innerHTML='';popup='';tips.hidden=true
}
function panel(name,title,body,buttons=[],allowClose=true,header=''){
  gesture=null;popup=name;overlay.hidden=false
  dlg.innerHTML=(allowClose?'<button class="round x" id="xBtn" aria-label="关闭">'+icon('close')+'</button>':'')+
    header+'<h2 id="heading">'+title+'</h2>'+body
  if(allowClose)bind('xBtn',dismiss)
  for(const [label,fn,theme='primary',symbol=''] of buttons){
    const b=document.createElement('button')
    b.className=theme==='flat'?'flat':'action '+theme
    b.innerHTML='<span>'+(symbol?icon(symbol):'')+label+'</span>'
    b.onclick=()=>{unlockAudio();pip();fn()};dlg.append(b)
  }
  dlg.scrollTop=0
}
function dismiss(){
  if(phase==='paused')resume()
  else if(phase==='home')clearPopup()
}
function returnHome(){
  phase='home';run=null;gesture=null;clearPopup();home.hidden=false;track.hidden=true;refresh()
}
const info=(sym,title,text)=>'<div class="info">'+(sym==='num'?'<em>+1</em>':icon(sym))+'<div><b>'+title+'</b>'+text+'</div></div>'
function guide(){
  panel('guide','怎么玩',info('flag','跑到终点就过关','自动向前跑。左右滑动、点两侧按钮，或按方向键、A 和 D 变道。')+
  info('num','吃小数，躲大数','捡到 +1，数字就加 1。碰到更小的对手会相加，相等会弹开，撞上大数就从本关重来。')+
  info('key','拿第一，解锁冲锋关','数字超过所有 AI 就立即赢得钥匙。普通关共 300 关，全部打通后回到第 1 关，缺少钥匙时会自动获得并进入冲锋关。')+
  info('bolt','冲锋关共 150 关','从 10 开始，对手起步为 15。先收集 6 个 +1，再去追击。后面的对手会变强。')+
  '<p class="muted">'+(canSave?'进度保存在当前浏览器。':'浏览器未开启本地存储。')+' 已重生 '+save.cycles+' 次，最高数字 '+short(save.best)+'。</p>',
  [['知道了',clearPopup]])
}
function upgradeView(){
  const cost=price(save),can=save.coins>=cost
  panel('shop','升级初始数字','<p>升级后，每次进入普通关都会更强。</p><div class="compare">'+short(save.base)+icon('up')+'<strong>'+short(save.base+1n)+'</strong></div>'+
    '<div class="prize">'+icon('coin')+'金币 '+short(save.coins)+'</div><p class="muted">'+(can?'冲锋关仍从 10 开始':('还差 '+short(cost-save.coins)+' 金币，普通关过关至少奖励 50 金币。'))+'</p>',
    [[(can?'升级　':'需要　')+short(cost)+' 金币',()=>{
      if(!upgrade(save)){toast('通关即可获得金币');return}
      persist();refresh();chime([522,659,784,1046]);upgradeView();toast('已升级！初始数字为 '+short(save.base))
    },can?'primary':'steel','coin'],[can?'返回主界面':'去普通关',can?clearPopup:()=>start('normal'),can?'flat':'cyan']])
}
function rushMenu(){
  if(!save.key){
    panel('locked','冲锋关未解锁','<p>在任意普通关拿到<strong>排行榜第一名</strong>，就能获得钥匙，马上挑战 150 关。</p><p class="muted">如果一直没有拿到钥匙，打通普通关第 300 关后会自动解锁。</p>',[['去普通关',()=>start('normal'),'primary','play']],true,'<div class="medal">'+icon('key')+'</div>')
    return
  }
  panel('rushMenu','冲锋关 · 第 '+save.rush+' 关','<p>你从 <strong>10</strong> 出发，对手从 <strong>15</strong> 起跑。<br>先捡到第 6 个 +1，再吃掉第一个对手。</p><p class="muted">本关目标为吃掉 '+(3+Math.floor((save.rush-1)/25))+' 名对手，后面的对手会逐步变强。</p>',
    [[save.rushWon?'再战最后一关':'开始冲锋',()=>start('rush'),'primary','bolt']],true,'<div class="pill">冲锋进度　'+save.rush+' / 150'+(save.rushWon?'　已通关':'')+'</div>')
}
function loading(){
  if(playing)return
  playing=true
  scene.ready.then(()=>{playing=false},()=>{playing=false})
}
function cue(text){$('ready').hidden=!text;$('ready').textContent=text}
function hint(text,seconds=3){$('hint').textContent=text;hintTime=seconds}
async function start(mode,seed){
  if(mode==='rush'&&!save.key){rushMenu();return}
  phase='loading';clearPopup();gesture=null;unlockAudio()
  if(playing)toast('跑道准备中…')
  try{await scene.ready}catch{
    phase='home';returnHome();toast('跑道图片加载失败，请刷新页面再试');return
  }
  if(phase!=='loading')return
  tips.hidden=true;run=startRun(save,mode,seed)
  activeSeed=run.seed
  home.hidden=true;track.hidden=false
  $('levelName').textContent=flag(mode)+' '+num(run.level)
  $('math').textContent='';mathTime=0;displayRank='';displayGoal=''
  scene.resize();scene.reset()
  hint(mode==='rush'?'先收集 6 个 +1':'左右滑动或按方向键变道',mode==='rush'?4.4:3.15)
  ready(.86)
}
function ready(t){
  phase='ready';delay=t;cue('准备');updateHUD();scene.paint(run,0)
  previous=performance.now();schedule()
}
function changeLane(x){
  if(!run||!['running','ready'].includes(phase))return
  const old=run.lane;setLane(run,x)
  if(old!==run.lane)note(220,0,.088,.017,'sine',350)
}
function move(delta){if(run)changeLane(run.lane+delta)}
function updateHUD(){
  const {rank,total,top}=standings(run)
  const progress=Math.min(100,run.z/run.distance*100)+'%'
  $('fill').style.width=progress;$('pin').style.left=progress
  const a=run.mode==='rush'?icon('bolt')+'追击 <b>'+run.absorbed+'</b> / '+run.goal:
    icon('crown')+'第 <b>'+rank+'</b> / '+total+' 名'
  const b=run.mode==='rush'?'当前力量 '+short(run.value):'领先数字 '+short(top>run.value?top:run.value)
  if(a!==displayRank){displayRank=a;$('rank').innerHTML=a}
  if(b!==displayGoal){displayGoal=b;$('target').textContent=b}
}
function equation(html,time){
  $('math').innerHTML=html;mathTime=time
}
function react(e){
  scene.burst(run,e)
  if(e.action==='defeat'){note(180,0,.49,.12,'triangle',43);return}
  if(e.action==='bounce'){
    note(170,0,.27,.09,'triangle',630);equation(short(e.before)+' = '+short(e.other)+'　弹开！',1.1)
    gesture=null;return
  }
  if(e.action==='absorb')chime([440,660,880]);else note(660+run.collected%6*70,0,.24,.059,'sine',1020+70*(run.collected%6))
  equation(short(e.before)+' + '+short(e.other)+' = <strong>'+short(e.after)+'</strong>',1.35)
  if(run.level===1&&run.mode==='normal'&&run.absorbed===1&&e.action==='absorb')hint('向右变道，追上数字 4',2.4)
  if(run.mode==='rush'&&e.after===16n)hint('超过 15 了，追上对手！',1.6)
}
function pause(){
  if(!['running','ready'].includes(phase))return
  phase='paused';cue('')
  panel('pause','已暂停','<p>'+flag(run.mode)+' · 第 '+run.level+' 关　'+Math.round(run.z*100/run.distance)+'%</p>'+
    '<div class="rowBtns"><button class="flat" id="boardBtn">'+icon('crown')+' 排行榜</button><button class="flat" id="audioBtn">'+icon(save.sound?'sound':'mute')+' '+(save.sound?'关闭':'开启')+'声音</button></div>',
    [['继续游戏',resume,'primary','play'],['重玩本关',()=>start(run.mode,activeSeed),'cyan','retry'],['返回主界面',returnHome,'flat']])
  bind('boardBtn',rankPanel)
  bind('audioBtn',()=>{toggleSound();$('audioBtn').innerHTML=icon(save.sound?'sound':'mute')+' '+(save.sound?'关闭':'开启')+'声音'})
}
function rankPanel(){
  if(!run||!['paused','running','ready'].includes(phase))return
  phase='paused';cue('')
  const all=run.rows.filter(r=>r.ai&&!r.spent).map((r,i)=>({n:'AI '+num(i+1),v:r.value}))
  all.push({n:'你',v:run.value,me:true})
  all.sort((a,b)=>a.v>b.v?-1:a.v<b.v?1:0)
  let list=all.map((r,i)=>(i<5||r.me)?'<div class="ranking '+(r.me?'self':'')+'"><span>'+num(i+1)+'</span><b>'+r.n+'</b><strong>'+short(r.v)+'</strong></div>':'').join('')
  panel('ranks','本关排行榜',list+'<p class="muted">数字相同时，需要再加 1 才能超过对手。</p>',[['继续游戏',resume,'primary','play']])
}
function resume(){
  clearPopup();gesture=null;phase='ready';delay=.62;cue('准备');previous=performance.now();schedule()
}
function finish(){
  gesture=null;cue('');hint('',0);$('math').textContent=''
  if(run.state==='dead'){
    phase='lost';delay=2.3
    const fail=run.events.at(-1)
    const shortfall=run.reason==='short'
    const msg=shortfall?'<p>吃掉了 '+run.absorbed+' 名对手，还差 '+(run.goal-run.absorbed)+' 名。</p>':
      '<div class="compare">'+short(run.value)+' &lt; <strong>'+short(fail.other)+'</strong></div><p>下次避开红色数字，先吃绿色数字。</p>'
    panel('lose',shortfall?'再追一次':'撞上大数了',msg+'<p class="muted" id="retryText">即将在本关重生</p>',[['立即重来',()=>start(run.mode,activeSeed),'primary','retry'],['返回主界面',returnHome,'flat']],false)
    return
  }
  const award=settle(save,run);persist();phase='won'
  const {bonus,first,keyEarned,reborn,autoRush,finalRush}=award
  chime(first||keyEarned?[523,659,784,1046,1318]:[392,523,659,784])
  const header='<div class="medal">'+icon(keyEarned?'key':first||reborn||finalRush?'crown':'flag')+'</div>'
  const title=reborn?'300 关全部通关！':finalRush?'冲锋关全部通关！':first?'第一名！':run.mode==='rush'?'冲锋成功！':'顺利过关！'
  let msg=reborn?'<p>普通关已重生，回到第 1 关。<br>金币和升级已保留。</p>':''
  if(keyEarned)msg+='<p><strong>获得钥匙，冲锋关已解锁！</strong></p>'
  if(autoRush)msg+='<p id="autoText">即将进入冲锋关第 1 关</p>'
  if(!save.key)msg+='<p class="muted">下次超过所有对手，就能拿到钥匙。</p>'
  const last=run.events.at(-1)
  if(last&&['absorb','pick'].includes(last.action)&&run.reason!=='finish'){
    msg+='<p>'+short(last.before)+' + '+short(last.other)+' = <strong>'+short(last.after)+'</strong></p>'
  }
  msg+='<div class="stats"><div>最终数字<b>'+short(run.value)+'</b></div><div>吃掉对手<b>'+run.absorbed+'</b></div><div>金币奖励<b style="color:#ffda40">+'+bonus+'</b></div></div>'
  const buttons=[]
  if(keyEarned)buttons.push(['进入冲锋关',()=>start('rush'),'primary','bolt'])
  if(!autoRush&&!finalRush)buttons.push([reborn?'从第 1 关重生':keyEarned?'普通关 · 下一关':'下一关',()=>start(run.mode),keyEarned?'cyan':'primary','play'])
  if(finalRush)buttons.push(['返回普通关',()=>start('normal'),'primary','play'])
  buttons.push(['返回主界面',returnHome,'flat'])
  panel('won',title,msg,buttons,false,header)
  if(autoRush){phase='transfer';autoClock=3.3}
}
let scheduled=false
function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(frame)}}
function frame(t){
  scheduled=false
  const dt=Math.min(.08,Math.max(0,(t-previous)/1000));previous=t
  if(document.hidden){if(phase==='running')pause();return}
  if(phase==='ready'){
    delay-=dt
    if(delay<=0){phase='running';cue('');note(660,0,.22)}
    else if(delay<.38)cue('跑！')
  }
  if(phase==='running'){
    let remain=dt
    while(remain>0&&run.state==='running'){const step=Math.min(remain,.012);tick(run,step);remain-=step}
    if((mathTime-=dt)<=0&&$('math').textContent)$('math').textContent=''
    if((hintTime-=dt)<=0&&$('hint').textContent)$('hint').textContent=''
    for(const e of run.events)react(e)
    updateHUD();scene.paint(run,dt)
    if(run.state!=='running')finish()
    run.events.length=0
  }else if(phase==='lost'){
    delay-=dt
    if(delay<=0){start(run.mode,activeSeed);return}
    $('retryText').textContent=Math.ceil(delay)+' 秒后在本关重生'
  }else if(phase==='transfer'){
    autoClock-=dt
    if(autoClock<=0){start('rush');return}
    $('autoText').textContent=Math.ceil(autoClock)+' 秒后进入冲锋关第 1 关'
  }
  if(['running','ready','lost','transfer'].includes(phase))schedule()
}
function toggleSound(){save.sound=!save.sound;unlockAudio();persist();soundIcon();pip()}
bind('start',()=>start('normal'));bind('guide',guide);bind('audio',toggleSound);bind('levelUp',upgradeView)
bind('charge',rushMenu);bind('pauseBtn',pause)
if(!document.fullscreenEnabled)$('full').hidden=true
bind('full',async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
  catch{toast('当前窗口不支持全屏')}
})
document.onfullscreenchange=()=>{
  $('full').innerHTML=icon(document.fullscreenElement?'shrink':'expand')
  $('full').title=document.fullscreenElement?'退出全屏':'全屏'
  $('full').setAttribute('aria-label',$('full').title)
}
for(const [id,d] of [['left',-1],['right',1]]){
  $(id).onpointerdown=e=>{e.preventDefault();move(d)}
  $(id).onclick=e=>{if(!e.detail)move(d)}
}
const canvas=$('race')
canvas.onpointerdown=e=>{
  if(!run||gesture||!['running','ready'].includes(phase))return
  canvas.setPointerCapture(e.pointerId)
  gesture={id:e.pointerId,x:e.clientX,start:run.lane,moved:false}
}
canvas.onpointermove=e=>{
  if(!gesture||gesture.id!==e.pointerId)return
  const dx=e.clientX-gesture.x,unit=Math.max(32,Math.min(90,scene.lane*.97))
  if(Math.abs(dx)>unit*.33||gesture.moved) {
    gesture.moved=true
    changeLane(gesture.start+Math.sign(dx)*Math.floor(Math.abs(dx)/unit+.67))
  }
}
canvas.onpointerup=e=>{
  if(!gesture||gesture.id!==e.pointerId)return
  if(!gesture.moved)move(e.clientX>innerWidth/2?1:-1)
  gesture=null
}
canvas.onpointercancel=()=>{gesture=null}
document.onkeydown=e=>{
  const k=e.key.toLowerCase()
  if(e.metaKey||e.ctrlKey||e.altKey)return
  if(e.repeat&&(k===' '||k==='escape'||k==='enter'))return
  if(k==='escape'||k==='p'||k===' '&&phase!=='home'){
    e.preventDefault()
    if(phase==='paused'||popup&&phase==='home')dismiss()
    else pause()
  }else if((k===' '||k==='enter')&&phase==='home'&&!popup&&document.activeElement.tagName!=='BUTTON'){
    e.preventDefault();start('normal')
  }else if(['running','ready'].includes(phase)){
    if(['arrowleft','a','arrowright','d'].includes(k)){
      e.preventDefault();if(!e.repeat)move(k==='arrowleft'||k==='a'?-1:1)
    }
  }
}
overlay.onclick=e=>{if(e.target===overlay)dismiss()}
const ranking=$('rank').parentElement
ranking.setAttribute('role','button');ranking.tabIndex=0;ranking.setAttribute('aria-label','本关排行榜');ranking.onclick=rankPanel
ranking.onkeydown=e=>{if(e.key==='Enter')rankPanel()}
document.onvisibilitychange=()=>{if(document.hidden)pause();else{previous=performance.now();schedule()}}
window.onresize=()=>{if(run&&!track.hidden){scene.resize();scene.paint(run,0)}}
for(let i=0;i<15;i++){
  const b=document.createElement('b')
  b.style.cssText='top:'+(55+Math.random()*52)+'%;left:'+(34+Math.random()*72)+'%;animation-delay:-'+(Math.random()*7)+'s'
  document.querySelector('.glints').append(b)
}
refresh();loading()
if(!canSave)toast('请允许浏览器保存游戏进度')
