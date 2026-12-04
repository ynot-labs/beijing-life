import { Pixels, TAU, clamp, seeded, island, tree, person, tiles, fence } from './pixels.js';
import { temple, hall, drumTower, dagoba, chinaZun, cctv, tower, STONE, RAIL, RED } from './architecture.js';
import { sites, coats, jadePlayers, curb } from './games.js';

const config=[
  { colors:['#cde9eb','#add7df','#e9f6f4'], y:167,seed:28 },
  { colors:['#d7bea1','#c3a8a0','#efe2c9'], y:174,seed:45 },
  { colors:['#e9cca1','#ddb28a','#f6e6c5'], y:176,seed:62 },
  { colors:['#63b9bd','#82ccc6','#c4e7dc'], y:172,seed:97 },
  { colors:['#bbb3bc','#a9a6b7','#e5d2c3'], y:183,seed:125 },
  { colors:['#e8c592','#d9af87','#f6e5ba'], y:183,seed:179 }
];
const earth={x1:-107,z1:-78,x2:109,z2:79};
const jade=['#82a16d','#6a8677','#546d74'];
const wood=['#d9a477','#9b645d','#68506a'];
const trees=[
  [[-84,-48,43,'snow'],[-73,-47,29,'snow'],[-36,-60,31,'snow'],[-13,-65,37,'snow'],[55,-64,29,'snow'],[82,-61,42,'snow'],[-90,50,31,'snow']],
  [[-77,-28,28,'amber'],[-64,43,44,'amber'],[79,-34,36,'green'],[78,48,33,'green'],[-36,63,29,'amber']],
  [[-89,-30,46,'green'],[-88,26,34,'green'],[50,-62,39,'amber'],[82,-34,44,'green'],[84,-10,34,'amber'],[-72,54,33,'amber']],
  [[-80,-40,40,'green'],[-94,-11,34,'willow'],[-61,-56,33,'green'],[-34,-62,25,'green'],[35,-63,47,'willow'],[50,-60,34,'green'],[86,-49,39,'willow']],
  [[-78,35,22,'amber'],[-64,32,17,'amber'],[-56,55,25,'amber'],[-38,62,16,'amber'],[70,37,21,'amber'],[82,29,19,'amber']],
  [[-88,-43,52,'cypress'],[-72,-59,45,'cypress'],[-56,-65,37,'cypress'],[-42,-67,53,'cypress'],[-29,-71,39,'cypress'],[16,-68,58,'cypress'],[32,-63,45,'cypress'],[70,-53,50,'cypress'],[88,-38,44,'cypress'],[75,42,39,'cypress'],[-79,36,39,'cypress'],[-66,43,32,'cypress'],[84,56,29,'cypress']]
];

function groves(p,index,t,shadowColor){
  for(const [x,z,h,kind] of trees[index]){
    p.shadow(x-3,z-3,8,8,h*.42,shadowColor);
    p.queue(x,z,()=>tree(p,x,z,h,kind,Math.round((x+120)*175+(z+90)*13),t));
  }
}

function scatter(p,x1,z1,x2,z2,colors,seed,count=150){
  const rand=seeded(seed);
  for(let i=0;i<count;i++){
    const [x,y]=p.project(x1+rand()*(x2-x1),z1+rand()*(z2-z1));
    p.rect(x,y,rand()>.86?3:1,1,colors[Math.floor(rand()*colors.length)]);
  }
}

function pondLines(p,t,ice){
  const r=seeded(ice?571:598);
  for(let i=0;i<(ice?121:168);i++){
    const x=-101+r()*199;
    const z=(ice?-51:-30)+r()*(ice?122:99);
    const [a,b]=p.project(x,z);
    const drift=ice?0:Math.round(Math.sin(t*1.7+i)*2);
    const shades=ice?['#e5f7f4','#b1dbe3','#e0eeef','#c0e2e2']:['#88cdc7','#72c2c1','#4baeb9','#b5d9c7'];
    p.rect(a+drift,b,1+r()*(ice?9:8),1,shades[i%4]);
  }
}

function trail(p,s,ice){
  for(const track of s.trails){
    const age=s.t-track.t;
    const [x,y]=p.project(track.x,track.z,.2);
    const width=Math.min(10,age*4+3);
    const color=ice?(age>1.5?'#bfe4e6':'#9fcddc'):(age>.75?'#81c6c4':'#a6dfd4');
    for(const side of [-1,1]){
      const nx=Math.cos(track.a+Math.PI/2)*width*side;
      const nz=Math.sin(track.a+Math.PI/2)*width*side;
      const [a,b]=p.project(track.x+nx,track.z+nz);
      p.line([x+(a-x)*.52,y+(b-y)*.52],[a,b],color);
    }
  }
}

function flag(p,x,z,h,color,t,ground=0){
  p.segment([x,z,ground],[x,z,ground+h],'#543b55',2);
  const [a,b]=p.project(x,z,ground+h);
  const wave=Math.round(Math.sin(t*7+x)*2);
  p.polygon([[a+2,b],[a+12,b+wave],[a+10,b+5+wave],[a+3,b+5]],color);
  p.rect(a+3,b,2,1,'#ffeea3');
}

function marker(p,x,z,color,bright,h=0){
  const points=p.ring(x,z,8,h,20).map(v=>p.project(...v));
  for(let i=0;i<points.length;i++)p.line(points[i],points[(i+1)%points.length],color,bright?2:1);
}

function rotate(s,x,z,h=0){
  return [s.x+Math.cos(s.heading)*x-Math.sin(s.heading)*z,s.z+Math.sin(s.heading)*x+Math.cos(s.heading)*z,h];
}

function vehicle(p,s,ice,t,quiet){
  const {x,z}=s, center=p.project(x,z);
  const stroke=s.stroke==='left'?-1:1;
  const move=quiet?0:s.kick;
  const at=(a,b,h=0)=>rotate(s,a,b,h);
  if(ice){
    const metal='#445679';
    for(const side of [-1,1]){
      p.segment(at(-8,side*4,1),at(10,side*4,1),metal,2);
      p.segment(at(10,side*4,1),at(13,side*4,3),'#8e9cb5');
      p.segment(at(-6,side*4,1),at(-4,side*4,5),'#59495f');
      p.segment(at(5,side*4,1),at(6,side*4,5),'#59495f');
    }
    p.poly([at(-7,-4,5),at(7,-4,5),at(7,4,5),at(-7,4,5)],'#d18247');
    p.segment(at(-7,3,5),at(7,3,5),'#eec477',2);
    person(p,x,z,coats[0],0,move*.2,6,'#bf384b');
    for(const side of [-1,1]){
      const end=at(5-(side===stroke?move*12:0),side*9,.4);
      const a=p.project(...end);
      p.line([center[0]+side*4,center[1]-13],a,'#5e5c7c');
      if(move&&side===stroke)for(let i=0;i<6;i++)p.rect(a[0]+(i-2)*2*move,a[1]-i*move*.7,2,1,'#fcffef');
    }
  }else{
    const hull=[[-15,0],[-8,-6],[9,-6],[17,0],[9,6],[-8,6]];
    p.poly(hull.map(([a,b])=>at(a,b,1)),'#713a50');
    p.poly(hull.map(([a,b])=>at(a,b,4)),'#eac172');
    p.poly([[-12,0],[-6,-4],[8,-4],[13,0],[7,4],[-6,4]].map(([a,b])=>at(a,b,4.2)),'#ac6d50');
    p.segment(at(-7,-5,4.5),at(8,-5,4.5),'#ffdb83');
    p.segment(at(-3,-5,6),at(-3,5,6),'#e9b870',2);
    person(p,x,z,coats[2],0,move*.26,4,'#c66d49');
    for(const side of [-1,1]){
      const point=at((side===stroke?5-move*12:1),side*13,1);
      const tip=p.project(...point);
      p.line([center[0]+side*2,center[1]-9],tip,'#633e4e',2);
      p.segment(point,at((side===stroke?7-move*12:3),side*15,1),'#e1a768',2);
    }
    if(!quiet&&Math.hypot(s.vx,s.vz)>6){
      const end=p.project(...at(-15,0,.3));
      p.rect(end[0]-5,end[1]-1+Math.sin(t*9),8,1,'#d6ecdc');
    }
  }
}

function ice(p,s,t){
  p.slab(-102,-72,204,24,0,'#e6eef4');
  tiles(p,-100,-69,98,-49,9,'#c5d6e2','#f6f3e9');
  pondLines(p,t,true);
  const r=seeded(11);
  for(let i=0;i<14;i++){
    let x=-93+r()*180,z=-42+r()*101;
    for(let j=0;j<4;j++){
      const x2=x+2+r()*7,z2=z-3+r()*6;
      p.segment([x,z],[x2,z2],j%2?'#b0d6e0':'#bcdce4');
      x=x2;z=z2;
    }
  }
  groves(p,0,t,'#aebcda');
  p.shadow(-41,-64,40,22,29,'#a5b4d0');
  p.queue(-20,-55,()=>hall(p,-43,-71,37,20,16,{rise:12,wall:RED,ornate:true,door:true}));
  p.queue(29,-55,()=>hall(p,13,-67,27,15,10,{rise:8,wall:['#e1ad92','#bb726b','#86657f']}));
  for(let x=-95;x<94;x+=20) p.queue(x,-49,()=>fence(p,x,-49,x+18,-49,7,RAIL,6));
  for(let i=0;i<6;i++){
    const x=-72+i*24,z=-54-(i%2)*7;
    p.queue(x,z,()=>person(p,x,z,coats[(i+2)%7],t*2+i));
  }
  for(const [i,[x,z]] of sites.flags.entries()){
    const active=i===s.score%3;
    marker(p,x,z,active?'#ffe1a6':'#abbae0',active);
    p.queue(x,z,()=>flag(p,x,z,13,active?'#d45048':'#a484aa',t));
  }
  if(s.score>=3){
    const [x,y]=p.project(15+Math.cos(t*2)*13,40+Math.sin(t*2)*5);
    p.polygon([[x-6,y],[x,y-2],[x+4,y],[x,y+2]],'#648dab');
    p.rect(x,y,5,1,'#eaf3dd');
  }
  trail(p,s,true);
  p.shadow(s.x-5,s.z-3,9,5,10,'#a4c5da');
  p.queue(s.x,s.z,()=>vehicle(p,s,true,t,false));
}

function pigeon(p,x,z,h,phase,special=false){
  const [a,b]=p.project(x,z,h);
  const wing=Math.round(Math.sin(phase)*4);
  const darkest=special?'#cbb59b':'#625874';
  const light=special?'#fff9df':'#b9bac4';
  p.poly([[x+9,z-5,.2],[x+15,z-8,.2],[x+13,z-3,.2],[x+13,z+.2,.2],[x+9,z-2,.2]],'#ab8b9a');
  p.polygon([[a-1,b],[a-6,b-wing-2],[a-4,b-wing-1],[a+1,b-1],[a+5,b+wing-2],[a+5,b+wing],[a+2,b+2],[a,b+2]],darkest);
  p.line([a-3,b],[a+3,b-1],light);
  p.rect(a+2,b-1,2,1,'#f3d9aa');
}

function hutong(p,s,t){
  p.slab(-83,-53,162,104,0,'#c9af96');
  tiles(p,-78,-49,76,49,9,'#b89e8f','#e7c5a1');
  tiles(p,-49,45,55,72,8,'#c4a795','#edd1aa');
  p.shadow(-71,-57,135,17,26,'#a68a99');
  p.shadow(-80,-34,20,72,29,'#ac8e9b');
  groves(p,1,t,'#a58b91');
  p.queue(-18,-61,()=>hall(p,-65,-65,104,23,24,{door:true,ornate:true,rise:17}));
  p.queue(-67,-15,()=>hall(p,-85,-39,22,63,19,{door:true,ornate:true,rise:13}));
  p.queue(70,-17,()=>hall(p,53,-48,23,54,20,{door:true,ornate:true,rise:15}));
  p.queue(52,40,()=>hall(p,34,29,42,21,18,{door:true,ornate:true,rise:15}));
  p.queue(-49,42,()=>hall(p,-64,36,27,17,11,{closed:true,rise:6}));
  p.queue(9,58,()=>hall(p,-6,54,24,11,17,{door:true,ornate:true,wall:RED,rise:10}));
  p.queue(-29,53,()=>p.box(-54,52,46,3,7,['#c7b89b','#aa9491','#887483']));
  p.queue(47,53,()=>p.box(17,52,55,3,7,['#c7b89b','#aa9491','#887483']));
  for(const [x,z] of [[-13,21], [40,0], [-44,11],[30,41]]){
    p.queue(x,z,()=>{
      p.round(x,z,4.3,5.2,0,4,['#bb8c6b','#a36860','#874a5a','#744759'],12);
      p.round(x,z,5.5,5,4,1,['#e0aa7b','#b48164','#985c58','#743e51'],12);
      if(x!==-13)tree(p,x,z,13,'green',51+x,t);
    });
  }
  p.queue(4,30,()=>person(p,4,30,coats[0],0,.15));
  p.queue(-30,28,()=>person(p,-30,28,coats[3],t));
  p.queue(27,-13,()=>person(p,27,-13,coats[2],t*.9));
  p.queue(s.flagX,s.flagZ,()=>flag(p,s.flagX,s.flagZ,s.birds?25:22,'#d95347',t));
  if(s.birds){
    const [x,z,h]=sites.perches[s.score%3];
    p.queue(x,z,()=>marker(p,x,z,'#ffe290',true,h));
    const lift=clamp((s.t-s.releaseAt)*2,0,1);
    for(let i=0;i<(s.score>=3?12:11);i++){
      const r=7+(i%4)*4,a=i*2.17+t*(i%2?.83:1.02);
      const x1=s.flockX+Math.cos(a)*r,z1=s.flockZ+Math.sin(a)*r;
      p.queue(x1+25,z1+25,()=>pigeon(p,x1,z1,21+lift*(40+i%4*6+Math.sin(a)*3),t*12+i,i===11));
    }
  }else for(let i=0;i<8;i++) {
    const x=-45+i*7,z=-51+i%3*3;
    p.queue(x+15,z+20,()=>pigeon(p,x,z,43+Math.sin(i)*3,t*1.2+i));
  }
}

function feather(p,x,z,h,t){
  const [a,b]=p.project(x,z,h);
  const wobble=Math.sin(t*14)*2;
  p.rect(a-1,b+1,4,2,'#694359');
  p.polygon([[a,b+1],[a-4+wobble,b-5],[a-1,b-4],[a,b-8],[a+1,b-4],[a+5+wobble,b-6],[a+2,b+1]],'#cf4666');
  p.rect(a-1,b-3,2,4,'#ffbd72');
  p.rect(a,b+1,3,1,'#f9d480');
}

function drum(p,s,t){
  p.slab(-76,-25,146,88,0,'#e7c99d');
  tiles(p,-73,-23,67,61,10,'#d4b08d','#f4dcb1');
  p.shadow(-49,-60,74,43,51,'#bc9d9d');
  p.shadow(-52,-58,78,47,68,'#b99a9b');
  groves(p,2,t,'#bc9d98');
  p.queue(-13,-40,()=>drumTower(p,-49,-65));
  p.queue(-70,-27,()=>hall(p,-84,-55,20,30,12,{ornate:true,wall:RED}));
  p.queue(69,-29,()=>hall(p,55,-52,26,28,13,{ornate:true,wall:RED}));
  for(let i=0;i<9;i++){
    const x=-68+(i%5)*26,z=i<5?55+i%2*7:-10+i%3*4;
    p.shadow(x-2,z-2,4,4,12,'#bc9c9e');
    p.queue(x,z,()=>person(p,x,z,coats[(i+2)%7],Math.sin(t+i)*.4,.02,(i%4===0)?1:0));
  }
  const a=jadePlayers[s.player], b=jadePlayers[(s.player+1)%3];
  const progress=s.inFlight?clamp(s.flight/s.duration,0,1):0;
  for(const [i,[x,z]] of jadePlayers.entries()){
    p.shadow(x-2,z-2,5,4,10,'#bb9e9e');
    p.queue(x,z,()=>person(p,x,z,coats[i],0,i===s.player?s.poise:0));
  }
  const x=a[0]+(b[0]-a[0])*progress, z=a[1]+(b[1]-a[1])*progress;
  if(s.inFlight){
    const ready=progress>=(s.streak>=5?.77:.72);
    marker(p,b[0],b[1],ready?'#ffe980':'#c8a0ab',ready);
  }else marker(p,a[0],a[1],'#cf937c',false);
  p.queue(x+5,z+8,()=>feather(p,x,z,s.height+4,t));
}

function lily(p,x,z,seed,flower,t){
  const rand=seeded(seed);
  const r=3+rand()*2.3;
  p.disk(x,z,r,0,'#42876d',11,1.35);
  p.disk(x-.6,z-.4,r*.92,.3,'#74a675',11,1.35);
  p.poly([[x+3,z+.6,.4],[x+r*1.4,z+r*.5,.4],[x+r*.8,z-r*.4,.4]],'#65b9bb');
  p.segment([x-2,z+.8,.45],[x+2,z-.6,.45],'#a7b77a');
  if(flower){
    const [a,b]=p.project(x,z,5+Math.sin(t*2+seed)*.55);
    p.line([a,b+2],[a,b+5],'#4b806b');
    p.polygon([[a-5,b-2],[a-2,b-3],[a,b-5],[a+2,b-3],[a+5,b-2],[a+3,b+1],[a,b+2],[a-3,b+1]],'#d66d97');
    p.rect(a-3,b-2,6,1,'#f6aac1');
    p.rect(a-1,b-3,3,1,'#ffe3ab');
  }
}

function waterfowl(p,x,z,t){
  p.disk(x,z,4,.3,'#a1d3cd',12);
  const [a,b]=p.project(x,z,2);
  p.polygon([[a-5,b],[a-1,b-3],[a+3,b-2],[a+5,b],[a+3,b+1],[a-4,b+1]],'#ab704a');
  p.rect(a-2,b-2,4,2,'#e5ab63');
  p.rect(a+3,b-4,3,3,'#477275');
  p.rect(a+5,b-3,2,1,'#fbb373');
  if(Math.floor(t*7)%2)p.rect(a-8,b,3,1,'#c5e2cf');
}

function beihai(p,s,t){
  pondLines(p,t,false);
  p.poly([[-102,-72],[74,-72],[91,-52],[57,-40],[36,-37],[8,-34],[-10,-25],[-47,-26],[-70,-17],[-97,-10]],'#7ca887');
  p.poly([[-99,-71],[75,-70],[85,-54],[54,-43],[32,-42],[5,-38],[-15,-30],[-49,-29],[-69,-23],[-95,-17]],'#ada86d');
  scatter(p,-98,-67,65,-44,['#bcb77d','#91a271','#d1bd7d'],79,168);
  p.shadow(-54,-57,47,38,31,'#779583');
  p.poly([[-85,-57,2],[-56,-67,10],[-17,-62,6],[-2,-47,1],[-35,-28,1],[-63,-29,1]],'#9ba662');
  p.poly([[-77,-55,4],[-56,-64,18],[-28,-59,11],[-19,-43,5],[-43,-34,5],[-60,-37,5]],'#b8ae72');
  p.queue(-56,-47,()=>p.box(-65,-60,29,24,8,['#dfc791','#bda98c','#8d8790']));
  p.queue(-45,-45,()=>dagoba(p,-50,-50,10));
  p.queue(-30,-33,()=>hall(p,-47,-40,27,13,10,{wall:RED,ornate:true,rise:8}));
  p.queue(20,-52,()=>hall(p,3,-65,32,19,12,{wall:RED,ornate:true,rise:10}));
  p.queue(63,-48,()=>fence(p,45,-46,85,-50,5,RAIL,5));
  groves(p,3,t,'#758d85');
  for(let i=0;i<67;i++){
    const rand=seeded(95+i*13), x=-99+rand()*199;
    const z=i%2===0?54+rand()*17:-29+rand()*12;
    if(i%2&&x<-53)continue;
    lily(p,x,z,i,i%5===0,t);
  }
  for(const [i,[x,z]] of sites.lotus.entries()){
    const active=i===s.score%3;
    marker(p,x,z,active?'#ffdd92':'#b2daaa',active);
    lily(p,x,z, i+102,true,t);
  }
  if(s.score>=3){
    waterfowl(p,38+Math.cos(t)*15,43+Math.sin(t)*8,t);
    waterfowl(p,31+Math.cos(t)*15,45+Math.sin(t)*8,t+.4);
  }else waterfowl(p,76+Math.cos(t*.5)*5,39+Math.sin(t)*3,t);
  trail(p,s,false);
  p.queue(s.x,s.z,()=>vehicle(p,s,false,t,false));
}

function trafficLight(p,x,z,phase,t){
  p.shadow(x-1,z-1,3,3,12,'#a396b0');
  p.segment([x,z],[x,z,17],'#554660',2);
  p.box(x-2,z-2,5,5,10,['#7f7688','#4b435f','#37334d'],15);
  const [a,b]=p.project(x+.4,z+2.6,23);
  for(let i=0;i<3;i++){
    const active=phase===['walk','amber','car'][i];
    p.rect(a-1,b+i*3,3,2,active?['#f56a67','#ffdb7e','#8dddb0'][i]:'#81717d');
    if(active&&i===1&&Math.floor(t*7)%2)p.rect(a,b+i*3,1,1,'#fff3bd');
  }
}

function auto(p,c){
  const {x,z}=c;
  const red=c.taxi?['#f3c46b','#b7774b','#82465e']:[coats[c.coat][0],coats[c.coat][1],'#574761'];
  p.shadow(x-5,z-3,10,5,5,'#625775');
  p.box(x-6,z-2.8,12,5.6,3,red,1);
  p.box(x-2.8,z-2.5,5.7,4.9,2,['#c8d2c6','#7f98a6','#5f6d88'],4);
  p.segment([x-1.2,z+2.7,5],[x+1.2,z+2.7,5],'#c5c3b3');
  p.segment([x+c.dir*6.1,z-1.9,2.3],[x+c.dir*6.1,z-1,2.3],'#fff2ae');
  p.segment([x+c.dir*6.1,z+1.1,2.3],[x+c.dir*6.1,z+2,2.3],'#fff2ae');
  p.segment([x-3.6,z+3,1.6],[x-2.1,z+3,1.6],'#423950');
  p.segment([x+2,z+3,1.6],[x+3.5,z+3,1.6],'#423950');
  if(c.taxi)p.box(x-.8,z-.65,1.6,1.3,1.3,['#fff3bd','#edd69c','#9f6672'],6);
}

function guomao(p,s,t){
  p.slab(-99,-48,199,27,0,'#c7bab3');
  p.slab(-102,21,205,15,0,'#ccbeb5');
  p.slab(-103,-21,205,42,0,'#807891');
  p.slab(-103,-1,205,2,0,'#a79a9f');
  for(let i=-94;i<99;i+=13){
    p.slab(i,-10.2,5,.6,0,'#c2b9b8');
    p.slab(i,10.2,5,.6,0,'#c2b9b8');
    p.slab(i,-.5,5,.6,0,'#d8b48a');
  }
  for(const a of [-21,21]){
    p.segment([-101,a],[102,a],'#e9d0b6');
    p.segment([-101,a+(a>0?2:-2)],[102,a+(a>0?2:-2)],'#9b8eaa');
  }
  for(let i=-19;i<20;i+=3)p.slab(-curb,i,curb*2,1.1,.1,'#e6d9d1');
  tiles(p,-92,24,101,34,5,'#ab9eb0','#e9cfb7');
  tiles(p,-96,-45,94,-25,6,'#b3a4aa','#e6c8b0');
  p.shadow(-70,-49,25,19,61,'#a596ad');
  p.shadow(-8,-57,22,19,72,'#aa99ae');
  p.shadow(18,-47,58,21,25,'#a292a6');
  const glass=['#a8b6b4','#8195a6','#656a8a','#6f7b93'];
  p.queue(-78,-64,()=>tower(p,-86,-73,16,15,58,glass,87));
  p.queue(-53,-62,()=>tower(p,-63,-72,13,14,80,['#c6c0ac','#9ca6ac','#6b798d','#7f8799'],47));
  p.queue(-24,-54,()=>tower(p,-37,-71,18,17,60,glass,14));
  p.queue(42,-52,()=>tower(p,47,-65,18,13,70,glass,30));
  p.queue(-10,-48,()=>chinaZun(p,-11,-48));
  p.queue(-65,-38,()=>tower(p,-77,-49,23,18,32,['#dfb99e','#aaa4a8','#83758f','#8e7898'],103));
  p.queue(26,-33,()=>cctv(p,12,-51));
  p.queue(81,-44,()=>tower(p,74,-58,14,12,47,glass,107));
  p.queue(-62,44,()=>p.box(-89,41,43,7,4,['#d2bfaa','#a8949e','#85778c']));
  groves(p,4,t,'#a997ab');
  for(const a of [-1,1]){
    for(let j=0;j<4;j++){
      const x=14+a*49+j*13, z=a*25;
      p.queue(x,z,()=>{
        p.segment([x,z],[x,z,17],'#7e6c86');
        p.segment([x,z,17],[x,z-a*5,17],'#a0959c');
        const b=p.project(x,z-a*5,17);
        p.rect(b[0]-2,b[1],4,2,'#ffe2a3');
      });
    }
  }
  p.queue(-12,23,()=>trafficLight(p,-12,23,s.phase,t));
  p.queue(12,-23,()=>trafficLight(p,12,-23,s.phase,t));
  for(const c of s.cars)p.queue(c.x,c.z,()=>auto(p,c));
  for(let i=0;i<s.waiting;i++){
    const x=-5+(i%4)*3, z=(i%2?-1:1)*(25+Math.floor(i/4)*4);
    p.queue(x,z,()=>person(p,x,z,coats[i],Math.sin(t+i)*.18));
  }
  for(const w of s.walkers){
    const z=(w.p*2-1)*25*w.dir;
    p.queue(w.x,z,()=>person(p,w.x,z,coats[w.coat],t*12+w.x));
  }
  for(let i=0;i<5;i++){
    const x=(24+i*16+t*5)%69+23, z=i%2?28:-27;
    p.queue(x,z,()=>person(p,x,z,coats[(i+3)%7],t*7+i));
  }
}

function morning(p,s,t){
  const accent=['#a8aa72','#8c966f','#697e73'];
  p.poly([[-102,-71],[98,-72],[96,-27],[54,-25],[30,-37],[-17,-24],[-49,-23],[-70,-16],[-100,-20]],'#a8a672');
  scatter(p,-99,-70,93,-28,['#929770','#bdb37a','#a7aa72','#c6b983'],35,270);
  p.slab(-48,-52,106,126,0,'#eacfaa');
  tiles(p,-47,-48,57,74,10,'#dbbe9e','#f2dcc0');
  p.shadow(-44,-44,60,61,51,'#bb9fb0');
  p.poly([[-8,-39,0],[11,-57,0],[58,-69,0],[81,-58,0],[85,-43,0],[62,-21,0],[35,3,0],[4,13,0]],'#af97a6');
  groves(p,5,t,'#9b8e92');
  const wall=['#e7a674','#ba674f','#895168'];
  for(let x=-67;x<89;x+=17){
    const a=x;
    p.queue(a,-70,()=>{
      p.box(a,-73,17,3.5,8,wall);
      p.box(a-.4,-74,17.4,5.5,1.5,['#659097','#53717e','#453e5c'],8);
    });
  }
  p.queue(-62,-26,()=>hall(p,-86,-39,26,18,10,{rise:8,wall:RED,ornate:true}));
  p.queue(70,-32,()=>hall(p,61,-47,27,18,10,{rise:8,wall:RED,ornate:true}));
  for(const [x,z] of [[-65,58],[59,55],[71,13],[-79,-4]]){
    p.queue(x,z,()=>{
      p.box(x-7,z-4,14,8,2,accent);
      tree(p,x,z,15,'green',77+x,t);
    });
  }
  p.queue(-4,9,()=>temple(p,-5,-16));
  for(const [i,[x,z]] of [[-62,45],[-39,58],[39,43],[65,32],[14,66],[52,25],[-55,29]].entries()){
    p.shadow(x-2,z-2,4,4,10,'#c5a6a9');
    p.queue(x,z,()=>person(p,x,z,coats[(i+2)%7],.3*Math.sin(t*2+i),.25*Math.sin(t*1.5+i)));
  }
  const x=-7,z=54;
  const frac=s.air?clamp(s.airTime/s.airDuration,0,1):0;
  const height=s.air?11+Math.sin(Math.PI*frac)*(s.trick?62:45):11+Math.sin(s.spin*t*18)*1.7;
  const offset=s.air?Math.sin(frac*TAU)*(s.trick?12:5):Math.sin(s.spin*t*9)*3;
  const ready=s.air&&frac>.69;
  marker(p,x,z,ready?'#ffe57a':'#ceaa99',ready);
  p.shadow(x-2,z-2,4,4,9,'#bfa4a9');
  p.queue(x,z,()=>{
    person(p,x,z,coats[0],0,.22+Math.sin(t*8)*s.spin*.18);
    const [a,b]=p.project(x,z,13);
    const [c,d]=p.project(x+offset,z+3,height);
    p.line([a-6,b],[a-6,b-4],'#75556c');
    p.line([a+7,b-1],[a+8,b-6],'#75556c');
    if(!s.air){
      p.line([a-6,b-4],[c,d],'#77556a');
      p.line([a+8,b-6],[c,d],'#936e75');
    }else p.line([a-6,b-4],[a+8,b-6],'#966a78');
    const tilt=Math.round(Math.sin(t*(3+s.spin*35)+frac*7)*1.4);
    p.polygon([[c-4,d-2+tilt],[c-1,d-1],[c+2,d-1],[c+4,d-2-tilt],[c+4,d+2-tilt],[c+1,d+1],[c-1,d+1],[c-4,d+2+tilt]],'#c54957');
    p.rect(c-1,d-1,3,2,'#f5cc73');
  });
  if(s.streak>=3){
    const [a,b]=p.project(16+Math.sin(t)*8,45,51+Math.cos(t*.9)*4);
    p.polygon([[a,b-3],[a+4,b],[a,b+4],[a-4,b]],'#d85f56');
    p.line([a,b],[a,b+7],'#c99480');
  }
}

const painters=[ice,hutong,drum,beihai,guomao,morning];
export function view(canvas,index,{thumbnail=false,cover=false}={}){
  const info=config[index];
  const lowSkyline=index===0||index===1||index===3;
  const gameScale=lowSkyline ? 1.035 : .965;
  const cardScale=lowSkyline ? .985 : .93;
  const scale=cover ? 1.055 : thumbnail ? cardScale : gameScale;
  const y=info.y-(thumbnail?(index===4?17:27):cover?4:0);
  const p=new Pixels(canvas,{scale,y});
  const ground=canvas.ownerDocument.createElement('canvas');
  ground.width=canvas.width;
  ground.height=canvas.height;
  const parchment=new Pixels(ground,{scale,y});
  parchment.clear();
  island(parchment,earth,info.colors,info.seed);
  function draw(s,ambient=s.t){
    p.ctx.drawImage(ground,0,0);
    painters[index](p,s,ambient);
    p.flush();
  }
  return {draw,project:(...args)=>p.project(...args),unproject:(x,y,h=0)=>{
    const difference=(x-p.width/2)/(.866*scale);
    const total=((y-p.y)/scale+h*1.061)/.433;
    return [(total+difference)/2,(total-difference)/2];
  }};
}
