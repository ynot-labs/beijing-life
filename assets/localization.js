import { scenes } from './games.js';

const english = [
  { title:'Shichahai Ice Sled', description:'Push off left and right', keys:[['left','←','Push left'],['right','→','Push right']], hint:'Alternate pushes and use your momentum to glide past the three flags.' },
  { title:'Hutong Pigeon Whistle', description:'Fly the flock across a courtyard', keys:[['action','Space','Release / Call']], hint:'Release the flock, then drag the flag or use the arrow keys to guide it past three rooftops.' },
  { title:'Drum Tower Jianzi', description:'Keep the shuttlecock in the air', keys:[['action','Space','Kick']], hint:'Kick when the ring turns gold. Keep the rally going to unlock trick passes.' },
  { title:'Beihai Rowboat', description:'Row past the lotus flowers', keys:[['left','←','Row left'],['right','→','Row right']], hint:'Alternate oars to move forward. Row on one side to turn, and pass the three golden lotus rings.' },
  { title:'Guomao Rush Hour', description:'Get the commuters across', keys:[['action','Space','Change light']], hint:'Give pedestrians the green light. Let them finish crossing, then release the waiting cars.' },
  { title:'Temple of Heaven Diabolo', description:'Spin, toss and catch', keys:[['action','Space','Spin'],['up','↑','Toss / Catch']], hint:'Spin up the diabolo, then toss it. Wait for the ring to turn gold before catching.' }
];

const messages = {
  '冰面一圈 · 银鱼现身':'Lap complete · A silver fish appears',
  '绕荷一圈 · 鸳鸯出水':'Lap complete · Mandarin ducks appear',
  '过旗':'Flag cleared',
  '绕过荷花':'Lotus cleared',
  '三落屋脊 · 白鸽归队':'Three rooftops · The white pigeon joins',
  '鸽群掠过屋脊':'Rooftop cleared',
  '起毽':'Shuttlecock up',
  '早了一点 · 再起毽':'Too early · Kick again',
  '转身背踢':'Spinning back kick',
  '外脚背花式':'Outside-foot trick',
  '接住了':'Nice catch',
  '毽子落地 · 再起毽':'Shuttlecock down · Kick again',
  '黄灯 · 车流减速':'Amber · Traffic slowing',
  '等斑马线上的人走完':'Wait for the crosswalk to clear',
  '车道放行':'Cars can go',
  '行人绿灯':'Pedestrian green',
  '这一班过完了 · 夜班出租车来了':'Crossing complete · Late-night taxi',
  '这一班过完了':'Crossing complete',
  '等空竹落回绳边':'Wait for the diabolo to reach the string',
  '抛接三连 · 云手':'Three catches · Cloud hands',
  '花式接住':'Trick catch',
  '先把空竹抖起来':'Spin up the diabolo first',
  '高抛！':'High toss!',
  '起抛':'Toss!',
  '落地了 · 重新抖绳':'Dropped · Spin again',
  '放飞 · 移旗引鸽':'Flock released · Move the flag',
  '招旗':'Calling the flock'
};

export function sceneText(index,language){
  return language==='en'?{...scenes[index],...english[index]}:scenes[index];
}

export function feedbackText(state,language){
  if(state.t>=state.messageUntil)return '';
  if(state.index===2&&state.message==='接住了'&&language==='en')return 'Clean kick';
  return language==='en'?(messages[state.message]||state.message):state.message;
}

export function statusText(state,language){
  const speed=Math.round(Math.hypot(state.vx,state.vz));
  if(language==='en'){
    switch(state.index){
      case 0:return 'Flags '+state.score+'  /  Speed '+speed;
      case 1:return 'Rooftops '+state.score+'  /  '+(state.birds?'Flock in flight':'Flock ready');
      case 2:return 'Rally '+state.streak+'  /  Best '+state.best;
      case 3:return 'Lotus rings '+state.score+'  /  Speed '+speed;
      case 4:return 'Crossed '+state.crossed+'  /  '+{car:'Traffic green',amber:'Amber',walk:'Pedestrian green'}[state.phase];
      default:return 'Spin '+Math.round(state.spin*100)+'%  /  Catches '+state.score;
    }
  }
  switch(state.index){
    case 0:return '过旗 '+state.score+'  /  滑速 '+speed;
    case 1:return '掠过屋脊 '+state.score+'  /  '+(state.birds?'鸽群在飞':'鸽群待飞');
    case 2:return '连击 '+state.streak+'  /  最佳 '+state.best;
    case 3:return '绕荷 '+state.score+'  /  船速 '+speed;
    case 4:return '已过街 '+state.crossed+'  /  '+{car:'车道绿灯',amber:'黄灯',walk:'行人绿灯'}[state.phase];
    default:return '转速 '+Math.round(state.spin*100)+'%  /  接住 '+state.score;
  }
}
