import { stateOf, step, press, sites } from './games.js';
import { view } from './art.js';
import { soundboard } from './audio.js';
import { clamp } from './pixels.js';
import { sceneText, feedbackText, statusText } from './localization.js';

const index=Number(document.body.dataset.scene);
const language=document.documentElement.lang;
const scene=sceneText(index,language);
const canvas=document.querySelector('#scene');
const stage=document.querySelector('.stage');
const controls=document.querySelector('.controls');
const feedback=document.querySelector('.feedback');
const statusLine=document.querySelector('.status-line');
const toggle=document.querySelector('#sound');
const sound=soundboard();
const playSound=name=>{
  sound.play(name);
  soundObserver?.(name,state.t);
};
const camera=view(canvas,index);
const keys=new Set();
const held=new Map();
const buttons=new Map();
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const quiet=()=>{};
let state=stateOf(index);
let manual=false;
let carry=0;
let paintAt=0;
let previous=0;
let soundObserver;

function render(){
  camera.draw(state,reduced.matches?0:state.t);
  const text=statusText(state,language);
  const message=feedbackText(state,language);
  if(statusLine.textContent!==text)statusLine.textContent=text;
  if(feedback.textContent!==message)feedback.textContent=message;
}

function reset(){
  state=stateOf(index);
  held.clear();
  keys.clear();
  for(const button of buttons.values())button.setAttribute('aria-pressed','false');
  render();
}

function start(source,key){
  if(held.has(source))return;
  held.set(source,key);
  if(keys.has(key))return;
  keys.add(key);
  buttons.get(key)?.setAttribute('aria-pressed','true');
  press(state,key,playSound);
  render();
}

function stop(source){
  const key=held.get(source);
  if(!key)return;
  held.delete(source);
  if([...held.values()].includes(key))return;
  keys.delete(key);
  buttons.get(key)?.setAttribute('aria-pressed','false');
}

function paintSound(){
  toggle.textContent=language==='en'?(sound.enabled?'Sound on':'Sound off'):(sound.enabled?'声音开':'声音关');
  toggle.setAttribute('aria-pressed',String(sound.enabled));
}
toggle.addEventListener('click',()=>{
  sound.enabled=!sound.enabled;
  paintSound();
  if(sound.enabled)playSound('tap');
});
document.querySelector('#reset').addEventListener('click',reset);
paintSound();

for(const [key,symbol,label] of scene.keys){
  const button=document.createElement('button');
  button.type='button';
  button.className='control';
  button.dataset.key=key;
  button.setAttribute('aria-pressed','false');
  const kbd=document.createElement('kbd');
  kbd.textContent=symbol;
  kbd.setAttribute('aria-hidden','true');
  button.append(kbd,label);
  controls.insertBefore(button,toggle);
  buttons.set(key,button);
  button.addEventListener('pointerdown',event=>{
    if(event.button!==0)return;
    button.setPointerCapture(event.pointerId);
    start('p'+event.pointerId,key);
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture'])
    button.addEventListener(name,event=>stop('p'+event.pointerId));
  button.addEventListener('click',event=>{
    if(event.detail===0){press(state,key,playSound);render();}
  });
}

const mapping={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',Space:'action',KeyA:'left',KeyD:'right',KeyW:'up',KeyS:'down'};
const playable=new Set(index===1?Object.values(mapping):scene.keys.map(([key])=>key));
window.addEventListener('keydown',event=>{
  if(event.altKey||event.metaKey||event.ctrlKey)return;
  if(event.code==='Space'&&event.target.closest?.('button,a'))return;
  if(event.code==='KeyR'&&!event.repeat){reset();return;}
  if(event.code==='KeyF'&&!event.repeat){
    if(document.fullscreenElement)document.exitFullscreen?.().catch(()=>{});
    else document.querySelector('.game-main').requestFullscreen?.().catch(()=>{});
    return;
  }
  const key=mapping[event.code];
  if(playable.has(key)){
    event.preventDefault();
    start(event.code,key);
  }
});
window.addEventListener('keyup',event=>stop(event.code));
window.addEventListener('blur',()=>{for(const source of held.keys())stop(source);});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)for(const source of held.keys())stop(source);
});

function aim(event){
  const rect=canvas.getBoundingClientRect();
  const x=(event.clientX-rect.left)*canvas.width/rect.width;
  const y=(event.clientY-rect.top)*canvas.height/rect.height;
  const [gx,gz,gh]=sites.perches[state.score%3];
  const [sx,sy]=camera.project(gx,gz,gh);
  const target=Math.hypot(x-sx,y-sy)<18?[gx,gz]:camera.unproject(x,y,22);
  state.callX=clamp(target[0],-74,74);
  state.callZ=clamp(target[1],-63,61);
  state.callAt=state.t;
}

stage.addEventListener('pointerdown',event=>{
  if(event.button!==0)return;
  stage.setPointerCapture(event.pointerId);
  const rect=canvas.getBoundingClientRect();
  let key='action';
  if(index===0||index===3)key=event.clientX<rect.left+rect.width/2?'left':'right';
  if(index===5&&state.air)key='up';
  start('p'+event.pointerId,key);
  if(index===1)aim(event);
});
stage.addEventListener('pointermove',event=>{
  if(index===1&&held.has('p'+event.pointerId)){aim(event);render();}
});
for(const name of ['pointerup','pointercancel','lostpointercapture'])
  stage.addEventListener(name,event=>stop('p'+event.pointerId));

const frameDuration=1000/60;
function advance(ms,write){
  carry+=ms;
  while(carry>=frameDuration-.001){
    step(state,1/60,keys,write);
    carry-=frameDuration;
  }
}
function tick(now){
  if(!manual&&!document.hidden){
    advance(previous?Math.min(now-previous,66):0,playSound);
    if(now-paintAt>=30){
      paintAt=now;
      render();
    }
  }
  previous=now;
  requestAnimationFrame(tick);
}
window.advanceTime=(milliseconds,observer)=>{
  manual=true;
  if(typeof observer==='function')soundObserver=observer;
  advance(Math.max(0,Number(milliseconds)||0),soundObserver?playSound:quiet);
  render();
};
window.render_game_to_text=()=>JSON.stringify({
  coordinates:'ground x/z, height rises toward the top of the canvas',
  scene:scene.id, muted:!sound.enabled, ...state
});
render();
requestAnimationFrame(tick);
