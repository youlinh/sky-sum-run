import {gap,aiX,compare} from './engine.mjs'
export function short(v){
  const s=String(v)
  return s.length>8?s[0]+'.'+s.slice(1,4)+'e'+(s.length-1):s
}
const pi=Math.PI, tau=2*pi, min=Math.min,max=Math.max
const cap=(x,a=0,b=1)=>max(a,min(x,b))
const load=p=>{const im=new Image();im.src='./assets/'+p;return im}
export function renderer(canvas){
  const ctx=canvas.getContext('2d',{alpha:false})
  const sky=load('summit.png'), player=load('sprint.webp')
  const ready=Promise.all([sky.decode(),player.decode()])
  const rivals=document.createElement('canvas')
  let w=0,h=0,vx,vy,eye,foot,lane,scale,dpr,lean=0,clock=0,drift=0,ps=[],flashes=[]
  const resize=()=>{
    w=canvas.clientWidth;h=canvas.clientHeight
    if(!w||!h)return
    dpr=min(devicePixelRatio||1,2,Math.sqrt(1840000/w/h))
    canvas.width=w*dpr;canvas.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0)
    vy=h*(w<h*.9?.335:.32);foot=h*(w<h*.9?.806:.847)
    eye=w<h*.9?15:12.8
    lane=min(w*.184,h*.169)
    scale=min(h*.261,w*.37)
  }
  function onscreen(z,x){
    const s=eye/(eye+z)
    return {x:vx+(x-drift)*lane*s, y:vy+(foot-vy)*s, s}
  }
  function poly(c,...p){
    ctx.beginPath();ctx.moveTo(p[0],p[1])
    for(let i=2;i<p.length;i+=2)ctx.lineTo(p[i],p[i+1])
    ctx.closePath();ctx.fillStyle=c;ctx.fill()
  }
  function ribbon(x1,x2,a,b,c,up=0,down=0){
    const p=onscreen(a,x1),q=onscreen(b,x1),rw=(x2-x1)*lane
    poly(c,p.x,p.y-up*p.s,q.x,q.y-up*q.s,q.x+rw*q.s,q.y-down*q.s,p.x+rw*p.s,p.y-down*p.s)
  }
  function gradient(x,y,X,Y,c){
    const g=ctx.createLinearGradient(x,y,X,Y)
    c.forEach((v,i)=>g.addColorStop(i/(c.length-1),v));return g
  }
  function beam(ax,ay,bx,by,width,color){
    ctx.lineWidth=width;ctx.strokeStyle=color;ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(bx,by);ctx.stroke()
  }
  function oval(x,y,a,b,c){
    ctx.beginPath();ctx.ellipse(x,y,a,b,0,0,tau);ctx.fillStyle=c;ctx.fill()
  }
  function halo(x,y,r,col,ys=1){
    ctx.save();ctx.translate(x,y);ctx.scale(1,ys)
    const g=ctx.createRadialGradient(0,0,0,0,0,r)
    g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00')
    ctx.fillStyle=g;ctx.fillRect(-r,-r,2*r,2*r);ctx.restore()
  }
  function backdrop(run){
    const sw=max(w*1.07,h*1.57), sh=h*1.12
    ctx.drawImage(sky,(w-sw)*(w<h*.9?.176:.5)-drift*lane*.23,-h*.108,sw,sh)
    if(run.mode==='rush'||run.level%6===0){
      ctx.fillStyle=gradient(0,0,0,h,['#3b0b8355','#ff9c563b','#fff0']);ctx.fillRect(0,0,w,h)
    }
    if(run.level%6===3){
      ctx.fillStyle=gradient(0,0,0,h,['#0c19616b','#c4edff1a','#0032ae26']);ctx.fillRect(0,0,w,h)
    }
    const glow=run.mode==='rush'?'#ffbb7985':'#fff8bc77'
    halo(w*.07-drift*30,h*.245,h*.34,glow)
    // High-altitude contrails
    for(let i=0;i<2;i++){
      const x=w*(.68+i*.023)+clock*w*.004,y=h*(.19-i*.023)-clock*h*.001
      beam(x,y,x-.158*w,y+h*.046,h*.0016,gradient(x,y,x-w*.158,y+h*.046,['#fff9','#fff0']))
      oval(x,y,max(1.3,h*.0028),max(.7,h*.00135),'#fff')
    }
    // The far end of the suspended deck dissolves into the clouds.
    ribbon(-2.7,2.7,114,193,'#e4ebf4')
  }
  function deck(run){
    const begin=-eye*.36,end=125
    const tint=run.mode==='rush'
    ribbon(-2.62,2.62,begin,end,gradient(0,vy,0,h,['#f3fbff','#c9d6e8','#a4b7d2','#71869f']))
    const warm=gradient(vx-lane*2.5,0,vx+lane*2.5,0,['#ffe4b450','#fff7dcb0','#fff0','#95baf322','#283d6723'])
    ribbon(-2.62,2.62,begin,end,warm)
    // Inset metal plates and expansion gaps
    const step=5.8
    for(let n=Math.floor((begin+run.z)/step);n*step-run.z<end;n++){
      const a=step*n-run.z, b=a+step
      if(b<=begin)continue
      const z=max(begin,a)
      const p=onscreen(z,-2.52),q=onscreen(z,2.52)
      if(n%2===0)ribbon(-2.52,2.52,z,b,'#f5fcff15')
      if(p.y<h+1){
        beam(p.x,p.y,q.x,q.y,max(.55,p.s*1.65),'#3854789c')
        beam(p.x,p.y+1.4*p.s,q.x,q.y+1.4*p.s,max(.5,p.s*1.18),'#ffffffbf')
        if(z<30)for(let i=-2;i<=2;i++) {
          for(const j of [-.405,.405]){
            const pt=onscreen(z,i+j)
            oval(pt.x,pt.y-3*p.s,p.s*1.35,p.s*.8,'#31466397')
          }
        }
      }
    }
    for(let i=-2;i<=2;i++){
      ribbon(i-.442,i-.43,begin,end,'#3849792e')
      ribbon(i-.43,i-.424,begin,end,'#ffffff87')
      ribbon(i+.42,i+.426,begin,end,'#ffffff9c')
      ribbon(i+.426,i+.433,begin,end,'#40587654')
    }
    for(let i=-1.5;i<=1.5;i++){
      ribbon(i-.028,i+.028,begin,end,'#1e4a9044')
      ribbon(i-.021,i+.021,begin,end,'#f5fcffed')
      ribbon(i-.008,i+.008,begin,end,'#fff')
    }
    for(let side of [-1,1]){
      const strip=(x,y,a,b,c,u,d)=>ribbon(side*x,side*y,a,b,c,u,d)
      const lift=lane*.127
      strip(2.28,2.35,begin,end,'#617994')
      strip(2.15,2.46,begin,end,tint?'#ff5f2157':'#00e7ff59')
      strip(2.26,2.364,begin,end,tint?'#ff7614':'#00c9ff')
      strip(2.29,2.334,begin,end,'#eaffff')
      strip(2.395,2.428,begin,end,'#f6fbff')
      strip(2.49,2.635,begin,end,'#183659')
      strip(2.495,2.538,begin,end,'#384e69')
      strip(2.54,2.54,begin,end,'#122848',lift,0)
      strip(2.54,2.74,begin,end,'#e4eff8',lift,lift)
      strip(2.735,2.79,begin,end,'#61758e',lift,lift*.66)
      strip(2.54,2.72,begin,end,'#89a8c6',lift*.96,lift*.96)
      strip(2.552,2.726,begin,end,'#e0e7eb',lift*1.02,lift*1.02)
      for(let n=Math.floor((begin+run.z)/step);n*step-run.z<end;n++){
        const a=n*step-run.z
        if(a<begin)continue
        strip(2.555,2.72,a,a+step*.72,'#ff760c',lift*1.032,lift*1.032)
        strip(2.57,2.615,a,a+step*.72,'#ffa81b',lift*1.05,lift*1.05)
        strip(2.54,2.54,a,a+step*.72,'#d25505',lift,lift*.57)
        strip(2.54,2.727,a+step*.76,a+step*.81,'#506485',lift*1.03,lift*1.03)
        strip(2.54,2.54,a+step*.12,a+step*.61,'#fffce4',lift*.45,lift*.21)
        if(a<36)strip(2.08,2.14,a,a+.97,'#f7fafbbb')
      }
    }
    // Light on polished panels
    poly(gradient(0,vy,0,h,['#fffffdab','#fff4d942','#fff0']),vx,vy,vx-lane*1.8,h,vx-lane*.49,h)
    const fade=gradient(0,vy,0,vy+.12*h,['#fff7eaff','#f1f7ff99','#eef8ff00'])
    const a=onscreen(125,-2.8)
    poly(fade,a.x, a.y,vx-lane*.84,vy+.12*h,vx+lane*.78,vy+.12*h,2*vx-a.x,a.y)
    halo(vx,vy+h*.036,lane*.72,"#fff5e9ea",.34)
  }
  function marker(z,side,k){
    const p=onscreen(z,2.66*side),s=p.s*lane
    if(p.x < -s||p.x>w+s)return
    const c=k%3===0?'#fc7000':'#1464ba'
    ctx.save();ctx.translate(p.x,p.y);ctx.scale(side*s,s)
    poly('#253850',-.094,-.13,.067,-.15,.198,-1.32,.099,-1.35)
    poly('#cedce5',-.045,-.17,.1,-.16,.229,-1.33,.112,-1.35)
    poly(c,.026,-.35,.096,-.36,.206,-1.32,.149,-1.32)
    poly('#88f4ff',-.065,-.24,-.037,-.24,.091,-1.06,.063,-1.05)
    if(k%3===0){
      poly('#ff7f13',.18,-1.3,.37,-1.25,.28,-.55,.115,-.503)
      poly('#fff',.15,-.94,.332,-1.123,.315,-.988,.134,-.804)
      poly('#fff',.13,-.72,.305,-.912,.291,-.797,.12,-.614)
    }
    ctx.restore()
  }
  function finish(z){
    const p=onscreen(z,0),s=p.s*lane
    ctx.save();ctx.translate(p.x,p.y);ctx.scale(s,s)
    ctx.fillStyle='#eaf6ff';ctx.fillRect(-2.53,-2.62,5.06,.48)
    for(let a=0;a<24;a++){
      ctx.fillStyle='#0b2443';ctx.fillRect(-2.52+.21*a,-2.62+(a%2)*.21,.211,.211)
    }
    for(let i of [-1,1]){
      ctx.fillStyle='#0c457c';ctx.fillRect(2.58*i-.1,-2.68,.2,2.68)
      ctx.fillStyle='#61ffff';ctx.fillRect(2.58*i-.025,-2.13,.05,2.13)
    }
    ctx.fillStyle='#093c7d';ctx.fillRect(-.8,-2.7,1.6,.66)
    ctx.scale(.01,.01)
    ctx.fillStyle='white';ctx.font='bold 40px sans-serif';ctx.textAlign='center';ctx.fillText('终点',0,-223)
    ctx.restore()
    for(let i=0;i<20;i++){
      const x=-2.5+.25*i
      ribbon(x,x+.25,z,z+.65,i%2?'white':'#0a2036')
      ribbon(x,x+.25,z-.65,z,i%2?'#0a2036':'white')
    }
  }
  function label(text,x,y,size,type,pointer=true){
    const colors={self:['#003884','#009afa','#f6ffff'],pick:['#004139','#01b473','#ebff86'],absorb:['#00453b','#07bb75','#eaffd1'],defeat:['#741630','#e02646','#fff3ea'],bounce:['#784114','#fb9207','#fff8b6']}
    const c=colors[type]
    if(type==="self")size*=min(1,3.1/(text.length+.33))
    ctx.save();ctx.translate(x,y);ctx.transform(1,0,-.067,1,0,0)
    ctx.font='1000 '+size+'px Sky, sans-serif';ctx.textBaseline='middle';ctx.textAlign='center';ctx.lineJoin='round'
    ctx.strokeStyle=c[0];ctx.lineWidth=size*.23
    ctx.strokeText(text,0,size*.064)
    ctx.strokeStyle=c[1];ctx.lineWidth=size*.14;ctx.strokeText(text,0,0)
    ctx.fillStyle=c[2];ctx.fillText(text,0,0)
    if(pointer){
      poly(c[0],-size*.23,size*.58,size*.23,size*.58,0,size*.83)
      poly(c[1],-size*.176,size*.585,size*.176,size*.585,0,size*.766)
    }
    ctx.restore()
  }
  function pickup(run,r,p){
    const unit=min(scale*.56,lane*.74)*p.s
    const y=p.y-unit*(.66+.065*Math.sin(clock*4+r.wave))
    halo(p.x,p.y,unit*.85,'#00fdddac',.25)
    oval(p.x,p.y,unit*.37,unit*.081,'#047d71b8')
    ctx.beginPath();ctx.ellipse(p.x,p.y,unit*.43,unit*.107,0,0,tau)
    ctx.strokeStyle='#ceff87';ctx.lineWidth=max(1,unit*.03);ctx.stroke()
    halo(p.x,y,unit*.84,'#b4ff5ca8')
    for(let n=0;n<4;n++){
      const t=(clock*.87+.223*n+r.wave)%1
      oval(p.x+unit*.45*Math.sin(tau*t+n),p.y-t*unit,unit*.025,unit*.025,'#fdffe2')
    }
    label('+1',p.x,y,unit*.735,'pick',false)
  }
  function sprinter(run,r,p,frame){
    const self=!r, unit=scale*p.s, bodyW=unit*384/488*1.2, x=p.x,y=p.y
    const type=self?'self':compare(run.value,r.value)
    const hue={self:'#00dcff',defeat:'#fc304f',absorb:'#00d582',bounce:'#ff9b19'}[type]
    ctx.save()
    halo(x,y,unit*.43,'#051334be',.235)
    poly('#13244f47',x-unit*.144,y,x+unit*.145,y,x+unit*.48,y+unit*.135,x+unit*.195,y+unit*.152)
    halo(x,y,unit*.375,hue+'bb',.2)
    if(!self){
      ctx.beginPath();ctx.ellipse(x,y,.281*unit,.058*unit,0,0,tau)
      ctx.strokeStyle=hue;ctx.lineWidth=unit*.025;ctx.stroke()
    } else {
      for(let side of [-1,1]){
        const off=Math.sin(clock*12)*unit*.017
        poly(gradient(0,y,0,y+unit*.64,['#baffffbb','#00d5ff70','#0aa2fe00']),x+unit*.086*side,y+off,x+unit*.16*side,y+off,x+unit*.38*side,y+unit*.61,x+unit*.168*side,y+unit*.62)
      }
    }
    ctx.translate(x,y)
    if(self)ctx.rotate(lean*.115)
    const atlas=self?player:rivals, sw=self?384:192, sh=self?488:244
    ctx.drawImage(atlas,frame%6*sw,Math.floor(frame/6)*sh,sw,sh,-bodyW*.5,-unit*1.09,bodyW,unit*1.2)
    ctx.restore()
    const num=short(self?run.value:r.value)
    if(self){
      // The runner's digit sits beside the shoulder, leaving the whole lane ahead readable.
      const size=min(62,scale*.23,lane*.48), dir=(run.lane===2&&w<h*1.16)?-1:1
      const dx=dir*(unit*.263+min(3.2,num.length)*size*.29)
      const cy=y-unit*.686
      const bx=cap(x+dx,size*1.16,w-size*1.16)
      const fx=x+dir*unit*.21
      poly('#008aff',fx,cy,fx+dir*size*.17,cy-size*.135,fx+dir*size*.17,cy+size*.135)
      label(num,bx,cy,size,type,false)
    }else{
      const limit=lane*p.s*.99 / (.686*num.length+.14)
      const size=min(max(12,limit),min(lane*.59,max(min(w*.041,20),unit*.28)))
      label(num,x,y-unit*.983-size*.836,size,type)
    }
  }
  ready.then(()=>{
    rivals.width=1152;rivals.height=976
    const c=rivals.getContext('2d')
    c.filter='hue-rotate(132deg) saturate(1.32)';c.drawImage(player,0,0,1152,976)
  })
  function burst(run,event){
    const color={pick:'#acf845',absorb:'#23ffed',defeat:'#ff4753',bounce:'#ffc94c'}[event.action]
    const x=w/2+run.x*lane*.91
    flashes.push({x,y:foot-scale*.51,color,t:.38})
    for(let j=0;j<26;j++) {
      const a=Math.random()*tau,d=(.53+Math.random()*1.33)*scale
      ps.push({x,y:foot-scale*.35,vx:d*Math.cos(a),vy:d*Math.sin(a)-scale*.44,color:j%3?color:'#fff',t:Math.random()*.32+.3})
    }
  }
  function paint(run,dt){
    if(!w)resize()
    clock=run.elapsed
    drift=run.x*.095
    vx=w*.5;lean+=(cap(run.lane-run.x,-1,1)-lean)*min(1,dt*15)
    backdrop(run);deck(run)
    for(let k=Math.floor((run.z+110)/20);k>=1&&k*20>run.z-3;k--){
      marker(k*20-run.z,-1,k);marker(k*20-run.z,1,k)
    }
    if(run.distance-run.z<115)finish(run.distance-run.z)
    const list=run.rows.filter(r=>!r.spent&&gap(run,r)<54&&gap(run,r)>-3.8).sort((a,b)=>gap(run,b)-gap(run,a))
    for(const r of list) {
      const z=gap(run,r),p=onscreen(z,r.ai?aiX(run,r):r.x)
      if(p.x<-lane||p.x>w+lane)continue
      ctx.globalAlpha=cap((54-z)/17)*cap((z+3.8)/3)
      if(r.ai)sprinter(run,r,p,Math.floor((clock*1.38+r.wave)*24)%24)
      else pickup(run,r,p)
    }
    ctx.globalAlpha=1
    if(run.state!=='dead'||run.reason==='short'){
      sprinter(run,null,onscreen(0,run.x),Math.floor(clock*(1.68+run.speed*.03)*24)%24)
    }
    for(const p of ps){
      p.t-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=scale*dt*3.75
      ctx.globalAlpha=cap(p.t*4);beam(p.x,p.y,p.x-p.vx*.03,p.y-p.vy*.03,max(1.6,scale*.016),p.color)
    }
    ps=ps.filter(p=>p.t>0)
    for(const f of flashes){
      f.t-=dt;ctx.globalAlpha=cap(f.t*1.95)
      halo(f.x,f.y,scale*.94,f.color+'be')
    }
    flashes=flashes.filter(f=>f.t>0)
    ctx.globalAlpha=1
  }
  return {ready,paint,resize,burst,reset(){lean=0;ps=[];flashes=[]},get lane(){return lane}}
}
