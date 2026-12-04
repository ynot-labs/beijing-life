import { scenes, stateOf, step, press } from './games.js';
import { view } from './art.js';
import { sceneText } from './localization.js';

const gallery=document.querySelector('#scenes');
const quiet=()=>{};
const still=new Set();
const language=document.documentElement.lang;

for (const index of scenes.keys()){
  const scene=sceneText(index,language);
  const card=document.createElement('a');
  card.href='./'+scene.id+'/';
  card.className='scene-card';
  card.innerHTML='<div class="scene-image"><canvas width="400" height="257" aria-hidden="true"></canvas></div><h3 class="scene-title"><span class="num"></span><span class="cn"></span><span class="go" aria-hidden="true">↗</span></h3><p class="scene-meta"><span lang="en"></span></p>';
  card.querySelector('.num').textContent=scene.no;
  card.querySelector('.cn').textContent=scene.title;
  card.querySelector('.scene-meta span').textContent=scene.description||scene.en;
  gallery.append(card);
  const s=stateOf(index);
  if(index===1||index===2)press(s,'action',quiet);
  for(let i=0;i<36;i++)step(s,1/60,still,quiet);
  if(index===0)press(s,'right',quiet);
  if(index===3)press(s,'left',quiet);
  if(index===6){
    s.phase='roasting';
    s.skin=[1,.28];
  }
  view(card.querySelector('canvas'),index,{thumbnail:true}).draw(s,1.3);
}

const cover=document.querySelector('#cover');
const coverView=view(cover,5,{cover:true});
const coverState=stateOf(5);
coverState.spin=.78;
coverView.draw(coverState,1.3);
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
let last=0;
let visible=true;
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;}).observe(cover);
function animate(now){
  if(visible&&!document.hidden&&!reduce.matches&&now-last>115){
    last=now;
    coverState.t=now/1000;
    const cycle=coverState.t%4;
    coverState.air=cycle<1.52;
    coverState.airTime=cycle;
    coverState.airDuration=1.53;
    coverView.draw(coverState,coverState.t);
  }
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
