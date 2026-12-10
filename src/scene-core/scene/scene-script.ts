import { SCENE_STORAGE_KEY, SEASONS, WEATHERS } from './scene-types';

// Source of the inline <script> that runs in the document before first paint.
// It resolves the scene (stored choice, else a random roll; URL overrides win
// but are not saved) and writes it to <html> as data-season / data-weather /
// data-time, so CSS can style the first frame correctly with no flash.
//
// When `ownsTheme` is true (variant shells that replace next-themes) it also
// writes the matching palette to data-theme. The default shell leaves
// data-theme to next-themes.
//
// Kept as plain ES5 in a string: it must not depend on the bundle.
export function sceneScript({ ownsTheme }: { ownsTheme: boolean }): string {
  return `(function(){try{
var S=${JSON.stringify(SEASONS)},W=${JSON.stringify(WEATHERS)},KEY=${JSON.stringify(SCENE_STORAGE_KEY)};
var root=document.documentElement;
function has(a,v){return a.indexOf(v)>-1}
function pick(a){return a[Math.floor(Math.random()*a.length)]}
var hour=new Date().getHours();
var auto=hour>=6&&hour<18?'day':'night';
var stored=null;
try{stored=JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){}
var season,weather,time=null;
if(stored&&has(S,stored.season)&&has(W,stored.weather)){
season=stored.season;weather=stored.weather;
if(stored.time==='day'||stored.time==='night')time=stored.time;
}else{
season=pick(S);
weather=pick(W.filter(function(w){return(w!=='meteors'||auto==='night')&&(w!=='snow'||season==='winter')}));
try{localStorage.setItem(KEY,JSON.stringify({season:season,weather:weather}))}catch(e){}
}
var q={};
try{var p=new URLSearchParams(location.search);q.season=p.get('season');q.weather=p.get('weather');q.time=p.get('time')}catch(e){}
var urlTime=q.time==='day'||q.time==='night';
if(has(S,q.season))season=q.season;
if(has(W,q.weather))weather=q.weather;
if(urlTime)time=q.time;
var t=time||auto;
if(weather==='meteors'&&t==='day'){
if(q.weather==='meteors'&&!urlTime)t='night';else weather='clear';
}
if(weather==='snow'&&season!=='winter'){
if(q.weather==='snow'&&!has(S,q.season))season='winter';else weather='clear';
}
root.setAttribute('data-season',season);
root.setAttribute('data-weather',weather);
root.setAttribute('data-time',t);
${
  ownsTheme
    ? `root.setAttribute('data-scene-owns-theme','true');
root.setAttribute('data-theme',weather==='meteors'?'meteors-night':season+'-'+(t==='day'?'morning':'night'));`
    : ''
}
}catch(e){}})();`;
}
