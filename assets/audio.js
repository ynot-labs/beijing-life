const palettes={
  tap:[[0,.09,290,155,.043,'triangle']],
  point:[[0,.11,520,620,.075,'sine'],[.075,.16,784,810,.065,'sine']],
  secret:[[0,.18,523,550,.075,'triangle'],[.10,.20,659,682,.055,'triangle'],[.20,.28,880,900,.060,'sine']],
  kick:[[0,.12,290,146,.065,'triangle'],[.018,.095,680,430,.020,'sine']],
  ice:[[0,.115,400,135,.026,'triangle'],[.025,.070,1960,900,.012,'sawtooth']],
  water:[[0,.20,310,106,.042,'sine'],[.025,.15,600,210,.023,'sine']],
  whistle:[[0,.30,925,1260,.040,'sine'],[.095,.28,1480,1000,.020,'sine'],[.31,.22,1110,950,.030,'sine']],
  signal:[[0,.10,840,840,.049,'square'],[.15,.11,840,840,.042,'square']],
  twang:[[0,.17,345,185,.048,'triangle'],[.004,.15,564,274,.024,'sine']],
  rise:[[0,.32,315,905,.060,'sine']],
  roast:[[0,.18,192,99,.062,'triangle'],[.017,.13,669,285,.035,'triangle']],
  ember:[[0,.064,1234,300,.033,'triangle'],[.081,.07,1501,399,.026,'triangle'],[.181,.075,940,215,.022,'triangle']]
};

export function scheduleSound(context,destination,name,at){
  for(const [delay,length,start,end,volume,type] of palettes[name]||[]){
    const tone=context.createOscillator();
    const envelope=context.createGain();
    const startAt=at+delay;
    tone.type=type;
    tone.frequency.setValueAtTime(start,startAt);
    tone.frequency.exponentialRampToValueAtTime(end,startAt+length);
    envelope.gain.setValueAtTime(.001,startAt);
    envelope.gain.exponentialRampToValueAtTime(volume,startAt+.025);
    envelope.gain.exponentialRampToValueAtTime(.001,startAt+length);
    tone.connect(envelope).connect(destination);
    tone.start(startAt);
    tone.stop(startAt+length+.015);
  }
}

export function soundboard(){
  let context;
  let master;
  let enabled=false;
  try{enabled=localStorage.getItem('beijing-sound')==='yes';}catch{}
  return {
    get enabled(){return enabled;},
    set enabled(on){
      enabled=on;
      try{localStorage.setItem('beijing-sound',on?'yes':'no');}catch{}
      if(context&&master)master.gain.setTargetAtTime(on?.60:0,context.currentTime,.012);
    },
    play(name){
      if(!enabled)return;
      const Audio=window.AudioContext||window.webkitAudioContext;
      if(!Audio)return;
      if(!context){
        context=new Audio();
        master=context.createGain();
        master.gain.value=.60;
        master.connect(context.destination);
      }
      if(context.state==='suspended')context.resume().catch(()=>{});
      scheduleSound(context,master,name,context.currentTime);
    }
  };
}
