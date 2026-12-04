const SIN = Math.sin;
const COS = Math.cos;
export const TAU = Math.PI * 2;
export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function seeded(seed) {
  let value = seed >>> 0;
  return () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

export class Pixels {
  constructor(canvas, { scale = 1, y = 157 } = {}) {
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.ctx.imageSmoothingEnabled = false;
    this.width = canvas.width;
    this.height = canvas.height;
    this.scale = scale;
    this.y = y;
    this.commands = [];
  }

  project(x, z, h = 0) {
    return [this.width / 2 + (x - z) * .866 * this.scale,
      this.y + ((x + z) * .433 - h * 1.061) * this.scale];
  }

  clear() {
    this.ctx.fillStyle = '#ffffff';
    this.ctx.fillRect(0, 0, this.width, this.height);
    this.commands.length = 0;
  }

  rect(x, y, w, h, color) {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
  }

  polygon(points, color) {
    const minY = Math.ceil(Math.min(...points.map(p => p[1])));
    const maxY = Math.ceil(Math.max(...points.map(p => p[1])));
    const ctx = this.ctx;
    ctx.fillStyle = color;
    const cuts = [];
    for (let y = minY; y < maxY; y++) {
      cuts.length = 0;
      for (let i = 0; i < points.length; i++) {
        const a = points[i];
        const b = points[(i + 1) % points.length];
        if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) {
          cuts.push(a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]));
        }
      }
      cuts.sort((a, b) => a - b);
      for (let i = 0; i + 1 < cuts.length; i += 2) {
        const x = Math.ceil(cuts[i]);
        ctx.fillRect(x, y, Math.ceil(cuts[i + 1]) - x, 1);
      }
    }
  }

  poly(points, color) {
    this.polygon(points.map(p => this.project(...p)), color);
  }

  line(a, b, color, weight = 1) {
    let x = Math.round(a[0]);
    let y = Math.round(a[1]);
    const x2 = Math.round(b[0]);
    const y2 = Math.round(b[1]);
    const dx = Math.abs(x2 - x);
    const dy = -Math.abs(y2 - y);
    const sx = x < x2 ? 1 : -1;
    const sy = y < y2 ? 1 : -1;
    let error = dx + dy;
    const ctx = this.ctx;
    ctx.fillStyle = color;
    for (;;) {
      ctx.fillRect(x, y, weight, weight);
      if (x === x2 && y === y2) return;
      const next = 2 * error;
      if (next >= dy) { error += dy; x += sx; }
      if (next <= dx) { error += dx; y += sy; }
    }
  }

  segment(a, b, color, weight) {
    this.line(this.project(...a), this.project(...b), color, weight);
  }

  slab(x, z, w, d, y, color) {
    this.poly([[x,z,y],[x+w,z,y],[x+w,z+d,y],[x,z+d,y]], color);
  }

  box(x, z, w, d, height, color, y = 0) {
    this.slab(x, z, w, d, y + height, color[0]);
    this.poly([[x+w,z,y],[x+w,z+d,y],[x+w,z+d,y+height],[x+w,z,y+height]], color[2]);
    this.poly([[x,z+d,y],[x+w,z+d,y],[x+w,z+d,y+height],[x,z+d,y+height]], color[1]);
  }

  ring(x, z, radius, h, sides = 32, stretch = 1) {
    return Array.from({ length:sides }, (_, i) => {
      const angle = i / sides * TAU;
      return [x + COS(angle) * radius * stretch, z + SIN(angle) * radius, h];
    });
  }

  disk(x, z, radius, h, color, sides = 24, stretch = 1) {
    this.poly(this.ring(x, z, radius, h, sides, stretch), color);
  }

  round(x, z, bottom, top, y, h, colors, sides = 32) {
    const lower = this.ring(x,z,bottom,y,sides);
    const upper = this.ring(x,z,top,y+h,sides);
    this.poly(upper, colors[0]);
    for (let i = 0; i < sides; i++) {
      const next = (i + 1) % sides;
      const angle = (i + .5) / sides * TAU;
      if (COS(angle) + SIN(angle) < -.045 && top <= bottom) continue;
      const light = SIN(angle - .15);
      const side = light > .78 ? colors[1] : light > .25 ? colors[2] : colors[3] || colors[2];
      if (COS(angle) + SIN(angle) >= -.045) this.poly([lower[i],lower[next],upper[next],upper[i]],side);
    }
    return upper;
  }

  roof(x,z,base,h,rise,palette) {
    const heights = [h, h+rise*.20, h+rise*.49, h+rise*.76, h+rise];
    const radii = [base,base*.82,base*.59,base*.40,base*.28];
    const rings = heights.map((height,i) => this.ring(x,z,radii[i],height,40));
    const faces = [];
    for (let j=0;j<rings.length-1;j++) {
      for (let i=0;i<40;i++) {
        const k=(i+1)%40;
        const points = [rings[j][i],rings[j][k],rings[j+1][k],rings[j+1][i]];
        const depth = points.reduce((sum,p)=>sum+p[0]+p[1]+p[2]*.45,0);
        const lit = SIN((i+.5)*TAU/40+.05);
        const shade = lit>.72 ? 0 : lit>.12 ? 1 : 2;
        faces.push({points,depth, color:palette[shade+(i%2 && shade<2 ? 1:0)]});
      }
    }
    faces.sort((a,b)=>a.depth-b.depth);
    for (const {points,color} of faces) this.poly(points,color);
    this.poly(rings.at(-1),palette[0]);
    for (let i=0;i<40;i++) {
      const a = rings[0][i];
      const b = rings[0][(i+1)%40];
      if (a[0]+a[1]>=x+z-2) this.segment(a,b,i%3===0?'#73a5bf':palette[2]);
    }
  }

  shadow(x,z,w,d,reach,color) {
    this.poly([[x,z],[x+w,z],[x+w+reach,z-reach*.63],[x+w+reach,z+d-reach*.63],[x+reach,z+d-reach*.63],[x,z+d]],color);
  }

  outline(x1,z1,x2,z2,y,color) {
    this.segment([x1,z1,y],[x2,z1,y],color);
    this.segment([x2,z1,y],[x2,z2,y],color);
    this.segment([x2,z2,y],[x1,z2,y],color);
    this.segment([x1,z2,y],[x1,z1,y],color);
  }

  queue(x,z,draw) { this.commands.push({ depth:x+z, draw }); }
  flush() {
    this.commands.sort((a,b)=>a.depth-b.depth);
    for (const {draw} of this.commands) draw();
    this.commands.length=0;
  }
}

export function island(p, bounds, colors, seed) {
  const { x1, z1, x2, z2 } = bounds;
  const random = seeded(seed);
  const boundary = [];
  for (let x=x1;x<x2;x+=5) boundary.push([x,z1+random()*5]);
  for (let z=z1;z<z2;z+=5) boundary.push([x2-random()*5,z]);
  for (let x=x2;x>x1;x-=5) boundary.push([x,z2-random()*5]);
  for (let z=z2;z>z1;z-=5) boundary.push([x1+random()*5,z]);
  p.poly(boundary, colors[0]);
  for (let i=0;i<540;i++) {
    const side=i%4;
    const distance=random()*7;
    const direction=random();
    const x=side<2?x1+direction*(x2-x1):side===2?x1+distance-2:x2-distance+2;
    const z=side>1?z1+direction*(z2-z1):side===0?z1+distance-2:z2-distance+2;
    const [sx,sy]=p.project(x,z);
    p.rect(sx,sy,random()<.12?3:1,1,random()<.6?colors[1]:colors[2]);
  }
  for (let i=0;i<780;i++) {
    const x=x1+7+random()*(x2-x1-14);
    const z=z1+7+random()*(z2-z1-14);
    const [sx,sy]=p.project(x,z);
    p.rect(sx,sy,random()<.13?3:1,1,random()<.55?colors[1]:colors[0]);
  }
}

const foliage = {
  cypress:['#d9bd52','#9b9f37','#617637','#3e623e','#3a5145','#3d484f'],
  green:['#f0d864','#c6b747','#8b963f','#638735','#476b3b','#405348'],
  willow:['#ecdf74','#b1bd48','#90aa48','#618e4e','#4f7958','#5c6463'],
  amber:['#ffe093','#f1b547','#d58b34','#b96637','#875343','#66505c'],
  snow:['#fcf8e5','#e4eef4','#b9d5df','#a6bacd','#768aa9','#62657d']
};

export function tree(p,x,z,height,kind,seed,t=0) {
  const tones = foliage[kind];
  const random=seeded(seed);
  const at = p.project(x,z,height);
  const ground=p.project(x,z);
  const size=(kind==='cypress'?.25:.42)*height*p.scale;
  const sway=Math.sin(Math.floor(t*7)*.16+seed)*.7;
  p.line(ground,p.project(x,z,height*.66),'#6c4b4d',height>26?3:2);
  p.line([ground[0]-1,ground[1]-3],p.project(x,z,height*.7),'#ad784d');
  const outline = [[0,-.29],[.39,-.19],[.76,.03],[.96,.32],[1,.61],[.62,.79],[.23,.85],[-.33,.84],[-.77,.7],[-1,.46],[-.85,.25],[-.63,.10],[-.39,-.17]];
  const crownHeight = height*p.scale*(kind==='cypress'?.73:.56);
  p.polygon(outline.map(([dx,dy])=>[at[0]+dx*size+sway,at[1]+dy*crownHeight]),tones[4]);
  for (let i=0;i<98;i++) {
    const dy=random()*.94-.27;
    const taper=Math.max(.1,Math.sin((dy+.32)*2.6));
    const dx=(random()-.5)*1.89*taper;
    const y=at[1]+dy*crownHeight;
    const xPixel=at[0]+dx*size+sway;
    const light=clamp(Math.floor((dy+.23)*5+(dx+.1)*1.9+random()*2),0,5);
    const w=(random()*.20+.055)*size;
    p.rect(xPixel,y,w,random()<.3?1:2,tones[light]);
  }
  if (kind==='willow') for(let i=0;i<19;i++) {
    const dx=(random()-.5)*size*1.65;
    const yy=at[1]+crownHeight*(.50+random()*.27);
    p.line([at[0]+dx,yy],[at[0]+dx+sway,yy+3+random()*9],tones[2+i%3]);
  }
}

export function person(p,x,z,coat,phase=0,pose=0,y=0,hat='#503347') {
  const [a,b]=p.project(x,z,y);
  const step=Math.round(Math.sin(phase)*2);
  const kick=Math.round(pose*5);
  p.line([a-1,b-6],[a-2+step,b-1],'#422f4e',2);
  p.line([a+2,b-7],[a+2-step+kick,b-1-Math.abs(kick)],'#513b63',2);
  p.rect(a-4+step,b-1,3,1,'#332641');
  p.rect(a+2-step+kick,b-1-Math.abs(kick),3,1,'#332641');
  p.polygon([[a-4,b-13],[a+3,b-13],[a+4,b-7],[a+2,b-5],[a-3,b-6]],coat[0]);
  p.rect(a+1,b-11,2,5,coat[1]);
  p.line([a-3,b-12],[a-5+step,b-8-Math.round(Math.abs(pose)*5)],coat[1],2);
  p.line([a+2,b-12],[a+5-step,b-8-Math.round(Math.abs(pose)*4)],coat[0],2);
  p.rect(a-1,b-17,4,5,'#efab77');
  p.rect(a-2,b-18,5,2,hat);
  p.rect(a+3,b-16,1,2,'#854f49');
  p.rect(a-2,b-13,5,1,'#ffdf9c');
}

export function tiles(p,x1,z1,x2,z2,step,dark,light,y=0) {
  for(let x=x1+step;x<x2;x+=step) p.segment([x,z1,y],[x,z2,y],dark);
  for(let z=z1+step;z<z2;z+=step) p.segment([x1,z,y],[x2,z,y],dark);
  if (!light) return;
  const random=seeded(Math.round(x2+z2+step));
  for(let i=0;i<83;i++) {
    const x=x1+random()*(x2-x1);
    const z=z1+random()*(z2-z1);
    p.segment([x,z,y],[Math.min(x2,x+2+random()*3),z,y],light);
  }
}

export function fence(p,x,z,x2,z2,height,palette,spacing=6,y=0) {
  const count=Math.max(1,Math.round(Math.hypot(x2-x,z2-z)/spacing));
  p.segment([x,z,y+height-2],[x2,z2,y+height-2],palette[1],2);
  p.segment([x,z,y+2],[x2,z2,y+2],palette[1]);
  for(let i=0;i<=count;i++) {
    const a=x+(x2-x)*i/count;
    const b=z+(z2-z)*i/count;
    p.box(a-.8,b-.8,1.6,1.6,height,palette,y);
  }
  p.segment([x,z,y+height],[x2,z2,y+height],palette[0]);
}
