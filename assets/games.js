import { TAU, clamp, seeded } from './pixels.js';

export const scenes = [
  { id:'01-shichahai', no:'01', title:'什刹海冰车', en:'SHICHAHAI ICE SLED', keys:[['left','←','左撑'],['right','→','右撑']], hint:'左右交替撑冰，顺着惯性滑过三处冰纹。' },
  { id:'02-hutong', no:'02', title:'胡同鸽哨', en:'HUTONG PIGEON WHISTLE', keys:[['action','空格','放飞 / 招引']], hint:'先放飞，再拖动画面或按方向键，把鸽群引向三处屋脊。' },
  { id:'03-drum-tower', no:'03', title:'鼓楼踢毽子', en:'DRUM TOWER JIANZI', keys:[['action','空格','出脚']], hint:'脚边的圆环变金时出脚。连续接住，就会换人花式传踢。' },
  { id:'04-beihai', no:'04', title:'北海划船', en:'BEIHAI ROWBOAT', keys:[['left','←','划左桨'],['right','→','划右桨']], hint:'左右交替划桨，单侧划桨可转向。依次绕过三朵金边荷花。' },
  { id:'05-guomao', no:'05', title:'国贸下班', en:'GUOMAO RUSH HOUR', keys:[['action','空格','切换信号']], hint:'给通勤人群放行。等行人过街，再切回车道绿灯。' },
  { id:'06-temple', no:'06', title:'天坛晨练', en:'TEMPLE OF HEAVEN', keys:[['action','空格','抖绳'],['up','↑','抛接']], hint:'连按抖绳加速。抛起后等脚边的环变金，再按抛接。' },
  { id:'07-peking-duck', no:'07', title:'北京烤鸭', en:'PEKING ROAST DUCK', keys:[['action','空格','挂炉 / 翻面']], hint:'把鸭挂进炉口。每面烤到金红时翻面，两面都烤好后按同一个键出炉。' }
];

const iceMarks=[[-26,14],[28,5],[62,-12]];
const lotus=[[-24,16],[27,4],[60,-13]];
const perches=[[-48,-43,47],[30,-42,50],[44,30,37]];
export const coats=[['#d85241','#9e3c59'],['#58aa99','#387979'],['#e4a83b','#a26a46'],['#597bb0','#414e83'],['#e27d9f','#b75579'],['#d9bf8f','#a08e91'],['#5b9671','#3b6965']];
export const jadePlayers=[[-31,32],[12,46],[23,5]];
export const sites={ iceMarks,lotus,perches };
export const roastReady=.94;

function announce(s,message,sound,bells='point') {
  s.message=message;
  s.messageUntil=s.t+1.9;
  if (bells) sound(bells);
}

function restartRally(s) {
  s.inFlight=false;
  s.flight=0;
  s.streak=0;
  s.height=0;
  s.poise=0;
}

function drive(s,side,sound){
  const sign=side==='left'?1:-1;
  const next=s.lastStroke!==side&&s.t-s.lastAt<.65;
  s.heading+=sign*(s.index===0?.28:.32)*(!s.strokeCount?.60:1);
  const push=(s.index===0?19:14)*(next?1.3:1);
  s.vx+=Math.cos(s.heading)*push;
  s.vz+=Math.sin(s.heading)*push;
  s.stroke=side;
  s.kick=1;
  s.strokeCount++;
  s.lastStroke=side;
  s.lastAt=s.t;
  s.repeat[side]=s.t+(s.index===0?.35:.40);
  sound(s.index===0?'ice':'water');
}

function updateDrive(s,dt,keys,sound) {
  const ice=s.index===0;
  for(const side of ['left','right']) if(keys.has(side)&&s.repeat[side]<=s.t) drive(s,side,sound);
  const drag=Math.exp(-(ice?.75:1.12)*dt);
  s.vx*=drag;
  s.vz*=drag;
  const speed=Math.hypot(s.vx,s.vz);
  const cap=ice?68:51;
  if(speed>cap){s.vx*=cap/speed;s.vz*=cap/speed;}
  s.x+=s.vx*dt;
  s.z+=s.vz*dt;
  const edges=ice?[-86,86,-55,55]:[-68,92,-36,61];
  const x=clamp(s.x,edges[0],edges[1]);
  const z=clamp(s.z,edges[2],edges[3]);
  if(x!==s.x||z!==s.z){
    if(x!==s.x)s.vx*=-.37;
    if(z!==s.z)s.vz*=-.37;
    s.heading=Math.atan2(s.vz,s.vx);
    if(speed>13&&s.t-s.bump>.32){s.bump=s.t;sound(ice?'ice':'water');}
    s.x=x;
    s.z=z;
  }
  if(speed>6&&s.t-s.lastTrail>.065) {
    s.trails.push({x:s.x,z:s.z,t:s.t,a:s.heading});
    s.lastTrail=s.t;
  }
  s.trails=s.trails.filter(trail=>s.t-trail.t<(ice?3:1.5));
  const markers=ice?iceMarks:lotus;
  const goal=markers[s.score%markers.length];
  if(Math.hypot(s.x-goal[0],s.z-goal[1])<12&&s.t-s.goalAt>.35){
    s.score++;
    s.goalAt=s.t;
    const complete=s.score%markers.length===0;
    announce(s,complete?(ice?'冰面一圈 · 银鱼现身':'绕荷一圈 · 鸳鸯出水'):(ice?'滑过冰纹':'绕过荷花'),sound,complete?'secret':'point');
  }
}

function reachFlock(s,dt,keys,sound){
  if(!s.birds)return;
  const dx=(Number(keys.has('right'))-Number(keys.has('left')))*dt*75;
  const dz=(Number(keys.has('down'))-Number(keys.has('up')))*dt*74;
  if(dx||dz){
    s.callX=clamp(s.callX+dx,-74,74);
    s.callZ=clamp(s.callZ+dz,-63,61);
    s.callAt=s.t;
  }
  s.flockX+=(s.callX-s.flockX)*dt*1.9;
  s.flockZ+=(s.callZ-s.flockZ)*dt*1.9;
  const target=perches[s.score%perches.length];
  if(Math.hypot(s.flockX-target[0],s.flockZ-target[1])<13&&s.t-s.releaseAt>.25){
    s.score++;
    const complete=s.score%perches.length===0;
    announce(s,complete?'三落屋脊 · 白鸽归队':'鸽群掠过屋脊',sound,complete?'secret':'whistle');
  }
  if(s.t>s.nextWhistle&&Math.hypot(s.callX-s.flockX,s.callZ-s.flockZ)>10){
    sound('whistle');
    s.nextWhistle=s.t+1.2;
    s.callAt=s.t;
  }
}

function strike(s,sound){
  if(!s.inFlight){
    s.inFlight=true;
    s.flight=0;
    s.poise=1;
    announce(s,'起毽',sound,'kick');
    return;
  }
  const windowStart=s.duration*(s.streak>=5?.77:.72);
  if(s.flight<windowStart){
    restartRally(s);
    announce(s,'早了一点 · 再起毽',sound,'tap');
    return;
  }
  s.streak++;
  s.best=Math.max(s.streak,s.best);
  s.player=(s.player+1)%jadePlayers.length;
  s.flight=0;
  s.duration=Math.max(.81,1.35-s.streak*.053);
  s.poise=1;
  const trick=s.streak%6===0?'转身背踢':s.streak%3===0?'外脚背花式':'接住了';
  announce(s,trick,sound,s.streak%3===0?'secret':'kick');
}

function updateRally(s,dt,sound){
  s.poise=Math.max(0,s.poise-dt*3);
  if(!s.inFlight)return;
  s.flight+=dt;
  const progress=clamp(s.flight/s.duration,0,1);
  s.height=3+Math.sin(progress*Math.PI)*(s.streak%3===0&&s.streak>0?39:30);
  if(s.flight>s.duration*1.08){
    restartRally(s);
    announce(s,'毽子落地 · 再起毽',sound,'tap');
  }
}

export const curb=8;
export const roadLength=94;
const laneC=[-15.5,-5.5,5.5,15.5];
const acrossTime=3.5;

function signal(s,sound){
  if(s.phase==='amber')return;
  if(s.phase==='car'){
    s.phase='amber';
    s.signalAt=s.t;
    announce(s,'黄灯 · 车流减速',sound,'tap');
  }else if(s.walkers.some(w=>w.p<1)||s.waiting>0){
    s.returnQueued=true;
    announce(s,'等斑马线上的人走完',sound,null);
  }else{
    s.phase='car';
    s.signalAt=s.t;
    s.returnQueued=false;
    if(s.crossed===7&&!s.cars.some(car=>car.taxi)){
      const taxi=s.cars.reduce((upstream,car)=>car.x*car.dir<upstream.x*upstream.dir?car:upstream);
      taxi.taxi=true;
    }
    announce(s,'车道放行',sound,'tap');
  }
}

function updateTraffic(s,dt,sound){
  if(s.phase==='amber'&&s.t-s.signalAt>.86){
    s.phase='walk';
    s.signalAt=s.t;
    s.nextWalker=s.t+.08;
    announce(s,'行人绿灯',sound,'signal');
  }
  if(s.phase==='walk'&&s.waiting&&s.t>s.nextWalker){
    s.waiting--;
    s.walkers.push({p:0,dir:s.walkerCount++%2?1:-1,coat:s.walkerCount%coats.length,x:(s.walkerCount%3-1)*3.5});
    s.nextWalker=s.t+.31;
  }
  for(const walker of s.walkers){
    walker.p+=dt/acrossTime;
    if(walker.p>=1){s.crossed++;s.score++;}
  }
  s.walkers=s.walkers.filter(w=>w.p<1);
  if(s.phase==='walk'&&!s.walkers.length&&s.waiting===0){
    if(!s.finished){
      s.finished=true;
      announce(s,s.crossed===7?'这一班过完了 · 夜班出租车来了':'这一班过完了',sound,s.crossed===7?'secret':'point');
    }
    if(s.returnQueued)signal(s,sound);
  }
  if(s.phase==='car'&&s.finished&&s.t-s.signalAt>1.2){
    s.waiting=7;
    s.finished=false;
  }
  for(const dir of [-1,1]) for(const lane of s.cars.filter(c=>c.dir===dir).map(c=>c.z).filter((z,i,all)=>all.indexOf(z)===i)){
    const ordered=s.cars.filter(c=>c.z===lane).sort((a,b)=>(b.x-a.x)*dir);
    let leader=null;
    for(const car of ordered){
      let speed=car.base;
      const before=car.x*dir<-(curb+.4);
      if(s.phase!=='car'&&before) speed=Math.min(speed,Math.max(0,(-curb-5-car.x*dir)*3.2));
      if(leader) speed=Math.min(speed,Math.max(0,((leader.x-car.x)*dir-15)*3.8));
      car.speed+=(speed-car.speed)*Math.min(1,dt*(speed<car.speed?13:3.2));
      const next=car.x+car.speed*dir*dt;
      car.x=s.phase!=='car'&&before?dir*Math.min(next*dir,-curb-5):next;
      if(car.x*dir>roadLength){
        car.x=-dir*roadLength;
        car.speed=car.base;
      }
      leader=car;
    }
  }
}

function diabolo(s,key,sound){
  if(key==='action'&&!s.air){
    s.spin=Math.min(1,s.spin+.24);
    s.pump=s.t;
    sound('twang');
    return;
  }
  if(s.air){
    const fraction=s.airTime/s.airDuration;
    if(fraction<.69){
      announce(s,'等空竹落回绳边',sound,null);
      return;
    }
    s.air=false;
    s.score++;
    s.streak++;
    s.spin=Math.max(.56,s.spin);
    announce(s,s.streak%3===0?'抛接三连 · 云手':s.trick?'花式接住':'接住了',sound,s.trick||s.streak%3===0?'secret':'point');
  }else if(key==='up'){
    if(s.spin<.44){
      announce(s,'先把空竹抖起来',sound,null);
      return;
    }
    s.air=true;
    s.airTime=0;
    s.trick=s.spin>.83;
    s.airDuration=s.trick?1.53:1.29;
    announce(s,s.trick?'高抛！':'起抛',sound,'rise');
  }
}

function updateDiabolo(s,dt,keys,sound){
  if(keys.has('action')&&!s.air&&s.t-s.pump>.21)diabolo(s,'action',sound);
  s.spin=Math.max(.08,s.spin-dt*(s.air?.07:.19));
  if(s.air){
    s.airTime+=dt;
    if(s.airTime>s.airDuration*1.09){
      s.air=false;
      s.spin=.13;
      s.streak=0;
      announce(s,'落地了 · 重新抖绳',sound,'tap');
    }
  }
}

function handleRoast(s,sound){
  if(s.phase!=='roasting'){
    s.phase='roasting';
    s.skin=[0,0];
    s.side=0;
    s.turnAt=s.hungAt=s.t;
    s.nextCrackle=s.t+.28;
    announce(s,'鸭子挂进炉口',sound,'roast');
  }else if(s.skin.every(side=>side>=roastReady)){
    s.phase='served';
    s.score++;
    s.servedAt=s.t;
    announce(s,'出炉 · 果木香',sound,'secret');
  }else{
    s.side=1-s.side;
    s.turnAt=s.t;
    announce(s,'翻面',sound,'roast');
  }
}

function updateRoast(s,dt,sound){
  if(s.phase!=='roasting')return;
  s.skin[s.side]+=dt*.41;
  if(s.skin[s.side]>=1.38){
    s.phase='burned';
    announce(s,'这面烤过了 · 再挂一只',sound,'tap');
  }else if(s.t>=s.nextCrackle){
    sound('ember');
    s.nextCrackle=s.t+.74;
  }
}

export function stateOf(index){
  const base={index,t:0,score:0,message:'',messageUntil:0};
  if(index===0||index===3)return {...base,x:index===0?-56:-56,z:24,heading:-.3,vx:0,vz:0,lastAt:-5,strokeCount:0,stroke:'',kick:0,trails:[],lastTrail:0,goalAt:-1,repeat:{left:0,right:0},bump:-1};
  if(index===1)return {...base,birds:false,callX:-2,callZ:27,callAt:-5,flockX:-2,flockZ:27,releaseAt:0,nextWhistle:0};
  if(index===2)return {...base,inFlight:false,flight:0,duration:1.35,streak:0,best:0,player:0,height:0,poise:0};
  if(index===4){
    const random=seeded(711);
    const cars=laneC.flatMap((z,i)=>Array.from({length:3},(_,k)=>{
      const dir=i<2?1:-1;
      const baseSpeed=29+random()*17;
      return {x:(-71+k*59+i*9)*dir,dir,z,base:baseSpeed,speed:baseSpeed,coat:(i+k)%coats.length,taxi:false};
    }));
    return {...base,phase:'car',signalAt:0,waiting:7,crossed:0,walkerCount:0,cars,walkers:[],finished:false,returnQueued:false};
  }
  if(index===5)return {...base,spin:.13,pump:-5,air:false,airTime:0,airDuration:1.29,streak:0,trick:false};
  return {...base,phase:'prep',skin:[0,0],side:0,turnAt:-5,hungAt:-5,servedAt:-5,nextCrackle:0};
}

export function step(s,dt,keys,sound){
  s.t+=dt;
  if(s.index===0||s.index===3){s.kick=Math.max(0,s.kick-dt*4);updateDrive(s,dt,keys,sound);}
  if(s.index===1)reachFlock(s,dt,keys,sound);
  if(s.index===2)updateRally(s,dt,sound);
  if(s.index===4)updateTraffic(s,dt,sound);
  if(s.index===5)updateDiabolo(s,dt,keys,sound);
  if(s.index===6)updateRoast(s,dt,sound);
}

export function press(s,key,sound){
  const index=s.index;
  if((index===0||index===3)&&(key==='left'||key==='right'))drive(s,key,sound);
  if(index===1&&key==='action'){
    if(!s.birds){
      s.birds=true;
      s.releaseAt=s.callAt=s.t;
      s.nextWhistle=s.t+1.4;
      announce(s,'放飞 · 循声引鸽',sound,'whistle');
    }else{
      s.flockX+=(s.callX-s.flockX)*.35;
      s.flockZ+=(s.callZ-s.flockZ)*.35;
      s.callAt=s.t;
      announce(s,'鸽哨招引',sound,'whistle');
    }
  }
  if(index===2&&key==='action')strike(s,sound);
  if(index===4&&key==='action')signal(s,sound);
  if(index===5&&(key==='action'||key==='up'))diabolo(s,key,sound);
  if(index===6&&key==='action')handleRoast(s,sound);
}
