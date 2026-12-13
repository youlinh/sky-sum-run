// One distance unit is a meter. AI rows use an interception point, not a spawn position.
export const maxLevel = {normal:300, rush:150}
const clamp = (n,min,max) => Math.max(min,Math.min(n,max))
const posInt = (raw, fallback=0n) => {
  try { const v=BigInt(raw); return v<0n ? fallback : v } catch {return fallback}
}
export function hydrate(raw={}) {
  const level = (key,max) => clamp(Math.trunc(+raw[key])||1,1,max)
  return { normal:level("normal",300), rush:level("rush",150), base:posInt(raw.base)||1n,
    coins:posInt(raw.coins), key:raw.key===true, best:posInt(raw.best,1n),
    cycles:Math.max(0,Math.trunc(+raw.cycles)||0), rushWon:raw.rushWon===true, sound:raw.sound!==false }
}
export const encode = save => JSON.stringify(save,(_,v)=>typeof v==='bigint'?String(v):v)
export const price = save => save.base*50n
export function upgrade(save) {
  if(save.coins<price(save)) return false
  save.coins-=price(save)
  save.base+=1n
  return true
}
export function compare(a,b) { return a>b?'absorb':a===b?'bounce':'defeat' }
function dice(seed) {
  let x=(seed|0)||99
  return n => {x^=x<<13; x^=x>>>17; x^=x<<5;return Math.floor((x>>>0)/4294967296*n)}
}
function buildTrack(mode,level,start,seed) {
  const rows=[], rand=dice((level*35609)^(seed*11969)^(mode==='rush'?945:0))
  let distance=0
  function put(z,x,v=0n,late=0n) {
    rows.push({z,x,value:BigInt(v),late:BigInt(late),ai:!!v,spent:false,done:false,
      wave:rand(21)/10, speed:v ? .13+rand(10)*.01 : 0})
  }
  const adjacent = (x,d=1)=>clamp(x+(x<=-2?d:x>=2?-d:rand(2)?-d:d),-2,2)
  let goal=0
  if(mode==='normal') {
    if(level===1) {
      // A centered opening, a right-hand chain for a quick win, and a safe way to the finish.
      put(11,0); put(22,0); put(36,0,2)
      put(47,1); put(48,-1); put(60,1,4); put(60,-1,11); put(63,0)
      put(73,1); put(74,-2); put(86,1,8); put(86,-1,5)
      put(98,-1); put(103,0); put(112,2,16); put(112,-1,4)
      put(124,1); put(126,-1); put(137,-1,7); put(138,2,9)
      put(150,-1); put(151,0); put(163,1,12); put(163,-2,5); put(174,0)
      distance=188
    } else {
      let z=10, lane=0, running=1
      const count=Math.min(21,4+Math.floor(Math.sqrt(level)*.94)+rand(3))
      put(z,lane);put(z+=9,lane);running+=2
      const first=level<5?0:adjacent(0)
      for(let k=0;k<count;k++) {
        lane=k===0?first:adjacent(lane,(level>45&&rand(5)===0)?2:1)
        z+=14+rand(5)
        const ally=Math.max(2,Math.floor(running*(.79+rand(20)*.01)))
        put(z,lane,ally)
        const free=[-2,-1,0,1,2].filter(x=>x!==lane).sort((a,b)=>a-b)
        const decoy=free.splice(rand(free.length),1)[0]
        put(z,decoy,k%4===2?running:running+2+rand(Math.max(3,running>>1)))
        if(level>12&&rand(3))put(z,free.splice(rand(free.length),1)[0],Math.max(1,Math.floor(running*.35)))
        put(z,free[rand(free.length)])
        running+=ally
        if(k<2||!rand(3)){
          put(z+=9,lane)
          put(z,adjacent(lane),0)
          running++
        }
      }
      distance=z+25
    }
    // Even very large starting numbers have a rival. Upgrades still make every other rival easier.
    let top=rows.filter(r=>r.ai).reduce((a,b)=>a.value>b.value?a:b)
    if (top.value<=start) top.value=start+2n
  } else {
    // All sprint opponents start at 15. Later packs gain strength after the opening.
    let z=4,lane=0,patrol=-1
    goal=Math.min(8,3+Math.floor((level-1)/25))
    for(let i=0;i<6;i++) {
      z+=7
      if(level>1 && (i===2 || (i===4&&level>45)))lane=adjacent(lane)
      if(i===3)patrol=lane===-1?1:-1
      put(z,lane)
      if(i>=2)put(z,lane>=0?-2:2)
    }
    put(34,patrol,15)
    put(z+=13,lane,15)
    for(let i=1;i<goal+3;i++) {
      z+=10
      put(z,lane)
      const prev=lane;lane=adjacent(lane)
      if(i%2 || level>18) put(z,lane)
      z+=13+rand(5)
      const val=Math.floor(15*1.65**i)
      put(z,lane,15,val)
      put(z,prev,15,i<3?15:Math.max(15,Math.floor(val*.39)))
      const side=[-2,-1,0,1,2].filter(x=>x!==lane&&x!==prev)
      put(z,side[rand(side.length)],15,val*3)
    }
    distance=z+19
  }
  rows.sort((a,b)=>a.z-b.z)
  return {rows,goal,distance}
}
export function startRun(save,mode='normal',seed=(Math.random()*100000)|0) {
  if(mode==='rush'&&!save.key)throw Error('需要钥匙')
  const isRush=mode==='rush', level=save[mode], value=isRush?10n:save.base
  const speed=isRush?11+level*.041:9.4+Math.sqrt(level-1)*.43
  return {mode,level,value,speed,seed,...buildTrack(mode,level,value,seed),
      z:0, lane:0, x:0, elapsed:0, absorbed:0, collected:0, state:'running',reason:'',events:[]}
}
export function standings(run) {
  let rank=1,top=0n,total=1
  for(const r of run.rows) {
    if(!r.ai||r.spent)continue
    total++
    if(r.value>top)top=r.value
    if(r.value>=run.value)rank++
  }
  return {rank,top,total}
}
export function setLane(run,lane) {
  if(run.state==='running')run.lane=clamp(Math.round(lane),-2,2)
}
export function hit(run,row) {
  const before=run.value, other=row.ai?row.value:1n, action=row.ai?compare(before,other):'pick'
  if(action==='defeat'){
    run.reason='stronger';run.state='dead'
  }else if(action==='bounce'){
    run.lane=clamp(row.x+(row.x>0?-1:1),-2,2)
  }else{
    row.spent=true
    run.value+=other
    if(row.ai)run.absorbed++
    else run.collected++
  }
  run.events.push({action,before,other,after:run.value,lane:row.x})
  if(run.state==='running'&&run.mode==='normal'&&standings(run).rank===1){
    run.reason='first';run.state='won'
  }
  if(run.state==='running'&&run.mode==='rush'&&run.absorbed>=run.goal){
    run.reason='rush';run.state='won'
  }
}
export const gap=(run,row)=>(row.z-run.z)*(1-row.speed)
export const aiX=(run,row)=>row.x+Math.sin(run.elapsed*2.1+row.wave*5)*.14*Math.min(1,Math.abs(row.z-run.z)/8)
export function tick(run,dt) {
  if(run.state!=='running')return
  run.elapsed+=dt
  run.x+=clamp(run.lane-run.x,-dt*7.9,dt*7.9)
  run.z=Math.min(run.distance,run.z+run.speed*dt)
  for(const row of run.rows) {
    if(row.done)continue
    if(row.late && run.z>=Math.max(57,row.z-49)) {
      row.value=row.late
      row.late=0n
    }
    if(row.z<=run.z+.5) {
      row.done=true
      if(Math.abs(run.x-row.x)<=.52)hit(run,row)
      if(run.state!=='running')return
    }
  }
  if(run.z>=run.distance) {
    run.state=run.mode==='normal'?'won':'dead'
    run.reason=run.mode==='normal'?'finish':'short'
  }
}
export function settle(save,run) {
  if(run.state!=='won'||run.paid)return null
  run.paid=true
  const rush=run.mode==='rush', first=run.reason==='first'
  const reborn=!rush&&run.level===300
  const keyEarned=!save.key&&!rush&&(first||reborn)
  const finalRush=rush&&run.level===150
  const bonus=BigInt((rush?85:50)+run.absorbed*5+(first?25:0))
  save.coins+=bonus
  if(run.value>save.best)save.best=run.value
  if(keyEarned)save.key=true
  if(reborn){save.cycles++;save.normal=1}
  else if(finalRush)save.rushWon=true
  else save[run.mode]=run.level+1
  return {bonus,reborn,first,keyEarned,autoRush:reborn&&keyEarned,finalRush}
}
