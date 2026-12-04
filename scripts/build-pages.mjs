import { mkdir, writeFile } from 'node:fs/promises';
import { scenes } from '../assets/games.js';
import { sceneText } from '../assets/localization.js';

const root=new URL('../',import.meta.url);
const locales={
  'zh-CN':{
    folder:'',language:'EN', switchLabel:'Switch to English', brandLabel:'BEIJING LIFE 首页', profileLabel:'在 X 查看 @yazure',
    collection:'场景收藏', credits:'制作与鸣谢', title:'BEIJING LIFE · 北京生活',
    description:'七个可以游玩的北京像素微缩场景，从什刹海的冰面到烤鸭店的果木火。',
    kicker:'北京生活', tagline:'七个北京日常，等你动手。', play:'去天坛晨练',
    playTemple:'游玩 06 天坛晨练', sceneLabel:'玩法说明和操作按钮在画面下方。',
    score:'当前成绩', controls:'游戏操作', sound:'声音关', reset:'重来', resetLabel:'重新开始（R）', sceneNav:'其他场景',
    note:'七个北京场景的像素绘制、游戏逻辑和实时合成音效均为本项目制作。',
    upstream:'微缩场景的表现方式参考了 {source}。源项目的代码与音乐采用独立许可。本项目独立实现，未采用源项目的代码、图像或音乐文件。',
    by:'项目署名'
  },
  en:{
    folder:'en/',language:'中文', switchLabel:'切换到中文版', brandLabel:'BEIJING LIFE home', profileLabel:'Find @yazure on X',
    collection:'Collection', credits:'Credits', title:'BEIJING LIFE · Playable Beijing Dioramas',
    description:'Seven playable pixel dioramas of everyday Beijing, from the frozen lake at Shichahai to a wood-fired roast duck oven.',
    kicker:'BEIJING, CHINA', tagline:'Seven little moments in Beijing. Play them all.', play:'Play Temple of Heaven',
    playTemple:'Play 06 Temple of Heaven Diabolo', sceneLabel:'Controls and instructions are below the scene.',
    score:'Current score', controls:'Game controls', sound:'Sound off', reset:'Reset', resetLabel:'Restart (R)', sceneNav:'More scenes',
    note:'The pixel art, gameplay and real-time sound effects were made for these seven Beijing dioramas.',
    upstream:'The diorama style draws inspiration from {source}. Its code and music have separate licenses. BEIJING LIFE uses original code, imagery and synthesized audio.',
    by:'Project credit'
  }
};

function relativeLinks(lang,route){
  const {folder}=locales[lang];
  const depth=Number(Boolean(folder))+Number(Boolean(route&&route.endsWith('/')));
  const rootPath=depth?'../'.repeat(depth):'./';
  const otherLang=lang==='en'?'zh-CN':'en';
  return { assets:rootPath+'assets/', home:route.endsWith('/')?'../':'./',
    alternate:rootPath+locales[otherLang].folder+route, otherLang };
}

function header(lang,links,homepage=false){
  const copy=locales[lang];
  return `  <header class="site-head shell">
    <div class="masthead">
      <a class="brand" href="${links.home}" aria-label="${copy.brandLabel}"><span class="brand-mark" aria-hidden="true"></span><span>BEIJING LIFE</span></a>
${homepage?'':`      <a class="byline" href="https://x.com/yazure" aria-label="${copy.profileLabel}">@yazure</a>`}
    </div>
    <nav class="head-actions" aria-label="${lang==='en'?'Site navigation':'站点导航'}">
      <a class="head-link" href="${homepage?'':links.home}#collection">${copy.collection} <span aria-hidden="true">↘</span></a>
      <a class="locale-link" href="${links.alternate}" hreflang="${links.otherLang}" lang="${links.otherLang}" aria-label="${copy.switchLabel}">${copy.language}</a>
    </nav>
  </header>`;
}

function document(lang,route,{title,description,script,bodyClass,sceneIndex,content}){
  const links=relativeLinks(lang,route);
  return `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
  <meta name="theme-color" content="#ffffff">
  <meta name="description" content="${description}">
  <title>${title}</title>
  <link rel="alternate" hreflang="${links.otherLang}" href="${links.alternate}">
  <link rel="icon" href="${links.assets}icon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="${links.assets}style.css">${script?'\n  <script type="module" src="'+links.assets+script+'"></script>':''}
</head>
<body class="${bodyClass}"${sceneIndex===undefined?'':' data-scene="'+sceneIndex+'"'}>
${header(lang,links,!route)}
${content}
</body>
</html>
`;
}

function home(lang){
  const copy=locales[lang];
  return document(lang,'',{title:copy.title,description:copy.description,script:'home.js',bodyClass:'home',content:`  <main class="shell">
    <section class="hero" aria-labelledby="title">
      <div class="hero-copy">
        <p class="kicker"><span></span> ${copy.kicker}</p>
        <h1 id="title" lang="en">BEIJING<br>LIFE<span>.</span><a class="byline hero-byline" href="https://x.com/yazure" aria-label="${copy.profileLabel}">@yazure</a></h1>
        <p class="hero-line">${copy.tagline}</p>
        <a class="play-link" href="./06-temple/"><span aria-hidden="true">▶</span> ${copy.play}</a>
      </div>
      <figure class="hero-art">
        <a href="./06-temple/" aria-label="${copy.playTemple}"><canvas id="cover" width="400" height="296" aria-hidden="true"></canvas></a>
        <figcaption><span>06 <i></i> ${lang==='en'?'Diabolo':'天坛晨练'}</span><span lang="en">TEMPLE OF HEAVEN</span></figcaption>
      </figure>
    </section>
    <section id="collection" class="collection" aria-labelledby="collection-title">
      <div class="section-head"><h2 id="collection-title">${copy.collection}</h2><span lang="en">${lang==='en'?'01–07':'THE COLLECTION&nbsp; / &nbsp;01–07'}</span></div>
      <div class="scenes" id="scenes"></div>
    </section>
  </main>
  <footer class="site-foot shell"><span>${lang==='en'?'BEIJING LIFE':'BEIJING LIFE · 北京生活'}</span><a href="./credits.html">${copy.credits} <span aria-hidden="true">↗</span></a></footer>`});
}

function game(lang,index){
  const copy=locales[lang], scene=sceneText(index,lang);
  const previous=sceneText((index+scenes.length-1)%scenes.length,lang);
  const next=sceneText((index+1)%scenes.length,lang);
  return document(lang,scene.id+'/',{title:scene.title+' · BEIJING LIFE',description:scene.hint,script:'play.js',bodyClass:'game',sceneIndex:index,content:`  <main class="shell game-main">
    <div class="game-title"><span class="num">${scene.no}</span><h1>${scene.title}</h1>${lang==='en'?'':'<span class="en" lang="en">'+scene.en+'</span>'}</div>
    <div class="stage">
      <canvas id="scene" width="400" height="296" aria-label="${scene.title}. ${copy.sceneLabel}"></canvas>
      <p class="feedback" role="status"></p>
    </div>
    <p class="status-line" aria-label="${copy.score}"></p>
    <div class="controls" aria-label="${copy.controls}">
      <button type="button" class="toggle" id="sound" aria-pressed="false">${copy.sound}</button>
      <button type="button" class="toggle" id="reset" title="${copy.resetLabel}">${copy.reset}</button>
    </div>
    <p class="hint">${scene.hint}</p>
  </main>
  <nav class="game-nav shell" aria-label="${copy.sceneNav}">
    <a href="../${previous.id}/"><span aria-hidden="true">←</span> ${previous.title}</a>
    <a href="../${next.id}/">${next.title} <span aria-hidden="true">→</span></a>
  </nav>`});
}

function credits(lang){
  const copy=locales[lang];
  const source='<a href="https://github.com/amirmushichge/pixel-plays">amirmushichge / pixel-plays</a>';
  return document(lang,'credits.html',{title:copy.credits+' · BEIJING LIFE',description:copy.note,bodyClass:'credits-page',content:`  <main class="credits shell">
    <h1>${copy.credits}</h1>
    <p>${copy.by} <a href="https://x.com/yazure" aria-label="${copy.profileLabel}">@yazure</a></p>
    <p>${copy.note}</p>
    <p>${copy.upstream.replace('{source}',source)}</p>
  </main>`});
}

for(const [lang,{folder}] of Object.entries(locales)){
  const destination=new URL(folder||'./',root);
  await mkdir(destination,{recursive:true});
  await writeFile(new URL('index.html',destination),home(lang));
  await writeFile(new URL('credits.html',destination),credits(lang));
  for(const [index,scene] of scenes.entries()){
    const page=new URL(scene.id+'/',destination);
    await mkdir(page,{recursive:true});
    await writeFile(new URL('index.html',page),game(lang,index));
  }
}
