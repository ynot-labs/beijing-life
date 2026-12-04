import { TAU, seeded, fence } from './pixels.js';

export const STONE = ['#fff0ce','#c3b6b2','#9386a0'];
export const RAIL = ['#fff8dc','#c9c2c4','#9f91ae'];
export const RED = ['#ed9972','#b84135','#6f344d'];
const GRAY = ['#b8ae99','#898181','#655d70'];
const roofColors = ['#86808a','#625e73','#504b63','#39364d'];
const blueRoof = ['#4d8baa','#315e92','#294779','#1d345f'];

export function hall(p,x,z,w,d,height,options={}) {
  const y=options.y||0;
  const palette=options.wall||GRAY;
  const roof=options.roof||roofColors;
  const ridge=options.rise||d*.47;
  const over=options.over||3;
  const slope=height+y;
  p.box(x-1,z-1,w+2,d+2,2,STONE,y);
  p.box(x,z,w,d,height-2,palette,y+2);
  for(let i=4;i<height-1;i+=3) {
    p.segment([x,z+d,y+i],[x+w,z+d,y+i],palette[2]);
    p.segment([x+w,z,y+i],[x+w,z+d,y+i],palette[1]);
  }
  const windows=Math.max(1,Math.floor(w/12));
  for(let i=0;i<windows;i++) {
    const a=x+(i+.5)*w/windows;
    if (options.closed) continue;
    const lintel=Math.min(height-1,14)+y;
    p.poly([[a-3,z+d+.1,y+2],[a+3,z+d+.1,y+2],[a+3,z+d+.1,lintel],[a-3,z+d+.1,lintel]],options.door?'#752843':'#4b4358');
    p.segment([a,z+d+.2,y+2],[a,z+d+.2,lintel],'#bd7358');
    p.segment([a-3,z+d+.2,lintel],[a+3,z+d+.2,lintel],'#dfa774');
  }
  const loZ=z-over, hiZ=z+d+over, mid=z+d/2;
  const loX=x-over, hiX=x+w+over;
  const ridgePad=Math.min(d*.32,w*.25);
  p.poly([[loX,loZ,slope+1],[hiX,loZ,slope+1],[hiX-ridgePad,mid,slope+ridge],[loX+ridgePad,mid,slope+ridge]],roof[2]);
  p.poly([[hiX,loZ,slope+1],[hiX,hiZ,slope+1],[hiX-ridgePad,mid,slope+ridge]],roof[3]);
  p.poly([[loX,hiZ,slope+1],[hiX,hiZ,slope+1],[hiX-ridgePad*.65,mid+d*.22,slope+ridge*.36],[loX+ridgePad*.65,mid+d*.22,slope+ridge*.36]],roof[1]);
  p.poly([[loX+ridgePad*.65,mid+d*.22,slope+ridge*.36],[hiX-ridgePad*.65,mid+d*.22,slope+ridge*.36],[hiX-ridgePad,mid,slope+ridge],[loX+ridgePad,mid,slope+ridge]],roof[0]);
  for(let i=2;i<w+over*2;i+=2.5) {
    const a=loX+i;
    const k=i/(w+over*2);
    const top=loX+ridgePad+(w+over*2-ridgePad*2)*k;
    const bend=loX+ridgePad*.65+(w+over*2-ridgePad*1.3)*k;
    p.segment([a,hiZ,slope+1],[bend,mid+d*.22,slope+ridge*.36],i%5<2.7?roof[2]:roof[0]);
    p.segment([bend,mid+d*.22,slope+ridge*.36],[top,mid,slope+ridge],roof[1]);
  }
  p.segment([loX+ridgePad-2,mid,slope+ridge+1],[hiX-ridgePad+2,mid,slope+ridge+1],roof[3],2);
  p.segment([loX,hiZ,slope],[hiX,hiZ,slope],roof[3],2);
  p.segment([hiX,hiZ,slope],[hiX,loZ,slope],roof[3]);
  if(options.ornate){
    for(const [a,b] of [[loX,hiZ],[hiX,hiZ],[loX,loZ],[hiX,loZ]]){
      p.segment([a,b,slope+1],[a+(a===loX?-2:2),b,slope+4],roof[0],2);
    }
    p.segment([loX+ridgePad-2,mid,slope+ridge],[loX+ridgePad-2,mid,slope+ridge+4],'#bca05d',2);
    p.segment([hiX-ridgePad+2,mid,slope+ridge],[hiX-ridgePad+2,mid,slope+ridge+4],'#bca05d',2);
  }
}

function circularRail(p,x,z,r,y) {
  const posts=p.ring(x,z,r,y,34);
  for(let i=0;i<posts.length;i++){
    const a=posts[i], b=posts[(i+1)%posts.length];
    if (a[1]>z+r*.80&&Math.abs(a[0]-x)<10) continue;
    if(a[0]+a[1]<x+z-1) continue;
    fence(p,a[0],a[1],b[0],b[1],3.6,RAIL,99,y);
  }
}

export function temple(p,x,z) {
  const pale=['#fff2d1','#e2d5cd','#b8a9bd','#9e8aa9'];
  for (let i=0;i<3;i++) {
    const radius=59-i*8;
    const y=i*5;
    p.round(x,z,radius,radius,y,4.8,pale);
    circularRail(p,x,z,radius-.7,y+4.8);
  }
  for(let i=0;i<15;i++){
    const width=10.4-Math.floor(i/5)*.5;
    p.box(x-width,z+61-i*1.93,width*2,2.8,1.05,STONE,i+.4);
  }
  p.round(x,z,38,38,15,3.5,['#fce1a7','#e5c8a8','#bc999d','#917e9e']);
  p.round(x,z,33,33,18.5,24,['#c1573d','#c65940','#a33538','#722d49']);
  for(let i=0;i<24;i++){
    const angle=i/24*TAU;
    const a=x+Math.cos(angle)*33.4,b=z+Math.sin(angle)*33.4;
    if(a+b<x+z) continue;
    p.box(a-.8,b-.8,1.7,1.7,22, ['#ffad71','#e66b4b','#8f293c'],19);
    if(i%3!==1){
      const f=a-.4,g=b+.6;
      p.segment([f,g,25],[f,g,36],'#ecac68');
      p.segment([f-1.6,g,30],[f+1,g,30],'#e99561');
    }
  }
  p.round(x,z,35.5,35.5,38,4,['#f5bd67','#577c83','#346a79','#3b526e']);
  p.round(x,z,41,41,42,2.7,['#3d6392','#262c55','#252747','#211f3f']);
  p.roof(x,z,41,44,17,blueRoof);
  p.round(x,z,20,20,54,10,['#be573c','#bc614e','#86414d','#633e55']);
  p.round(x,z,29.5,29.5,63,2.5,['#507da2','#252e60','#21345d','#262144']);
  p.roof(x,z,30,65,17,blueRoof);
  p.round(x,z,15,15,75,10,['#af563b','#b7604b','#843d4c','#56334e']);
  p.round(x,z,22,22,83,2,['#4f83a7','#29315b','#23254e','#222640']);
  p.roof(x,z,22,85,21,blueRoof);
  p.round(x,z,7,4,105,3,['#f7cf68','#db9f39','#b87433','#814641']);
  p.round(x,z,3,2.6,108,4.2,['#ffe790','#fec553','#bd7a39','#9a5234']);
  p.round(x,z,2.6,.7,112,2.7,['#ffe790','#fec553','#bd7a39','#9a5234']);
}

export function drumTower(p,x,z) {
  p.box(x-4,z-5,78,49,4,STONE);
  p.box(x,z,69,41,25,['#e5bc97','#a85442','#804353'],4);
  for(let i=0;i<22;i++) {
    const a=x+1+i*3;
    p.segment([a,z+41.1,5],[a+1,z+41.1,28],i%2?'#ba6750':'#b15a47');
  }
  for(const a of [x+12,x+34,x+56]){
    p.poly([[a-4,z+41.2,4],[a+4,z+41.2,4],[a+4,z+41.2,15],[a+3,z+41.2,18],[a-3,z+41.2,18],[a-4,z+41.2,15]],'#563249');
    p.segment([a-3,z+41.3,17],[a+3,z+41.3,17],'#ed9d74');
  }
  p.box(x-2,z-2,73,45,2,['#f1bb8d','#d69269','#a46462'],28);
  hall(p,x-1,z-1,71,43,19,{ y:30,wall:RED,roof:['#748985','#516d71','#43596a','#3c405b'],rise:17,ornate:true,door:true,over:7 });
  hall(p,x+7,z+6,55,28,13,{ y:61,wall:RED,roof:['#81998e','#587a7e','#43636e','#3f4860'],rise:16,ornate:true,door:true,over:5 });
  p.box(x+26,z+35.2,17,1.5,6,['#d3a75d','#365169','#30394d'],64);
  for(let i=0;i<3;i++)p.segment([x+30+i*4,z+37,65],[x+31+i*4,z+37,68],'#ebc078');
}

export function dagoba(p,x,z,y) {
  const white=['#fff7dc','#f3e8d0','#d1c3cc','#a89ab4'];
  p.box(x-13,z-13,26,26,4,['#fce3af','#d3baad','#a495b0'],y);
  p.round(x,z,15,13,y+4,4,white,20);
  p.round(x,z,12,9,y+8,8,white);
  p.round(x,z,9,12,y+16,10,white);
  p.round(x,z,12,11,y+26,4,white);
  p.round(x,z,11,7,y+30,5,white);
  p.round(x,z,7,3,y+35,26,['#f8ecc6','#e2d4c6','#b4a5b7','#9381a1'],24);
  for(let i=0;i<11;i++){
    const r=6.95-i*.35;
    p.round(x,z,r,r,y+36+i*2.1,.7,['#ffefce','#d5c1b9','#b7a4bb','#927c9f'],20);
  }
  p.round(x,z,5,4,y+60,3,['#f6cc78','#d1aa68','#a7866f','#84667e']);
  p.round(x,z,2,1,y+63,4,['#fff294','#e7bd62','#b08364','#82637b']);
}

export function tower(p,x,z,w,d,h,palette,seed) {
  const random=seeded(seed);
  p.box(x,z,w,d,h,palette);
  const groundY=3;
  for(let y=groundY;y<h-2;y+=3){
    p.segment([x,z+d+.1,y],[x+w,z+d+.1,y],palette[2]);
    p.segment([x+w+.1,z,y],[x+w+.1,z+d,y],palette[3]||palette[1]);
    for(let col=3;col<w-1;col+=4){
      const lit=random()<.27;
      if(lit)p.segment([x+col,z+d+.2,y+1],[x+col+1.7,z+d+.2,y+1],random()>.40?'#ffd990':'#f6ad7d');
    }
  }
  p.segment([x,z+d,h],[x+w,z+d,h],palette[0]);
}

export function chinaZun(p,x,z) {
  const rings=[[0,14],[12,12],[29,9.5],[78,8.5],[108,10.5],[130,14],[136,14]];
  const vertices=(y,size)=>[[x-size,z-size*.72,y],[x+size,z-size*.72,y],[x+size,z+size*.72,y],[x-size,z+size*.72,y]];
  const random=seeded(501);
  for(let k=0;k<rings.length-1;k++){
    const [y,r]=rings[k], [hi,rr]=rings[k+1];
    const a=vertices(y,r),b=vertices(hi,rr);
    p.poly([a[1],a[2],b[2],b[1]],'#4a7299');
    p.poly([a[2],a[3],b[3],b[2]],'#739ba9');
    for(let row=y+1;row<hi;row+=2.8){
      const radius=r+(rr-r)*(row-y)/(hi-y);
      p.segment([x-radius,z+radius*.72,row],[x+radius,z+radius*.72,row],row%4<1?'#c5c3a9':'#466e8e');
      p.segment([x+radius,z-radius*.72,row],[x+radius,z+radius*.72,row],'#345679');
      for(let i=0;i<5;i++) if(random()<.39) {
        const a=x-radius+(i+.34)*radius*.4;
        p.segment([a,z+radius*.72+.1,row+1],[a+1.3,z+radius*.72+.1,row+1],random()<.61?'#fad998':'#a7d1cb');
      }
    }
    for(let i=0;i<6;i++){
      const f=-1+i*.4;
      p.segment([x+r*f,z+r*.72,y],[x+rr*f,z+rr*.72,hi],i%5===0?'#b9bac1':'#618da4');
    }
  }
  p.poly(vertices(136,14),'#c1d0bd');
  p.poly(vertices(137.5,11),'#7299a9');
}

export function cctv(p,x,z) {
  const depth=18;
  const pts=[[0,0],[12,0],[18,52],[40,52],[49,15],[60,15],[56,63],[30,74],[12,65]];
  const plane=(side)=>pts.map(([a,h])=>[x+a,z+side,h]);
  const back=plane(0),front=plane(depth);
  p.poly(back,'#546878');
  for(const i of [0,1,2,3,4,5,6,7,8]){
    const j=(i+1)%pts.length;
    p.poly([back[i],back[j],front[j],front[i]],i<5?'#526181':'#a5acac');
  }
  p.poly(front,'#829ea9');
  const strips = [
    [[0,0],[12,0],[18,52],[12,65]], [[12,65],[30,74],[56,63],[40,52],[18,52]], [[40,52],[56,63],[60,15],[49,15]]
  ];
  for(let k=0;k<strips.length;k++){
    const quad=strips[k].map(([a,h])=>[x+a,z+depth+.5,h]);
    const q=(i,j,t)=>quad[i].map((a,index)=>a+(quad[j][index]-a)*t);
    if(k===1){
      p.segment(quad[0],quad[2],'#c5c7b7');
      p.segment(quad[1],quad[4],'#505a78');
      p.segment(quad[4],quad[2],'#505a78');
      continue;
    }
    for(let i=0;i<=10;i++){
      const t=i/10;
      p.segment(q(0,3,t),q(1,2,t),'#667e92');
      if(i<9){
        p.segment(q(0,3,t),q(1,2,t+.1),'#bdc3b2');
        p.segment(q(1,2,t),q(0,3,t+.1),'#546f88');
      }
    }
  }
  for(let i=0;i<front.length;i++)p.segment(front[i],front[(i+1)%front.length],'#515876');
}
