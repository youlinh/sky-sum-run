import assert from 'node:assert/strict'
import {test} from 'node:test'
import {hydrate,encode,startRun,standings,setLane,tick,hit,settle,upgrade,price} from '../dist/engine.mjs'
function play(run,steer){
  const distances=new Set(run.rows.map(r=>r.z))
  for(const z of distances){
    if(run.state!=='running')break
    const group=run.rows.filter(r=>r.z===z)
    const lane=steer(run,group,z)
    setLane(run,lane)
    while(run.z<z-.49&&run.state==='running')tick(run,1/60)
  }
  while(run.state==='running')tick(run,1/60)
  return run
}
const safe=(run,group)=>[run.lane,0,-1,1,-2,2].find(x=>!group.some(r=>r.x===x))
const grow=(run,group)=>
  group.filter(r=>r.ai&&r.value<run.value).sort((a,b)=>Number(b.value-a.value))[0]?.x??
  group.find(r=>!r.ai)?.x??safe(run,group)
const charge=(run,group,z)=>z===34?run.lane:group[0].x
test('new game, two +1s, 3+2, shortcut key, payment only once',()=>{
  const save=hydrate();assert.throws(()=>startRun(save,'rush'),/钥匙/)
  const a=play(startRun(save,'normal',81),(_,g,z)=>z>36?1:0)
  assert.deepEqual(a.events.slice(0,3).map(e=>e.after),[2n,3n,5n])
  assert.equal(a.reason,'first');assert.equal(standings(a).rank,1)
  assert.equal(a.value,19n);assert.ok(a.z<a.distance)
  assert.equal(settle(save,a).keyEarned,true)
  assert.equal(settle(save,a),null);assert.equal(save.coins,90n)
  assert.equal(save.normal,2);assert.equal(save.rush,1)
  assert.equal(startRun(save,'rush').value,10n)
})
test('matching, lethal, replay same starting number and stage, smaller is added',()=>{
  const saved=hydrate({base:8,normal:129})
  const a=startRun(saved,'normal',444)
  const collide=value=>hit(a,{x:0,value:BigInt(value),ai:true})
  collide(8);assert.equal(a.value,8n);assert.equal(a.lane,1)
  collide(7);assert.equal(a.value,15n)
  collide(16);assert.equal(a.state,'dead');assert.equal(settle(saved,a),null)
  const replay=startRun(saved,'normal',a.seed)
  assert.equal(replay.level,129);assert.equal(replay.value,8n);assert.equal(replay.z,0)
  assert.deepEqual(replay.rows,a.rows)
})
test('upgrades are persistent, no numeric upgrade limit, rush still begins at 10',()=>{
  let s=hydrate({key:true,coins:200})
  assert.equal(price(s),50n);assert.equal(upgrade(s),true)
  assert.equal(price(s),100n);assert.equal(upgrade(s),true)
  assert.equal(price(s),150n);assert.equal(upgrade(s),false)
  assert.equal(startRun(s).value,3n);assert.equal(startRun(s,'rush').value,10n)
  s.coins=10n**120n;s.base=10n**70n
  assert.equal(upgrade(s),true)
  assert.equal(hydrate(JSON.parse(encode(s))).base,10n**70n+1n)
})
test('normal 1–300 without a single first place, rebirth and automatic key',()=>{
  const s=hydrate()
  for(let i=1;i<=300;i++){
    assert.equal(s.normal,i)
    const run=play(startRun(s,'normal',i*41),safe)
    assert.equal(run.reason,'finish','normal stage '+i)
    const result=settle(s,run)
    assert.equal(s.key,i===300)
    assert.equal(result.autoRush,i===300)
  }
  assert.equal(s.normal,1);assert.equal(s.cycles,1)
  assert.equal(startRun(s,'rush').level,1)
  assert.equal(s.coins,15000n)
})
test('all 300 normal levels have a winning route, including top ranks and values over 10000',()=>{
  let biggest=0n
  for(let seed of [42,526,7424]){
    const s=hydrate({rush:29,key:true})
    for(let level=1;level<=300;level++){
      const r=play(startRun(s,'normal',seed),grow)
      assert.equal(r.state,'won','normal stage '+level+' seed '+seed)
      assert.equal(r.reason,'first','normal stage '+level+' seed '+seed)
      if(r.value>biggest)biggest=r.value
      const result=settle(s,r)
      assert.equal(result.autoRush,false)
    }
    assert.equal(s.rush,29);assert.equal(s.normal,1)
  }
  assert.ok(biggest>10000n)
})
test('all 150 rush stages start at 10 versus 15 and can be cleared with lane moves',()=>{
  for(let seed of [1,28,57,90,417]){
    const s=hydrate({key:true,normal:22,base:14})
    for(let i=1;i<=150;i++){
      const r=startRun(s,'rush',seed)
      assert.equal(r.level,i)
      assert.ok(r.rows.filter(o=>o.ai).every(o=>o.value===15n))
      play(r,charge)
      assert.equal(r.events[4].after,15n)
      assert.equal(r.events[5].after,16n)
      assert.equal(r.events[6].after,31n)
      assert.equal(r.state,'won','rush level '+i+' seed '+seed)
      assert.equal(r.absorbed,r.goal)
      const award=settle(s,r)
      assert.equal(award.finalRush,i===150)
    }
    assert.equal(s.normal,22);assert.equal(s.rush,150);assert.equal(s.rushWon,true)
  }
})
