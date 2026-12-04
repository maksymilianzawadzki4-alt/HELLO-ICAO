// ===== ICAO Flight Academy 5.7 — extras (core, nav, Today, settings, audio) =====
// Built on top of the 5.2 script: reuses its globals (state, save, day, page, tab, DATA, WORDS5 ...).
var XV = '5.7';
state.act ||= {}; state.srs ||= {}; state.srsNew ||= {}; state.rbStats ||= {done:0, perfect:0, hist:[]}; state.exams ||= [];

// ---------- dates & activity ----------
function xISO(d){d=d||new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function xDN(iso){var p=iso.split('-').map(Number);return Math.round(Date.UTC(p[0],p[1]-1,p[2])/864e5)}
function xFromDN(n){return new Date(n*864e5).toISOString().slice(0,10)}
function xTD(){return xDN(xISO())}
function xHash(s){var h=0;s=String(s);for(var i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return Math.abs(h)}
function markAct(kind,n){var iso=xISO();var a=state.act[iso]||(state.act[iso]={});a[kind]=(a[kind]||0)+(n||1);var s=xStreak();if(s>(state.bestStreak||0))state.bestStreak=s}
function xActive(dn){var a=state.act[xFromDN(dn)];return !!a&&Object.values(a).some(function(v){return v>0})}
function xStreak(){var d=xTD();if(!xActive(d))d--;var n=0;while(xActive(d)){n++;d--}return n}
function xTodayLesson(){var t=xISO(),L5=DATA.lessons;var i=L5.findIndex(function(l){return l.date===t});if(i>=0)return i;if(t<L5[0].date)return 0;var j=L5.findIndex(function(l){return l.date>t});return j<0?L5.length-1:j}
function xPl(n,a,b,c){n=Math.abs(n);if(n===1)return a;var d=n%10,e=n%100;return d>=2&&d<=4&&(e<12||e>14)?b:c}

// ---------- theme ----------
function xThemePref(){try{return localStorage.getItem('icao-theme')||'dark'}catch(e){return 'dark'}}
function xApplyTheme(){var p=xThemePref();var dark=p==='dark'||(p==='auto'&&window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.dataset.theme=dark?'dark':'light';var m=document.querySelector('meta[name=theme-color]');if(m)m.content=dark?'#0A1A2F':'#E7ECF2'}
function xSetTheme(p){try{localStorage.setItem('icao-theme',p)}catch(e){}xApplyTheme();if(page==='settings')renderMain()}
if(window.matchMedia){try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',xApplyTheme)}catch(e){}}
xApplyTheme();

// ---------- navigation ----------
var XPAGES=[['today','Dziś','🏠',1],['lesson','Lekcje','📘',1],['srs','Powtórki','🔁',1],['sim','Symulator','🛩️',1],['radio','Readback','🎧',1],['tests','Testy','📝',0],['exam','Egzamin','⏱️',0],['vocab','Słownictwo','🔤',0],['grammar','Gramatyka','✍️',0],['calendar','Kalendarz','📅',0],['progress','Postępy','📊',0],['settings','Ustawienia','⚙️',0]];
function xNav(){var due=0;try{due=xSrsCounts().total}catch(e){}
 var inMore=XPAGES.some(function(p){return p[0]===page&&!p[3]});
 $('nav').innerHTML=XPAGES.map(function(p){return '<button class="'+(page===p[0]?'active ':'')+(p[3]?'mob':'')+'" onclick="navigate(\''+p[0]+'\')"><span class="ni">'+p[2]+'</span><span>'+p[1]+'</span>'+(p[0]==='srs'&&due?'<span class="nb">'+due+'</span>':'')+'</button>'}).join('')+
 '<button class="more '+(inMore?'active':'')+'" onclick="xSheet()"><span class="ni">☰</span><span>Więcej</span></button>'}
function xSheet(){var el=$('xsheet');if(!el){el=document.createElement('div');el.id='xsheet';el.onclick=function(e){if(e.target===el)xSheetClose()};document.body.appendChild(el)}
 el.innerHTML='<div class="sh" role="dialog" aria-label="Więcej"><div class="grip"></div><h3>Więcej</h3><div class="sgrid">'+XPAGES.filter(function(p){return !p[3]}).map(function(p){return '<button onclick="xSheetClose();navigate(\''+p[0]+'\')"><span>'+p[2]+'</span>'+p[1]+'</button>'}).join('')+'<button onclick="xSheetClose();xSetTheme(document.documentElement.dataset.theme===\'dark\'?\'light\':\'dark\')"><span>'+(document.documentElement.dataset.theme==='dark'?'☀️':'🌙')+'</span>'+(document.documentElement.dataset.theme==='dark'?'Tryb jasny':'Tryb ciemny')+'</button></div></div>';
 el.classList.add('show')}
function xSheetClose(){var el=$('xsheet');if(el)el.classList.remove('show')}

var xRender0=render;
render=function(){xRender0();xNav()};
var xRenderMain0=renderMain;
renderMain=function(){xSheetClose();if(page!=='exam')xExamStop();if(page!=='radio')xMicStop();
 if(page==='today')return xPageToday();
 if(page==='srs')return xPageSrs();
 if(page==='radio')return xPageRadio();
 if(page==='sim')return xPageSim();
 if(page==='exam')return xPageExam();
 if(page==='settings')return xPageSettings();
 xRenderMain0()};

// keep activity in sync with existing features
var xToggle0=toggleDone;toggleDone=function(){xToggle0();if(state.done[day]){markAct('l');save()}};

// ---------- Today ----------
function xPageToday(){var td=xTD(),iso=xISO(),li=xTodayLesson(),les=DATA.lessons[li],act=state.act[iso]||{};
 var c=xSrsCounts(),rbToday=act.r||0,streak=xStreak(),best=Math.max(state.bestStreak||0,streak);
 var examDays=xDN('2027-03-14')-td,behind=0;for(var i=0;i<li;i++)if(!state.done[i])behind++;
 var firstBehind=-1;for(var j=0;j<li;j++)if(!state.done[j]){firstBehind=j;break}
 var t1=!!state.done[li],t2=c.total===0,t3=rbToday>=5,doneN=(t1?1:0)+(t2?1:0)+(t3?1:0);
 var next=!t1?'choose('+li+')':!t2?"navigate('srs')":!t3?"navigate('radio')":"navigate('exam')";
 var hr=new Date().getHours(),hello=hr<5?'Dobranoc':hr<12?'Dzień dobry':hr<18?'Cześć':'Dobry wieczór';
 var masteredN=ALL5.filter(mastered5).length,rbH=(state.rbStats.hist||[]).slice(-50),rbAcc=rbH.length?Math.round(rbH.reduce(function(s,x){return s+x.ok},0)/rbH.length*100):null;
 $('main').innerHTML='<div class="hero"><div class="xhello"><div><div class="eyebrow">'+date(iso)+'</div><h2>'+hello+'</h2></div><div class="xday">dzień <b>'+String(li+1).padStart(2,'0')+'</b>/100</div></div>'+xRouteSVG(li)+
  '<div class="xrow"><span class="xchip">🔥 <b>'+streak+'</b> '+xPl(streak,'dzień','dni','dni')+' z rzędu</span>'+(examDays>0?'<span class="xchip">Do egzaminu <b>'+examDays+'</b> '+xPl(examDays,'dzień','dni','dni')+'</span>':examDays===0?'<span class="xchip">✈️ Dziś egzamin – powodzenia!</span>':'')+'</div></div>'+
  '<div class="panel"><div class="row spread"><h2 style="margin:0">Plan na dziś</h2><b>'+doneN+'/3</b></div><div class="xring"><i style="width:'+Math.round(doneN/3*100)+'%"></i></div>'+
  '<div class="xtask '+(t1?'ok':'')+'"><div class="ck">'+(t1?'✓':'')+'</div><div class="tx"><b>Lekcja: '+esc(les.topic)+'</b><small>'+date(les.date)+' · ok. 2,5 h z przerwami'+(t1?' · ukończona':'')+'</small></div>'+btn(t1?'Otwórz':'Start','choose('+li+')',t1?'secondary':'')+'</div>'+
  '<div class="xtask '+(t2?'ok':'')+'"><div class="ck">'+(t2?'✓':'')+'</div><div class="tx"><b>Powtórki fiszek</b><small>'+(t2?'Wszystko powtórzone na dziś':c.due+' do powtórki · '+c.fresh+' '+xPl(c.fresh,'nowe słowo','nowe słowa','nowych słów'))+'</small></div>'+btn(t2?'Więcej':'Start',"navigate('srs')",t2?'secondary':'')+'</div>'+
  '<div class="xtask '+(t3?'ok':'')+'"><div class="ck">'+(t3?'✓':'')+'</div><div class="tx"><b>Readbacki ATC</b><small>'+Math.min(rbToday,5)+'/5 dzisiaj'+(rbToday>5?' (+'+(rbToday-5)+' ekstra)':'')+'</small></div>'+btn(t3?'Więcej':'Start',"navigate('radio')",t3?'secondary':'')+'</div>'+
  '<p style="margin:14px 0 0">'+btn(doneN===3?'Plan wykonany – zrób symulację egzaminu':'Zaczynam',next,'xbig')+'</p>'+
  (behind?'<div class="note">Masz '+behind+' '+xPl(behind,'zaległą lekcję','zaległe lekcje','zaległych lekcji')+'. '+btn('Nadrabiam','choose('+firstBehind+')')+'</div>':'')+'</div>'+
  '<div class="panel xsimpromo"><div class="xsimthumb">'+xScene({k:'final',papi:'wwrr',i:{ias:70,alt:1100,hdg:250,com:'118.100',stby:'121.805'}})+'</div><div class="xsimtx"><h3>Symulator kokpitu</h3><p class="muted">Zobacz sytuację z kabiny, posłuchaj kontrolera i powiedz właściwy komunikat.</p>'+btn('Leć',"navigate('sim')",'')+'</div></div>'+
  '<div class="xstats"><div class="stat"><strong>'+completed()+'/100</strong>ukończone dni</div><div class="stat"><strong>'+masteredN+'/'+ALL5.length+'</strong>opanowane słowa</div><div class="stat"><strong>'+(rbAcc===null?'—':rbAcc+'%')+'</strong>trafne readbacki</div><div class="stat"><strong>'+best+'</strong>najdłuższa seria</div></div>'+
  '<div class="panel" style="margin-top:15px"><h3>Ostatnie 7 dni</h3><div class="xmini">'+xWeekBars()+'</div></div>'}
function xRouteSVG(li){var W=340,H=104,P=function(t){return [14+t*312,80-46*t-16*Math.sin(Math.PI*t)]},pts=function(a,b){var o=[];for(var i=0;i<=40;i++){var t=a+(b-a)*i/40,p=P(t);o.push(p[0].toFixed(1)+','+p[1].toFixed(1))}return o.join(' ')};
 var tc=Math.max(0,Math.min(1,li/99)),out='<svg class="xroute" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Trasa kursu: dzień '+(li+1)+' ze 100">';
 out+='<polyline points="'+pts(tc,1)+'" fill="none" stroke="#5CC8FF" stroke-opacity=".55" stroke-width="1.6" stroke-dasharray="4 4"/>';
 out+='<polyline points="'+pts(0,tc)+'" fill="none" stroke="#3DDC97" stroke-width="2.6" stroke-linecap="round"/>';
 for(var b=1;b<27;b++){var t=b*3/99,p=P(t),ok=state.done[b*3]&&state.done[b*3+1]&&state.done[b*3+2];out+='<circle cx="'+p[0].toFixed(1)+'" cy="'+p[1].toFixed(1)+'" r="'+(b%3===0?2.4:1.5)+'" fill="'+(ok||t<=tc?'#3DDC97':'#8FA3BD')+'" fill-opacity="'+(ok||t<=tc?1:.7)+'"/>'}
 var r=P(81/99);out+='<rect x="'+(r[0]-4.5).toFixed(1)+'" y="'+(r[1]-4.5).toFixed(1)+'" width="9" height="9" transform="rotate(45 '+r[0].toFixed(1)+' '+r[1].toFixed(1)+')" fill="#061220" stroke="#5CC8FF" stroke-width="1.6"/><text class="lbl" x="'+r[0].toFixed(1)+'" y="'+(r[1]+17).toFixed(1)+'" text-anchor="middle">23.02</text>';
 var s0=P(0),e=P(1);out+='<circle cx="'+s0[0]+'" cy="'+s0[1]+'" r="4" fill="#3DDC97"/><text class="lbl" x="'+s0[0]+'" y="'+(s0[1]+20)+'" text-anchor="start">START 04.12</text>';
 out+='<circle cx="'+e[0].toFixed(1)+'" cy="'+e[1].toFixed(1)+'" r="7" fill="none" stroke="#F5B544" stroke-width="1.6"/><line x1="'+(e[0]-4).toFixed(1)+'" y1="'+(e[1]+3).toFixed(1)+'" x2="'+(e[0]+4).toFixed(1)+'" y2="'+(e[1]-3).toFixed(1)+'" stroke="#F5B544" stroke-width="2.2"/><text class="lbl hi" x="'+e[0].toFixed(1)+'" y="'+(e[1]-13).toFixed(1)+'" text-anchor="end">EGZAMIN 14.03</text>';
 var c=P(tc),c2=P(Math.min(1,tc+.01)),c1=P(Math.max(0,tc-.01)),ang=Math.atan2(c2[1]-c1[1],c2[0]-c1[0])*180/Math.PI;
 out+='<g transform="translate('+c[0].toFixed(1)+' '+c[1].toFixed(1)+') rotate('+ang.toFixed(1)+') scale(1.25)"><path d="M9,0 C9,1 8,1.4 6,1.4 L2,1.4 L-2,7 L-4.2,7 L-1.6,1.4 L-6,1.4 L-8,4 L-9.6,4 L-8.6,0 L-9.6,-4 L-8,-4 L-6,-1.4 L-1.6,-1.4 L-4.2,-7 L-2,-7 L2,-1.4 L6,-1.4 C8,-1.4 9,-1 9,0 Z" fill="#F5B544" stroke="#061220" stroke-width="1.1" stroke-linejoin="round"/></g>';
 return out+'</svg>'}
function xWeekBars(){var td=xTD(),out='',days=['nd','pn','wt','śr','cz','pt','sb'],max=1,vals=[];
 for(var i=6;i>=0;i--){var a=state.act[xFromDN(td-i)]||{};var v=Object.values(a).reduce(function(s,x){return s+x},0);vals.push([td-i,v]);if(v>max)max=v}
 vals.forEach(function(p){var dt=new Date(p[0]*864e5);out+='<div><i style="height:'+Math.round(p[1]/max*34)+'px'+(p[1]?'':';background:#c5d0df')+'"></i>'+days[dt.getUTCDay()]+'</div>'});return out}

// ---------- ATC audio: iPhone-friendly MP3 + offline cache ----------
var XAUDIO_CACHE='icao-audio-v1';
function xMp3(u){var m=String(u).match(/^(https:\/\/upload\.wikimedia\.org\/wikipedia\/commons)\/([0-9a-f])\/([0-9a-f]{2})\/([^\/#?]+\.ogg)$/);return m?m[1]+'/transcoded/'+m[2]+'/'+m[3]+'/'+m[4]+'/'+m[4]+'.mp3':u}
function xOgg(u){var m=String(u).match(/^(https:\/\/upload\.wikimedia\.org\/wikipedia\/commons)\/transcoded\/([0-9a-f])\/([0-9a-f]{2})\/([^\/]+\.ogg)\/[^\/]+\.mp3$/);return m?m[1]+'/'+m[2]+'/'+m[3]+'/'+m[4]:u}
try{Object.keys(FALLBACK51).forEach(function(k){var r=FALLBACK51[k];if(/\.ogg$/.test(r.url)){r.ogg=r.url;r.url=xMp3(r.url)}})}catch(e){}
document.addEventListener('error',function(e){var a=e.target;if(!a||a.tagName!=='AUDIO')return;var src=a.getAttribute('src')||'';if(src.indexOf('/transcoded/')<0||a.dataset.xogg)return;a.dataset.xogg='1';var parts=src.split('#');a.src=xOgg(parts[0])+(parts[1]?'#'+parts[1]:'');a.load();var m=(a.id||'').match(/^realAudio(\d+)$/);if(m)setTimeout(function(){var s=$('realErr51'+m[1]);if(s)s.textContent=''},50)},true);
function xAudioUrls(){var s={};Object.keys(FALLBACK51).forEach(function(k){s[FALLBACK51[k].url]=FALLBACK51[k].ogg||FALLBACK51[k].url});return s}
function xCanOffline(){return 'caches' in window&&'serviceWorker' in navigator&&location.protocol.indexOf('http')===0}
async function xAudioStatus(){if(!xCanOffline())return null;try{var c=await caches.open(XAUDIO_CACHE),keys=await c.keys(),urls=xAudioUrls(),n=0;Object.keys(urls).forEach(function(mp3){if(keys.some(function(k){return k.url===mp3||k.url===urls[mp3]}))n++});return {n:n,total:Object.keys(urls).length}}catch(e){return null}}
async function xAudioDownload(){var box=$('xAudioBox');if(!box)return;var urls=xAudioUrls(),list=Object.keys(urls),c=await caches.open(XAUDIO_CACHE),ok=0,fail=0;
 for(var i=0;i<list.length;i++){box.innerHTML='Pobieranie '+(i+1)+'/'+list.length+'…';var got=false;
  for(var u of [list[i],urls[list[i]]]){try{var r=await fetch(u,{mode:'cors',credentials:'omit'});if(r.ok){await c.put(u,r);got=true;break}}catch(e){}}
  got?ok++:fail++}
 box.innerHTML=fail?'Pobrano '+ok+' z '+list.length+'. Nie udało się pobrać '+fail+' – sprawdź internet i spróbuj ponownie.':'✓ Gotowe – nagrania ATC działają teraz bez internetu.';xPageSettingsAudio()}
async function xAudioClear(){try{await caches.delete(XAUDIO_CACHE)}catch(e){}xPageSettingsAudio()}

// ---------- progress transfer ----------
function xValid(x){return x&&['done','scores','tests','words','notes'].every(function(k){return x[k]&&typeof x[k]==='object'&&!Array.isArray(x[k])})}
function xMerge(a,b){var r=JSON.parse(JSON.stringify(a));
 Object.keys(b.done||{}).forEach(function(k){if(b.done[k])r.done[k]=true});
 ['scores','tests','grammarResults','vocabResults'].forEach(function(o){if(!b[o])return;r[o]=r[o]||{};Object.keys(b[o]).forEach(function(k){var x=r[o][k],y=b[o][k];if(!x||typeof y!=='object'){r[o][k]=y;return}r[o][k]=Object.assign({},x,{best:Math.max(x.best||0,y.best||0)})})});
 Object.keys(b.words||{}).forEach(function(k){r.words[k]=!!(r.words[k]||b.words[k])});
 Object.keys(b.notes||{}).forEach(function(k){if(!r.notes[k])r.notes[k]=b.notes[k]});
 r.srs=r.srs||{};Object.keys(b.srs||{}).forEach(function(k){var x=r.srs[k],y=b.srs[k];if(!x||(y.reps>x.reps)||(y.reps===x.reps&&y.due>x.due))r.srs[k]=y});
 r.srsNew=r.srsNew||{};Object.keys(b.srsNew||{}).forEach(function(k){r.srsNew[k]=Math.max(r.srsNew[k]||0,b.srsNew[k])});
 r.act=r.act||{};Object.keys(b.act||{}).forEach(function(d){var x=r.act[d]||(r.act[d]={});Object.keys(b.act[d]).forEach(function(k){x[k]=Math.max(x[k]||0,b.act[d][k])})});
 var seen={};r.exams=(r.exams||[]).concat(b.exams||[]).filter(function(e){var s=JSON.stringify(e);if(seen[s])return false;seen[s]=1;return true}).sort(function(p,q){return p.t-q.t});
 var A=r.rbStats||{done:0,perfect:0,hist:[]},B=b.rbStats||{done:0,perfect:0,hist:[]},hs={};r.rbStats={done:Math.max(A.done||0,B.done||0),perfect:Math.max(A.perfect||0,B.perfect||0),hist:(A.hist||[]).concat(B.hist||[]).filter(function(h){var s=JSON.stringify(h);if(hs[s])return false;hs[s]=1;return true}).sort(function(p,q){return (p.t||0)-(q.t||0)}).slice(-300)};
 r.bestStreak=Math.max(a.bestStreak||0,b.bestStreak||0);r.version5=true;return r}
var xIncomingData=null;
function xIncoming(x){if(!xValid(x)){$('xTransferMsg').innerHTML='<div class="note bad">To nie jest prawidłowa kopia postępów.</div>';return}
 xIncomingData=x;var d=Object.keys(x.done).filter(function(k){return x.done[k]}).length,w=Object.keys(x.words).filter(function(k){return x.words[k]}).length;
 $('xTransferMsg').innerHTML='<div class="note"><b>Wczytano kopię:</b> '+d+' ukończonych dni, '+w+' opanowanych słów.<br>Połączenie zachowa najlepsze wyniki z obu urządzeń.<p class="row">'+btn('Połącz z obecnymi','xApplyIncoming(true)','')+btn('Zastąp obecne','xApplyIncoming(false)')+btn('Anuluj',"xIncomingData=null;$('xTransferMsg').innerHTML=''")+'</p></div>'}
function xApplyIncoming(merge){var x=xIncomingData;if(!x)return;state=merge?xMerge(state,x):x;state.act||={};state.srs||={};state.srsNew||={};state.rbStats||={done:0,perfect:0,hist:[]};state.exams||=[];try{migrate5()}catch(e){}day=Math.max(0,Math.min(99,+state.day||0));vocabWeek=-1;save();xIncomingData=null;render();$('xTransferMsg').innerHTML='<div class="note good">✓ Postępy '+(merge?'połączone':'zastąpione')+'.</div>'}
function xStateJSON(){return JSON.stringify(state)}
async function xShareFile(){var json=xStateJSON(),name='icao-postepy-'+xISO()+'.json',blob=new Blob([json],{type:'application/json'});
 try{var f=new File([blob],name,{type:'application/json'});if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:'ICAO Academy – postępy'});return}}catch(e){if(e&&e.name==='AbortError')return}
 downloadBlob(blob,name)}
async function xLoadFile(input){var f=input.files&&input.files[0];if(!f)return;try{xIncoming(JSON.parse(await f.text()))}catch(e){xIncoming(null)}input.value=''}
function xB64(bytes){var s='';for(var i=0;i<bytes.length;i+=0x8000)s+=String.fromCharCode.apply(null,bytes.subarray(i,i+0x8000));return btoa(s)}
function xUnB64(s){var b=atob(s),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u}
async function xMakeCode(){var bytes=new TextEncoder().encode(xStateJSON()),code;
 if(window.CompressionStream){var buf=await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();code='ICAO1G:'+xB64(new Uint8Array(buf))}else code='ICAO1B:'+xB64(bytes);
 $('xCodeOut').value=code;$('xCodeBox').classList.remove('hidden')}
async function xCopyCode(){var t=$('xCodeOut');try{await navigator.clipboard.writeText(t.value);$('xCopyMsg').textContent='✓ Skopiowano'}catch(e){t.select();try{document.execCommand('copy');$('xCopyMsg').textContent='✓ Skopiowano'}catch(e2){$('xCopyMsg').textContent='Zaznacz i skopiuj ręcznie.'}}}
async function xReadCode(){var c=($('xCodeIn').value||'').trim().replace(/\s+/g,'');try{var json;
 if(c.indexOf('ICAO1G:')===0){json=await new Response(new Blob([xUnB64(c.slice(7))]).stream().pipeThrough(new DecompressionStream('gzip'))).text()}
 else if(c.indexOf('ICAO1B:')===0){json=new TextDecoder().decode(xUnB64(c.slice(7)))}else throw Error();xIncoming(JSON.parse(json))}catch(e){xIncoming(null)}}

// ---------- Settings ----------
function xPageSettings(){var tp=xThemePref();
 $('main').innerHTML='<div class="hero"><h2>Ustawienia i dane</h2><p>Wygląd, nagrania offline i przenoszenie postępów między urządzeniami.</p></div>'+
 '<div class="panel"><h2>Wygląd</h2><div class="xseg">'+[['dark','🌙 Nocny'],['light','☀️ Dzienny'],['auto','Auto']].map(function(o){return '<button class="'+(tp===o[0]?'on':'')+'" onclick="xSetTheme(\''+o[0]+'\')">'+o[1]+'</button>'}).join('')+'</div><p class="muted small">Nocny to widok kokpitu. „Auto” przełącza się razem z motywem telefonu.</p></div>'+
 '<div class="panel"><h2>Przenieś postępy</h2><p>Postępy są zapisywane na tym urządzeniu. Żeby przenieść je na telefon lub komputer, wyślij plik albo kod i wczytaj go na drugim urządzeniu. Przy wczytywaniu możesz <b>połączyć</b> postępy z obu urządzeń.</p>'+
  '<h3>1. Plik</h3><p class="row">'+btn('📤 Wyślij plik z postępami','xShareFile()','')+'<label class="tag" style="padding:10px 14px;cursor:pointer">📥 Wczytaj plik<input type="file" accept=".json,application/json" class="hidden" onchange="xLoadFile(this)"></label></p>'+
  '<h3>2. Kod tekstowy</h3><p class="muted">Wygodne przez komunikator lub e-mail do siebie.</p><p>'+btn('Utwórz kod','xMakeCode()')+'</p><div id="xCodeBox" class="hidden"><textarea id="xCodeOut" readonly style="min-height:80px;font-size:12px"></textarea><p class="row">'+btn('Kopiuj kod','xCopyCode()','')+'<span id="xCopyMsg" class="good"></span></p></div>'+
  '<textarea id="xCodeIn" placeholder="Wklej tutaj kod z drugiego urządzenia (zaczyna się od ICAO1…)" style="min-height:70px;font-size:12px"></textarea><p>'+btn('Wczytaj kod','xReadCode()','')+'</p><div id="xTransferMsg"></div></div>'+
 '<div class="panel"><h2>Nagrania ATC offline</h2><div id="xAudioSet">…</div></div>'+
 '<div class="panel"><h2>Powtórki fiszek</h2><p>Nowe słowa dziennie: <select style="width:auto" onchange="state.srsLimit=+this.value;save()">'+[5,10,15,20,30].map(function(n){return '<option '+((state.srsLimit||10)===n?'selected':'')+'>'+n+'</option>'}).join('')+'</select></p></div>'+
 '<div class="panel"><h2>O aplikacji</h2><p>ICAO Flight Academy '+XV+' · materiał treningowy, nie oficjalny egzamin ICAO.</p></div>';
 xPageSettingsAudio()}
async function xPageSettingsAudio(){var el=$('xAudioSet');if(!el)return;if(!xCanOffline()){el.innerHTML='<p class="muted">Dostępne w zainstalowanej aplikacji (z ikoną na ekranie głównym).</p>';return}
 var st=await xAudioStatus();if(!$('xAudioSet'))return;var full=st&&st.n===st.total;
 el.innerHTML='<p>Autentyczne nagrania ATC (Nice, ATIS Schiphol, Tuluza, Orly) można zapisać w aplikacji, żeby działały bez internetu – również w samolocie. Ok. 25–35 MB.</p><p><b>'+(st?st.n+'/'+st.total+' pobrane':'')+'</b></p><p class="row">'+(full?btn('Usuń pobrane nagrania','xAudioClear()'):btn('⬇ Pobierz nagrania','xAudioDownload()',''))+'</p><div id="xAudioBox" class="muted"></div><p class="muted small">Wbudowane komunikaty kursu (24 nagrania RTF) i zdjęcia działają offline zawsze. Korpusy z Hugging Face wymagają internetu.</p>'}

// ---------- extra panels on existing pages ----------
var xTests0=tests;tests=function(){xTests0();$('main').insertAdjacentHTML('afterbegin','<div class="panel"><div class="row spread"><div><h2 style="margin:0">⏱️ Pełna symulacja egzaminu z zegarem</h2><p class="muted" style="margin:4px 0 0">5 części jak na egzaminie ICAO · ok. 20 minut · nagrywanie odpowiedzi</p></div>'+btn('Start',"navigate('exam')",'')+'</div></div>')};
var xProgress0=progress;progress=function(){xProgress0();var h=state.rbStats.hist||[],ex=state.exams||[];
 $('main').querySelector('.grid').insertAdjacentHTML('beforeend','<div class="stat"><strong>'+xStreak()+' / '+Math.max(state.bestStreak||0,xStreak())+'</strong>seria dni / rekord</div><div class="stat"><strong>'+(state.rbStats.done||0)+'</strong>readbacków ('+(state.rbStats.perfect||0)+' bezbłędnych)</div><div class="stat"><strong>'+ex.length+'</strong>symulacji egzaminu</div>');
 if(ex.length)$('main').insertAdjacentHTML('beforeend','<div class="panel"><h2>Historia symulacji egzaminu</h2>'+ex.slice().reverse().map(function(e){return '<div class="word"><span><b>'+date(e.d)+'</b><br><small>Radio: '+(e.radio==null?'—':e.radio+'%')+' · samoocena: '+Object.values(e.self||{}).join(' / ')+'</small></span><b>Poziom ~'+(e.lvl||'—')+'</b></div>'}).join('')+'</div>')};
// ===== Spaced repetition (SRS) for all course vocabulary =====
var XORDER=(function(){var seen={},out=[];BLOCKS5.forEach(function(b){b.ids.forEach(function(k){if(!seen[k]&&WORDS5[k]){seen[k]=1;out.push(k)}})});ALL5.forEach(function(k){if(!seen[k]){seen[k]=1;out.push(k)}});return out})();
function xIntroduced(){var li=xTodayLesson();Object.keys(state.done).forEach(function(k){if(state.done[k]&&+k>li)li=+k});
 var set={};if(li>=81)ALL5.forEach(function(k){set[k]=1});else{var b=+DATA.lessons[li].block;ALL5.forEach(function(k){if(firstBlock5[k]<=b)set[k]=1})}
 Object.keys(state.words).forEach(function(k){if(k.indexOf('v5:')===0&&WORDS5[k.slice(3)])set[k.slice(3)]=1});return set}
function xSrsSync(){var td=xTD();ALL5.forEach(function(k){if(mastered5(k)&&!state.srs[k])state.srs[k]={due:td+1+xHash(k)%7,ivl:7,ef:2.5,reps:2,lapses:0}})}
function xSrsDue(){var td=xTD();return Object.keys(state.srs).filter(function(k){return WORDS5[k]&&state.srs[k].due<=td}).sort(function(a,b){return state.srs[a].due-state.srs[b].due})}
function xSrsNewList(){var intro=xIntroduced();return XORDER.filter(function(k){return intro[k]&&!state.srs[k]&&!mastered5(k)})}
function xSrsNewLeft(){return Math.max(0,(state.srsLimit||10)-(state.srsNew[xISO()]||0))}
function xSrsCounts(){xSrsSync();var due=xSrsDue().length,fresh=Math.min(xSrsNewLeft(),xSrsNewList().length);return {due:due,fresh:fresh,total:due+fresh}}
function xIvl(c,g){if(g===0)return 0;if(g===1)return c.reps===0?1:Math.max(1,Math.round((c.ivl||1)*1.2));if(g===2)return c.reps===0?1:c.reps===1?3:Math.round(Math.max(c.ivl,1)*c.ef);return c.reps===0?3:c.reps===1?6:Math.round(Math.max(c.ivl,1)*c.ef*1.3)}
function xIvlTxt(d){return d<1?'za chwilę':d<30?d+' d':d<365?Math.round(d/30)+' mies.':Math.round(d/365)+' r.'}
var xS=null;
function xSrsStart(){xSrsSync();var due=xSrsDue(),fresh=xSrsNewList().slice(0,xSrsNewLeft());xS={queue:due.concat(fresh),newSet:{},shown:false,n:0,good:0,total:due.length+fresh.length};fresh.forEach(function(k){xS.newSet[k]=1});xPageSrs()}
function xPageSrs(){var c=xSrsCounts();
 if(!xS||!xS.queue.length){var finished=xS&&xS.n>0;var td=xTD(),fc=[];for(var i=1;i<=7;i++)fc.push(Object.keys(state.srs).filter(function(k){return state.srs[k].due===td+i}).length);
  var maxf=Math.max.apply(null,fc.concat([1])),days=['nd','pn','wt','śr','cz','pt','sb'],inSrs=Object.keys(state.srs).length,longT=Object.keys(state.srs).filter(function(k){return state.srs[k].ivl>=21}).length;
  $('main').innerHTML='<div class="hero"><div class="eyebrow">POWTÓRKI FISZEK</div><h2>'+(finished?'Brawo! 🎉':'Powtórki na dziś')+'</h2><p>'+(finished?'Powtórzone: '+xS.n+' · pamiętane: '+xS.good+'. ':'')+'Aplikacja sama pilnuje, kiedy wrócić do słowa: trudne częściej, opanowane coraz rzadziej.</p></div>'+
  '<div class="panel">'+(c.total?'<div class="xstats"><div class="stat"><strong>'+c.due+'</strong>do powtórki</div><div class="stat"><strong>'+c.fresh+'</strong>nowe słowa</div></div><p>'+btn('Zacznij ('+c.total+')','xSrsStart()','xbig')+'</p>':'<p><b>Na dziś wszystko powtórzone ✓</b></p><p class="muted">Kolejne słowa pojawią się w następnych dniach. Możesz poćwiczyć dodatkowo w zakładce Słownictwo.</p><p>'+btn('Słownictwo →',"navigate('vocab')")+'</p>')+'</div>'+
  '<div class="panel"><h3>Najbliższe 7 dni</h3><div class="xmini">'+fc.map(function(v,i){var dt=new Date((td+i+1)*864e5);return '<div><i style="height:'+Math.round(v/maxf*34)+'px"></i>'+v+'<br>'+days[dt.getUTCDay()]+'</div>'}).join('')+'</div><p class="muted small">W powtórkach: '+inSrs+' słów · w pamięci długotrwałej (21+ dni): '+longT+'</p></div>';return}
 var k=xS.queue[0],w=WORDS5[k],card=state.srs[k]||{due:0,ivl:0,ef:2.5,reps:0,lapses:0},en2pl=card.reps>=2&&xHash(k+xISO())%2===1;
 var ex=w.cloze?esc(w.cloze).replace('___','<b>'+esc(w.en)+'</b>'):'';
 var front=en2pl?'<small>Co to znaczy?</small><div class="q">'+esc(w.en)+'</div>':'<small>Powiedz po angielsku</small><div class="q">'+esc(w.pl)+'</div>';
 var back=en2pl?'<div class="a">'+esc(w.pl)+'</div>':'<div class="a">'+esc(w.en)+'</div>';
 var gr=[[0,'Nie wiem','g0'],[1,'Trudne','g1'],[2,'Wiem','g2'],[3,'Łatwe','g3']];
 $('main').innerHTML='<div class="panel"><div class="row spread"><b>🔁 Powtórki</b><span class="muted">'+(xS.newSet[k]?'<span class="tag">NOWE</span> ':'')+'zostało '+xS.queue.length+'</span></div><div class="xprog" style="margin:8px 0 14px"><i style="width:'+Math.round(xS.n/Math.max(1,xS.n+xS.queue.length)*100)+'%"></i></div>'+
 '<div class="xcard" onclick="'+(xS.shown?'':'xSrsShow()')+'" role="button" tabindex="0">'+front+(xS.shown?back+(ex?'<div class="ex">'+ex+'</div>':'')+'<small>'+esc(wordTag5(k))+'</small>':'<small style="margin-top:14px">Pomyśl odpowiedź, potem stuknij kartę</small>')+'</div>'+
 (xS.shown?'<div class="xgrades">'+gr.map(function(g){return '<button class="'+g[2]+'" onclick="xSrsGrade('+g[0]+')">'+g[1]+'<small>'+xIvlTxt(xIvl(card,g[0]))+'</small></button>'}).join('')+'</div>':'<p>'+btn('Pokaż odpowiedź','xSrsShow()','xbig')+'</p>')+
 '<p class="row" style="margin-top:12px">'+btn('🔊 Wymowa','xSpeakCur()')+btn('Zakończ',"xS.queue=[];xPageSrs()")+'</p></div>'}
function xSpeakCur(){if(xS&&xS.queue.length)speak(WORDS5[xS.queue[0]].en)}
function xSrsShow(){if(!xS||!xS.queue.length)return;xS.shown=true;xPageSrs()}
function xSrsGrade(g){if(!xS||!xS.queue.length||!xS.shown)return;var k=xS.queue.shift(),td=xTD(),iso=xISO(),wasNew=!state.srs[k];
 var c=state.srs[k]||{due:td,ivl:0,ef:2.5,reps:0,lapses:0};var ivl=xIvl(c,g);
 if(g===0){c.reps=0;c.lapses++;c.ivl=0;c.due=td;c.ef=Math.max(1.3,c.ef-.2);state.words['v5:'+k]=false;xS.queue.splice(Math.min(3,xS.queue.length),0,k)}
 else{if(g===1)c.ef=Math.max(1.3,c.ef-.15);if(g===3)c.ef=Math.min(3.2,c.ef+.15);c.ivl=ivl;c.reps++;c.due=td+ivl;if(g>=2){state.words['v5:'+k]=true;xS.good++}}
 state.srs[k]=c;if(wasNew)state.srsNew[iso]=(state.srsNew[iso]||0)+1;xS.n++;xS.shown=false;markAct('s');save();xPageSrs();xNav()}
document.addEventListener('keydown',function(e){if(page!=='srs'||!xS||!xS.queue.length)return;var t=e.target&&e.target.tagName;if(t==='INPUT'||t==='TEXTAREA'||t==='SELECT')return;
 if(!xS.shown&&(e.key===' '||e.key==='Enter')){e.preventDefault();xSrsShow()}else if(xS.shown&&/^[1-4]$/.test(e.key)){xSrsGrade(+e.key-1)}});
// vocabulary answers in tests also feed the repetition schedule
var xCheckQs0=checkQs;checkQs=function(qs,id,key){var p=xCheckQs0(qs,id,key);try{var td=xTD(),touched=false;qs.forEach(function(q,i){if(!q.vocabId||!WORDS5[q.vocabId])return;var el=$(id+i);if(!el)return;var ok=wordMatch5(el.value,q.a),c=state.srs[q.vocabId];touched=true;
 if(!ok){if(c){c.due=td;c.reps=0;c.lapses++;c.ivl=0}}else if(!c)state.srs[q.vocabId]={due:td+3,ivl:3,ef:2.5,reps:1,lapses:0}});if(touched){markAct('t');save();xNav()}}catch(e){}return p};
// ===== Readback trainer: generated ATC instructions + course recordings, speech recognition =====
var XD={0:'zero',1:'one',2:'two',3:'tree',4:'four',5:'fife',6:'six',7:'seven',8:'eight',9:'niner'};
function xSayD(s){return String(s).split('').map(function(c){return c==='.'?'decimal':XD[c]||c}).join(' ')}
function xSayAlt(n){var t=Math.floor(n/1000),h=Math.round(n%1000/100);return (t?xSayD(t)+' thousand':'')+(h?' '+xSayD(h)+' hundred':'')}
function xPick(a){return a[Math.floor(Math.random()*a.length)]}
function xRint(a,b){return a+Math.floor(Math.random()*(b-a+1))}
function xRe(src){return new RegExp(src)}
function xNumRe(v){v=String(v).replace(/^0+(?=\d)/,'');return xRe('(^|[^0-9.])0*'+v.replace('.','\\.?')+'($|[^0-9])')}
var XNATO='alfa bravo charlie delta echo foxtrot golf hotel india juliett kilo lima mike november oscar papa quebec romeo sierra tango uniform victor whiskey xray yankee zulu'.split(' ');
var XWD={zero:'0',oh:'0',one:'1',won:'1',two:'2',three:'3',tree:'3',four:'4',fower:'4',for:'',five:'5',fife:'5',six:'6',seven:'7',eight:'8',nine:'9',niner:'9',ten:'10'};
function xNorm(s){var t=String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/ł/g,'l');
 t=t.replace(/(\d),(\d{3})/g,'$1$2').replace(/take-?off/g,'take off').replace(/\blineup\b/g,'line up').replace(/x-ray/g,'xray').replace(/\balpha\b/g,'alfa').replace(/\bjuliet\b/g,'juliett').replace(/\bwhisky\b/g,'whiskey').replace(/o['’]?\s?clock/g,' oclock').replace(/flight\s?level/g,' fl ').replace(/\bf\.?\s?l\.?\b/g,' fl ').replace(/\bq\.?\s?n\.?\s?h\b/g,' qnh ');
 t=t.replace(/(\d)\.(\d)/g,'$1 decimal $2').replace(/[^a-z0-9 ]/g,' ').replace(/([a-z])(\d)/g,'$1 $2').replace(/(\d)([a-z])/g,'$1 $2');
 t=t.split(/\s+/).map(function(w){return w==='for'?w:(XWD[w]!==undefined?XWD[w]:w)}).join(' ');
 t=t.replace(/\b(\d+) thousand (\d) hundred\b/g,function(_,a,b){return String(+a*1000+ +b*100)}).replace(/\b(\d+) thousand\b/g,function(_,a){return String(+a*1000)}).replace(/\b(\d) hundred\b/g,function(_,a){return String(+a*100)});
 for(var i=0;i<6;i++)t=t.replace(/\b(\d+) (\d+)\b/g,'$1$2');
 t=t.replace(/(\d) (?:decimal|point|dot) (\d)/g,'$1.$2');
 t=t.split(' ').map(function(w){var j=XNATO.indexOf(w);return j>=0?String.fromCharCode(97+j):w}).join(' ');
 return ' '+t.replace(/\s+/g,' ').trim()+' '}
var XCS=[['Sierra Papa Kilo Tango Romeo','SP-KTR','ktr'],['Sierra Papa Mike Alfa Xray','SP-MAX','max'],['Sierra Papa Lima Oscar Tango','SP-LOT','lot'],['Sierra Papa Delta Bravo Echo','SP-DBE','dbe'],['Sierra Papa Golf Foxtrot November','SP-GFN','gfn'],['Sierra Papa Romeo Whiskey Charlie','SP-RWC','rwc'],['Sierra Papa Echo Victor Alfa','SP-EVA','eva']];
var XRWY=['27','09','29','11','33','15','36','18'],XTWY=['Alfa','Bravo','Charlie','Delta','Echo'],XHP=['A1','A2','B1','B2','C1','D'];
var XFREQ=['118.3','121.805','124.725','128.88','119.15','134.875','127.23','122.1','120.9','136.45'];
var XST=[['Warsaw Radar','warsaw radar'],['Warsaw Approach','warsaw approach'],['Krakow Tower','krakow tower'],['Gdansk Ground','gdansk ground'],['Poznan Approach','poznan approach'],['Warsaw Information','warsaw information'],['Katowice Tower','katowice tower']];
function xW(label,re){return {l:label,re:typeof re==='string'?xRe(re):re}}
function xNoHundreds(n){return n%1000}
var XGEN={
 climb:function(){var a=xPick([2000,2500,3000,3500,4000,4500,5000,6000]),q=xRint(995,1030);return {g:'air',atc:'climb to altitude '+xSayAlt(a)+' feet, QNH '+xSayD(q),model:'Climb to altitude '+a+' feet, QNH '+q,els:[xW('climb','\\bclimb'),xW(a+' ft',xNumRe(a)),xW('QNH '+q,xNumRe(q))]}},
 descend:function(){var f=xPick([60,70,80,90,100,110,120,140,150,160,180,200,240]),f3=String(f).padStart(3,'0');return {g:'air',atc:'descend to flight level '+xSayD(f3),model:'Descend to flight level '+f3,els:[xW('descend','\\bdescend'),xW('FL'+f3,xNumRe(f))]}},
 heading:function(){var d=xPick(['left','right']),h=String(xRint(1,36)*10).padStart(3,'0');return {g:'air',atc:'turn '+d+' heading '+xSayD(h),model:'Turn '+d+' heading '+h,els:[xW(d,'\\b'+d+'\\b'),xW('heading '+h,xNumRe(+h))]}},
 contact:function(){var s=xPick(XST),f=xPick(XFREQ);return {g:'air',atc:'contact '+s[0]+' '+xSayD(f),model:s[0]+' '+f,els:[xW(f,xNumRe(f))],tip:'Przy zmianie częstotliwości powtórz zawsze częstotliwość (nazwa organu jest mile widziana).'}},
 squawk:function(){var c;do{c=[0,0,0,0].map(function(){return xRint(0,7)}).join('')}while(/^(7500|7600|7700|0000)$/.test(c));return {g:'air',atc:'squawk '+xSayD(c),model:'Squawk '+c,els:[xW('squawk '+c,xNumRe(c))]}},
 speed:function(){var s=xPick([140,150,160,170,180,200,210,220,250]);return {g:'air',atc:'reduce speed to '+xSayD(s)+' knots',model:'Reduce speed '+s+' knots',els:[xW('speed '+s,xNumRe(s))]}},
 qnh:function(){var q=xRint(990,1032);return {g:'air',atc:'QNH '+xSayD(q),model:'QNH '+q,els:[xW('QNH '+q,xNumRe(q))]}},
 taxi:function(){var h=xPick(XHP),r=xPick(XRWY),v=xPick(XTWY),hl=h[0].toLowerCase(),hd=h.slice(1);return {g:'ground',atc:'taxi to holding point '+XNATO[hl.charCodeAt(0)-97].replace(/^./,function(c){return c.toUpperCase()})+(hd?' '+xSayD(hd):'')+', runway '+xSayD(r)+', via '+v,model:'Taxi to holding point '+h+', runway '+r+', via '+v,els:[xW('holding point '+h,'\\b'+hl+(hd?' ?'+hd:'')+'\\b'),xW('runway '+r,xNumRe(r)),xW('via '+v,'\\bvia '+v[0].toLowerCase()+'\\b')]}},
 hold:function(){var r=xPick(XRWY);return {g:'ground',atc:'hold short of runway '+xSayD(r),model:'Holding short runway '+r,els:[xW('hold short','\\bhold(ing)? short'),xW('runway '+r,xNumRe(r))]}},
 cross:function(){var r=xPick(XRWY);return {g:'ground',atc:'cross runway '+xSayD(r)+', report vacated',model:'Cross runway '+r+', wilco',els:[xW('cross','\\bcross'),xW('runway '+r,xNumRe(r))]}},
 lineup:function(){var r=xPick(XRWY);return {g:'ground',atc:'runway '+xSayD(r)+', line up and wait',model:'Runway '+r+', line up and wait',els:[xW('runway '+r,xNumRe(r)),xW('line up and wait','\\bline up( and)? wait')]}},
 takeoff:function(){var r=xPick(XRWY),w=String(xRint(+r.slice(0,2)-3,+r.slice(0,2)+3)*10%360||360).padStart(3,'0'),k=xRint(4,18);return {g:'ground',atc:'runway '+xSayD(r)+', cleared for take-off, wind '+xSayD(w)+' degrees '+xSayD(k)+' knots',model:'Runway '+r+', cleared for take-off',els:[xW('runway '+r,xNumRe(r)),xW('cleared for take-off','\\bclear(ed)? for take off')],tip:'Wiatru nie musisz powtarzać – kluczowe są droga startowa i zezwolenie.'}},
 land:function(){var r=xPick(XRWY),w=String(xRint(+r.slice(0,2)-3,+r.slice(0,2)+3)*10%360||360).padStart(3,'0'),k=xRint(4,16);return {g:'ground',atc:'runway '+xSayD(r)+', cleared to land, wind '+xSayD(w)+' degrees '+xSayD(k)+' knots',model:'Runway '+r+', cleared to land',els:[xW('runway '+r,xNumRe(r)),xW('cleared to land','\\bclear(ed)? to land')],tip:'Wiatru nie musisz powtarzać – kluczowe są droga startowa i zezwolenie.'}}
};
var XAIR=['climb','descend','heading','contact','squawk','speed','qnh'],XGROUND=['taxi','hold','cross','lineup','takeoff','land'];
function xGenItem(level){var cs=xPick(XCS),parts;
 if(level<=1)parts=[XGEN[xPick(XAIR.concat(XGROUND))]()];
 else{var pool=XAIR.filter(function(k){return k!=='qnh'||level>2}).slice(),n=level===2?2:3;parts=[];while(parts.length<n){var k=pool.splice(Math.floor(Math.random()*pool.length),1)[0];if(k==='climb'&&parts.some(function(p){return /descend/.test(p.model)}))continue;if(k==='descend'&&parts.some(function(p){return /Climb/.test(p.model)}))continue;parts.push(XGEN[k]())}}
 var els=[].concat.apply([],parts.map(function(p){return p.els}));els.push({l:'znak wywoławczy',cs:cs[2]});
 return {kind:'gen',atc:cs[0]+', '+parts.map(function(p){return p.atc}).join(', '),shown:cs[1]+', '+parts.map(function(p){return p.model}).join(', '),model:parts.map(function(p){return p.model}).join(', ')+', '+cs[1],els:els,tips:parts.map(function(p){return p.tip}).filter(Boolean)}}
function xCourseItem(i){var r=RTF4[i];return {kind:'course',idx:i,title:r.title,atc:r.en,shown:r.en,model:r.reply,pl:r.pl,hint:r.hint,keys:r.replyKeys.concat([r.call])}}
function xScore(it,text){if(it.kind==='course'){var res=radioKeys4(text,it.keys);return res.map(function(p){return {l:p[0],ok:p[1]}})}
 var n=xNorm(text),compact=n.replace(/[^a-z]/g,'');return it.els.map(function(e){return {l:e.l,ok:e.cs?compact.indexOf(e.cs)>=0:e.re.test(n)}})}

// --- speech recognition helper ---
var xRec=null,xRecOn=false;
function xSR(){return window.SpeechRecognition||window.webkitSpeechRecognition}
function xMicStop(){if(xRec){try{xRec.abort()}catch(e){}}xRec=null;xRecOn=false}
function xMic(btnId,areaId,onDone){var SR=xSR();if(!SR)return;if(xRecOn){try{xRec.stop()}catch(e){}return}
 var r=new SR();r.lang='en-GB';r.interimResults=true;r.maxAlternatives=4;r.continuous=false;var alts=[],finalText='';
 try{if(window.speechSynthesis)speechSynthesis.cancel()}catch(e){}
 r.onresult=function(ev){var interim='';finalText='';alts=[];for(var i=0;i<ev.results.length;i++){var res=ev.results[i];if(res.isFinal){finalText+=res[0].transcript+' ';for(var j=0;j<res.length;j++)alts.push(res[j].transcript)}else interim+=res[0].transcript}var a=$(areaId);if(a)a.value=(finalText+interim).trim()};
 r.onerror=function(ev){var m=$('xMicMsg');if(m)m.textContent=ev.error==='not-allowed'||ev.error==='service-not-allowed'?'Brak zgody na mikrofon – włącz ją w ustawieniach przeglądarki albo wpisz odpowiedź.':ev.error==='no-speech'?'Nic nie usłyszałem – spróbuj jeszcze raz.':'Rozpoznawanie mowy niedostępne ('+ev.error+'). Wpisz odpowiedź.'};
 r.onend=function(){xRecOn=false;var b=$(btnId);if(b){b.classList.remove('on');b.textContent='🎤'}if(xRec===r){xRec=null;if(finalText.trim()&&onDone)onDone(finalText.trim(),alts)}};
 xRec=r;xRecOn=true;var b=$(btnId);if(b){b.classList.add('on');b.textContent='■'}var m=$('xMicMsg');if(m)m.textContent='Słucham… mów teraz.';try{r.start()}catch(e){xRecOn=false}}

// --- page ---
var xR={mode:'gen',level:1,speed:'n',show:false,n:0,ok:0,sum:0,cur:null,done:false,plays:0,order:[]};
function xRSpeed(){return xR.speed==='s'?.72:xR.speed==='f'?1.05:.9}
function xRNew(){xR.done=false;xR.plays=0;if(xR.mode==='course'){if(!xR.order.length){xR.order=RTF4.map(function(_,i){return i}).sort(function(){return Math.random()-.5})}xR.cur=xCourseItem(xR.order.shift())}else xR.cur=xGenItem(xR.level)}
function xRPlay(){var it=xR.cur;if(!it)return;xR.plays++;document.querySelectorAll('audio').forEach(function(a){a.pause()});
 if(it.kind==='course'&&RTF4[it.idx].audio){var a=$('xRAudio');if(a){a.playbackRate=xR.speed==='s'?.85:xR.speed==='f'?1.1:1;a.currentTime=0;a.play().catch(function(){speak(it.atc,xRSpeed())})}}else speak(it.atc,xRSpeed());
 var p=$('xPlays');if(p)p.textContent=xR.plays>1?'odtworzono '+xR.plays+'×':''}
function xRSet(k,v){xR[k]=v;if(k==='mode'||k==='level'){xR.n=0;xR.ok=0;xR.sum=0;xR.order=[];xRNew()}xPageRadio()}
function xRCheck(text,alts){var it=xR.cur;if(!it||xR.done)return;text=text!=null?text:($('xRAns')?$('xRAns').value:'');if(!text.trim()){var m=$('xMicMsg');if(m)m.textContent='Najpierw powiedz albo wpisz readback.';return}
 var best=null;[text].concat(alts||[]).forEach(function(t){var s=xScore(it,t),n=s.filter(function(x){return x.ok}).length;if(!best||n>best.n)best={t:t,s:s,n:n}});
 it.answer=best.t;it.res=best.s;xR.done=true;xR.n++;var frac=best.n/best.s.length;it.frac=frac;xR.sum+=frac;if(frac===1)xR.ok++;
 state.rbStats.done=(state.rbStats.done||0)+1;if(frac===1)state.rbStats.perfect=(state.rbStats.perfect||0)+1;state.rbStats.hist.push({t:Date.now(),ok:frac===1?1:0,f:Math.round(frac*100)});if(state.rbStats.hist.length>300)state.rbStats.hist=state.rbStats.hist.slice(-300);
 markAct('r');save();xPageRadio()}
function xRRetry(){var it=xR.cur;if(!it||!xR.done)return;xR.done=false;xR.n--;xR.sum-=it.frac||0;if(it.frac===1)xR.ok--;xR.plays=0;xPageRadio()}
function xPageRadio(){if(!xR.cur)xRNew();var it=xR.cur,SR=!!xSR(),seg=function(k,opts){return '<div class="xseg">'+opts.map(function(o){return '<button class="'+(xR[k]===o[0]?'on':'')+'" onclick="xRSet(\''+k+'\','+JSON.stringify(o[0]).replace(/"/g,"'")+')">'+o[1]+'</button>'}).join('')+'</div>'};
 var today=(state.act[xISO()]||{}).r||0;
 var head='<div class="hero"><div class="eyebrow">TRENING RTF · READBACK</div><h2>Usłysz i powtórz</h2><p>Posłuchaj instrukcji kontrolera i powtórz ją na głos jak pilot: najważniejsze wartości, a na końcu znak wywoławczy.</p><div class="xrow"><span class="xchip">Dziś: '+today+'</span><span class="xchip">Sesja: '+xR.ok+'/'+xR.n+' bezbłędnie</span></div></div>';
 var settings='<div class="panel"><div class="xrow" style="gap:12px">'+seg('mode',[['gen','Generator'],['course','Nagrania kursu (24)']])+(xR.mode==='gen'?seg('level',[[1,'1 polecenie'],[2,'2'],[3,'3']]):'')+seg('speed',[['s','🐢'],['n','Normalnie'],['f','🐇']])+'</div></div>';
 var body='<div class="panel">'+(it.kind==='course'?'<div class="step-label">'+esc(it.title)+'</div>'+(RTF4[it.idx].audio?'<audio id="xRAudio" class="hidden" src="data:audio/mpeg;base64,'+RTF4[it.idx].audio+'"></audio>':''):'<div class="step-label">INSTRUKCJA '+(xR.n+(xR.done?0:1))+'</div>')+
  '<p class="row">'+btn('▶ Odtwórz instrukcję','xRPlay()','')+'<span id="xPlays" class="muted small"></span></p>'+
  (xR.show||xR.done?'<div class="xatc">'+esc(it.kind==='course'?it.shown:it.shown)+'</div>':'<p><label class="muted"><input type="checkbox" onchange="xR.show=this.checked;xPageRadio()"> pokaż tekst (łatwiej)</label></p>')+
  (!xR.done?(SR?'<div style="text-align:center"><button id="xMicBtn" class="xmic" onclick="xMic(\'xMicBtn\',\'xRAns\',xRCheck)" aria-label="Mów">🎤</button><div id="xMicMsg" class="muted small">Stuknij mikrofon i powiedz readback</div></div>':'<p id="xMicMsg" class="muted small">Ta przeglądarka nie rozpoznaje mowy – wpisz readback (na Androidzie działa w Chrome).</p>')+
   '<textarea id="xRAns" class="xans" placeholder="'+(SR?'…albo wpisz readback tutaj':'Wpisz readback, np. Climb to altitude 3000 feet, QNH 1016, SP-KTR')+'" style="min-height:70px"></textarea><p class="row">'+btn('Sprawdź','xRCheck()','')+btn('Pomiń','xRNew();xPageRadio()')+'</p>'
  :xRFeedback(it))+'</div>';
 $('main').innerHTML=head+settings+body}
function xRFeedback(it){var n=it.res.filter(function(x){return x.ok}).length,all=n===it.res.length;
 return '<div class="note '+(all?'good':'')+'"><b>'+(all?'✓ Bezbłędnie!':n+'/'+it.res.length+' elementów')+'</b><br><small>Twoja odpowiedź: „'+esc(it.answer)+'”</small></div><div class="xels">'+it.res.map(function(x){return '<span class="xel '+(x.ok?'ok':'no')+'">'+(x.ok?'✓ ':'✗ ')+esc(x.l)+'</span>'}).join('')+'</div>'+
 '<p><b>'+(it.kind==='course'?'Wzorcowa odpowiedź':'Wzorcowy readback')+':</b><br>'+esc(it.model)+' '+btn('🔊','speak(xR.cur.model,.9)')+'</p>'+(it.pl?'<p class="muted small">PL: '+esc(it.pl)+'</p>':'')+(it.hint?'<p class="muted small">💡 '+esc(it.hint)+'</p>':'')+(it.tips||[]).map(function(t){return '<p class="muted small">💡 '+esc(t)+'</p>'}).join('')+
 '<p class="row">'+btn('Następna ▶','xRNew();xPageRadio();setTimeout(xRPlay,300)','')+btn('Jeszcze raz to samo','xRRetry()')+'</p>'}
// ===== Timed exam simulation (5 parts, ICAO-style training format) =====
var XINT=['Please introduce yourself. What is your name and where are you from?','Tell me about your aviation training. How long have you been flying?','Why did you decide to become a pilot?','What type of aircraft do you fly, and what do you like about it?','Describe a typical training flight from the beginning to the end.','What do you do to prepare for a flight?','Which part of your flight training was the most difficult, and why?','How do you practise your aviation English?','What would you like to do in aviation in five years?','Tell me about an interesting or unusual flight you have had.','What is the most important quality of a good pilot? Why?','How does the weather affect your flying? Give an example.'];
var XSCEN=[
 ['Po starcie czujesz zapach dymu w kabinie. Nadaj komunikat do Warsaw Tower i poproś o natychmiastowy powrót.','MAYDAY MAYDAY MAYDAY, Warsaw Tower, SP-KTR, Cessna 172, smoke in the cabin, request immediate return to land, 3 miles south of the field, altitude 1500 feet, 2 persons on board.'],
 ['Silnik traci moc w przelocie na 3000 ft, 10 mil na północ od Radomia. Nadaj komunikat PAN PAN do Warsaw Information.','PAN PAN, PAN PAN, PAN PAN, Warsaw Information, SP-KTR, Cessna 152, partial loss of engine power, 10 miles north of Radom, altitude 3000 feet, request vectors to the nearest airfield, 1 person on board.'],
 ['Pasażer skarży się na ból w klatce piersiowej. Poinformuj Krakow Tower, poproś o pierwszeństwo do lądowania i pomoc medyczną.','PAN PAN, PAN PAN, PAN PAN, Krakow Tower, SP-KTR, passenger with severe chest pain, request priority landing and medical assistance on arrival, 8 miles west, 2000 feet.'],
 ['Podczas podejścia zderzyłeś się z ptakiem – szyba jest pęknięta, ale samolot leci normalnie. Poinformuj wieżę.','Gdansk Tower, SP-KTR, bird strike on final, windscreen cracked, aircraft controllable, request to continue approach and an inspection after landing.'],
 ['Lampka podwozia nie świeci po wypuszczeniu. Zgłoś problem i poproś o niski przelot obok wieży, żeby sprawdzili podwozie.','Poznan Tower, SP-KTR, unsafe landing gear indication, request low pass for visual check of the landing gear.'],
 ['Na trasie chmury gwałtownie się obniżają i nie możesz kontynuować VFR. Poinformuj Warsaw Information i poproś o lotnisko zapasowe.','Warsaw Information, SP-KTR, weather deteriorating, cloud base below 1000 feet, unable to continue VFR, request diversion to Lodz, position 15 miles east of Lodz, 1500 feet.'],
 ['Nie masz pewności, gdzie jesteś (zgubiłeś orientację). Poproś Warsaw Information o pomoc w ustaleniu pozycji.','PAN PAN ×3, Warsaw Information, SP-KTR, Cessna 172, uncertain of position, last known position overhead Grojec 10 minutes ago, heading 180, altitude 2500 feet, request assistance.']];
function xShuf(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a}
function xPhotoQs(p){var q=p.questions;if(Array.isArray(q))return q;try{return JSON.parse(String(q).replace(/'/g,'"'))}catch(e){return ['What can you see in the picture?','What might happen next?']}}
function xExamBuild(){var it=[],emerg=/Sytuacja niestandardowa|Osoby na pokładzie|Odejście|Prośba o powtórzenie/;
 xShuf(XINT).slice(0,4).forEach(function(q){it.push({sec:1,kind:'speak',prompt:q,say:q,time:40})});
 xShuf(RTF4.map(function(_,i){return i}).filter(function(i){return !emerg.test(RTF4[i].title)})).slice(0,6).forEach(function(i){var r=RTF4[i];it.push({sec:2,kind:'radio',ri:i,prompt:'Posłuchaj komunikatu i odpowiedz jak pilot.',say:r.en,time:25,keys:r.replyKeys.concat([r.call]),model:r.reply})});
 var em=xShuf(RTF4.map(function(_,i){return i}).filter(function(i){return emerg.test(RTF4[i].title)}))[0];if(em!=null){var r=RTF4[em];it.push({sec:3,kind:'radio',ri:em,prompt:'Sytuacja nietypowa – posłuchaj i odpowiedz.',say:r.en,time:30,keys:r.replyKeys.concat([r.call]),model:r.reply})}
 xShuf(XSCEN).slice(0,2).forEach(function(s){it.push({sec:3,kind:'scen',prompt:s[0],say:'',time:60,model:s[1]})});
 var pi=Math.floor(Math.random()*DATA.photos.length),p=DATA.photos[pi];it.push({sec:4,kind:'photo',photo:pi,prompt:'Describe the picture in detail.',say:'Look at the picture and describe it in detail.',time:90,model:p.model});
 xPhotoQs(p).slice(0,2).forEach(function(q){it.push({sec:4,kind:'photo',photo:pi,prompt:q,say:q,time:40})});
 xShuf(SIMQUEST5).slice(0,2).forEach(function(q){it.push({sec:5,kind:'speak',prompt:q,say:q,time:90})});
 return it}
var XSEC=['','Rozmowa wstępna','Komunikacja radiowa','Sytuacje nietypowe','Opis zdjęcia','Dyskusja'];
var xE=null;
function xExamStop(){if(!xE)return;clearInterval(xE.timer);xE.timer=null;try{if(xE.mr&&xE.mr.state==='recording')xE.mr.stop()}catch(e){}try{if(window.speechSynthesis)speechSynthesis.cancel()}catch(e){}if(xE.audio){try{xE.audio.pause()}catch(e){}}
 if(xE.stage!=='done'||page!=='exam'){if(xE.stream){xE.stream.getTracks().forEach(function(t){t.stop()})}xE.stream=null}if(page!=='exam'&&xE.stage==='run')xE=null}
function xSay(text,cb){var done=false,fin=function(){if(done)return;done=true;cb&&cb()};if(!text||!window.speechSynthesis||typeof SpeechSynthesisUtterance==='undefined'){fin();return}
 try{speechSynthesis.cancel();var u=new SpeechSynthesisUtterance(text),v=currentVoice51();u.lang=(v&&v.lang)||'en-GB';if(v)u.voice=v;u.rate=.92;u.onend=fin;u.onerror=fin;speechSynthesis.speak(u)}catch(e){fin()}setTimeout(fin,Math.max(4000,text.length*110))}
function xBeep(){try{var C=window.AudioContext||window.webkitAudioContext;var c=new C(),o=c.createOscillator(),g=c.createGain();o.frequency.value=880;g.gain.value=.08;o.connect(g);g.connect(c.destination);o.start();o.stop(c.currentTime+.25)}catch(e){}}
function xPageExam(){if(xE&&xE.stage==='run')return xExamItem();if(xE&&xE.stage==='done')return xExamResults();
 var canRec=!!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia&&window.MediaRecorder),last=(state.exams||[]).slice(-1)[0];
 $('main').innerHTML='<div class="hero"><div class="eyebrow">SYMULACJA EGZAMINU</div><h2>Pełny test z zegarem</h2><p>Ok. 20 minut, 5 części. Format zbliżony do egzaminu ICAO z angielskiego lotniczego – to trening, nie oficjalny test.</p></div>'+
 '<div class="panel"><ol><li><b>Rozmowa wstępna</b> – 4 pytania, po 40 s</li><li><b>Komunikacja radiowa</b> – 6 komunikatów, po 25 s na odpowiedź</li><li><b>Sytuacje nietypowe</b> – komunikat awaryjny i 2 scenariusze, po 60 s</li><li><b>Opis zdjęcia</b> – 90 s + 2 pytania</li><li><b>Dyskusja</b> – 2 pytania, po 90 s</li></ol>'+
 '<div class="note">Zegar rusza po odczytaniu pytania. Odpowiadaj na głos, pełnymi zdaniami. Gdy czas minie, test sam przejdzie dalej. Możesz też wpisywać notatki.</div>'+
 (canRec?'<p><label><input type="checkbox" id="xRecChk" checked> 🎙️ Nagrywaj moje odpowiedzi (do odsłuchania na końcu, zostają tylko na tym urządzeniu)</label></p>':'<p class="muted small">Nagrywanie niedostępne w tej przeglądarce – możesz wpisywać odpowiedzi.</p>')+
 '<p>'+btn('Rozpocznij egzamin','xExamStart()','xbig')+'</p>'+(last?'<p class="muted small">Ostatnia symulacja: '+date(last.d)+' · radio '+(last.radio==null?'—':last.radio+'%')+' · szacowany poziom ~'+last.lvl+'</p>':'')+'</div>'}
async function xExamStart(){var rec=$('xRecChk')&&$('xRecChk').checked;xE={stage:'run',items:xExamBuild(),i:0,left:0,timer:null,answers:{},recs:{},recOn:false,stream:null,t0:Date.now()};
 if(rec){try{xE.stream=await navigator.mediaDevices.getUserMedia({audio:true});xE.recOn=true}catch(e){xE.recOn=false}}
 window.scrollTo(0,0);xExamItem()}
function xExamItem(){var it=xE.items[xE.i],tot=xE.items.length,p=it.photo!=null?DATA.photos[it.photo]:null,SR=!!xSR();
 $('main').innerHTML='<div class="panel"><div class="row spread"><b>Część '+it.sec+'/5 · '+XSEC[it.sec]+'</b><span class="muted">'+(xE.i+1)+'/'+tot+'</span></div><div class="xprog" style="margin:8px 0 12px"><i style="width:'+Math.round(xE.i/tot*100)+'%"></i></div>'+
 '<div class="xtimer" id="xTimer">'+fmtTime51(it.time)+'</div><div id="xState" class="muted" style="text-align:center;margin-bottom:10px">🔊 Słuchaj…</div>'+
 (p?'<img class="photo" src="'+p.url+'" alt="'+esc(p.title)+'" style="margin-bottom:10px">':'')+
 (it.kind==='radio'?'<p class="xprompt">'+esc(it.prompt)+'</p>':'<p class="xprompt">'+esc(it.prompt)+'</p>')+
 '<p class="row">'+(it.say?btn('🔁 Powtórz '+(it.kind==='radio'?'komunikat':'pytanie'),'xExamReplay()'):'')+(it.kind==='radio'&&SR?'<button id="xMicBtn" class="xmic" style="width:56px;height:56px;font-size:24px;margin:0" onclick="xMic(\'xMicBtn\',\'xEAns\',null)">🎤</button><span id="xMicMsg" class="muted small"></span>':'')+'</p>'+
 '<textarea id="xEAns" class="xans" placeholder="'+(it.kind==='radio'?'Twoja odpowiedź (powiedz'+(SR?' przez 🎤':'')+' lub wpisz)':'Notatki (opcjonalnie) – odpowiadaj na głos')+'">'+esc(xE.answers[xE.i]||'')+'</textarea>'+
 '<p class="row spread">'+btn('Przerwij','xExamAbort()')+btn(xE.i+1<tot?'Dalej ▶':'Zakończ ▶','xExamNext()','')+'</p></div>';
 xExamPrompt(false)}
function xExamPrompt(replay){var it=xE.items[xE.i],idx=xE.i;if(!replay){clearInterval(xE.timer);xE.timer=null}var go=function(){if(!xE||xE.i!==idx||xE.stage!=='run')return;xExamClock()};
 if(it.kind==='radio'&&RTF4[it.ri].audio){try{if(xE.audio)xE.audio.pause();var a=new Audio('data:audio/mpeg;base64,'+RTF4[it.ri].audio);xE.audio=a;var done=false,f=function(){if(!done){done=true;go()}};a.onended=f;a.onerror=function(){xSay(it.say,f)};a.play().catch(function(){xSay(it.say,f)});setTimeout(f,15000)}catch(e){xSay(it.say,go)}}
 else xSay(it.say,go)}
function xExamReplay(){xExamPrompt(true)}
function xExamClock(){var it=xE.items[xE.i];if(xE.timer)return;xE.left=it.time;var st=$('xState');if(st)st.innerHTML=(xE.recOn&&it.kind!=='radio'?'<span class="xrecdot"></span>Nagrywanie – mów teraz':'Twoja kolej – odpowiadaj');
 if(xE.recOn&&xE.stream&&it.kind!=='radio'){try{var mr=new MediaRecorder(xE.stream),ch=[],idx=xE.i;mr.ondataavailable=function(e){if(e.data&&e.data.size)ch.push(e.data)};mr.onstop=function(){if(xE&&ch.length)xE.recs[idx]=new Blob(ch,{type:mr.mimeType||'audio/webm'})};mr.start();xE.mr=mr}catch(e){}}
 xE.timer=setInterval(function(){if(!xE)return;xE.left--;var t=$('xTimer');if(t){t.textContent=fmtTime51(Math.max(0,xE.left));t.classList.toggle('low',xE.left<=10)}if(xE.left<=0){xBeep();xExamNext()}},1000)}
function xExamNext(){if(!xE||xE.stage!=='run')return;clearInterval(xE.timer);xE.timer=null;var a=$('xEAns');if(a)xE.answers[xE.i]=a.value;xMicStop();try{if(xE.mr&&xE.mr.state==='recording')xE.mr.stop()}catch(e){}xE.mr=null;try{speechSynthesis.cancel()}catch(e){}if(xE.audio)try{xE.audio.pause()}catch(e){}
 xE.i++;if(xE.i>=xE.items.length){xE.stage='done';xE.min=Math.round((Date.now()-xE.t0)/60000);setTimeout(function(){if(xE&&xE.stream){xE.stream.getTracks().forEach(function(t){t.stop()});xE.stream=null}xExamResults()},400);return}window.scrollTo(0,0);xExamItem()}
function xExamAbort(){if(!confirm('Przerwać symulację? Odpowiedzi nie zostaną zapisane.'))return;xE.stage='x';xExamStop();if(xE&&xE.stream){xE.stream.getTracks().forEach(function(t){t.stop()})}xE=null;xPageExam()}
var XCRIT=[['pron','Wymowa'],['struct','Struktura (gramatyka)'],['vocab','Słownictwo'],['fluency','Płynność'],['compr','Rozumienie'],['interact','Interakcje']];
function xExamRadio(){var got=0,all=0;xE.items.forEach(function(it,i){if(it.kind!=='radio')return;var r=radioKeys4(xE.answers[i]||'',it.keys);all+=r.length;got+=r.filter(function(x){return x[1]}).length;it.res=r});return all?Math.round(got/all*100):null}
function xExamResults(){if(!xE)return xPageExam();var radio=xExamRadio(),sec=0,html='';
 xE.items.forEach(function(it,i){if(it.sec!==sec){sec=it.sec;html+='<h3 style="margin-top:22px">'+it.sec+'. '+XSEC[it.sec]+'</h3>'}var rec=xE.recs[i],url=rec?URL.createObjectURL(rec):'';
  html+='<div class="question"><label>'+esc(it.kind==='radio'?RTF4[it.ri].en:it.prompt)+'</label>'+(url?'<audio controls src="'+url+'" style="width:100%"></audio>':'')+(xE.answers[i]?'<p class="small">Twój tekst: „'+esc(xE.answers[i])+'”</p>':'')+
  (it.res?'<div class="xels">'+it.res.map(function(x){return '<span class="xel '+(x[1]?'ok':'no')+'">'+(x[1]?'✓ ':'✗ ')+esc(x[0])+'</span>'}).join('')+'</div>':'')+(it.model?'<details><summary>Przykładowa odpowiedź</summary><p>'+esc(it.model)+'</p></details>':'')+'</div>'});
 $('main').innerHTML='<div class="hero"><div class="eyebrow">WYNIKI SYMULACJI</div><h2>Egzamin zakończony ✈️</h2><p>Czas: ok. '+(xE.min||1)+' min · Komunikacja radiowa (automatycznie): <b>'+(radio==null?'—':radio+'%')+'</b></p></div>'+
 '<div class="panel"><h2>Twoja samoocena (skala ICAO 1–6)</h2><p class="muted">Odsłuchaj nagrania i oceń się szczerze. Poziom ICAO to <b>najniższa</b> z sześciu ocen – cel to 5 w każdej.</p><div class="xcrit">'+XCRIT.map(function(c){return '<span>'+c[1]+'</span><select id="xc_'+c[0]+'">'+[1,2,3,4,5,6].map(function(n){return '<option '+(n===4?'selected':'')+'>'+n+'</option>'}).join('')+'</select>'}).join('')+'</div>'+
 '<p class="row">'+btn('💾 Zapisz wynik','xExamSave('+(radio==null?'null':radio)+')','')+btn('📋 Kopiuj do oceny przez AI','xExamCopy()')+btn('Nowa symulacja','xE=null;xPageExam()')+'</p><div id="xExamMsg"></div></div>'+
 '<div class="panel"><h2>Twoje odpowiedzi</h2>'+html+'</div>'}
function xExamSave(radio){if(!xE||xE.saved)return;var self={},lvl=6;XCRIT.forEach(function(c){var v=+$('xc_'+c[0]).value;self[c[0]]=v;if(v<lvl)lvl=v});state.exams.push({t:Date.now(),d:xISO(),radio:radio,self:self,lvl:lvl});xE.saved=true;markAct('e');save();$('xExamMsg').innerHTML='<div class="note good">✓ Zapisano. Szacowany poziom: ~'+lvl+'. Historia jest w zakładce Postępy.</div>'}
function xExamCopy(){var t='Oceń moją ćwiczeniową symulację egzaminu ICAO (angielski lotniczy). Popraw błędy gramatyczne i słownikowe, oceń adekwatność odpowiedzi i zaproponuj lepsze sformułowania. Nie oceniaj wymowy z tekstu.\n\n';
 xE.items.forEach(function(it,i){t+='['+XSEC[it.sec]+'] '+(it.kind==='radio'?RTF4[it.ri].en:it.prompt)+'\nMoja odpowiedź: '+(xE.answers[i]||'(odpowiedź ustna – brak tekstu)')+'\n\n'});copyText(t)}
// ===== Cockpit scene renderer (SVG, offline): view through the windscreen + instrument panel =====
function xScene(sc){var k=sc.k,W=360,H=232,HZ=k==='climb'?118:k==='final'?72:k==='lineup'||k==='taxi'||k==='apron'||k==='vacate'?78:88,o=[];
 o.push('<svg class="xscene" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(sc.alt||'Widok z kabiny')+'"><defs>'+
  '<linearGradient id="xsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3D7CC9"/><stop offset="1" stop-color="#A9CFF0"/></linearGradient>'+
  '<linearGradient id="xgnd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7C9A5C"/><stop offset="1" stop-color="#4F6B3A"/></linearGradient>'+
  '<radialGradient id="xsmoke" cx=".5" cy=".55" r=".7"><stop offset="0" stop-color="#9AA0A6" stop-opacity=".85"/><stop offset="1" stop-color="#5E6369" stop-opacity=".55"/></radialGradient>'+
  '<clipPath id="xwin"><path d="M14 8 Q180 -6 346 8 L352 150 L8 150 Z"/></clipPath></defs>');
 o.push('<rect width="'+W+'" height="'+H+'" fill="#0B1420"/>');
 o.push('<g clip-path="url(#xwin)">');
 var tilt=k==='climb'?-5:k==='downwind'?-3:0;
 o.push('<g transform="rotate('+tilt+' 180 '+HZ+')">');
 o.push('<rect x="-60" y="-60" width="480" height="'+(HZ+60)+'" fill="url(#xsky)"/>');
 o.push('<rect x="-60" y="'+HZ+'" width="480" height="'+(300-HZ)+'" fill="url(#xgnd)"/>');
 // clouds
 [[60,28,1],[250,40,.8],[320,20,.6]].forEach(function(c){o.push('<g fill="#fff" fill-opacity=".85"><ellipse cx="'+c[0]+'" cy="'+c[1]+'" rx="'+26*c[2]+'" ry="'+7*c[2]+'"/><ellipse cx="'+(c[0]+12*c[2])+'" cy="'+(c[1]-5*c[2])+'" rx="'+14*c[2]+'" ry="'+7*c[2]+'"/></g>')});
 if(k==='cruise'||k==='climb'||k==='downwind'||k==='smoke'||k==='traffic'||k==='lost'){var LOST=k==='lost'; // patchwork fields + town
  var f=LOST?['#2F5130','#3A5E36','#28452A','#34573A','#2C4A2C']:['#8BA765','#6F8F4E','#A3B26F','#5E7F45','#97A86A'];for(var i=0;i<10;i++){var x=-40+i*46,y=HZ+4+(i%3)*9;o.push('<path d="M'+x+' '+y+' l40 0 l'+(8+i%4*3)+' 14 l-46 0 z" fill="'+f[i%5]+'" opacity=".8"/>')}
  if(LOST)o.push('<ellipse cx="120" cy="'+(HZ+34)+'" rx="60" ry="9" fill="#4F7FA8" opacity=".85"/><g fill="#1F3A22">'+[20,48,75,210,238,270,300,330].map(function(x,i){return '<ellipse cx="'+x+'" cy="'+(HZ+8+i%3*6)+'" rx="18" ry="5"/>'}).join('')+'</g>');else if(!sc.city)o.push('<g fill="#C9CDD2" opacity=".7">'+[0,1,2,3,4].map(function(i){return '<rect x="'+(250+i*7)+'" y="'+(HZ+6-i%2*2)+'" width="5" height="'+(4+i%3)+'"/>'}).join('')+'</g>');
  o.push('<path d="M-60 '+(HZ+30)+' C 80 '+(HZ+18)+' 200 '+(HZ+50)+' 420 '+(HZ+26)+'" stroke="#6E8FB6" stroke-width="3" fill="none" opacity=".7"/>')}
 if(k==='downwind'){o.push('<g transform="translate(40 '+(HZ+22)+') rotate(-4)"><rect width="120" height="9" fill="#5B6068"/><line x1="6" y1="4.5" x2="114" y2="4.5" stroke="#fff" stroke-width=".8" stroke-dasharray="5 4"/></g>')}
 if(k==='apron'){o.push('<rect x="-60" y="'+HZ+'" width="480" height="200" fill="#6B727C"/><path d="M20 '+(HZ)+' v-36 q55 -26 110 0 v36 z" fill="#B8C0C8"/><rect x="45" y="'+(HZ-26)+'" width="60" height="26" fill="#4C5560"/><path d="M200 '+(HZ+8)+' l40 -2 l10 -6 l4 0 l-3 8 l25 0 l3 -4 l3 0 l-1 6 l-10 3 l-60 1 z" fill="#F2F4F7"/><g stroke="#E8C547" stroke-width="2" fill="none"><path d="M180 232 C 180 160 230 120 330 '+(HZ+6)+'"/></g>')}
 if(k==='taxi'||k==='vacate'){o.push('<path d="M130 '+HZ+' L230 '+HZ+' L360 232 L0 232 Z" fill="#5E646D"/>');
  if(k==='taxi'){o.push('<line x1="180" y1="'+HZ+'" x2="180" y2="232" stroke="#E8C547" stroke-width="3"/>');
   var hy=HZ+44;o.push('<g stroke="#E8C547" stroke-width="2.4"><line x1="70" y1="'+hy+'" x2="290" y2="'+hy+'"/><line x1="66" y1="'+(hy+7)+'" x2="294" y2="'+(hy+7)+'"/><line x1="62" y1="'+(hy+15)+'" x2="298" y2="'+(hy+15)+'" stroke-dasharray="10 7"/><line x1="58" y1="'+(hy+23)+'" x2="302" y2="'+(hy+23)+'" stroke-dasharray="10 7"/></g>');
   o.push('<path d="M-60 '+(HZ-2)+' L420 '+(HZ-6)+' L420 '+(HZ+6)+' L-60 '+(HZ+8)+' Z" fill="#4D525A"/>');
   o.push('<g transform="translate(40 '+(HZ+14)+')"><rect x="0" y="0" width="34" height="18" fill="#C8102E"/><text x="17" y="13.5" text-anchor="middle" fill="#fff" font-family="Barlow Semi Condensed,Barlow,sans-serif" font-weight="700" font-size="13">'+esc(sc.rwy||'25')+'</text><rect x="34" y="0" width="28" height="18" fill="#111"/><rect x="36" y="2" width="24" height="14" fill="none" stroke="#E8C547" stroke-width="1"/><text x="48" y="13.5" text-anchor="middle" fill="#E8C547" font-family="Barlow Semi Condensed,Barlow,sans-serif" font-weight="700" font-size="12">'+esc(sc.hp||'A1')+'</text><line x1="10" y1="18" x2="10" y2="26" stroke="#888" stroke-width="2"/><line x1="52" y1="18" x2="52" y2="26" stroke="#888" stroke-width="2"/></g>')}
  else{o.push('<path d="M-60 '+(HZ+2)+' L420 '+(HZ-12)+' L420 '+(HZ+22)+' L-60 '+(HZ+50)+' Z" fill="#4D525A"/><line x1="-60" y1="'+(HZ+26)+'" x2="420" y2="'+(HZ+5)+'" stroke="#fff" stroke-width="1.5" stroke-dasharray="12 9"/><path d="M180 232 C 185 170 230 130 300 '+(HZ+14)+'" stroke="#E8C547" stroke-width="3" fill="none"/><g transform="translate(250 '+(HZ+30)+')"><rect width="20" height="15" fill="#111"/><rect x="2" y="2" width="16" height="11" fill="none" stroke="#E8C547"/><text x="10" y="12" text-anchor="middle" fill="#E8C547" font-family="Barlow Semi Condensed,Barlow,sans-serif" font-weight="700" font-size="11">'+esc(sc.twy||'C')+'</text></g>')}}
 if(k==='lineup'||k==='final'){var top=k==='final'?[171,189]:[150,210],bot=k==='final'?[128,232]:[-40,400],by=k==='final'?HZ+62:232;
  o.push('<path d="M'+top[0]+' '+HZ+' L'+top[1]+' '+HZ+' L'+bot[1]+' '+by+' L'+bot[0]+' '+by+' Z" fill="#4A4F57"/>');
  o.push('<path d="M'+top[0]+' '+HZ+' L'+bot[0]+' '+by+' M'+top[1]+' '+HZ+' L'+bot[1]+' '+by+'" stroke="#fff" stroke-width="'+(k==='final'?1:2)+'"/>');
  for(var d=0;d<8;d++){var t1=d/8,t2=(d+.45)/8,y1=HZ+(by-HZ)*t1*t1,y2=HZ+(by-HZ)*t2*t2;o.push('<line x1="180" y1="'+y1.toFixed(1)+'" x2="180" y2="'+y2.toFixed(1)+'" stroke="#fff" stroke-width="'+(k==='final'?.8:1+3*t2)+'"/>')}
  if(k==='final'){for(var q=0;q<6;q++)o.push('<rect x="'+(134+q*7+(q>2?50:0))+'" y="'+(HZ+54)+'" width="4" height="6" fill="#fff"/>');o.push('<text x="0" y="0" text-anchor="middle" fill="#fff" font-family="Barlow Semi Condensed,Barlow,sans-serif" font-weight="700" font-size="18" transform="translate(180 '+(HZ+52)+') scale(1 .5)">'+esc(sc.rwy||'25')+'</text>')}
  if(k==='lineup')o.push('<text x="0" y="0" text-anchor="middle" fill="#fff" font-family="Barlow Semi Condensed,Barlow,sans-serif" font-weight="700" font-size="44" transform="translate(180 128) scale(1.15 .42)">'+esc(sc.rwy||'25')+'</text>');
  if(k==='final'){var p=sc.papi||'wwrr';o.push('<rect x="96" y="'+(HZ+50)+'" width="30" height="8" rx="2" fill="#20252C"/>');for(var j=0;j<4;j++)o.push('<circle cx="'+(100+j*7.3)+'" cy="'+(HZ+54)+'" r="2.8" fill="'+(p[j]==='w'?'#FFFFFF':'#FF3B30')+'"/>')}}
 if(k==='traffic'||sc.traffic)o.push('<g transform="translate(292 '+(HZ-28)+') scale(.9)" fill="#2A2F36"><path d="M0 0 l26 -1 l6 -4 l3 0 l-2 5 l16 0 l2 -3 l2 0 l-1 4 l-6 2 l-40 1 z"/></g>');
 if(k==='climb')o.push('<g fill="#fff" opacity=".9"><ellipse cx="200" cy="60" rx="40" ry="9"/></g>');
 o.push(xSceneExtra(sc,k,HZ));
 o.push('</g>');
 if(k==='smoke')o.push('<rect x="0" y="0" width="360" height="160" fill="url(#xsmoke)"><animate attributeName="opacity" values=".85;1;.85" dur="4s" repeatCount="indefinite"/></rect>');
 o.push('</g>');
 // windscreen frame: top bar, pillars, centre post
 o.push('<path d="M0 0 H360 V160 H0 Z M14 8 Q180 -6 346 8 L352 150 L8 150 Z" fill="#0E1621" fill-rule="evenodd"/><rect x="177" y="4" width="6" height="148" rx="2" fill="#141E2B"/>');
 // glareshield & panel
 o.push('<path d="M0 146 Q180 132 360 146 V232 H0 Z" fill="#1A222D"/><path d="M0 146 Q180 132 360 146" stroke="#2A3646" stroke-width="2" fill="none"/>');
 var i=sc.i||{};var pitch=k==='climb'?6:k==='final'?-3:0;
 // PFD
 o.push('<g transform="translate(16 156)"><rect width="150" height="68" rx="5" fill="#05090F" stroke="#2A3646"/><clipPath id="xpfd"><rect x="38" y="6" width="74" height="56" rx="3"/></clipPath><g clip-path="url(#xpfd)"><g transform="rotate('+tilt+' 75 34)"><rect x="0" y="-40" width="150" height="'+(74+pitch*2)+'" fill="#2F6DB5"/><rect x="0" y="'+(34+pitch*2)+'" width="150" height="80" fill="#7A5A33"/><line x1="0" y1="'+(34+pitch*2)+'" x2="150" y2="'+(34+pitch*2)+'" stroke="#fff" stroke-width="1"/></g></g>'+
  '<path d="M55 34 h12 v4 M95 34 h-12 v4" stroke="#F5B544" stroke-width="2.4" fill="none"/><rect x="73.5" y="32.5" width="3" height="3" fill="#F5B544"/>'+
  '<rect x="4" y="22" width="30" height="18" fill="#0B1420" stroke="#3B4B60"/><text x="19" y="35" text-anchor="middle" fill="#E6EEF8" font-family="B612 Mono,monospace" font-size="10">'+(i.ias==null?0:i.ias)+'</text><text x="19" y="17" text-anchor="middle" fill="#8FA3BD" font-family="B612 Mono,monospace" font-size="6">KT</text>'+
  '<rect x="116" y="22" width="30" height="18" fill="#0B1420" stroke="#3B4B60"/><text x="131" y="35" text-anchor="middle" fill="#E6EEF8" font-family="B612 Mono,monospace" font-size="9">'+(i.alt==null?800:i.alt)+'</text><text x="131" y="17" text-anchor="middle" fill="#8FA3BD" font-family="B612 Mono,monospace" font-size="6">FT</text>'+
  '<text x="75" y="66" text-anchor="middle" fill="#5EF0A8" font-family="B612 Mono,monospace" font-size="7">HDG '+String(i.hdg==null?250:i.hdg).padStart(3,'0')+'</text></g>');
 // radio stack
 o.push('<g transform="translate(176 156)"><rect width="168" height="68" rx="5" fill="#05090F" stroke="#2A3646"/>'+
  '<text x="8" y="16" fill="#8FA3BD" font-family="B612 Mono,monospace" font-size="7">COM1</text><text x="8" y="31" fill="#5EF0A8" font-family="B612 Mono,monospace" font-size="13">'+esc(i.com||'121.805')+'</text><text x="96" y="31" fill="#4E8A6B" font-family="B612 Mono,monospace" font-size="10">'+esc(i.stby||'118.100')+'</text><text x="84" y="31" fill="#8FA3BD" font-family="B612 Mono,monospace" font-size="9">⇄</text>'+
  '<line x1="8" y1="40" x2="160" y2="40" stroke="#1C2A3A"/><text x="8" y="56" fill="#8FA3BD" font-family="B612 Mono,monospace" font-size="7">XPDR</text><text x="36" y="57" fill="'+(i.xpdr==='7700'?'#FF6B5E':'#F5B544')+'" font-family="B612 Mono,monospace" font-size="12">'+esc(i.xpdr||'7000')+'</text><text x="96" y="57" fill="#8FA3BD" font-family="B612 Mono,monospace" font-size="8">'+(i.alt>0&&k!=='apron'&&k!=='taxi'&&k!=='lineup'&&k!=='vacate'?'ALT':'GND')+'</text></g>');
 o.push('</svg>');return o.join('')}

function xSceneExtra(sc,k,HZ){var o=[],i;
 if(sc.city){o.push('<g>');for(i=0;i<22;i++){var x=150+i*9-(i%4)*2,h=6+((i*37)%13);o.push('<rect x="'+x+'" y="'+(HZ+4-h+ (i%3)*2)+'" width="7" height="'+h+'" fill="'+(i%3?'#B9C0C8':'#9AA3AD')+'"/>')}o.push('</g>')}
 if(sc.apt){var ax=sc.aptx||220,ay=HZ+(sc.apty||12);o.push('<g transform="translate('+ax+' '+ay+')"><path d="M-46 5 L44 0 L52 4 L-38 10 Z" fill="#5B6068"/><path d="M-42 7.5 L48 2" stroke="#fff" stroke-width=".6" stroke-dasharray="3 3"/><rect x="-20" y="-7" width="16" height="7" fill="#C6CCD3"/><rect x="-2" y="-5" width="10" height="5" fill="#AEB6BF"/><rect x="14" y="-12" width="3" height="12" fill="#D8DDE2"/><rect x="12.5" y="-15" width="6" height="4" fill="#5C7A99"/></g>')}
 if(sc.light){var lx=96,ly=HZ-2;o.push('<g transform="translate('+lx+' '+ly+')"><rect x="-3" y="-26" width="6" height="26" fill="#C9CFD6"/><path d="M-9 -34 h18 l-3 8 h-12 z" fill="#3E5A78"/><rect x="-9" y="-36" width="18" height="2.5" fill="#C9CFD6"/><circle cx="6" cy="-30" r="9" fill="'+(sc.light==='red'?'#FF3B30':'#3DFF8A')+'" opacity=".35"><animate attributeName="opacity" values=".15;.6;.15" dur="'+(sc.flash?'.9s':'3s')+'" repeatCount="indefinite"/></circle><circle cx="6" cy="-30" r="3.2" fill="'+(sc.light==='red'?'#FF6B5E':'#B8FFD4')+'">'+(sc.flash?'<animate attributeName="opacity" values="1;.1;1" dur=".9s" repeatCount="indefinite"/>':'')+'</circle></g>')}
 if(sc.wx==='cloud')o.push('<rect x="-60" y="-60" width="480" height="300" fill="#C8D0D8" opacity=".55"/><g fill="#E9EEF2" opacity=".9"><ellipse cx="60" cy="'+(HZ-18)+'" rx="90" ry="14"/><ellipse cx="250" cy="'+(HZ-26)+'" rx="110" ry="16"/><ellipse cx="170" cy="'+(HZ-48)+'" rx="140" ry="18"/></g>');
 if(sc.night){o.push('<rect x="-60" y="-60" width="480" height="300" fill="#030915" opacity=".82"/>');
  o.push('<g fill="#fff">'+[[30,20],[70,44],[118,14],[160,36],[210,18],[250,52],[300,26],[332,44],[95,62],[275,70],[20,66],[190,64]].map(function(p,j){return '<circle cx="'+p[0]+'" cy="'+p[1]+'" r="'+(j%3?.7:1.1)+'" opacity="'+(j%2?.6:.95)+'"/>'}).join('')+'</g>');
  if(k==='final'){var top=[171,189],bot=[128,232],by=HZ+62,L=[];for(i=0;i<=10;i++){var t=i/10,y=HZ+(by-HZ)*t*t;L.push('<circle cx="'+(top[0]+(bot[0]-top[0])*t*t).toFixed(1)+'" cy="'+y.toFixed(1)+'" r="'+(.6+t*1.4).toFixed(1)+'" fill="#FFE9A8"/><circle cx="'+(top[1]+(bot[1]-top[1])*t*t).toFixed(1)+'" cy="'+y.toFixed(1)+'" r="'+(.6+t*1.4).toFixed(1)+'" fill="#FFE9A8"/>')}
   for(i=0;i<9;i++)L.push('<circle cx="'+(132+i*11.5)+'" cy="'+(by+1)+'" r="1.8" fill="#3DFF8A"/>');
   for(i=0;i<5;i++){var yy=by+8+i*10;L.push('<line x1="'+(172-i*4)+'" y1="'+yy+'" x2="'+(188+i*4)+'" y2="'+yy+'" stroke="#FFF7D6" stroke-width="'+(1.4+i*.4)+'" stroke-dasharray="1.5 3" stroke-linecap="round"/>')}
   for(i=0;i<4;i++)L.push('<circle cx="'+(100+i*7.3)+'" cy="'+(HZ+54)+'" r="3" fill="'+((sc.papi||'wwrr')[i]==='w'?'#FFFFFF':'#FF3B30')+'"/>');o.push(L.join(''))}
  else if(k==='vacate'||k==='taxi'||k==='apron'||k==='lineup'){o.push('<g>');for(i=0;i<14;i++){var tt=i/13;o.push('<circle cx="'+(178+tt*tt*150).toFixed(1)+'" cy="'+(HZ+10+tt*70).toFixed(1)+'" r="'+(.8+tt*1.6).toFixed(1)+'" fill="#4DA3FF"/><circle cx="'+(200+tt*tt*170).toFixed(1)+'" cy="'+(HZ+8+tt*60).toFixed(1)+'" r="'+(.8+tt*1.4).toFixed(1)+'" fill="#4DA3FF"/>')}for(i=0;i<12;i++)o.push('<circle cx="'+(i*32)+'" cy="'+(HZ+6+(i%2)*2)+'" r="1" fill="#FFE9A8"/>');o.push('</g>')}
  else{o.push('<g fill="#FFD27A">');for(i=0;i<46;i++){var cx=(i*53)%360,cy=HZ+4+((i*29)%40);o.push('<circle cx="'+cx+'" cy="'+cy+'" r="'+(i%5?.7:1.2)+'" opacity="'+(i%3?.7:1)+'"/>')}o.push('</g>')}}
  if(sc.night&&sc.apt){var ax2=sc.aptx||220,ay2=HZ+(sc.apty||12),A=[];for(i=0;i<=12;i++){var u=i/12;A.push('<circle cx="'+(ax2-46+u*90).toFixed(1)+'" cy="'+(ay2+5-u*5).toFixed(1)+'" r=".9" fill="#FFE9A8"/><circle cx="'+(ax2-38+u*90).toFixed(1)+'" cy="'+(ay2+10-u*6).toFixed(1)+'" r=".9" fill="#FFE9A8"/>')}A.push('<circle cx="'+(ax2-44)+'" cy="'+(ay2+7.5)+'" r="1.3" fill="#3DFF8A"/><circle cx="'+(ax2+15)+'" cy="'+(ay2-14)+'" r="1.6" fill="#FFFFFF"><animate attributeName="fill" values="#FFFFFF;#3DFF8A;#FFFFFF" dur="2s" repeatCount="indefinite"/></circle>');o.push(A.join(''))}
  if(sc.wx==='storm'){o.push('<rect x="-60" y="-60" width="480" height="300" fill="#1B2230" opacity=".55"/><path d="M150 '+(HZ-4)+' C 140 '+(HZ-40)+' 170 '+(HZ-70)+' 210 '+(HZ-74)+' C 250 '+(HZ-90)+' 300 '+(HZ-70)+' 310 '+(HZ-40)+' C 330 '+(HZ-30)+' 330 '+(HZ-4)+' 300 '+(HZ-4)+' Z" fill="#2E3644"/><path d="M190 '+(HZ-74)+' h150 l-20 -10 h-110 z" fill="#3A4352"/><g stroke="#8FA3BD" stroke-width=".8" opacity=".6">'+[0,1,2,3,4,5,6,7,8,9].map(function(j){return '<line x1="'+(160+j*15)+'" y1="'+(HZ-2)+'" x2="'+(154+j*15)+'" y2="'+(HZ+30)+'"/>'}).join('')+'</g><path d="M250 '+(HZ-36)+' l-8 16 h6 l-6 16 l14 -20 h-6 l6 -12 z" fill="#FFF6B0"><animate attributeName="opacity" values="0;0;1;0;0;0;1;0" dur="3s" repeatCount="indefinite"/></path>')}
  if(sc.wx==='fog')o.push('<rect x="-60" y="-60" width="480" height="300" fill="#DDE3E8" opacity=".78"/><rect x="-60" y="'+(HZ-30)+'" width="480" height="60" fill="#F2F4F6" opacity=".6"/>');
  if(sc.wx==='snow'){o.push('<rect x="-60" y="'+HZ+'" width="480" height="200" fill="#EEF2F6" opacity=".75"/><g fill="#fff">');for(i=0;i<50;i++)o.push('<circle cx="'+((i*71)%360)+'" cy="'+((i*37)%150)+'" r="'+(i%3?1:1.6)+'"/>');o.push('</g>')}
  if(sc.birds){o.push('<g stroke="#1E2630" stroke-width="1.3" fill="none">');[[150,40],[165,48],[180,38],[196,52],[210,44],[226,56],[140,58],[240,40]].forEach(function(b){o.push('<path d="M'+(b[0]-5)+' '+(b[1]-2)+' q5 -4 5 2 q0 -6 5 -2"/>')});o.push('</g>')}
  if(sc.deer)o.push('<g transform="translate(176 '+(HZ+10)+')" fill="#6B4A2B"><ellipse cx="0" cy="0" rx="7" ry="3"/><rect x="-6" y="1" width="1.4" height="6"/><rect x="4" y="1" width="1.4" height="6"/><path d="M6 -1 l3 -6 l2 0 l-2 6 z"/><circle cx="10" cy="-7" r="2"/></g>');
  if(sc.vehicle)o.push('<g transform="translate(196 '+(HZ+18)+')"><rect x="-8" y="-5" width="16" height="6" rx="1.5" fill="#F2C230"/><rect x="-5" y="-8" width="8" height="4" fill="#F2C230"/><circle cx="-5" cy="2" r="1.8" fill="#222"/><circle cx="5" cy="2" r="1.8" fill="#222"/><rect x="-2" y="-10" width="4" height="2" fill="#FF8A00"/></g>');
 return o.join('')}
// ===== Cockpit simulator: see the situation, hear ATC, say the right phrase, get word-by-word feedback =====
// Placeholders {qnh} {sq} {wd} {ws} are filled per flight (fixed defaults, or random when "Losowe wartości" is on).
var XSIM=[
 {id:'circuit',lvl:1,title:'Lot po kręgu',sub:'Kraków · Cessna 172 SP-KTR · pas 25',v:{qnh:'1016',wd:'240',ws:'8',sq:'7000'},wc:250,steps:[
  {sc:{k:'apron',i:{ias:0,alt:790,hdg:160,com:'121.805',stby:'118.100'}},sit:'Stoisz na płycie postojowej, silnik pracuje, masz informację ATIS Alfa. Nawiąż łączność z Krakow Ground i poproś o kołowanie do lotów po kręgu.',say:'Krakow Ground, SP-KTR, Cessna 172, at the apron, information Alfa, request taxi for circuits.',tip:'Pierwsze wywołanie: KTO (stacja) – KIM jesteś – GDZIE jesteś – ATIS – CZEGO chcesz. Podając literę ATIS, pokazujesz, że znasz aktualną pogodę i pas.'},
  {sc:{k:'apron',i:{ias:0,alt:790,hdg:160,com:'121.805',stby:'118.100'}},atc:'SP-KTR, taxi to holding point Alfa 1, runway 25, via Bravo, QNH {qnh}.',sit:'Ground podał instrukcję kołowania. Powtórz ją (readback) – droga, miejsce oczekiwania, pas i QNH.',say:'Taxi to holding point Alfa 1, runway 25, via Bravo, QNH {qnh}, SP-KTR.',tip:'Readback obowiązkowy: pas, instrukcje kołowania, miejsce oczekiwania i nastawienie wysokościomierza (QNH). Znak wywoławczy mówisz na końcu.'},
  {sc:{k:'taxi',rwy:'25',hp:'A1',i:{ias:0,alt:790,hdg:250,com:'118.100',stby:'121.805'}},sit:'Zatrzymałeś się przed miejscem oczekiwania A1, próba silnika wykonana. Przełącz się na wieżę i zgłoś gotowość do startu.',say:'Krakow Tower, SP-KTR, holding point Alfa 1, ready for departure.',tip:'„Ready for departure” to standardowa fraza. Unikaj słowa „take-off” – używa go tylko kontroler przy zgodzie na start (lub jej odwołaniu).'},
  {sc:{k:'taxi',rwy:'25',hp:'A1',i:{ias:0,alt:790,hdg:250,com:'118.100',stby:'121.805'}},atc:'SP-KTR, runway 25, line up and wait.',sit:'Wieża każe zająć pas i czekać. Potwierdź.',say:'Runway 25, line up and wait, SP-KTR.',tip:'„Line up and wait” = wjedź na pas i czekaj. To NIE jest zgoda na start. Zawsze powtarzasz numer pasu.'},
  {sc:{k:'lineup',rwy:'25',i:{ias:0,alt:790,hdg:250,com:'118.100',stby:'121.805'}},atc:'SP-KTR, runway 25, cleared for take-off, wind {wd} degrees {ws} knots.',sit:'Stoisz na osi pasa 25. Dostajesz zgodę na start. Wiatru nie musisz powtarzać.',say:'Runway 25, cleared for take-off, SP-KTR.',tip:'Zgodę na start powtarzasz zawsze razem z numerem pasu. Informacji o wietrze nie musisz powtarzać.'},
  {sc:{k:'climb',i:{ias:75,alt:1200,hdg:250,com:'118.100',stby:'121.805'}},atc:'SP-KTR, report downwind.',sit:'Po starcie wznosisz się do wysokości kręgu. Wieża prosi o meldunek z pozycji z wiatrem.',say:'Wilco, SP-KTR.',tip:'„Wilco” (will comply) = zrozumiałem i wykonam. Nie mów „Roger, wilco” – „wilco” już zawiera „roger”.'},
  {sc:{k:'downwind',i:{ias:95,alt:1500,hdg:70,com:'118.100',stby:'121.805'}},sit:'Jesteś na pozycji z wiatrem (downwind) na 1500 ft. Zamelduj się i poproś o lądowanie z dotknięciem (touch and go).',say:'SP-KTR, downwind runway 25, request touch and go.',tip:'W ruchu po kręgu meldunek jest krótki: znak – pozycja w kręgu – pas – zamiar.'},
  {sc:{k:'downwind',traffic:1,i:{ias:95,alt:1500,hdg:70,com:'118.100',stby:'121.805'}},atc:'SP-KTR, number 2, follow the Cessna on base.',sit:'Jesteś drugi w kolejce. Widzisz Cessnę po prawej stronie. Potwierdź i zgłoś, że masz ją w zasięgu wzroku.',say:'Number 2, traffic in sight, SP-KTR.',tip:'Gdy kontroler każe podążać za innym samolotem, potwierdź, że go widzisz („traffic in sight”). Jeśli nie widzisz – „looking out” albo „negative contact”.'},
  {sc:{k:'final',papi:'wwrr',i:{ias:70,alt:1100,hdg:250,com:'118.100',stby:'121.805'}},atc:'SP-KTR, runway 25, cleared touch and go, wind {wd} degrees {ws} knots.',sit:'Jesteś na prostej. PAPI: dwie białe, dwie czerwone – idealna ścieżka. Dostajesz zgodę na touch and go.',say:'Runway 25, cleared touch and go, SP-KTR.',tip:'PAPI: 2 białe + 2 czerwone = dobra ścieżka. Więcej białych – za wysoko, więcej czerwonych – za nisko.'},
  {sc:{k:'final',traffic:1,papi:'wwwr',i:{ias:70,alt:600,hdg:250,com:'118.100',stby:'121.805'}},atc:'SP-KTR, go around, aircraft on the runway.',sit:'Na pasie stoi samolot! Kontroler każe odejść na drugi krąg. Potwierdź krótko i od razu.',say:'Going around, SP-KTR.',tip:'Najpierw lecisz (moc, nos w górę), potem mówisz. Odpowiedź ma być krótka: „Going around”.'},
  {sc:{k:'final',papi:'wwrr',i:{ias:68,alt:900,hdg:250,com:'118.100',stby:'121.805'}},atc:'SP-KTR, runway 25, cleared to land, wind {wd} degrees {ws} knots.',sit:'Drugie podejście. Tym razem zgoda na lądowanie z pełnym zatrzymaniem.',say:'Runway 25, cleared to land, SP-KTR.',tip:'Zgody na lądowanie nigdy nie potwierdzasz samym „roger” – zawsze pas + „cleared to land”.'},
  {sc:{k:'vacate',twy:'C',i:{ias:15,alt:790,hdg:250,com:'118.100',stby:'121.805'}},atc:'SP-KTR, vacate via Charlie, contact Ground 121.805.',sit:'Wylądowałeś. Zjedź z pasa drogą Charlie i przejdź na częstotliwość Ground.',say:'Vacate via Charlie, Ground 121.805, SP-KTR.',tip:'Zmianę częstotliwości zawsze powtarzasz – to Twoja jedyna kontrola, że dobrze ją usłyszałeś.'},
  {sc:{k:'vacate',twy:'C',i:{ias:8,alt:790,hdg:340,com:'121.805',stby:'118.100'}},sit:'Jesteś poza pasem na drodze Charlie. Zgłoś się do Ground i poproś o kołowanie na płytę.',say:'Krakow Ground, SP-KTR, runway vacated, request taxi to the apron.',tip:'„Runway vacated” mówisz dopiero, gdy cały samolot jest za linią oczekiwania drogi kołowania.'}]},
 {id:'arrival',lvl:1,title:'Przylot i wejście w krąg',sub:'Kraków · wlot do strefy przez punkt November',v:{qnh:'1018',wd:'230',ws:'5',sq:'7000'},wc:250,steps:[
  {sc:{k:'cruise',i:{ias:105,alt:2500,hdg:180,com:'118.100',stby:'121.805'}},sit:'Lecisz z północy na 2500 ft, 15 mil od Krakowa. Odsłuchałeś ATIS Charlie. Nawiąż łączność z wieżą i zgłoś zamiar lądowania.',say:'Krakow Tower, SP-KTR, Cessna 172, 15 miles north, 2500 feet, information Charlie, inbound for landing.',tip:'Przy wlocie: pozycja + wysokość + ATIS + zamiar. Kontroler musi wiedzieć, gdzie jesteś, zanim cię wpuści do strefy.'},
  {sc:{k:'cruise',i:{ias:105,alt:2500,hdg:180,com:'118.100',stby:'121.805'}},atc:'SP-KTR, enter control zone via November, not above 2000 feet, QNH {qnh}, report November.',sit:'Dostajesz zgodę na wlot do strefy. Powtórz trasę, ograniczenie wysokości i QNH, a meldunek potwierdź „wilco”.',say:'Enter control zone via November, not above 2000 feet, QNH {qnh}, wilco, SP-KTR.',tip:'Ograniczenia wysokości („not above”) i QNH to elementy krytyczne – zawsze w readbacku.'},
  {sc:{k:'cruise',apt:1,aptx:230,i:{ias:100,alt:2000,hdg:190,com:'118.100',stby:'121.805'}},sit:'Jesteś nad punktem November na 2000 ft. Lotnisko widać przed sobą. Zamelduj się.',say:'SP-KTR, November, 2000 feet.',tip:'Meldunek o pozycji: znak – punkt – wysokość. Nic więcej nie trzeba.'},
  {sc:{k:'cruise',apt:1,aptx:190,apty:16,i:{ias:100,alt:2000,hdg:200,com:'118.100',stby:'121.805'}},atc:'SP-KTR, join right downwind runway 25, report final.',sit:'Wieża każe wejść w prawy krąg z wiatrem. Powtórz i potwierdź meldunek.',say:'Join right downwind runway 25, wilco, SP-KTR.',tip:'„Right downwind” – krąg prawy, zakręty w prawo. Kierunek kręgu jest istotny, więc go powtarzasz.'},
  {sc:{k:'downwind',traffic:1,i:{ias:95,alt:1500,hdg:70,com:'118.100',stby:'121.805'}},atc:'SP-KTR, extend downwind, number 2, traffic on final.',sit:'Na prostej jest inny samolot. Musisz wydłużyć odcinek z wiatrem. Widzisz go.',say:'Extending downwind, number 2, traffic in sight, SP-KTR.',tip:'„Extend downwind” – lecisz dalej z wiatrem i czekasz z zakrętem, aż poprzedzający samolot będzie przed tobą.'},
  {sc:{k:'final',papi:'wwrr',i:{ias:70,alt:1000,hdg:250,com:'118.100',stby:'121.805'}},sit:'Skręciłeś na prostą do pasa 25. Zamelduj się zgodnie z prośbą wieży.',say:'SP-KTR, final runway 25.',tip:'Meldunek „final” jest krótki – kontroler czeka na niego, by wydać zgodę na lądowanie.'},
  {sc:{k:'final',papi:'wwrr',i:{ias:68,alt:700,hdg:250,com:'118.100',stby:'121.805'}},atc:'SP-KTR, runway 25, cleared to land, wind {wd} degrees {ws} knots.',sit:'Zgoda na lądowanie. Potwierdź.',say:'Runway 25, cleared to land, SP-KTR.',tip:'Jeśli nie dostaniesz zgody na lądowanie na krótkiej prostej – zapytaj, a gdy nadal brak zgody, odejdź na drugi krąg.'}]},
 {id:'departure',lvl:2,title:'Wylot na trasę',sub:'Poznań → Łódź · VFR · pas 28',v:{qnh:'1012',wd:'270',ws:'10',sq:'4621'},wc:280,steps:[
  {sc:{k:'apron',i:{ias:0,alt:310,hdg:100,com:'121.705',stby:'118.425'}},sit:'Płyta w Poznaniu, ATIS Bravo. Lecisz VFR do Łodzi. Poproś Ground o kołowanie.',say:'Poznan Ground, SP-KTR, Cessna 172, at the apron, VFR flight to Lodz, information Bravo, request taxi.',tip:'Przy locie po trasie dodajesz rodzaj lotu i cel: „VFR flight to …”.'},
  {sc:{k:'apron',i:{ias:0,alt:310,hdg:100,com:'121.705',stby:'118.425'}},atc:'SP-KTR, taxi to holding point Delta, runway 28, QNH {qnh}.',sit:'Powtórz instrukcję kołowania.',say:'Taxi to holding point Delta, runway 28, QNH {qnh}, SP-KTR.',tip:'Miejsce oczekiwania, pas i QNH – trzy rzeczy, których nie wolno pominąć.'},
  {sc:{k:'lineup',rwy:'28',i:{ias:0,alt:310,hdg:280,com:'118.425',stby:'121.705'}},atc:'SP-KTR, runway 28, cleared for take-off, wind {wd} degrees {ws} knots.',sit:'Jesteś na pasie 28. Potwierdź zgodę na start.',say:'Runway 28, cleared for take-off, SP-KTR.',tip:'Sprawdź, czy numer pasu w zgodzie zgadza się z numerem, na którym stoisz.'},
  {sc:{k:'climb',i:{ias:78,alt:1500,hdg:110,com:'118.425',stby:'128.880'}},atc:'SP-KTR, contact Poznan Approach 128.880.',sit:'Po starcie wieża przekazuje cię do Approach. Powtórz częstotliwość.',say:'Poznan Approach 128.880, SP-KTR.',tip:'Readback zmiany częstotliwości: nazwa stacji + częstotliwość + znak.'},
  {sc:{k:'climb',i:{ias:80,alt:1800,hdg:110,com:'128.880',stby:'118.425'}},sit:'Przełączyłeś radio. Nawiąż łączność z Approach: kim jesteś, wysokość, cel lotu.',say:'Poznan Approach, SP-KTR, Cessna 172, passing 1800 feet, climbing to 3500 feet, VFR to Lodz.',tip:'W czasie wznoszenia podajesz obecną wysokość („passing”) i docelową („climbing to”).'},
  {sc:{k:'climb',i:{ias:80,alt:2100,hdg:110,com:'128.880',stby:'118.425'}},atc:'SP-KTR, identified, squawk {sq}, climb to altitude 3500 feet, QNH {qnh}.',sit:'Approach cię zidentyfikował. Powtórz kod transpondera, wysokość i QNH.',say:'Squawk {sq}, climb to altitude 3500 feet, QNH {qnh}, SP-KTR.',tip:'Kod transpondera powtarzasz cyfra po cyfrze. „Altitude” = wysokość nad poziomem morza (według QNH).'},
  {sc:{k:'traffic',i:{ias:105,alt:3500,hdg:110,com:'128.880',stby:'118.425',xpdr:'{sq}'}},atc:'SP-KTR, traffic 2 o\'clock, 5 miles, opposite direction, 500 feet below.',sit:'Lecisz na 3500 ft. Kontroler podaje ruch. Rozglądasz się – jeszcze go nie widzisz.',say:'Looking out, SP-KTR.',tip:'Informacja o ruchu: pozycja wg tarczy zegara, odległość, kierunek, wysokość. Odpowiedź: „looking out” lub „traffic in sight”.'},
  {sc:{k:'cruise',i:{ias:105,alt:3500,hdg:110,com:'128.880',stby:'119.450',xpdr:'{sq}'}},atc:'SP-KTR, leaving my area, contact Warsaw Information 119.450.',sit:'Opuszczasz strefę Approach. Powtórz nową częstotliwość.',say:'Warsaw Information 119.450, SP-KTR.',tip:'„Information” to służba informacji lotniczej (FIS) – nie wydaje zezwoleń, tylko informacje.'}]},
 {id:'ctr',lvl:2,title:'Przelot przez strefę CTR',sub:'Katowice · tranzyt VFR nad lotniskiem',v:{qnh:'1009',wd:'270',ws:'6',sq:'3512'},wc:270,steps:[
  {sc:{k:'cruise',city:1,i:{ias:105,alt:2500,hdg:90,com:'129.250',stby:'121.500'}},sit:'Lecisz VFR z Opola do Krakowa, 10 mil na zachód od Katowic, 2500 ft. Poproś wieżę o przelot przez strefę kontrolowaną.',say:'Katowice Tower, SP-KTR, Cessna 172, 10 miles west of the field, 2500 feet, VFR from Opole to Krakow, request crossing of the control zone.',tip:'Do strefy CTR nie wolno wlecieć bez zezwolenia. Proś wcześniej – zatrzymaj się przed granicą strefy, jeśli zgody nie ma.'},
  {sc:{k:'cruise',city:1,i:{ias:105,alt:2500,hdg:90,com:'129.250',stby:'121.500'}},atc:'SP-KTR, squawk {sq}.',sit:'Wieża daje kod transpondera. Powtórz.',say:'Squawk {sq}, SP-KTR.',tip:'Squawk to jeszcze nie zgoda na wlot. Czekaj na słowo „cleared”.'},
  {sc:{k:'cruise',city:1,i:{ias:105,alt:2500,hdg:90,com:'129.250',stby:'121.500',xpdr:'{sq}'}},atc:'SP-KTR, identified, cleared to cross the control zone via the field, not above 2500 feet, QNH {qnh}, report overhead.',sit:'Masz zezwolenie. Powtórz trasę, ograniczenie wysokości, QNH i potwierdź meldunek.',say:'Cleared to cross the control zone via the field, not above 2500 feet, QNH {qnh}, wilco, SP-KTR.',tip:'Zezwolenie (clearance) powtarzasz w całości: trasa + wysokość + QNH.'},
  {sc:{k:'cruise',apt:1,aptx:180,apty:30,i:{ias:105,alt:2500,hdg:90,com:'129.250',stby:'121.500',xpdr:'{sq}'}},sit:'Jesteś nad lotniskiem Katowice. Zamelduj się.',say:'SP-KTR, overhead the field, 2500 feet.',tip:'„Overhead” = dokładnie nad lotniskiem.'},
  {sc:{k:'traffic',i:{ias:100,alt:2500,hdg:90,com:'129.250',stby:'121.500',xpdr:'{sq}'}},atc:'SP-KTR, orbit present position, departing traffic.',sit:'Z pasa startuje samolot pasażerski. Kontroler każe ci krążyć w miejscu.',say:'Orbiting present position, SP-KTR.',tip:'„Orbit” = zatoczenie kółka 360°. Jeśli kierunek nie jest podany, możesz zapytać: „left or right?”.'},
  {sc:{k:'cruise',i:{ias:105,alt:2500,hdg:90,com:'129.250',stby:'121.500',xpdr:'{sq}'}},atc:'SP-KTR, continue, report leaving the control zone.',sit:'Możesz lecieć dalej. Potwierdź.',say:'Wilco, SP-KTR.',tip:'Krótko i jasno: „Wilco” wystarczy.'},
  {sc:{k:'cruise',i:{ias:105,alt:2500,hdg:95,com:'129.250',stby:'121.500',xpdr:'{sq}'}},sit:'Jesteś na wschodniej granicy strefy. Zamelduj opuszczenie strefy i poproś o zmianę częstotliwości.',say:'SP-KTR, leaving the control zone, request frequency change.',tip:'Przed zmianą częstotliwości w strefie kontrolowanej poproś o zgodę – nie znikaj bez słowa.'},
  {sc:{k:'cruise',i:{ias:105,alt:2500,hdg:95,com:'129.250',stby:'121.500',xpdr:'{sq}'}},atc:'SP-KTR, frequency change approved, squawk 7000.',sit:'Zgoda. Powtórz i ustaw kod 7000.',say:'Frequency change approved, squawk 7000, SP-KTR.',tip:'7000 to w Europie kod dla lotów VFR bez przydzielonego kodu.'}]},
 {id:'smoke',lvl:2,title:'Awaria: dym w kabinie',sub:'MAYDAY · Kraków · 2500 ft',v:{qnh:'1016',wd:'240',ws:'8',sq:'7700'},wc:250,steps:[
  {sc:{k:'smoke',i:{ias:100,alt:2500,hdg:360,com:'118.100',stby:'121.805',xpdr:'7700'}},sit:'Lecisz na 2500 ft, 10 mil na południe od Krakowa, 2 osoby na pokładzie. Nagle w kabinie pojawia się dym. Nadaj MAYDAY do Krakow Tower.',say:'MAYDAY MAYDAY MAYDAY, Krakow Tower, SP-KTR, Cessna 172, smoke in the cabin, request immediate landing, 10 miles south, 2500 feet, 2 persons on board.',tip:'Schemat MAYDAY: 3× MAYDAY – stacja – znak – typ – problem – zamiar – pozycja – wysokość – osoby na pokładzie. Transponder 7700.'},
  {sc:{k:'smoke',i:{ias:100,alt:2400,hdg:360,com:'118.100',stby:'121.805',xpdr:'7700'}},atc:'SP-KTR, Krakow Tower, roger MAYDAY, runway 25 at your discretion, wind {wd} degrees {ws} knots, QNH {qnh}.',sit:'Wieża przyjęła MAYDAY. Potwierdź pas i QNH.',say:'Runway 25, QNH {qnh}, SP-KTR.',tip:'„At your discretion” – sam decydujesz o sposobie podejścia. Masz pierwszeństwo przed wszystkimi.'},
  {sc:{k:'smoke',i:{ias:95,alt:2000,hdg:20,com:'118.100',stby:'121.805',xpdr:'7700'}},atc:'SP-KTR, say fuel endurance.',sit:'Wieża pyta o zapas paliwa. Masz paliwa na 2 godziny.',say:'Fuel endurance 2 hours, SP-KTR.',tip:'„Endurance” to czas lotu na pozostałym paliwie (w godzinach i minutach), nie ilość paliwa.'},
  {sc:{k:'final',papi:'wwrr',i:{ias:70,alt:1000,hdg:250,com:'118.100',stby:'121.805',xpdr:'7700'}},atc:'SP-KTR, emergency services standing by, runway 25, cleared to land.',sit:'Jesteś na prostej. Służby ratunkowe czekają. Potwierdź zgodę na lądowanie.',say:'Runway 25, cleared to land, SP-KTR.',tip:'Nawet w sytuacji awaryjnej zgodę na lądowanie powtarzasz z numerem pasu.'},
  {sc:{k:'vacate',twy:'C',i:{ias:0,alt:790,hdg:250,com:'118.100',stby:'121.805',xpdr:'7700'}},sit:'Wylądowałeś i zatrzymałeś samolot na pasie. Zanim opuścisz samolot, poinformuj wieżę.',say:'SP-KTR, stopped on the runway, evacuating.',tip:'Krótka informacja pozwala wieży zamknąć pas i pokierować służby.'}]},
 {id:'lost',lvl:3,title:'Utrata orientacji',sub:'PAN PAN · Warsaw Information · las i chmury',v:{qnh:'1013',wd:'200',ws:'7',sq:'4652'},wc:200,steps:[
  {sc:{k:'lost',wx:'cloud',i:{ias:100,alt:3000,hdg:90,com:'119.450',stby:'121.500'}},sit:'Pod tobą tylko las i jezioro, chmury zasłaniają widok. Nie wiesz, gdzie jesteś. Lecisz na 3000 ft, kurs 090. Nadaj PAN PAN do Warsaw Information.',say:'PAN PAN, PAN PAN, PAN PAN, Warsaw Information, SP-KTR, Cessna 172, uncertain of position, 3000 feet, heading 090, request assistance.',tip:'PAN PAN = pilność (urgency), mniej niż MAYDAY. Zagubienie się to dobry powód – lepiej poprosić o pomoc wcześnie, gdy masz jeszcze dużo paliwa.'},
  {sc:{k:'lost',wx:'cloud',i:{ias:100,alt:3000,hdg:90,com:'119.450',stby:'121.500'}},atc:'SP-KTR, Warsaw Information, roger PAN, squawk {sq}, say fuel endurance.',sit:'Informacja przyjęła PAN PAN. Ustaw kod i podaj zapas paliwa: 2 godziny 30 minut.',say:'Squawk {sq}, fuel endurance 2 hours 30 minutes, SP-KTR.',tip:'Odpowiadasz na oba elementy w jednym komunikacie: readback kodu + odpowiedź na pytanie.'},
  {sc:{k:'lost',i:{ias:100,alt:3000,hdg:90,com:'119.450',stby:'121.500',xpdr:'{sq}'}},atc:'SP-KTR, identified, position 15 miles southwest of Lodz, fly heading 040 for Lodz airfield.',sit:'Radar cię widzi. Dostajesz kurs na lotnisko w Łodzi. Powtórz kurs.',say:'Heading 040, SP-KTR.',tip:'Kurs zawsze trzema cyframi: „zero four zero”.'},
  {sc:{k:'cruise',i:{ias:100,alt:3000,hdg:40,com:'119.450',stby:'121.500',xpdr:'{sq}'}},atc:'SP-KTR, report airfield in sight.',sit:'Lecisz kursem 040. Potwierdź meldunek.',say:'Wilco, SP-KTR.',tip:'Dalej monitoruj częstotliwość – kontroler może podać poprawkę kursu.'},
  {sc:{k:'cruise',apt:1,aptx:200,i:{ias:100,alt:3000,hdg:40,com:'119.450',stby:'121.500',xpdr:'{sq}'}},sit:'Widzisz lotnisko przed sobą! Zamelduj to i odwołaj PAN.',say:'SP-KTR, airfield in sight, cancel PAN.',tip:'Gdy zagrożenie minęło, zawsze odwołaj sytuację pilną („cancel PAN” / „cancel MAYDAY”).'},
  {sc:{k:'cruise',apt:1,aptx:190,apty:18,i:{ias:100,alt:2500,hdg:40,com:'119.450',stby:'124.230',xpdr:'{sq}'}},atc:'SP-KTR, PAN cancelled, contact Lodz Tower 124.230.',sit:'Przejdź na częstotliwość wieży w Łodzi. Powtórz.',say:'Lodz Tower 124.230, SP-KTR.',tip:'Po przejściu na nową częstotliwość pierwsze wywołanie zawiera pełną stację i znak.'}]},
 {id:'nordo',lvl:3,title:'Utrata łączności radiowej',sub:'Squawk 7600 · sygnały świetlne · Kraków',v:{qnh:'1016',wd:'250',ws:'4',sq:'7600'},wc:250,steps:[
  {sc:{k:'downwind',i:{ias:95,alt:2000,hdg:70,com:'118.100',stby:'121.805',xpdr:'7600'}},sit:'Nie słyszysz wieży – radio nie odbiera. Ustawiłeś 7600. Nadaj „na ślepo” (transmitting blind), że wchodzisz w krąg z wiatrem pasa 25.',say:'Transmitting blind, SP-KTR, 5 miles north of Krakow, 2000 feet, joining downwind runway 25, squawking 7600.',tip:'Odbiornik może nie działać, ale nadajnik tak. „Transmitting blind” – nadajesz meldunki normalnie, choć nie słyszysz odpowiedzi. 7600 = awaria łączności.'},
  {sc:{k:'final',light:'green',papi:'wwrr',i:{ias:70,alt:1000,hdg:250,com:'118.100',stby:'121.805',xpdr:'7600'}},sit:'Jesteś na prostej. Z wieży świeci CIĄGŁE ZIELONE światło – to zgoda na lądowanie. Nadaj na ślepo, że lądujesz.',say:'Transmitting blind, SP-KTR, final runway 25, landing.',tip:'Sygnały dla samolotu w powietrzu: ciągłe zielone = zgoda na lądowanie, ciągłe czerwone = ustąp i krąż, migające zielone = wróć do lądowania, migające czerwone = lotnisko niebezpieczne.'},
  {sc:{k:'final',light:'green',papi:'wwrr',i:{ias:68,alt:700,hdg:250,com:'118.100',stby:'121.805',xpdr:'7600'}},atc:'SP-KTR, Krakow Tower, how do you read?',sit:'Radio nagle wraca! Słyszysz wieżę bardzo dobrze. Odpowiedz na pytanie o jakość łączności (skala 1–5).',say:'Reading you 5, SP-KTR.',tip:'Skala czytelności: 1 – nieczytelny … 5 – doskonale czytelny. Odpowiedź: „reading you five” / „loud and clear”.'},
  {sc:{k:'final',papi:'wwrr',i:{ias:66,alt:500,hdg:250,com:'118.100',stby:'121.805',xpdr:'7600'}},atc:'SP-KTR, read you 5, squawk 7000, runway 25, cleared to land, wind {wd} degrees {ws} knots.',sit:'Łączność przywrócona. Powtórz kod i zgodę na lądowanie.',say:'Squawk 7000, runway 25, cleared to land, SP-KTR.',tip:'Po przywróceniu łączności wracasz do normalnej frazeologii – i normalnego kodu transpondera.'}]},
 {id:'engine',lvl:3,title:'PAN PAN nocą: silnik traci moc',sub:'Noc · Poznań Approach → Tower · pas 28',v:{qnh:'1012',wd:'280',ws:'6',sq:'5230'},wc:280,steps:[
  {sc:{k:'cruise',night:1,i:{ias:95,alt:3000,hdg:90,com:'128.880',stby:'118.425',xpdr:'{sq}'}},sit:'Lot nocny, 12 mil na wschód od Poznania, 3000 ft, 2 osoby na pokładzie. Silnik zaczyna pracować nierówno. Nadaj PAN PAN i poproś o lądowanie w Poznaniu.',say:'PAN PAN, PAN PAN, PAN PAN, Poznan Approach, SP-KTR, Cessna 172, rough running engine, 12 miles east of Poznan, 3000 feet, request diversion to Poznan, 2 persons on board.',tip:'Silnik nadal pracuje, więc to PAN PAN (pilność), a nie MAYDAY. Jeśli sytuacja się pogorszy – możesz podnieść ją do MAYDAY.'},
  {sc:{k:'cruise',night:1,i:{ias:95,alt:3000,hdg:90,com:'128.880',stby:'118.425',xpdr:'{sq}'}},atc:'SP-KTR, roger PAN, turn left heading 270, descend to altitude 2000 feet, QNH {qnh}.',sit:'Approach kieruje cię na lotnisko. Powtórz zakręt, kurs, wysokość i QNH.',say:'Left heading 270, descend to altitude 2000 feet, QNH {qnh}, SP-KTR.',tip:'Kierunek zakrętu (left/right) jest ważny – zawsze powtarzaj go razem z kursem.'},
  {sc:{k:'cruise',night:1,apt:1,aptx:180,i:{ias:90,alt:2000,hdg:270,com:'128.880',stby:'118.425',xpdr:'{sq}'}},atc:'SP-KTR, say intentions.',sit:'Widzisz światła lotniska. Kontroler pyta o zamiary. Chcesz podejścia z prostej do pasa 28.',say:'SP-KTR, request straight-in approach runway 28.',tip:'„Straight-in approach” – podejście z prostej, bez kręgu. Przy kłopotach z silnikiem skraca czas w powietrzu.'},
  {sc:{k:'cruise',night:1,apt:1,aptx:180,apty:16,i:{ias:90,alt:2000,hdg:280,com:'128.880',stby:'118.425',xpdr:'{sq}'}},atc:'SP-KTR, cleared straight-in approach runway 28, contact Poznan Tower 118.425.',sit:'Dostajesz zgodę i przejście na wieżę. Powtórz.',say:'Cleared straight-in approach runway 28, Poznan Tower 118.425, SP-KTR.',tip:'Dwa elementy = dwa readbacki w jednym komunikacie: zgoda na podejście i nowa częstotliwość.'},
  {sc:{k:'final',night:1,rwy:'28',papi:'wwrr',i:{ias:70,alt:1200,hdg:280,com:'118.425',stby:'128.880',xpdr:'{sq}'}},sit:'Jesteś na częstotliwości wieży, 4 mile przed progiem pasa 28. Nawiąż łączność.',say:'Poznan Tower, SP-KTR, PAN PAN, 4 miles final runway 28.',tip:'Na nowej częstotliwości przypomnij o swoim statusie (PAN PAN), żeby kontroler nie musiał szukać notatki.'},
  {sc:{k:'final',night:1,rwy:'28',papi:'wwrr',i:{ias:68,alt:800,hdg:280,com:'118.425',stby:'128.880',xpdr:'{sq}'}},atc:'SP-KTR, runway 28, cleared to land, wind {wd} degrees {ws} knots.',sit:'Widzisz światła krawędzi pasa i zielone światła progu. Potwierdź zgodę.',say:'Runway 28, cleared to land, SP-KTR.',tip:'W nocy: białe światła krawędzi, zielone – próg, czerwone – koniec pasa.'},
  {sc:{k:'vacate',twy:'C',night:1,i:{ias:10,alt:310,hdg:340,com:'118.425',stby:'128.880',xpdr:'{sq}'}},sit:'Wylądowałeś bezpiecznie i zjechałeś z pasa. Zamelduj i odwołaj PAN.',say:'SP-KTR, runway vacated, cancel PAN.',tip:'Odwołanie PAN zamyka sytuację pilną – służby mogą wrócić do normalnej pracy.'}]}
];
var XLVL={1:'Podstawy',2:'Średni',3:'Zaawansowany'};
// --- word-level comparison ---
function xSimTok(s){s=String(s).replace(/\bcessna[\s,]*(1\s*7\s*2|one\s+seven\s+two)\b/ig,'cessna skyhawk').replace(/^172[,.]?$/,'skyhawk');var t=xNorm(s).replace(/\bs p ([a-z]) ([a-z]) ([a-z])\b/g,'sp$1$2$3').replace(/\bsp ([a-z]{3})\b/g,'sp$1').replace(/(^| )([a-z]) ([a-z]) ([a-z])(?= |$)/g,'$1$2$3$4').replace(/\bmay ?day\b/g,'mayday').replace(/\b(the|to|of)\b/g,' ');return t.split(' ').filter(Boolean)}
function xLev(a,b){if(Math.abs(a.length-b.length)>1)return 2;var d=[];for(var i=0;i<=a.length;i++){d[i]=[i];for(var j=1;j<=b.length;j++)d[i][j]=i?Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1)):j}return d[a.length][b.length]}
function xTokEq(a,b){if(a===b)return true;if(/^[a-z]+$/.test(a)&&/^[a-z]+$/.test(b)){if(a.length>=3&&b.length>=3&&(a.slice(-3)===b.slice(-3))&&(a.indexOf('sp')===0||b.indexOf('sp')===0))return true;if(a.length>=5&&b.length>=5&&xLev(a,b)<=1)return true;if(a.replace(/s$/,'')===b.replace(/s$/,''))return true}return false}
function xSimCompare(expected,spoken){var words=expected.split(/\s+/),per=words.map(function(w){return xSimTok(w)}),exp=[].concat.apply([],per),sp=xSimTok(spoken),n=exp.length,m=sp.length,L=[];
 for(var i=0;i<=n;i++){L[i]=new Array(m+1).fill(0)}for(i=n-1;i>=0;i--)for(var j=m-1;j>=0;j--)L[i][j]=xTokEq(exp[i],sp[j])?L[i+1][j+1]+1:Math.max(L[i+1][j],L[i][j+1]);
 var hit=new Array(n).fill(false);i=0;j=0;while(i<n&&j<m){if(xTokEq(exp[i],sp[j])){hit[i]=true;i++;j++}else if(L[i+1][j]>=L[i][j+1])i++;else j++}
 var k=0,marks=words.map(function(w,wi){var c=per[wi].length;if(!c)return {w:w,ok:true};var ok=0;for(var x=0;x<c;x++)if(hit[k+x])ok++;k+=c;return {w:w,ok:ok===c,part:ok>0&&ok<c}});
 return {score:n?Math.round(hit.filter(Boolean).length/n*100):100,marks:marks}}
// --- TTS: ICAO pronunciation of numbers for radio phrases ---
function xRadioSpeak(s){return String(s).replace(/SP-([A-Z])([A-Z])([A-Z])/g,function(_,a,b,c){return 'Sierra Papa '+[a,b,c].map(function(x){var w=XNATO[x.toLowerCase().charCodeAt(0)-97];return w.charAt(0).toUpperCase()+w.slice(1)}).join(' ')}).replace(/\b(\d+\.\d+)\b/g,function(m){return xSayD(m)}).replace(/\b(\d{3,5})( feet)/g,function(_,n,f){return +n%100?n+f:xSayAlt(+n).trim()+f}).replace(/\b(\d+)\b/g,function(m){return m.length>=2?xSayD(m):XD[m]})}
// ===== Simulator engine & UI: values, traps, radio sound, chatter, timer, flight builder =====
function xSimVars(s,force){var v=Object.assign({},s.v);if(!state.simRand&&!force)return v;var R=function(a,b){return a+Math.floor(Math.random()*(b-a+1))};
 v.qnh=String(R(998,1031));var wd=Math.round((s.wc+R(-40,40))/10)*10;wd=(wd+360)%360||360;v.wd=String(wd).padStart(3,'0');v.ws=String(R(3,14));
 if(!/^7[0-7]00$/.test(s.v.sq)){var q;do{q=''+R(1,6)+R(0,7)+R(0,7)+R(0,7)}while(/^(7500|7600|7700|7000|2000)$/.test(q));v.sq=q}return v}
function xSimSubV(o,v){return JSON.parse(JSON.stringify(o).replace(/\{(qnh|sq|wd|ws)\}/g,function(_,k){return v[k]}))}
// --- radio sound (WebAudio noise around the speech) ---
var xAC=null,xHiss=null;
function xACtx(){try{if(!xAC){var C=window.AudioContext||window.webkitAudioContext;if(!C)return null;xAC=new C()}if(xAC.state==='suspended')xAC.resume()}catch(e){return null}return xAC}
function xNoiseBuf(c){if(c._nb)return c._nb;var b=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=b.getChannelData(0);for(var i=0;i<d.length;i++)d[i]=Math.random()*2-1;c._nb=b;return b}
function xHissOn(){var c=xACtx();if(!c)return;xHissOff();try{var s=c.createBufferSource();s.buffer=xNoiseBuf(c);s.loop=true;var f=c.createBiquadFilter();f.type='bandpass';f.frequency.value=1800;f.Q.value=.7;var g=c.createGain();g.gain.value=.03;s.connect(f);f.connect(g);g.connect(c.destination);s.start();xHiss={s:s}}catch(e){}}
function xHissOff(){if(xHiss){try{xHiss.s.stop()}catch(e){}xHiss=null}}
function xBurst(dur,vol){var c=xACtx();if(!c)return;try{var s=c.createBufferSource();s.buffer=xNoiseBuf(c);var f=c.createBiquadFilter();f.type='bandpass';f.frequency.value=2200;f.Q.value=.5;var g=c.createGain();g.gain.setValueAtTime(vol||.18,c.currentTime);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+dur);s.connect(f);f.connect(g);g.connect(c.destination);s.start();s.stop(c.currentTime+dur+.05)}catch(e){}}
function xVoiceAlt(){var all=[];try{all=voices51().filter(function(x){return /^en/i.test(x.lang)})}catch(e){}var cur=currentVoice51(),o=all.filter(function(x){return x!==cur});return o.length?o[Math.floor(Math.random()*o.length)]:cur}
function xTTS(text,o,cb){o=o||{};var done=false,fin=function(){if(done)return;done=true;cb&&cb()};if(!text||!window.speechSynthesis||typeof SpeechSynthesisUtterance==='undefined'){setTimeout(fin,200);return}
 try{var u=new SpeechSynthesisUtterance(text);if(o.lang){u.lang=o.lang;var pv=speechSynthesis.getVoices().find(function(x){return x.lang&&x.lang.toLowerCase().indexOf(o.lang.slice(0,2))===0});if(pv)u.voice=pv}else{var v=o.voice||currentVoice51();u.lang=(v&&v.lang)||'en-GB';if(v)u.voice=v}
  u.rate=o.rate||.92;u.pitch=o.pitch||1;u.onend=fin;u.onerror=fin;speechSynthesis.speak(u)}catch(e){fin()}setTimeout(fin,Math.max(2500,text.length*100/(o.rate||.92)))}
function xRadio(text,o,cb){if(!state.simFx)return xTTS(text,o,cb);xBurst(.12,.2);xHissOn();xTTS(text,o,function(){xHissOff();xBurst(.16,.14);setTimeout(function(){cb&&cb()},220)})}
// --- other traffic on the frequency ---
var XCHAT_CS=['SP-MBX','SP-NFC','SP-GLA','SP-AOT','SP-KDW'],XCHAT=[
 ['{c}, contact Ground 121.805.','Ground 121.805, {c}.'],['{c}, squawk 4512.','Squawk 4512, {c}.'],['{c}, descend to altitude 3000 feet, QNH 1016.','Descend to altitude 3000 feet, QNH 1016, {c}.'],
 ['{c}, report final.','Wilco, {c}.'],['{c}, hold position.','Holding position, {c}.'],['{c}, runway 25, line up and wait.','Runway 25, line up and wait, {c}.'],['{c}, turn right heading 120.','Right heading 120, {c}.'],['{c}, traffic 10 o\'clock, 3 miles, same level.','Traffic in sight, {c}.']];
function xChatPair(own){var c;do{c=xPick(XCHAT_CS)}while(c===own);var t=xPick(XCHAT);return [t[0].replace(/\{c\}/g,c),t[1].replace(/\{c\}/g,c)]}
// --- traps (optional): wrong callsign, wrong runway, impossible QNH, blocked transmission ---
function xTrapTypes(st,cs){var a=st.atc||'',t=[];if(!a)return t;if(a.indexOf(cs)===0)t.push('cs');if(/runway \d\d/.test(a))t.push('rwy');if(/QNH \d{4}/.test(a))t.push('qnh');if(a.split(' ').length>=7)t.push('garble');return t}
function xTrapStep(base,ty,cs){var st=JSON.parse(JSON.stringify(base)),a=st.atc;st.trap=ty;
 if(ty==='cs'){var ch=cs.charAt(4),w=cs.slice(0,4)+(ch==='D'?'B':'D')+cs.slice(5);st.atc=a.replace(cs,w);st.say='Say again callsign, '+cs+'.';st.tip='Kontroler wywołał '+w+', a ty jesteś '+cs+'. Podobne znaki łatwo pomylić. Nie wykonuj cudzej instrukcji – jeśli nie masz pewności, czy to do ciebie, poproś o powtórzenie znaku.'}
 else if(ty==='rwy'){var m=a.match(/runway (\d\d)/),n=+m[1],x=String((n+3)%36||36).padStart(2,'0');st.atc=a.replace('runway '+m[1],'runway '+x);st.say='Say again runway, '+cs+'.';st.tip='Kontroler podał pas '+x+', a w użyciu jest '+m[1]+'. Nigdy nie potwierdzaj pasu, który nie zgadza się z tym, co wiesz – poproś o powtórzenie.'}
 else if(ty==='qnh'){var q=a.match(/QNH (\d{4})/)[1],bad=String(+q+100);st.atc=a.replace('QNH '+q,'QNH '+bad);st.say='Say again QNH, '+cs+'.';st.tip='QNH '+bad+' hPa jest niemożliwe (zwykle ok. 950–1050 hPa). Nie ustawiaj go na wysokościomierzu – poproś o powtórzenie.'}
 else{var ws=a.split(' '),p1=ws.slice(0,2).join(' '),p2=ws.slice(-2).join(' ');st.atc=p1+' … [trzask] … '+p2;st.garble=[p1,p2];st.say='Say again, '+cs+'.';st.tip='Środek komunikatu zagłuszył trzask. Nigdy nie zgaduj brakujących elementów – poproś: „Say again”.'}
 return st}
function xTrapQueue(s,q,cs){var out=[],last=false,cand=[];q.forEach(function(i){var ty=xTrapTypes(xSimSubV(s.steps[i],xM.v||s.v),cs);if(ty.length&&!last&&Math.random()<.3){out.push({t:i,ty:xPick(ty)});last=true}else last=false;if(ty.length)cand.push(i);out.push(i)});
 if(!out.some(function(e){return typeof e==='object'})&&cand.length){var i=xPick(cand),ty=xTrapTypes(xSimSubV(s.steps[i],xM.v||s.v),cs),pos=out.indexOf(i);out.splice(pos,0,{t:i,ty:xPick(ty)})}return out}
// --- state ---
var xM={sid:null,i:0,q:[],mode:'learn',res:null,scores:{},hint:false,tab:'flights',tok:0};
function xSimCS(s){return (s&&s.cs)||'SP-KTR'}
function xStars(p){return p>=90?3:p>=75?2:p>=50?1:0}
function xStarStr(n){return '<span class="xstars" aria-label="'+n+' z 3 gwiazdek">'+'★★★'.slice(0,n)+'<i>'+'★★★'.slice(n)+'</i></span>'}
function xSimFind(id){return XSIM.find(function(x){return x.id===id})}
function xSimStart(id,only){var s=xSimFind(id);if(!s)return;var q=only&&only.length?only.slice():s.steps.map(function(_,i){return i});
 xM={sid:id,i:0,q:q,mode:xM.mode||'learn',res:null,scores:{},hint:false,v:xSimVars(s,s.custom),full:!(only&&only.length),tab:xM.tab||'flights',tok:(xM.tok||0)+1};
 if(state.simTraps)xM.q=xTrapQueue(s,q,xSimCS(s));xACtx();xPageSim();window.scrollTo(0,0);setTimeout(function(){xSimPlay(true)},400)}
function xSimCur(){var s=xSimFind(xM.sid);if(!s)return null;var e=xM.q[xM.i],cs=xSimCS(s);
 if(typeof e==='object'){var b=xSimSubV(s.steps[e.t],xM.v);return {s:s,idx:'t'+e.t,trap:e,st:xTrapStep(b,e.ty,cs),cs:cs}}
 var st=xSimSubV(s.steps[e],xM.v),pv=xM.q[xM.i-1];if(pv&&typeof pv==='object'&&pv.t===e&&st.atc)st.atc=cs+', I say again, '+st.atc.replace(cs+', ','');return {s:s,idx:e,st:st,cs:cs}}
function xSimPlay(full){var c=xSimCur();if(!c||xM.done)return;var tok=++xM.tok;try{speechSynthesis.cancel()}catch(e){}xHissOff();
 var seq=[],st=c.st;if(full&&state.simChat&&Math.random()<.75){var p=xChatPair(c.cs);xM.chat=p;seq.push([p[0],{}]);seq.push([p[1],{voice:xVoiceAlt(),pitch:1.15}]);var cb=$('xChatBox');if(cb)cb.innerHTML=xChatHTML()}
 if(st.atc){if(st.garble){seq.push([st.garble[0],{}]);seq.push(['#burst']);seq.push([st.garble[1],{}])}else seq.push([st.atc,{}])}
 var i=0;(function nxt(){if(tok!==xM.tok)return;if(i>=seq.length){if(full)xSimTStart();return}var it=seq[i++];if(it[0]==='#burst'){xBurst(1,.3);setTimeout(nxt,1000);return}xRadio(xRadioSpeak(it[0]),it[1],nxt)})()}
function xSimAtc(){xSimPlay(false)}
function xChatHTML(){return xM.chat?'<span class="muted small">Na częstotliwości (nie do ciebie)</span><div class="xchat">'+esc(xM.chat[0])+'<br>'+esc(xM.chat[1])+'</div>':''}
function xSimModel(){var c=xSimCur();if(c){xM.tok++;xRadio(xRadioSpeak(c.st.say),{rate:.9})}}
// --- answer timer ---
function xSimTStart(){if(!state.simTimer||xM.res)return;var c=xSimCur();if(!c)return;xM.tLen=Math.round(3+c.st.say.split(' ').length*.45);xM.t0=Date.now();xM.late=false;xM.tUsed=null;clearInterval(xM.tInt);xM.tInt=setInterval(xSimTTick,100);xSimTTick()}
function xSimTTick(){var el=$('xTbar'),tx=$('xTtxt');if(!el||!xM.t0){clearInterval(xM.tInt);return}var left=xM.tLen-(Date.now()-xM.t0)/1000;
 if(left<=0){left=0;xM.late=true;clearInterval(xM.tInt);el.parentNode.classList.add('late');if(tx)tx.textContent='⏱ Za wolno! Odpowiedz mimo to.'}else if(tx)tx.textContent='Zacznij mówić: '+left.toFixed(1)+' s';el.style.width=(left/xM.tLen*100)+'%'}
function xSimTStop(){if(xM.tInt&&!xM.late&&xM.t0){clearInterval(xM.tInt);xM.tInt=null;xM.tUsed=(Date.now()-xM.t0)/1000;var t=$('xTtxt');if(t)t.textContent='✓ Zdążyłeś: '+xM.tUsed.toFixed(1)+' s'}}
// --- checking & flow ---
function xSimCheck(text){var c=xSimCur();if(!c)return;text=text!=null?text:($('xSimAns')?$('xSimAns').value:'');if(!String(text).trim()){var m=$('xMicMsg');if(m)m.textContent='Najpierw powiedz albo wpisz komunikat.';return}
 xSimTStop();clearInterval(xM.tInt);var r=xSimCompare(c.st.say,text);r.text=text;if(state.simTimer&&xM.late){r.late=true;r.score=Math.min(r.score,70)}xM.res=r;
 if(c.trap&&r.score>=85&&!(xM.scores[c.idx]>=85)){state.simStats||={};state.simStats.traps=(state.simStats.traps||0)+1}
 xM.scores[c.idx]=Math.max(xM.scores[c.idx]||0,r.score);markAct('m');save();xPageSim()}
function xSimCheckAlts(text,alts){var c=xSimCur();if(!c)return;var best=text,bs=-1;[text].concat(alts||[]).forEach(function(t){var r=xSimCompare(c.st.say,t).score;if(r>bs){bs=r;best=t}});xSimCheck(best)}
function xSimNext(){var c=xSimCur();if(!c)return;xM.res=null;xM.hint=false;xM.reveal=false;xM.chat=null;xM.late=false;xM.t0=null;clearInterval(xM.tInt);
 if(xM.i+1<xM.q.length){xM.i++;xPageSim();window.scrollTo(0,0);setTimeout(function(){xSimPlay(true)},350);return}
 xM.done=true;xM.tok++;var keys=xM.q.map(function(e){return typeof e==='object'?'t'+e.t:e}),avg=Math.round(keys.reduce(function(a,k){return a+(xM.scores[k]||0)},0)/keys.length);
 state.sim||={};state.simStats||={};if(c.s.custom){state.simStats.custom=(state.simStats.custom||0)+1}else{var r=state.sim[c.s.id]||(state.sim[c.s.id]={best:0,runs:0}),prevWeak=r.weak||[];r.runs++;if(xM.full){r.best=Math.max(r.best,avg);r.last=avg}
  r.weak=c.s.steps.map(function(_,i){return i}).filter(function(i){return xM.q.indexOf(i)>=0?(xM.scores[i]||0)<85:prevWeak.indexOf(i)>=0})}
 save();xM.avg=avg;xPageSim();window.scrollTo(0,0)}
function xSimRetry(){xM.res=null;xM.late=false;xPageSim();if(state.simTimer)setTimeout(xSimTStart,200)}
function xSimExit(){xM.tok++;try{speechSynthesis.cancel()}catch(e){}xHissOff();clearInterval(xM.tInt);xM={sid:null,i:0,q:[],mode:xM.mode,res:null,scores:{},hint:false,tab:xM.tab||'flights',tok:xM.tok+1};xPageSim()}
function xSimHint(say){return esc(say).split(' ').map(function(w){return w.replace(/([A-Za-z0-9])([A-Za-z0-9'\-]*)/g,function(_,a,b){return a+b.replace(/[A-Za-z0-9]/g,'·')})}).join(' ')}
// --- flight builder ---
var XAPT=[
 {n:'Kraków',a:'Krakow',el:791,r:['25','07'],gnd:'121.805',twr:'118.100'},{n:'Warszawa',a:'Warsaw',el:362,r:['29','11','33','15'],gnd:'121.900',twr:'118.300'},
 {n:'Gdańsk',a:'Gdansk',el:489,r:['29','11'],gnd:'121.775',twr:'118.100'},{n:'Katowice',a:'Katowice',el:994,r:['27','09'],gnd:'121.800',twr:'129.250'},
 {n:'Poznań',a:'Poznan',el:308,r:['28','10'],gnd:'121.705',twr:'118.425'},{n:'Wrocław',a:'Wroclaw',el:404,r:['29','11'],gnd:'121.950',twr:'120.000'},{n:'Rzeszów',a:'Rzeszow',el:693,r:['27','09'],gnd:'121.775',twr:'126.800'}];
var XATIS_L='Alfa Bravo Charlie Delta Echo Foxtrot Golf Hotel India Kilo Lima'.split(' ');
var xB={apt:0,type:'circuit',rwy:'',tod:'day',wx:'clear'};
function xBuildFlight(){var A=XAPT[xB.apt],R=xB.rwy&&A.r.indexOf(xB.rwy)>=0?xB.rwy:xPick(A.r),cs=(state.simCS||'SP-KTR').toUpperCase(),L=xPick(XATIS_L),hdg=+R*10,el=A.el,HP=xPick(['Alfa','Bravo','Charlie','Delta','Echo'])+' '+xPick(['1','2']),TW=xPick(['Bravo','Charlie','Delta','Foxtrot']),
  dest=xPick(XAPT.filter(function(x){return x!==A})),night=xB.tod==='night',cl=xB.wx==='cloud',dirs=[['north','November',180],['south','Sierra',0],['east','Echo',270],['west','Whiskey',90]],D=xPick(dirs),side=xPick(['left','right']);
 function sc(k,ias,alt,h,com,stby,ex){var o={k:k,rwy:R,hp:HP.replace(/^(\w)\w+ /,'$1'),twy:TW.charAt(0),i:{ias:ias,alt:alt,hdg:h,com:com,stby:stby,xpdr:'7000'}};if(night)o.night=1;if(cl&&alt>el+200)o.wx='cloud';return Object.assign(o,ex||{})}
 var G=A.gnd,T=A.twr,S=[],air=el+1000,pat=Math.round((el+1000)/100)*100;
 if(xB.type==='circuit'||xB.type==='departure'){
  S.push({sc:sc('apron',0,el,(hdg+90)%360,G,T),sit:'Płyta w '+A.n+(night?' – lot nocny':'')+'. ATIS '+L+'. '+(xB.type==='circuit'?'Poproś o kołowanie do lotów po kręgu.':'Lecisz VFR do: '+dest.n+'. Poproś o kołowanie.'),say:A.a+' Ground, '+cs+', Cessna 172, at the apron, '+(xB.type==='circuit'?'information '+L+', request taxi for circuits.':'VFR flight to '+dest.a+', information '+L+', request taxi.')});
  S.push({sc:sc('apron',0,el,(hdg+90)%360,G,T),atc:cs+', taxi to holding point '+HP+', runway '+R+', via '+TW+', QNH {qnh}.',sit:'Powtórz instrukcję kołowania.',say:'Taxi to holding point '+HP+', runway '+R+', via '+TW+', QNH {qnh}, '+cs+'.'});
  S.push({sc:sc('taxi',0,el,hdg,T,G),sit:'Jesteś przed miejscem oczekiwania '+HP+'. Przejdź na wieżę ('+T+') i zgłoś gotowość.',say:A.a+' Tower, '+cs+', holding point '+HP+', ready for departure.'});
  S.push({sc:sc('lineup',0,el,hdg,T,G),atc:cs+', runway '+R+', cleared for take-off, wind {wd} degrees {ws} knots.',sit:'Zgoda na start. Potwierdź.',say:'Runway '+R+', cleared for take-off, '+cs+'.'})}
 if(xB.type==='circuit'){
  S.push({sc:sc('climb',75,el+500,hdg,T,G),atc:cs+', report downwind.',sit:'Wznosisz się do wysokości kręgu.',say:'Wilco, '+cs+'.'});
  S.push({sc:sc('downwind',95,pat,(hdg+180)%360,T,G),sit:'Jesteś z wiatrem. Zamelduj się – chcesz lądować z pełnym zatrzymaniem.',say:cs+', downwind runway '+R+', full stop.'});
  S.push({sc:sc('downwind',95,pat,(hdg+180)%360,T,G),atc:cs+', number 1, report final.',sit:'Jesteś pierwszy do lądowania. Potwierdź.',say:'Number 1, wilco, '+cs+'.'});
  S.push({sc:sc('final',70,el+600,hdg,T,G,{papi:'wwrr'}),sit:'Jesteś na prostej. Zamelduj się.',say:cs+', final runway '+R+'.'});
  S.push({sc:sc('final',68,el+400,hdg,T,G,{papi:'wwrr'}),atc:cs+', runway '+R+', cleared to land, wind {wd} degrees {ws} knots.',sit:'Zgoda na lądowanie.',say:'Runway '+R+', cleared to land, '+cs+'.'});
  S.push({sc:sc('vacate',12,el,hdg,T,G),atc:cs+', vacate via Charlie, contact Ground '+G+'.',sit:'Zjedź z pasa i przejdź na Ground.',say:'Vacate via Charlie, Ground '+G+', '+cs+'.'})}
 if(xB.type==='departure'){
  S.push({sc:sc('climb',78,el+700,hdg,T,G),atc:cs+', report leaving the control zone.',sit:'Po starcie wieża prosi o meldunek.',say:'Wilco, '+cs+'.'});
  S.push({sc:sc('cruise',100,air+1000,hdg,T,'119.450'),sit:'Opuszczasz strefę. Zamelduj i poproś o zmianę częstotliwości.',say:cs+', leaving the control zone, request frequency change.'});
  S.push({sc:sc('cruise',100,air+1000,hdg,T,'119.450'),atc:cs+', frequency change approved, squawk 7000.',sit:'Zgoda na zmianę częstotliwości.',say:'Frequency change approved, squawk 7000, '+cs+'.'});
  S.push({sc:sc('cruise',105,3000,hdg,'119.450',T),sit:'Nawiąż łączność z Warsaw Information i poproś o służbę informacji lotniczej.',say:'Warsaw Information, '+cs+', Cessna 172, VFR from '+A.a+' to '+dest.a+', 3000 feet, request flight information service.'});
  S.push({sc:sc('cruise',105,3000,hdg,'119.450',T),atc:cs+', Warsaw Information, squawk {sq}, QNH {qnh}.',sit:'Powtórz kod i QNH.',say:'Squawk {sq}, QNH {qnh}, '+cs+'.'})}
 if(xB.type==='arrival'){
  S.push({sc:sc('cruise',105,el+1700,D[2],T,G),sit:'Lecisz do '+A.n+', 10 mil na '+{north:'północ',south:'południe',east:'wschód',west:'zachód'}[D[0]]+' od lotniska, '+(Math.round((el+1700)/100)*100)+' ft. ATIS '+L+'. Zgłoś się do wieży.',say:A.a+' Tower, '+cs+', Cessna 172, 10 miles '+D[0]+', '+(Math.round((el+1700)/100)*100)+' feet, information '+L+', inbound for landing.'});
  S.push({sc:sc('cruise',105,el+1700,D[2],T,G),atc:cs+', enter control zone via '+D[1]+', not above '+pat+' feet, QNH {qnh}, report '+D[1]+'.',sit:'Powtórz zezwolenie i potwierdź meldunek.',say:'Enter control zone via '+D[1]+', not above '+pat+' feet, QNH {qnh}, wilco, '+cs+'.'});
  S.push({sc:sc('cruise',100,pat,D[2],T,G,{apt:1,aptx:200}),sit:'Jesteś nad punktem '+D[1]+'. Zamelduj się.',say:cs+', '+D[1]+', '+pat+' feet.'});
  S.push({sc:sc('cruise',100,pat,D[2],T,G,{apt:1,aptx:185,apty:16}),atc:cs+', join '+side+' downwind runway '+R+', report final.',sit:'Wejdź w krąg. Powtórz.',say:'Join '+side+' downwind runway '+R+', wilco, '+cs+'.'});
  S.push({sc:sc('final',70,el+600,hdg,T,G,{papi:'wwrr'}),sit:'Jesteś na prostej. Zamelduj się.',say:cs+', final runway '+R+'.'});
  S.push({sc:sc('final',68,el+400,hdg,T,G,{papi:'wwrr'}),atc:cs+', runway '+R+', cleared to land, wind {wd} degrees {ws} knots.',sit:'Zgoda na lądowanie.',say:'Runway '+R+', cleared to land, '+cs+'.'});
  S.push({sc:sc('vacate',12,el,hdg,T,G),atc:cs+', vacate via Charlie, contact Ground '+G+'.',sit:'Zjedź z pasa.',say:'Vacate via Charlie, Ground '+G+', '+cs+'.'})}
 var tl={circuit:'Krąg',departure:'Wylot do: '+dest.n,arrival:'Przylot'}[xB.type];
 XSIM=XSIM.filter(function(s){return !s.custom});XSIM.push({id:'custom',custom:1,cs:cs,lvl:0,title:'Kreator: '+A.n+' – '+tl,sub:'pas '+R+(night?' · noc':'')+(cl?' · chmury':''),v:{qnh:'1013',wd:String(hdg).padStart(3,'0'),ws:'6',sq:'4521'},wc:hdg,steps:S});xSimStart('custom')}
function xPageBuilder(){var A=XAPT[xB.apt],opt=function(arr,cur,fn){return '<div class="xseg xwrap">'+arr.map(function(o){return '<button class="'+(cur===o[0]?'on':'')+'" onclick="'+fn+'=\''+o[0]+'\';xPageSim()">'+o[1]+'</button>'}).join('')+'</div>'};
 return '<div class="panel xbuilder"><h2>Kreator lotu</h2><p class="muted">Ułóż własny lot. Za każdym razem inne ATIS, drogi kołowania, wiatr i QNH.</p>'+
 '<h3>Lotnisko</h3><select class="xsel" onchange="xB.apt=+this.value;xB.rwy=\'\';xPageSim()">'+XAPT.map(function(a,i){return '<option value="'+i+'"'+(i===xB.apt?' selected':'')+'>'+esc(a.n)+'</option>'}).join('')+'</select>'+
 '<h3>Rodzaj lotu</h3>'+opt([['circuit','Krąg'],['departure','Wylot na trasę'],['arrival','Przylot']],xB.type,'xB.type')+
 '<h3>Pas</h3>'+opt([['','Losowy']].concat(A.r.map(function(r){return [r,r]})),xB.rwy,'xB.rwy')+
 '<h3>Pora i pogoda</h3>'+opt([['day','☀️ Dzień'],['night','🌙 Noc']],xB.tod,'xB.tod')+' '+opt([['clear','Bezchmurnie'],['cloud','Chmury']],xB.wx,'xB.wx')+
 '<h3>Twój znak wywoławczy</h3><input class="xsel" id="xCS" value="'+esc(state.simCS||'SP-KTR')+'" maxlength="6" oninput="var v=this.value.toUpperCase();if(/^SP-[A-Z]{3}$/.test(v)){state.simCS=v;save()}" placeholder="SP-KTR"><p class="muted small">Format SP-ABC. Częstotliwości i drogi kołowania są przykładowe – tylko do ćwiczeń, nie do prawdziwych lotów.</p>'+
 '<p>'+btn('✈️ Leć','xBuildFlight()','xbig')+'</p></div>'}
// --- page ---
function xTog(key,label,desc){return '<label class="xtoggle"><input type="checkbox" '+(state[key]?'checked':'')+' onchange="state.'+key+'=this.checked;save();xPageSim()"><span><b>'+label+'</b><small>'+desc+'</small></span></label>'}
function xSimTabs(){return '<div class="xseg xtabs">'+[['flights','✈️ Loty'],['builder','🛠️ Kreator'],['free','🗣️ Rozmowa'],['desc','🖼️ Obrazki']].map(function(o){return '<button class="'+(xM.tab===o[0]?'on':'')+'" onclick="xM.tab=\''+o[0]+'\';xPageSim()">'+o[1]+'</button>'}).join('')+'</div>'}
function xSimOpts(){var on=['simRand','simTraps','simTimer','simFx','simChat'].filter(function(k){return state[k]}).length;
 return '<details class="xopts"><summary>Opcje lotu <span class="muted">('+(on?'włączone: '+on:'wszystkie wyłączone')+')</span></summary>'+
 xTog('simTraps','⚠️ Pułapki','Kontroler czasem pomyli twój znak, pas albo poda niemożliwe QNH, a komunikat może zagłuszyć trzask. Wychwyć to i poproś o powtórzenie.')+
 xTog('simTimer','⏱ Na czas','Masz kilka sekund, żeby zacząć mówić – jak w prawdziwym ruchu.')+
 xTog('simFx','📻 Dźwięk radia','Szum i trzaski przy każdym komunikacie.')+
 xTog('simChat','👥 Inne samoloty','Na częstotliwości rozmawiają też inne załogi – wyłów swój znak.')+
 xTog('simRand','🎲 Losowe wartości','QNH, squawk i wiatr za każdym razem inne.')+'</details>'}
function xPageSim(){state.sim||={};
 if(typeof xF!=='undefined'&&xF&&xF.active)return xPageFreeRun();if(typeof xD!=='undefined'&&xD&&xD.active)return xPageDescRun();
 var c=xSimCur();
 if(!c){var h='<div class="hero"><h2>Symulator kokpitu</h2><p>Widzisz sytuację z kabiny, słyszysz kontrolera i mówisz właściwy komunikat.</p>'+xSimTabs()+'</div>';
  if(xM.tab==='builder'){$('main').innerHTML=h+xSimOpts()+xPageBuilder();return}
  if(xM.tab==='free'){$('main').innerHTML=h+xPageFree();return}
  if(xM.tab==='desc'){$('main').innerHTML=h+xPageDesc();return}
  var list=XSIM.filter(function(s){return !s.custom}),tot=list.length*3,got=0;list.forEach(function(s){got+=xStars((state.sim[s.id]||{}).best||0)});
  h+='<div class="panel"><div class="xseg">'+[['learn','Nauka – tekst widoczny'],['test','Sprawdzian – bez podpowiedzi']].map(function(o){return '<button class="'+(xM.mode===o[0]?'on':'')+'" onclick="xM.mode=\''+o[0]+'\';xPageSim()">'+o[1]+'</button>'}).join('')+'</div>'+xSimOpts()+'<p class="xstarsum">'+xStarStr(Math.min(3,Math.floor(got/tot*3+1e-4)))+' zebrane gwiazdki: <b>'+got+'/'+tot+'</b></p></div>';
  [1,2,3].forEach(function(l){h+='<h3 class="xlvl">'+XLVL[l]+'</h3>';list.filter(function(s){return s.lvl===l}).forEach(function(s){var r=state.sim[s.id],weak=r&&r.weak&&r.weak.length?r.weak:null;
   h+='<div class="panel xsimcard"><div class="xsimthumb">'+xScene(xSimSubV(s.steps[0].sc,s.v))+'</div><div class="xsimtx"><h3>'+esc(s.title)+'</h3><p class="muted">'+esc(s.sub)+' · '+s.steps.length+' '+xPl(s.steps.length,'krok','kroki','kroków')+'</p>'+(r?'<p class="small">'+xStarStr(xStars(r.best))+' najlepszy wynik <b>'+r.best+'%</b> · przeloty: '+r.runs+'</p>':'')+'<div class="row">'+btn(r?'Leć ponownie':'Start','xSimStart(\''+s.id+'\')','')+(weak?btn('Powtórz słabe kroki ('+weak.length+')','xSimStart(\''+s.id+'\','+JSON.stringify(weak)+')'):'')+'</div></div></div>'})});
  $('main').innerHTML=h;return}
 if(xM.done){var avg=xM.avg,stars=xStars(avg),weakNow=xM.q.filter(function(e){return typeof e!=='object'&&(xM.scores[e]||0)<85}),trapN=xM.q.filter(function(e){return typeof e==='object'}).length,trapOk=xM.q.filter(function(e){return typeof e==='object'&&(xM.scores['t'+e.t]||0)>=85}).length;
  $('main').innerHTML='<div class="hero"><h2>'+(avg>=85?'Lot zakończony ✈️':'Lądowanie zaliczone')+'</h2><p class="xbigstars">'+xStarStr(stars)+'</p><p>'+esc(c.s.title)+(xM.full?'':' · powtórka słabych kroków')+' · średnia zgodność: <b>'+avg+'%</b>'+(trapN?' · wychwycone pułapki: <b>'+trapOk+'/'+trapN+'</b>':'')+'</p></div><div class="panel">'+
   xM.q.map(function(e){var k=typeof e==='object'?'t'+e.t:e,st=typeof e==='object'?xTrapStep(xSimSubV(c.s.steps[e.t],xM.v),e.ty,c.cs):xSimSubV(c.s.steps[e],xM.v),p=xM.scores[k]||0;return '<div class="word"><span>'+(typeof e==='object'?'<span class="xtrapchip">⚠ pułapka</span> ':'')+esc(st.say)+'</span><b class="'+(p>=85?'ok':p>=60?'pt':'no')+'">'+p+'%</b></div>'}).join('')+
   '<p class="row">'+(weakNow.length&&!c.s.custom?btn('Powtórz słabe kroki ('+weakNow.length+')',"xSimStart('"+c.s.id+"',"+JSON.stringify(weakNow)+")",''):'')+btn(c.s.custom?'Nowy lot z kreatora':'Leć jeszcze raz',c.s.custom?'xM.done=false;xBuildFlight()':"xSimStart('"+c.s.id+"')",weakNow.length&&!c.s.custom?'secondary':'')+btn('Wybierz inny lot','xM.done=false;xSimExit()','secondary')+'</p></div>';return}
 var st=c.st,SR=!!xSR(),res=xM.res,locked=state.simTraps&&st.atc&&!res&&!xM.reveal,show=(xM.mode==='learn'&&!locked)||res;
 $('main').innerHTML='<div class="panel xsim"><div class="row spread"><b>'+esc(c.s.title)+'</b><span class="muted">krok '+(xM.i+1)+'/'+xM.q.length+'</span></div><div class="xprog" style="margin:8px 0 12px"><i style="width:'+Math.round(xM.i/xM.q.length*100)+'%"></i></div>'+
  '<div class="xscenebox">'+xScene(st.sc)+'</div><p class="xsit">'+esc(st.sit)+'</p><div id="xChatBox">'+xChatHTML()+'</div>'+
  (st.atc?'<div class="xatcrow"><span class="muted small">Kontroler</span><div class="xatc">'+esc(st.atc)+'</div>'+btn('▶ Odsłuchaj','xSimAtc()')+'</div>':'')+
  '<div class="xsaybox"><span class="muted small">'+(st.atc?'Ty odpowiadasz':'Ty mówisz')+'</span>'+
   (show?'<div class="xsay">'+(res?res.marks.map(function(m){return '<span class="w '+(m.ok?'ok':m.part?'pt':'no')+'">'+esc(m.w)+'</span>'}).join(' '):esc(st.say))+'</div>'+btn('🔊 Posłuchaj wzoru','xSimModel()'):
    locked&&xM.mode==='learn'?'<div class="xsay muted">⚠️ Pułapki włączone – sprawdź, czy komunikat kontrolera ma sens. Wzór zobaczysz po odpowiedzi.</div>'+btn('Pokaż wzór','xM.reveal=true;xPageSim()'):
    (xM.hint?'<div class="xsay xhint">'+xSimHint(st.say)+'</div>':'<div class="xsay muted">Sprawdzian: powiedz komunikat bez podpowiedzi.</div>'+btn('💡 Podpowiedź','xM.hint=true;xPageSim()')))+
   (state.simTimer&&!res?'<div class="xtimer2"><i id="xTbar" style="width:100%"></i></div><div id="xTtxt" class="muted small">Czekaj na kontrolera…</div>':'')+'</div>'+
  (st.tip&&((xM.mode==='learn'&&!locked)||res)?'<details class="xtip"'+(res&&(res.score<85||c.trap)?' open':'')+'><summary>'+(c.trap&&res?'To była pułapka!':'Dlaczego tak?')+'</summary><p>'+esc(st.tip)+'</p></details>':'')+
  (res?'<div class="note"><b>'+(res.score>=85?'✓ Świetnie – '+res.score+'%':res.score>=60?'Prawie – '+res.score+'%':'Spróbuj jeszcze raz – '+res.score+'%')+'</b>'+(res.late?' <span class="xtrapchip">⏱ za wolno – maks. 70%</span>':'')+'<br><small>Usłyszałem: „'+esc(res.text)+'”</small>'+(res.score<85?'<br><small>Czerwone słowa pominąłeś lub przekręciłeś.</small>':'')+'</div><p class="row">'+btn(xM.i+1<xM.q.length?'Dalej ▶':'Zakończ lot','xSimNext()','')+btn('Powtórz krok','xSimRetry()')+'</p>':
   (SR?'<div style="text-align:center"><button id="xMicBtn" class="xmic" onclick="xSimTStop();xMic(\'xMicBtn\',\'xSimAns\',xSimCheckAlts)" aria-label="Mów">🎤</button><div id="xMicMsg" class="muted small">Stuknij i powiedz komunikat</div></div>':'<p id="xMicMsg" class="muted small">Ta przeglądarka nie rozpoznaje mowy – wpisz komunikat.</p>')+
   '<textarea id="xSimAns" class="xans" style="min-height:64px" oninput="xSimTStop()" placeholder="'+(SR?'…albo wpisz tutaj':'Wpisz komunikat')+'"></textarea><p class="row spread">'+btn('Sprawdź','xSimCheck()','')+'<span class="row">'+btn('Pomiń','xSimNext()')+btn('Wyjdź','xSimExit()')+'</span></p>')+'</div>'}
var xRM8=renderMain;renderMain=function(){if(page!=='sim'){xM.tok=(xM.tok||0)+1;xHissOff();clearInterval(xM.tInt)}xRM8()};
// progress page: simulator summary
var xProgress1=progress;progress=function(){xProgress1();state.sim||={};var rows=XSIM.filter(function(s){return !s.custom}).map(function(s){var r=state.sim[s.id];return '<div class="word"><span>'+esc(s.title)+'</span><b>'+(r?xStarStr(xStars(r.best))+' '+r.best+'%':'<span class="muted">jeszcze nie</span>')+'</b></div>'}).join('');
 $('main').insertAdjacentHTML('beforeend','<div class="panel" style="margin-top:15px"><h3>🛩️ Symulator kokpitu</h3>'+rows+'<p>'+btn('Otwórz symulator',"navigate('sim')",'')+'</p></div>')};
// ===== Free conversation with ATC + picture description (ICAO-style speaking) =====
var XFREE=[
 {id:'bird',sc:{k:'climb',birds:1,i:{ias:80,alt:1400,hdg:250,com:'118.100',stby:'121.805'}},atc:'SP-KTR, Krakow Tower, say nature of your problem.',sit:'Po starcie uderzyłeś w ptaka. Szyba jest pęknięta, silnik pracuje normalnie. Chcesz wrócić i wylądować.',g:[['uderzenie ptaka','bird'],['szyba','windscreen|windshield|window|glass'],['pęknięta / uszkodzona','crack|broken|damage'],['silnik pracuje normalnie','engine'],['powrót / lądowanie','return|land|back|come back']],model:'SP-KTR, we had a bird strike after take-off, the windscreen is cracked but the engine is running normally. Request to return and land.'},
 {id:'storm',sc:{k:'cruise',wx:'storm',i:{ias:100,alt:3000,hdg:90,com:'128.880',stby:'119.450'}},atc:'SP-KTR, describe the weather ahead of you.',sit:'Przed tobą burza z piorunami, ciemne chmury, ulewny deszcz, widzialność spada. Chcesz ominąć ją od północy.',g:[['burza / pioruny','thunder|storm|lightning|cumulonimbus|\\bcb\\b'],['deszcz','rain|shower'],['chmury','cloud'],['widzialność','visib'],['ominięcie od północy','north']],model:'SP-KTR, there is a thunderstorm ahead with dark clouds, lightning and heavy rain, visibility is decreasing. Request to deviate north of the storm.'},
 {id:'sick',sc:{k:'cruise',i:{ias:105,alt:3500,hdg:200,com:'118.100',stby:'121.805'}},atc:'SP-KTR, say nature of the medical problem.',sit:'Pasażer (ok. 60 lat) zemdlał, oddycha, ale nie reaguje. Po wylądowaniu potrzebna jest karetka.',g:[['pasażer','passenger'],['nieprzytomny / zemdlał','unconscious|faint|passed out|not respond|collaps'],['oddycha','breath'],['wiek ok. 60','60'],['karetka / pomoc medyczna','ambulance|medical|doctor|paramedic']],model:'SP-KTR, one passenger, about 60 years old, has fainted. He is breathing but not responding. Request an ambulance on arrival.'},
 {id:'fuel',sc:{k:'cruise',i:{ias:100,alt:2500,hdg:40,com:'119.450',stby:'121.500'}},atc:'SP-KTR, say fuel remaining and endurance.',sit:'W zbiornikach masz 40 litrów paliwa. Wystarczy na 1 godzinę i 20 minut lotu.',g:[['40 litrów','\\b40\\b'],['litry','lit'],['1 godzina','\\b1\\b.{0,6}hour|one hour|hour'],['20 minut','\\b20\\b.{0,8}min']],model:'SP-KTR, fuel remaining 40 litres, endurance 1 hour 20 minutes.'},
 {id:'whereami',sc:{k:'lost',i:{ias:100,alt:2500,hdg:180,com:'119.450',stby:'121.500'}},atc:'SP-KTR, say what you can see below you.',sit:'Pod sobą widzisz dużą rzekę i most kolejowy, po prawej miasto z dwoma kominami. Lecisz kursem 180 na 2500 ft.',g:[['rzeka','river'],['most','bridge'],['kolej','rail|train'],['miasto po prawej','town|city'],['kominy','chimne|stack'],['kurs 180','180'],['2500 ft','2500']],model:'SP-KTR, I can see a large river with a railway bridge below me, and a town with two chimneys on my right. Heading 180, 2500 feet.'},
 {id:'deer',sc:{k:'final',deer:1,vehicle:1,papi:'wwrr',i:{ias:68,alt:500,hdg:250,com:'118.100',stby:'121.805'}},atc:'SP-KTR, say again, what do you see on the runway?',sit:'Na pasie widzisz sarnę i pojazd obsługi lotniska. Odchodzisz na drugi krąg.',g:[['zwierzę / sarna','deer|animal'],['pojazd','vehicle|car|truck'],['na pasie','runway'],['odejście na drugi krąg','go around|going around|goaround']],model:'SP-KTR, there is a deer and an airport vehicle on the runway. Going around.'},
 {id:'oil',sc:{k:'taxi',rwy:'25',hp:'A1',i:{ias:0,alt:790,hdg:250,com:'121.805',stby:'118.100'}},atc:'SP-KTR, say reason for the delay.',sit:'Na miejscu oczekiwania zapaliła się kontrolka niskiego ciśnienia oleju. Chcesz wrócić na płytę i sprawdzić silnik.',g:[['ciśnienie oleju','oil'],['kontrolka / ostrzeżenie','light|warning|indication|low'],['powrót na płytę','apron|stand|parking|return|back'],['sprawdzenie silnika','check|inspect|look at'],['silnik','engine']],model:'SP-KTR, we have a low oil pressure warning light. Request to taxi back to the apron to check the engine.'},
 {id:'alt',sc:{k:'cruise',wx:'cloud',i:{ias:100,alt:3000,hdg:90,com:'128.880',stby:'118.425'}},atc:'SP-KTR, confirm your intentions.',sit:'Masz awarię alternatora. Akumulator wystarczy na ok. 30 minut. Chcesz lądować na najbliższym lotnisku – w Poznaniu.',g:[['alternator / prąd','alternator|electric|generator'],['akumulator','battery'],['30 minut','\\b30\\b'],['lądowanie w Poznaniu','poznan|nearest'],['zamiar: lądowanie','land|divert']],model:'SP-KTR, we have an alternator failure, the battery will last about 30 minutes. We intend to land at Poznan, the nearest airfield.'},
 {id:'ice',sc:{k:'cruise',wx:'snow',i:{ias:95,alt:4000,hdg:300,com:'128.880',stby:'118.425'}},atc:'SP-KTR, report flight conditions.',sit:'Na skrzydłach osadza się lód, temperatura –2°C, lecisz w chmurze na 4000 ft. Chcesz zejść do 2500 ft, gdzie jest cieplej.',g:[['oblodzenie','ice|icing'],['w chmurze','cloud|imc'],['temperatura –2','minus 2|-2|2 degrees|two degrees'],['zniżanie','descen|lower|down'],['2500 ft','2500']],model:'SP-KTR, we are in cloud at 4000 feet with ice building up on the wings, outside temperature minus 2 degrees. Request descent to 2500 feet.'},
 {id:'door',sc:{k:'climb',i:{ias:75,alt:1300,hdg:250,com:'118.100',stby:'121.805'}},atc:'SP-KTR, say problem.',sit:'W czasie wznoszenia otworzyły się drzwi pasażera. Samolot leci normalnie i jest sterowny. Chcesz wrócić i wylądować.',g:[['drzwi','door'],['otwarte','open'],['samolot sterowny / normalnie','control|normal|ok|fine|stable'],['powrót i lądowanie','return|land|back']],model:'SP-KTR, the passenger door has opened in the climb. The aircraft is controllable and flying normally. Request to return and land.'}
];
var XDESC=[
 {id:'storm',sc:{k:'apron',wx:'storm',i:{ias:0,alt:790,hdg:250,com:'121.805',stby:'118.100'}},sit:'Burza nad lotniskiem',g:[['burza','storm|thunder|lightning'],['chmury','cloud'],['deszcz','rain'],['ryzyko (turbulencja, uskok wiatru, grad)','turbulen|wind shear|windshear|hail|danger|risk'],['decyzja (czekam / odwołuję / opóźniam)','wait|delay|cancel|postpone|not take off|stay']],model:'I can see a thunderstorm over the airport. There are dark cumulonimbus clouds, lightning and heavy rain. It would be dangerous to take off because of turbulence, wind shear and possibly hail. I would wait on the ground until the storm has passed.'},
 {id:'birds',sc:{k:'lineup',birds:1,rwy:'25',i:{ias:0,alt:790,hdg:250,com:'118.100',stby:'121.805'}},sit:'Ptaki nad pasem przed startem',g:[['ptaki','bird|flock'],['pas / przed samolotem','runway|ahead|front'],['ryzyko zderzenia / silnik / szyba','strike|collision|hit|engine|windscreen'],['informacja do wieży','tower|inform|report|tell'],['czekanie','wait|hold|delay']],model:'I am lined up on runway 25 and I can see a large flock of birds over the runway ahead. A bird strike could damage the engine or the windscreen. I would inform the tower and wait until the birds have gone.'},
 {id:'fog',sc:{k:'final',wx:'fog',papi:'wwrr',i:{ias:70,alt:900,hdg:250,com:'118.100',stby:'121.805'}},sit:'Mgła na podejściu',g:[['mgła','fog|mist'],['słaba widzialność','visib|cannot see|can\'t see|hardly'],['pas niewidoczny','runway'],['odejście / lotnisko zapasowe','go around|divert|alternate|another airport'],['przepisy VFR','vfr|minim']],model:'I am on final approach but there is thick fog and the visibility is very poor. I can hardly see the runway, so it is below VFR minima. I would go around and divert to an alternate airport with better weather.'},
 {id:'snow',sc:{k:'taxi',wx:'snow',rwy:'25',hp:'A1',i:{ias:0,alt:790,hdg:250,com:'121.805',stby:'118.100'}},sit:'Śnieg na drodze kołowania',g:[['śnieg','snow'],['ślisko / hamowanie','slippery|braking|ice|icy|contamin'],['powoli','slow|careful'],['odladzanie / oblodzenie','de-ic|deic|ice|icing|frost'],['raport o stanie pasa','runway condition|report|braking action']],model:'It is snowing and the taxiway is covered with snow, so it is slippery and braking action may be poor. I would taxi slowly and carefully, check the wings for ice and ask the tower for the runway condition report before departure.'},
 {id:'deer',sc:{k:'final',deer:1,papi:'wwrr',i:{ias:68,alt:500,hdg:250,com:'118.100',stby:'121.805'}},sit:'Zwierzę na pasie podczas podejścia',g:[['zwierzę','deer|animal'],['na pasie','runway'],['odejście na drugi krąg','go around|going around'],['informacja do wieży','tower|inform|report|tell'],['zagrożenie','collision|danger|hit|accident']],model:'I am on short final and there is a deer on the runway. Landing would be dangerous because I could hit the animal. I would go around immediately and inform the tower so they can clear the runway.'},
 {id:'night',sc:{k:'final',night:1,papi:'wwwr',i:{ias:72,alt:1000,hdg:250,com:'118.100',stby:'121.805'}},sit:'Nocne podejście – PAPI: 3 białe, 1 czerwona',g:[['noc','night|dark'],['światła pasa','light'],['PAPI','papi'],['trochę za wysoko','high|above'],['korekta (zniżanie, moc)','descend|reduce|power|correct|steeper']],model:'This is a night approach. I can see the runway edge lights and the green threshold lights. The PAPI shows three white and one red light, so I am slightly too high. I would reduce power a little and descend to get back on the correct glide path.'},
 {id:'smoke',sc:{k:'smoke',i:{ias:100,alt:2500,hdg:360,com:'118.100',stby:'121.805',xpdr:'7700'}},sit:'Dym w kabinie',g:[['dym','smoke'],['kabina','cabin|cockpit'],['MAYDAY / sytuacja awaryjna','mayday|emergency'],['lista kontrolna / wyłączenie','checklist|switch off|turn off|master|vents|ventilat'],['najbliższe lądowanie','land|nearest|immediate']],model:'There is smoke in the cockpit, which is a real emergency. I would declare MAYDAY, follow the smoke checklist, switch off the electrical equipment and open the vents, and land at the nearest airport as soon as possible.'},
 {id:'traffic',sc:{k:'traffic',i:{ias:105,alt:3500,hdg:110,com:'128.880',stby:'118.425'}},sit:'Inny samolot blisko na tej samej wysokości',g:[['inny samolot','aircraft|traffic|plane'],['pozycja (godzina, odległość)','o\'?clock|right|left|mile'],['ta sama wysokość / blisko','same|level|close|near'],['unik (zakręt, zniżanie)','turn|avoid|descend|climb|evasive'],['informacja do kontrolera','atc|controller|inform|report']],model:'I can see another aircraft at my 2 o\'clock, quite close and at about the same level. There is a risk of collision. I would turn away to avoid it and report the traffic to the controller.'}
];
function xTalkScore(text,g,cs){var raw=String(text||'').toLowerCase(),n=xNorm(text),groups=g.concat(cs?[['znak wywoławczy','ktr|k t r|kilo tango romeo']]:[]);
 var res=groups.map(function(x){var re=new RegExp(x[1],'i');return {l:x[0],ok:re.test(raw)||re.test(n)}});var hit=res.filter(function(r){return r.ok}).length;return {items:res,score:Math.round(hit/res.length*100),words:raw.split(/\s+/).filter(Boolean).length}}
// long, continuous dictation that appends to the text box
var xRecL=null;
function xMicLong(btnId,areaId){var SR=xSR();if(!SR)return;var b=$(btnId);if(xRecL){try{xRecL.stop()}catch(e){}return}
 var r=new SR();r.lang='en-GB';r.interimResults=true;r.continuous=true;var base=($(areaId)||{}).value||'';try{speechSynthesis.cancel()}catch(e){}
 r.onresult=function(ev){var t='';for(var i=0;i<ev.results.length;i++)t+=ev.results[i][0].transcript+' ';var a=$(areaId);if(a)a.value=(base?base.trim()+' ':'')+t.trim()};
 r.onerror=function(ev){var m=$('xMicMsg');if(m)m.textContent=ev.error==='not-allowed'?'Brak zgody na mikrofon – wpisz odpowiedź.':'Rozpoznawanie mowy przerwane – stuknij ponownie albo wpisz.'};
 r.onend=function(){xRecL=null;var bb=$(btnId);if(bb){bb.classList.remove('on');bb.textContent='🎤'}};xRecL=r;try{r.start();if(b){b.classList.add('on');b.textContent='■'}}catch(e){xRecL=null}}
function xMicLongStop(){if(xRecL){try{xRecL.abort()}catch(e){}xRecL=null}}
var xF={active:false},xD={active:false};
function xPageFree(){state.talkStats||={};var done=state.talkStats.freeIds||{};
 return '<div class="panel"><h2>Wolna rozmowa z kontrolerem</h2><p class="muted">Kontroler zadaje nietypowe pytanie. Nie ma gotowej frazy – odpowiadasz własnymi słowami, a aplikacja sprawdza, czy przekazałeś najważniejsze informacje. Tak wygląda część egzaminu ICAO.</p></div>'+
 XFREE.map(function(f,i){var d=done[f.id];return '<div class="panel xsimcard"><div class="xsimthumb">'+xScene(f.sc)+'</div><div class="xsimtx"><h3>'+esc(f.atc.replace(/^SP-KTR, (Krakow Tower, )?/,''))+'</h3><p class="muted small">'+esc(f.sit)+'</p>'+(d!=null?'<p class="small">Najlepiej: <b>'+d+'%</b></p>':'')+btn(d!=null?'Jeszcze raz':'Odpowiedz','xFreeStart('+i+')','')+'</div></div>'}).join('')}
function xFreeStart(i){xF={active:true,i:i,res:null};xACtx();xPageSim();window.scrollTo(0,0);setTimeout(function(){xRadio(xRadioSpeak(XFREE[i].atc),{})},400)}
function xFreeCheck(){var f=XFREE[xF.i],t=($('xFAns')||{}).value||'';if(!t.trim()){$('xMicMsg').textContent='Najpierw powiedz albo wpisz odpowiedź.';return}xMicLongStop();xF.res=xTalkScore(t,f.g,true);xF.res.text=t;
 state.talkStats||={};state.talkStats.free=(state.talkStats.free||0)+1;var d=state.talkStats.freeIds||(state.talkStats.freeIds={});d[f.id]=Math.max(d[f.id]||0,xF.res.score);markAct('m');save();xPageSim()}
function xPageFreeRun(){var f=XFREE[xF.i],r=xF.res,SR=!!xSR();
 $('main').innerHTML='<div class="panel xsim"><div class="row spread"><b>🗣️ Wolna rozmowa</b><span class="muted">'+(xF.i+1)+'/'+XFREE.length+'</span></div><div class="xscenebox" style="margin-top:10px">'+xScene(f.sc)+'</div><p class="xsit">'+esc(f.sit)+'</p>'+
 '<div class="xatcrow"><span class="muted small">Kontroler</span><div class="xatc">'+esc(f.atc)+'</div>'+btn('▶ Odsłuchaj',"xRadio(xRadioSpeak(XFREE[xF.i].atc),{})")+'</div>'+
 (r?'<div class="xsaybox"><span class="muted small">Twoja odpowiedź · '+r.words+' słów</span><p>„'+esc(r.text)+'”</p><ul class="xcheck">'+r.items.map(function(x){return '<li class="'+(x.ok?'ok':'no')+'">'+(x.ok?'✓ ':'✗ ')+esc(x.l)+'</li>'}).join('')+'</ul></div><div class="note"><b>'+(r.score>=80?'✓ Kontroler wie wszystko, co trzeba – '+r.score+'%':r.score>=50?'Część informacji przekazana – '+r.score+'%':'Brakuje ważnych informacji – '+r.score+'%')+'</b></div>'+
  '<details class="xtip" open><summary>Przykładowa odpowiedź</summary><p>'+esc(f.model)+'</p>'+btn('🔊 Posłuchaj',"xRadio(XFREE[xF.i].model.replace(/SP-KTR/g,'Sierra Papa Kilo Tango Romeo'),{rate:.9})")+'</details><p class="row">'+(xF.i+1<XFREE.length?btn('Następne pytanie ▶','xFreeStart('+(xF.i+1)+')',''):'')+btn('Spróbuj jeszcze raz','xF.res=null;xPageSim()')+btn('Lista pytań','xF={active:false};xPageSim()','secondary')+'</p>':
 '<div class="xsaybox"><span class="muted small">Odpowiedz własnymi słowami (po angielsku). Zacznij od znaku wywoławczego.</span>'+(SR?'<div style="text-align:center;margin-top:8px"><button id="xMicBtn" class="xmic" onclick="xMicLong(\'xMicBtn\',\'xFAns\')" aria-label="Mów">🎤</button><div id="xMicMsg" class="muted small">Stuknij, mów, stuknij ■ żeby skończyć</div></div>':'<p id="xMicMsg" class="muted small">Wpisz odpowiedź.</p>')+'<textarea id="xFAns" class="xans" placeholder="SP-KTR, …"></textarea></div><p class="row spread">'+btn('Sprawdź','xFreeCheck()','')+btn('Wyjdź','xMicLongStop();xF={active:false};xPageSim()')+'</p>')+'</div>'}
function xPageDesc(){state.talkStats||={};var done=state.talkStats.descIds||{};
 return '<div class="panel"><h2>Opisz obrazek</h2><p class="muted">Na egzaminie ICAO dostajesz zdjęcie i opisujesz sytuację. Powiedz: co widzisz, co może się stać i co zrobisz jako pilot. Mów co najmniej 30–40 sekund.</p></div>'+
 XDESC.map(function(d,i){var b=done[d.id];return '<div class="panel xsimcard"><div class="xsimthumb">'+xScene(d.sc)+'</div><div class="xsimtx"><h3>'+esc(d.sit)+'</h3>'+(b!=null?'<p class="small">Najlepiej: <b>'+b+'%</b></p>':'')+btn(b!=null?'Opisz jeszcze raz':'Opisz','xDescStart('+i+')','')+'</div></div>'}).join('')}
function xDescStart(i){xD={active:true,i:i,res:null,t0:Date.now()};xPageSim();window.scrollTo(0,0)}
function xDescCheck(){var d=XDESC[xD.i],t=($('xDAns')||{}).value||'';if(!t.trim()){$('xMicMsg').textContent='Najpierw powiedz albo wpisz opis.';return}xMicLongStop();xD.res=xTalkScore(t,d.g,false);xD.res.text=t;
 state.talkStats||={};state.talkStats.desc=(state.talkStats.desc||0)+1;var m=state.talkStats.descIds||(state.talkStats.descIds={});m[d.id]=Math.max(m[d.id]||0,xD.res.score);markAct('m');save();xPageSim()}
function xPageDescRun(){var d=XDESC[xD.i],r=xD.res,SR=!!xSR();
 var lenMsg=r?(r.words>=50?'Świetna długość wypowiedzi.':r.words>=25?'Dobra długość – spróbuj dodać szczegóły (dlaczego? co dalej?).':'Za krótko – na egzaminie mów pełnymi zdaniami, co najmniej 3–4 zdania.'):'';
 $('main').innerHTML='<div class="panel xsim"><div class="row spread"><b>🖼️ Opisz obrazek</b><span class="muted">'+(xD.i+1)+'/'+XDESC.length+'</span></div><div class="xscenebox" style="margin-top:10px">'+xScene(d.sc)+'</div>'+
 '<div class="xatc" style="margin-top:12px">Describe what you can see. What could happen next? What would you do as the pilot?</div><p class="muted small">Podpowiedź: '+esc(d.sit)+'</p>'+
 (r?'<div class="xsaybox"><span class="muted small">Twój opis · '+r.words+' słów</span><p>„'+esc(r.text)+'”</p><ul class="xcheck">'+r.items.map(function(x){return '<li class="'+(x.ok?'ok':'no')+'">'+(x.ok?'✓ ':'✗ ')+esc(x.l)+'</li>'}).join('')+'</ul></div><div class="note"><b>Treść: '+r.score+'%</b><br><small>'+lenMsg+'</small></div>'+
  '<details class="xtip" open><summary>Przykładowy opis</summary><p>'+esc(d.model)+'</p>'+btn('🔊 Posłuchaj','xTTS(XDESC[xD.i].model,{rate:.9})')+'</details><p class="row">'+(xD.i+1<XDESC.length?btn('Następny obrazek ▶','xDescStart('+(xD.i+1)+')',''):'')+btn('Spróbuj jeszcze raz','xD.res=null;xPageSim()')+btn('Lista obrazków','xD={active:false};xPageSim()','secondary')+'</p>':
 '<div class="xsaybox">'+(SR?'<div style="text-align:center"><button id="xMicBtn" class="xmic" onclick="xMicLong(\'xMicBtn\',\'xDAns\')" aria-label="Mów">🎤</button><div id="xMicMsg" class="muted small">Stuknij, opisz obrazek, stuknij ■ żeby skończyć</div></div>':'<p id="xMicMsg" class="muted small">Wpisz opis.</p>')+'<textarea id="xDAns" class="xans" placeholder="I can see…"></textarea></div><p class="row spread">'+btn('Sprawdź','xDescCheck()','')+btn('Wyjdź','xMicLongStop();xD={active:false};xPageSim()')+'</p>')+'</div>'}
var xRM9=renderMain;renderMain=function(){if(page!=='sim')xMicLongStop();xRM9()};
// ===== Weather: ATIS listening, METAR & TAF decoding =====
var XICAO=['EPKK','EPWA','EPGD','EPKT','EPPO','EPWR','EPRZ'];
var XWXP={'-SHRA':['lekki przelotny deszcz','light rain showers'],'RA':['deszcz','rain'],'+RA':['silny deszcz','heavy rain'],'TSRA':['burza z deszczem','thunderstorm with rain'],'BR':['zamglenie','mist'],'FG':['mgła','fog'],'-SN':['lekki śnieg','light snow'],'DZ':['mżawka','drizzle'],'-RA':['lekki deszcz','light rain']};
var XCOV={FEW:['1–2/8 nieba (nieliczne)','few'],SCT:['3–4/8 nieba (rozproszone)','scattered'],BKN:['5–7/8 nieba (poprzerywane)','broken'],OVC:['8/8 nieba (całkowite)','overcast']};
var XVISL={9999:'10 km lub więcej',6000:'6 km',4000:'4000 m',2000:'2000 m',800:'800 m',300:'300 m'};
function xRnd(a,b){return a+Math.floor(Math.random()*(b-a+1))}
function xP2(n){return String(n).padStart(2,'0')}
function xTmp(t){return (t<0?'M':'')+xP2(Math.abs(t))}
function xGenWx(){var ai=xRnd(0,XAPT.length-1),A=XAPT[ai],type=xPick(['fair','fair','shower','mist','fog','storm','snow']),d=new Date(),day=d.getUTCDate(),hh=d.getUTCHours(),mm=xPick([0,20,30,50]),R=xPick(A.r),rh=+R*10;
 var w={ai:ai,A:A,icao:XICAO[ai],type:type,day:day,hh:hh,mm:mm,R:R,wd:((Math.round((rh+xRnd(-30,30))/10)*10)+360)%360||360,ws:xRnd(3,14),g:0,vrb:false,vis:9999,wx:'',cl:[],cavok:false,t:0,td:0,q:xRnd(998,1030),trend:'NOSIG'};
 if(type==='fair'){if(Math.random()<.5){w.cavok=true}else w.cl=[['FEW',xRnd(25,45)]];w.t=xRnd(8,24);w.td=w.t-xRnd(4,10)}
 if(type==='shower'){w.vis=xPick([9999,6000]);w.wx='-SHRA';w.cl=[['SCT',xRnd(18,30)],['BKN',xRnd(40,60)]];w.t=xRnd(8,18);w.td=w.t-xRnd(2,5);w.trend='TEMPO 4000 SHRA'}
 if(type==='mist'){w.vis=xPick([4000,2000]);w.wx='BR';w.cl=[['BKN',xRnd(6,12)]];w.ws=xRnd(2,6);w.t=xRnd(3,12);w.td=w.t-1;w.trend='BECMG 6000'}
 if(type==='fog'){w.vis=xPick([800,300]);w.wx='FG';w.cl=[['OVC',xRnd(2,4)]];w.vrb=true;w.ws=xRnd(1,3);w.t=xRnd(-2,8);w.td=w.t;w.trend='NOSIG'}
 if(type==='storm'){w.vis=xPick([6000,4000]);w.wx='TSRA';w.cl=[['FEW',xRnd(25,35),'CB'],['BKN',xRnd(40,60)]];w.ws=xRnd(10,18);w.g=w.ws+xRnd(10,15);w.t=xRnd(18,28);w.td=w.t-xRnd(3,7);w.trend='TEMPO 2000 +TSRA'}
 if(type==='snow'){w.vis=xPick([4000,2000]);w.wx='-SN';w.cl=[['OVC',xRnd(8,15)]];w.t=xRnd(-6,0);w.td=w.t-xRnd(1,3);w.trend='NOSIG'}
 w.L=xPick(XATIS_L);return w}
function xMetar(w){var s='METAR '+w.icao+' '+xP2(w.day)+xP2(w.hh)+xP2(w.mm)+'Z '+(w.vrb?'VRB':String(w.wd).padStart(3,'0'))+xP2(w.ws)+(w.g?'G'+xP2(w.g):'')+'KT ';
 if(w.cavok)s+='CAVOK ';else{s+=String(w.vis).padStart(4,'0')+' '+(w.wx?w.wx+' ':'')+w.cl.map(function(c){return c[0]+String(c[1]).padStart(3,'0')+(c[2]||'')}).join(' ')+' '}
 return s+xTmp(w.t)+'/'+xTmp(w.td)+' Q'+w.q+' '+w.trend}
function xAtisText(w){var vis=w.vis===9999?'10 kilometres or more':w.vis>=1000?(w.vis/1000)+' thousand metres':w.vis+' metres';
 var sky=w.cavok?'CAVOK':'visibility '+vis+', '+(w.wx?XWXP[w.wx][1]+', ':'')+'clouds '+w.cl.map(function(c){return XCOV[c[0]][1]+' '+(c[1]*100)+' feet'+(c[2]?' cumulonimbus':'')}).join(', ');
 var tr={NOSIG:'no significant change'}[w.trend]||(w.trend.indexOf('TEMPO')===0?'temporarily '+(w.wx==='TSRA'?'thunderstorm':'rain showers'):'becoming visibility 6 kilometres');
 return w.A.a+' information '+w.L+', time '+xP2(w.hh)+xP2(w.mm)+', runway in use '+w.R+', wind '+(w.vrb?'variable':String(w.wd).padStart(3,'0')+' degrees')+' '+w.ws+' knots'+(w.g?' gusting '+w.g+' knots':'')+', '+sky+', temperature '+(w.t<0?'minus '+(-w.t):w.t)+', dew point '+(w.td<0?'minus '+(-w.td):w.td)+', QNH '+w.q+', '+tr+'. Acknowledge information '+w.L+' on first contact.'}
function xAtisSpeak(t){return xRadioSpeak(t.replace(/time (\d{4})/,function(_,n){return 'time '+xSayD(n)}).replace(/temperature (\d+)/,function(_,n){return 'temperature '+n.split('').map(function(c){return XD[c]}).join(' ')}).replace(/dew point (\d+)/,function(_,n){return 'dew point '+n.split('').map(function(c){return XD[c]}).join(' ')}).replace(/minus (\d+)/g,function(_,n){return 'minus '+n.split('').map(function(c){return XD[c]}).join(' ')}).replace(/(\d+) thousand metres/,function(_,n){return XD[n]+' thousand metres'}).replace(/(\d{3}) metres/,function(_,n){return XD[n.charAt(0)]+' hundred metres'}).replace(/ (\d{1,2}) knots/g,function(_,n){return ' '+(n.length>1?xSayD(n):XD[n])+' knots'}))}
// --- METAR questions ---
function xShuf(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a}
function xMcq(q,ok,wrong){var o=[ok];wrong.forEach(function(w){if(o.indexOf(w)<0&&o.length<4)o.push(w)});return {q:q,ok:ok,opts:xShuf(o)}}
function xMetarQs(w){var Q=[],wdS=String(w.wd).padStart(3,'0');
 Q.push(xMcq('Kiedy wydano raport?',w.day+'. dzień miesiąca, '+xP2(w.hh)+':'+xP2(w.mm)+' UTC',[w.day+'. dzień, '+xP2(w.hh)+':'+xP2(w.mm)+' czasu lokalnego',xP2(w.hh)+'. dzień, '+xP2(w.day)+':'+xP2(w.mm)+' UTC',w.day+'. dzień, '+xP2(w.mm)+':'+xP2(w.hh)+' UTC']));
 Q.push(xMcq('Jaki jest wiatr?',(w.vrb?'zmienny':'z kierunku '+wdS+'°')+', '+w.ws+' kt'+(w.g?', w porywach '+w.g+' kt':''),[(w.vrb?'z kierunku 360°':'z kierunku '+String((w.wd+180)%360||360).padStart(3,'0')+'°')+', '+w.ws+' kt','z kierunku '+wdS+'°, '+w.ws+' m/s',(w.vrb?'zmienny':'z kierunku '+wdS+'°')+', '+(w.ws*10)+' kt']));
 if(w.cavok)Q.push(xMcq('Co oznacza CAVOK?','widzialność 10 km lub więcej, brak chmur poniżej 5000 ft i CB, brak zjawisk',['całkowite zachmurzenie','widzialność poniżej 5 km','lotnisko zamknięte']));
 else{Q.push(xMcq('Jaka jest widzialność?',XVISL[w.vis],Object.keys(XVISL).filter(function(k){return +k!==w.vis}).map(function(k){return XVISL[k]}).slice(0,4)));
  if(w.wx)Q.push(xMcq('Co oznacza „'+w.wx+'”?',XWXP[w.wx][0],Object.keys(XWXP).filter(function(k){return k!==w.wx}).map(function(k){return XWXP[k][0]})));
  var c=w.cl[w.cl.length-1];Q.push(xMcq('Co oznacza „'+c[0]+String(c[1]).padStart(3,'0')+'”?',XCOV[c[0]][0]+', podstawa '+(c[1]*100)+' ft',[XCOV[c[0]][0]+', podstawa '+(c[1]*10)+' ft',XCOV[c[0]][0]+', podstawa '+(c[1]*1000)+' ft',XCOV[c[0]==='OVC'?'FEW':'OVC'][0]+', podstawa '+(c[1]*100)+' ft']))}
 Q.push(xMcq('Temperatura i punkt rosy?',w.t+'°C, punkt rosy '+w.td+'°C',[(-w.t)+'°C, punkt rosy '+(-w.td)+'°C',w.td+'°C, punkt rosy '+w.t+'°C',w.t+'°F, punkt rosy '+w.td+'°F']));
 Q.push(xMcq('Jakie jest QNH?',w.q+' hPa',[(w.q+10)+' hPa',String(w.q).split('').reverse().join('')+' hPa',w.q+' inHg']));
 Q.push(xMcq('Co oznacza końcówka „'+w.trend+'”?',w.trend==='NOSIG'?'brak istotnych zmian w ciągu najbliższych 2 godzin':w.trend.indexOf('TEMPO')===0?'okresowo (krótko) możliwe pogorszenie':'pogoda stopniowo się zmieni (poprawi)',['brak sygnału z lotniska','prognoza na 24 godziny','lotnisko bez kontroli ruchu']));
 return xShuf(Q).slice(0,5)}
// --- TAF ---
function xGenTaf(){var w=xGenWx(),d=w.day,d2=d+1,v=xPick([[12,12],[6,6]]),t1=(v[0]+xRnd(2,4))%24,t2=t1+xRnd(3,5),b1=xRnd(0,3),p1=b1+xRnd(1,3);
 var s='TAF '+w.icao+' '+xP2(d)+xP2((v[0]+23-1)%24)+'00Z '+xP2(d)+xP2(v[0])+'/'+xP2(d2)+xP2(v[1])+' '+String(w.wd).padStart(3,'0')+xP2(w.ws)+'KT 9999 SCT0'+xRnd(30,45)+' TEMPO '+xP2(d)+xP2(t1)+'/'+xP2(d)+xP2(t2)+' 4000 -SHRA BKN014 BECMG '+xP2(d2)+xP2(b1)+'/'+xP2(d2)+xP2(b1+2)+' VRB03KT 2000 BR PROB30 '+xP2(d2)+xP2(p1)+'/'+xP2(d2)+xP2(p1+3)+' 0400 FG';
 var Q=[xMcq('Okres ważności prognozy?','od '+d+'. dnia '+xP2(v[0])+':00 do '+d2+'. dnia '+xP2(v[1])+':00 UTC',['od '+xP2(v[0])+':00 do '+xP2(v[1])+':00 tego samego dnia','od '+d+'. do '+d2+'. dnia, cały czas lokalny','tylko na najbliższe 2 godziny']),
  xMcq('Co prognozuje „TEMPO '+xP2(d)+xP2(t1)+'/'+xP2(d)+xP2(t2)+' 4000 -SHRA BKN014”?','okresowo między '+xP2(t1)+' a '+xP2(t2)+' UTC: widzialność 4000 m, lekki przelotny deszcz, 5–7/8 chmur na 1400 ft',['przez cały dzień: widzialność 4 km i deszcz','od '+xP2(t1)+' UTC na stałe: śnieg i chmury na 14000 ft','okresowo: burza i chmury na 140 ft']),
  xMcq('Co oznacza „BECMG '+xP2(d2)+xP2(b1)+'/'+xP2(d2)+xP2(b1+2)+' VRB03KT 2000 BR”?','stopniowo między '+xP2(b1)+' a '+xP2(b1+2)+' UTC zmiana na: wiatr zmienny 3 kt, widzialność 2000 m, zamglenie',['na chwilę: silny wiatr i mgła','po '+xP2(b1+2)+' UTC lotnisko zostanie zamknięte','wiatr 300° 3 kt i deszcz']),
  xMcq('Co oznacza „PROB30 … 0400 FG”?','30% szans na mgłę z widzialnością 400 m',['mgła na pewno, widzialność 30 m','30 minut mgły','widzialność 4000 m w zamgleniu'])];
 return {s:s,qs:Q}}
// --- page ---
var xW={tab:'atis'};
function xPageWx(){state.wxStats||={};var S=state.wxStats,t=xW.tab;
 var h='<div class="hero"><h2>Pogoda lotnicza</h2><p>Słuchanie ATIS, czytanie METAR i TAF – za każdym razem nowe dane.</p><div class="xseg xtabs">'+[['atis','🎧 ATIS'],['metar','📄 METAR'],['taf','🗓️ TAF'],['ref','📘 Ściągawka']].map(function(o){return '<button class="'+(t===o[0]?'on':'')+'" onclick="xW.tab=\''+o[0]+'\';xW.cur=null;xPageWx()">'+o[1]+'</button>'}).join('')+'</div></div>';
 if(t==='ref'){$('main').innerHTML=h+xWxRef();return}
 if(t==='atis'){var w=xW.cur||(xW.cur=xGenWx(),xW.ans=null,xW.plays=0,xW.cur);
  var f=function(id,l,inp){return '<label class="xfield"><span>'+l+'</span>'+inp+'</label>'},sel=function(id,arr){return '<select id="'+id+'" class="xsel"><option value="">—</option>'+arr.map(function(o){return '<option value="'+esc(o[0])+'">'+esc(o[1])+'</option>'}).join('')+'</select>'},num=function(id){return '<input id="'+id+'" class="xsel" inputmode="numeric" autocomplete="off">'};
  var r=xW.ans;h+='<div class="panel"><h2>Odsłuchaj ATIS – '+esc(w.A.n)+'</h2><p class="muted">Posłuchaj nagrania i uzupełnij dane jak przed lotem. Możesz odtworzyć kilka razy.</p><p>'+btn('▶ Odtwórz ATIS'+(xW.plays?' ('+xW.plays+')':''),'xAtisPlay()','xbig')+'</p>'+
   (r?'<ul class="xcheck">'+r.items.map(function(x){return '<li class="'+(x.ok?'ok':'no')+'">'+(x.ok?'✓ ':'✗ ')+esc(x.l)+': <b>'+esc(x.v)+'</b>'+(x.ok?'':' <span class="muted">(wpisałeś: '+esc(x.u||'—')+')</span>')+'</li>'}).join('')+'</ul><div class="note"><b>Wynik: '+r.ok+'/'+r.items.length+'</b></div><details class="xtip" open><summary>Tekst ATIS</summary><p class="xmono">'+esc(xAtisText(w))+'</p><p class="xmono muted">'+esc(xMetar(w))+'</p></details><p>'+btn('Nowy ATIS','xW.cur=null;xPageWx()','')+'</p>':
   '<div class="xform">'+f('aL','Litera ATIS',sel('aL',XATIS_L.map(function(x){return [x,x]})))+f('aR','Pas w użyciu',num('aR'))+f('aWd','Wiatr – kierunek (°)',num('aWd'))+f('aWs','Wiatr – prędkość (kt)',num('aWs'))+
   f('aV','Widzialność',sel('aV',Object.keys(XVISL).map(function(k){return [k,XVISL[k]]})))+f('aX','Zjawiska',sel('aX',[['none','brak']].concat(Object.keys(XWXP).map(function(k){return [k,XWXP[k][0]]}))))+
   f('aT','Temperatura (°C)',num('aT'))+f('aTd','Punkt rosy (°C)',num('aTd'))+f('aQ','QNH (hPa)',num('aQ'))+'</div><p>'+btn('Sprawdź','xAtisCheck()','')+'</p>')+'</div><p class="muted small">Ukończone ATIS: '+(S.atis||0)+' · bezbłędne: '+(S.atisOk||0)+'</p>';$('main').innerHTML=h;return}
 if(t==='metar'||t==='taf'){if(!xW.cur){if(t==='metar'){var w2=xGenWx();xW.cur={s:xMetar(w2),qs:xMetarQs(w2)}}else xW.cur=xGenTaf();xW.pick={}}
  var C=xW.cur,all=Object.keys(xW.pick).length===C.qs.length;
  h+='<div class="panel"><h2>'+(t==='metar'?'Odczytaj METAR':'Odczytaj TAF')+'</h2><div class="xmetar">'+esc(C.s)+'</div>'+C.qs.map(function(q,i){var p=xW.pick[i];return '<div class="xq"><b>'+(i+1)+'. '+esc(q.q)+'</b><div class="xopts2">'+q.opts.map(function(o,j){var cls=p==null?'':o===q.ok?'ok':p===j?'no':'';return '<button class="xopt '+cls+'" '+(p!=null?'disabled':'')+' onclick="xWxPick('+i+','+j+')">'+esc(o)+'</button>'}).join('')+'</div></div>'}).join('')+
   (all?'<div class="note"><b>Wynik: '+C.qs.filter(function(q,i){return q.opts[xW.pick[i]]===q.ok}).length+'/'+C.qs.length+'</b></div>':'')+'<p>'+btn(t==='metar'?'Nowy METAR':'Nowy TAF','xW.cur=null;xPageWx()',all?'':'secondary')+'</p></div><p class="muted small">Poprawne odpowiedzi METAR: '+(S.metarOk||0)+' · TAF: '+(S.tafOk||0)+'</p>';$('main').innerHTML=h}}
function xAtisPlay(){var w=xW.cur;if(!w)return;xW.plays=(xW.plays||0)+1;var b=document.querySelector('.xbig');if(b)b.textContent='▶ Odtwórz ATIS ('+xW.plays+')';xACtx();xRadio(xAtisSpeak(xAtisText(w)),{rate:.9})}
function xAtisCheck(){var w=xW.cur,g=function(id){return (($(id)||{}).value||'').trim()},n=function(v){return v===''?NaN:+String(v).replace(',','.').replace(/^[-–−]/,'-')};
 var items=[['Litera',w.L,g('aL'),g('aL')===w.L],['Pas',w.R,g('aR'),g('aR').replace(/^0/,'')===w.R.replace(/^0/,'')],['Wiatr – kierunek',w.vrb?'zmienny (VRB)':String(w.wd).padStart(3,'0')+'°',g('aWd'),w.vrb?(g('aWd')===''||/vrb|zm/i.test(g('aWd'))):n(g('aWd'))===w.wd],['Wiatr – prędkość',w.ws+' kt'+(w.g?' (porywy '+w.g+')':''),g('aWs'),n(g('aWs'))===w.ws],
  ['Widzialność',XVISL[w.vis],XVISL[g('aV')],+g('aV')===w.vis],['Zjawiska',w.wx?XWXP[w.wx][0]:'brak',g('aX')==='none'?'brak':(XWXP[g('aX')]||[''])[0],(g('aX')||'none')===(w.wx||'none')],['Temperatura',w.t+'°C',g('aT'),n(g('aT'))===w.t],['Punkt rosy',w.td+'°C',g('aTd'),n(g('aTd'))===w.td],['QNH',w.q+' hPa',g('aQ'),n(g('aQ'))===w.q]].map(function(x){return {l:x[0],v:x[1],u:x[2],ok:x[3]}});
 var ok=items.filter(function(x){return x.ok}).length;xW.ans={items:items,ok:ok};state.wxStats||={};state.wxStats.atis=(state.wxStats.atis||0)+1;if(ok===items.length)state.wxStats.atisOk=(state.wxStats.atisOk||0)+1;markAct('w');save();xPageWx();window.scrollTo(0,0)}
function xWxPick(i,j){if(xW.pick[i]!=null)return;xW.pick[i]=j;var q=xW.cur.qs[i];if(q.opts[j]===q.ok){state.wxStats||={};var k=xW.tab==='metar'?'metarOk':'tafOk';state.wxStats[k]=(state.wxStats[k]||0)+1}markAct('w');save();xPageWx()}
function xWxRef(){var row=function(a,b){return '<tr><td class="xmono">'+a+'</td><td>'+b+'</td></tr>'};
 return '<div class="panel"><h2>Ściągawka METAR / TAF</h2><table class="xref">'+row('041450Z','4. dzień miesiąca, 14:50 UTC')+row('24008KT','wiatr z 240°, 8 węzłów')+row('24015G25KT','wiatr 240°, 15 kt, porywy 25 kt')+row('VRB03KT','wiatr zmienny, 3 kt')+row('9999','widzialność 10 km lub więcej')+row('4000','widzialność 4000 m')+row('CAVOK','widzialność ≥10 km, brak chmur poniżej 5000 ft i CB, brak zjawisk')+
 row('FEW / SCT / BKN / OVC','1–2 / 3–4 / 5–7 / 8 ósmych nieba')+row('BKN014','5–7/8, podstawa 1400 ft (× 100 ft)')+row('CB / TCU','cumulonimbus / cumulus wypiętrzony')+row('- / +','słabe / silne zjawisko')+row('RA SN DZ','deszcz, śnieg, mżawka')+row('SH, TS','przelotny, burza')+row('BR / FG','zamglenie (≥1000 m) / mgła (<1000 m)')+row('12/06, M02/M05','temperatura / punkt rosy (M = minus)')+row('Q1016','QNH 1016 hPa')+
 row('NOSIG','brak istotnych zmian w ciągu 2 h')+row('BECMG','stopniowa zmiana')+row('TEMPO','okresowe zmiany (krótkie)')+row('PROB30','prawdopodobieństwo 30%')+row('0412/0512','TAF ważny od 4. dnia 12:00 do 5. dnia 12:00 UTC')+'</table></div>'}
// ===== My words, reminders, badges, audio (car) mode, new pages =====
// --- my words: own flashcards inside the repetition schedule ---
function xMyInject(){(state.myWords||[]).forEach(function(w){WORDS5['u:'+w.id]={en:w.en,pl:w.pl,cloze:'',kind:'mine'}})}
var xWordTag0=wordTag5;wordTag5=function(k){return WORDS5[k]&&WORDS5[k].kind==='mine'?'⭐ Moje słowa':xWordTag0(k)};
function xLookupPl(en){en=String(en||'').trim().toLowerCase();if(!en)return '';var k=Object.keys(WORDS5).find(function(k){return WORDS5[k].en&&WORDS5[k].en.toLowerCase()===en});return k?WORDS5[k].pl:''}
function xMyAdd(){var en=($('mwEn')||{}).value||'',pl=($('mwPl')||{}).value||'';en=en.trim();pl=pl.trim();var m=$('mwMsg');if(!en||!pl){if(m)m.textContent='Wpisz słowo po angielsku i po polsku.';return}
 state.myWords||=[];if(state.myWords.some(function(w){return w.en.toLowerCase()===en.toLowerCase()})){if(m)m.textContent='To słowo już jest na liście.';return}
 var id=Date.now().toString(36);state.myWords.unshift({id:id,en:en,pl:pl,t:xISO()});WORDS5['u:'+id]={en:en,pl:pl,cloze:'',kind:'mine'};state.srs['u:'+id]={due:xTD(),ivl:0,ef:2.5,reps:0,lapses:0};state.pendingWord='';save();xBadgeCheck();xPageWords();xNav()}
function xMyDel(id){state.myWords=(state.myWords||[]).filter(function(w){return w.id!==id});delete state.srs['u:'+id];delete WORDS5['u:'+id];save();xPageWords();xNav()}
function xPageWords(){var L=state.myWords||[],pw=state.pendingWord||'',td=xTD();
 $('main').innerHTML='<div class="hero"><h2>Moje słowa</h2><p>Dodaj słowa, które sprawiają ci trudność. Trafią do powtórek fiszek i wrócą wtedy, kiedy zaczniesz je zapominać.</p></div>'+
 '<div class="panel"><h3>Dodaj słowo</h3><div class="xform"><label class="xfield"><span>Po angielsku</span><input id="mwEn" class="xsel" value="'+esc(pw)+'" autocomplete="off" oninput="var p=$(\'mwPl\');if(p&&!p.dataset.t){p.value=xLookupPl(this.value)}"></label><label class="xfield"><span>Po polsku</span><input id="mwPl" class="xsel" value="'+esc(xLookupPl(pw))+'" autocomplete="off" oninput="this.dataset.t=1"></label></div><p class="row">'+btn('⭐ Dodaj','xMyAdd()','')+'<span id="mwMsg" class="muted small"></span></p><p class="muted small">Wskazówka: w dowolnym miejscu aplikacji zaznacz angielskie słowo palcem – pojawi się przycisk „Dodaj do moich słów”.</p></div>'+
 '<div class="panel"><div class="row spread"><h3 style="margin:0">Lista ('+L.length+')</h3>'+(L.length?btn('🔁 Powtórz teraz',"navigate('srs')",''):'')+'</div>'+(L.length?L.map(function(w){var c=state.srs['u:'+w.id],due=c?c.due-td:0;return '<div class="word"><span><b>'+esc(w.en)+'</b> – '+esc(w.pl)+'<br><small class="muted">'+(due<=0?'do powtórki dziś':'następna powtórka za '+due+' '+xPl(due,'dzień','dni','dni'))+'</small></span><span class="row"><button class="secondary" onclick="speak(\''+esc(w.en).replace(/'/g,"\\'")+'\')" aria-label="Wymowa">🔊</button><button class="secondary" onclick="xMyDel(\''+w.id+'\')" aria-label="Usuń">✕</button></span></div>'}).join(''):'<p class="muted">Jeszcze nic tu nie ma.</p>')+'</div>'}
// floating "add selected word" button
var xSelT=null;document.addEventListener('selectionchange',function(){clearTimeout(xSelT);xSelT=setTimeout(function(){var s=window.getSelection(),t=s?String(s).trim():'',b=$('xAddSel');
 var ok=t.length>=2&&t.length<=40&&/^[A-Za-z][A-Za-z '\-]*$/.test(t)&&s.anchorNode&&$('main').contains(s.anchorNode)&&page!=='words';
 if(!ok){if(b)b.remove();return}if(!b){b=document.createElement('button');b.id='xAddSel';b.className='xaddsel';document.body.appendChild(b)}b.textContent='⭐ Dodaj „'+t+'” do moich słów';b.onmousedown=function(e){e.preventDefault()};b.onclick=function(){state.pendingWord=t;b.remove();navigate('words')}},350)});
// --- badges ---
function xActSum(k){return Object.keys(state.act||{}).reduce(function(a,d){return a+((state.act[d]||{})[k]||0)},0)}
var XBADGES=[
 ['first','🛫','Pierwszy dzień','Ukończ pierwszą lekcję',function(){return completed()>=1}],
 ['streak7','🔥','Tydzień w powietrzu','Ucz się 7 dni z rzędu',function(){return (state.bestStreak||0)>=7}],
 ['streak30','🏆','Miesiąc bez przerwy','30 dni z rzędu',function(){return (state.bestStreak||0)>=30}],
 ['srs100','🔁','100 powtórek','Powtórz 100 fiszek',function(){return xActSum('s')>=100}],
 ['rb50','🎧','50 readbacków','Zrób 50 readbacków ATC',function(){return xActSum('r')>=50}],
 ['words100','📚','Słownik 100','Opanuj 100 słów',function(){return ALL5.filter(mastered5).length>=100}],
 ['mayday','🆘','Pierwszy MAYDAY','Ukończ lot „Dym w kabinie”',function(){return ((state.sim||{}).smoke||{}).runs>=1}],
 ['night','🌙','Nocny lot','Ukończ lot nocny z PAN PAN',function(){return ((state.sim||{}).engine||{}).runs>=1}],
 ['allsim','🗺️','Wszystkie trasy','Ukończ wszystkie 8 lotów',function(){return XSIM.filter(function(s){return !s.custom}).every(function(s){return ((state.sim||{})[s.id]||{}).runs>=1})}],
 ['stars','⭐','Mistrz radia','3 gwiazdki we wszystkich lotach',function(){return XSIM.filter(function(s){return !s.custom}).every(function(s){return ((state.sim||{})[s.id]||{}).best>=90})}],
 ['traps','👂','Czujne ucho','Wychwyć 10 pułapek',function(){return ((state.simStats||{}).traps||0)>=10}],
 ['builder','🛠️','Własna trasa','Ukończ lot z kreatora',function(){return ((state.simStats||{}).custom||0)>=1}],
 ['free','🗣️','Swobodna rozmowa','Odpowiedz na 5 nietypowych pytań',function(){return ((state.talkStats||{}).free||0)>=5}],
 ['desc','🖼️','Narrator','Opisz 5 obrazków',function(){return ((state.talkStats||{}).desc||0)>=5}],
 ['atis','📻','Słuchacz ATIS','5 bezbłędnych ATIS',function(){return ((state.wxStats||{}).atisOk||0)>=5}],
 ['metar','🌦️','Meteorolog','20 poprawnych odpowiedzi METAR/TAF',function(){var w=state.wxStats||{};return (w.metarOk||0)+(w.tafOk||0)>=20}],
 ['exam','⏱️','Egzamin próbny','Ukończ symulację egzaminu',function(){return (state.exams||[]).length>=1}],
 ['mine','💎','Kolekcjoner','Dodaj 10 własnych słów',function(){return (state.myWords||[]).length>=10}],
 ['car','🚗','W drodze','Przesłuchaj 30 komunikatów w trybie audio',function(){return (state.carN||0)>=30}]];
function xBadgeCheck(){state.badges||={};var nw=[];XBADGES.forEach(function(b){if(state.badges[b[0]])return;var ok=false;try{ok=b[4]()}catch(e){}if(ok){state.badges[b[0]]=xISO();nw.push(b)}});if(nw.length){save();nw.forEach(function(b,i){setTimeout(function(){xToast(b[1]+' Nowa odznaka: <b>'+esc(b[2])+'</b>')},i*3800)})}}
function xToast(html){var t=document.createElement('div');t.className='xtoast';t.innerHTML=html;document.body.appendChild(t);setTimeout(function(){t.classList.add('on')},20);setTimeout(function(){t.classList.remove('on');setTimeout(function(){t.remove()},400)},3400)}
function xBadgesHTML(){state.badges||={};var n=Object.keys(state.badges).length;return '<div class="panel" style="margin-top:15px"><div class="row spread"><h3 style="margin:0">🏅 Odznaki</h3><b>'+n+'/'+XBADGES.length+'</b></div><div class="xbadges">'+XBADGES.map(function(b){var d=state.badges[b[0]];return '<div class="xbadge '+(d?'on':'')+'" title="'+esc(b[3])+'"><span class="i">'+b[1]+'</span><b>'+esc(b[2])+'</b><small>'+esc(d?'zdobyta '+date(d):b[3])+'</small></div>'}).join('')+'</div></div>'}
var xMarkAct0=markAct;markAct=function(k,n){xMarkAct0(k,n);setTimeout(function(){xBadgeCheck();xRemSync()},0)};
var xSimNext11=xSimNext;xSimNext=function(){xSimNext11();if(xM.done)setTimeout(xBadgeCheck,600)};
var xProgress2=progress;progress=function(){xBadgeCheck();xProgress2();$('main').insertAdjacentHTML('beforeend',xBadgesHTML())};
var xToday11=xPageToday;xPageToday=function(){xToday11();state.badges||={};var r=document.querySelector('#main .xrow');if(r)r.insertAdjacentHTML('beforeend','<button class="xchip xchipbtn" onclick="navigate(\'progress\')">🏅 <b>'+Object.keys(state.badges).length+'</b>/'+XBADGES.length+' odznak</button>')};
// --- reminders: calendar file (works everywhere) + background notification where supported ---
function xRemICS(){var t=(state.remTime||'19:00').split(':'),d=new Date();if(d.getHours()*60+d.getMinutes()>=+t[0]*60+ +t[1])d.setDate(d.getDate()+1);
 var ds=d.getFullYear()+xP2(d.getMonth()+1)+xP2(d.getDate()),now=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+/,'');
 var ics=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//ICAO Flight Academy//PL','CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:icao-daily-'+Date.now()+'@helloicao','DTSTAMP:'+now,'DTSTART:'+ds+'T'+xP2(+t[0])+xP2(+t[1])+'00','DURATION:PT30M','RRULE:FREQ=DAILY;UNTIL=20270314T235900Z','SUMMARY:✈️ ICAO – codzienna nauka','DESCRIPTION:Powtórki fiszek\\, readbacki i symulator. '+location.href.split('#')[0],'URL:'+location.href.split('#')[0],'BEGIN:VALARM','TRIGGER:PT0M','ACTION:DISPLAY','DESCRIPTION:Czas na angielski lotniczy ✈️','END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n');
 downloadBlob(new Blob([ics],{type:'text/calendar'}),'ICAO-przypomnienie.ics')}
function xRemSupported(){return 'serviceWorker' in navigator&&'Notification' in window&&'periodicSync' in ServiceWorkerRegistration.prototype}
async function xRemSync(){try{if(!state.remOn||!('caches' in window))return;var c=await caches.open('icao-meta');await c.put('./__reminder',new Response(JSON.stringify({on:!!state.remOn,time:state.remTime||'19:00',last:state.act&&state.act[xISO()]?xISO():'',due:xSrsCounts().total})))}catch(e){}}
async function xRemToggle(on){var m=$('remMsg');if(!on){state.remOn=false;save();try{var r=await navigator.serviceWorker.ready;if(r.periodicSync)await r.periodicSync.unregister('icao-daily')}catch(e){}if(m)m.textContent='Powiadomienia wyłączone.';return}
 if(!xRemSupported()){if(m)m.textContent='Ten telefon/przeglądarka nie pozwala aplikacjom internetowym na powiadomienia w tle. Użyj przycisku „Dodaj do kalendarza” – działa wszędzie.';var cb=$('remOn');if(cb)cb.checked=false;return}
 try{var p=await Notification.requestPermission();if(p!=='granted'){if(m)m.textContent='Brak zgody na powiadomienia.';$('remOn').checked=false;return}var reg=await navigator.serviceWorker.ready;await reg.periodicSync.register('icao-daily',{minInterval:6*3600*1000});state.remOn=true;save();await xRemSync();if(m)m.textContent='Włączone. Telefon sam wybiera dokładny moment, więc przypomnienie może przyjść z opóźnieniem – kalendarz jest dokładniejszy.'}
 catch(e){if(m)m.textContent='Nie udało się włączyć powiadomień (zainstaluj aplikację z ikoną na ekranie głównym). Użyj kalendarza.';var c2=$('remOn');if(c2)c2.checked=false}}
var xSettings11=xPageSettings;xPageSettings=function(){xSettings11();var sup=xRemSupported();
 $('main').insertAdjacentHTML('beforeend','<div class="panel"><h2>Przypomnienie o nauce</h2><p>Codziennie o wybranej godzinie.</p><label class="xfield" style="max-width:200px"><span>Godzina</span><input type="time" id="remTime" class="xsel" value="'+esc(state.remTime||'19:00')+'" onchange="state.remTime=this.value;save();xRemSync()"></label>'+
 '<p class="row">'+btn('📅 Dodaj do kalendarza','xRemICS()','')+'</p><p class="muted small">Pobierze się plik wydarzenia – otwórz go, a telefon doda codzienne przypomnienie z alarmem (do dnia egzaminu). Działa na iPhonie i Androidzie.</p>'+
 '<label class="xtoggle"><input type="checkbox" id="remOn" '+(state.remOn?'checked':'')+' onchange="xRemToggle(this.checked)"><span><b>🔔 Powiadomienia z aplikacji</b><small>'+(sup?'Gdy danego dnia jeszcze nie ćwiczyłeś. Działa w zainstalowanej aplikacji na Androidzie (Chrome).':'Niedostępne w tej przeglądarce – użyj kalendarza.')+'</small></span></label><p id="remMsg" class="muted small"></p></div>')};
// --- audio (car) mode ---
var xCar={on:false,src:'sim',pause:5,pl:true,n:0,cur:null,tok:0,lock:null};
function xCarItem(){var s=xCar.src;
 if(s==='sim'){var sc=xPick(XSIM.filter(function(x){return !x.custom})),st=xSimSubV(xPick(sc.steps),sc.v);return {pl:st.sit,atc:st.atc,ans:st.say,label:sc.title}}
 if(s==='rb'){var it=xGenItem(xPick([1,2,2,3]));return {pl:'Powtórz instrukcję kontrolera.',atc:it.atc,ans:it.model,label:'Readback'}}
 var keys=s==='mine'?(state.myWords||[]).map(function(w){return 'u:'+w.id}):Object.keys(xIntroduced());if(!keys.length)keys=ALL5.slice(0,200);var k=xPick(keys),w=WORDS5[k];return {pl:w.pl,ask:'Jak to powiedzieć po angielsku?',ans:w.en,ex:w.cloze?w.cloze.replace('___',w.en):'',label:s==='mine'?'Moje słowa':'Słownictwo',vocab:1}}
function xCarSay(seq,tok,done){var i=0;(function nx(){if(tok!==xCar.tok)return;if(i>=seq.length)return done();var it=seq[i++];if(it.wait){setTimeout(nx,it.wait*1000);return}if(it.beep){xBeep();setTimeout(nx,350);return}if(it.show){xCar.stage=it.show;xCarUI();nx();return}
 if(it.radio)xRadio(xRadioSpeak(it.t),{rate:.9},nx);else xTTS(it.t,it.o||{},nx)})()}
function xCarNext(){if(!xCar.on)return;var tok=++xCar.tok,it=xCarItem();xCar.cur=it;xCar.stage='q';xCarUI();var seq=[];
 if(xCar.pl&&it.pl)seq.push({t:it.pl,o:{lang:'pl-PL',rate:1}});if(it.ask&&xCar.pl)seq.push({t:it.ask,o:{lang:'pl-PL',rate:1}});if(it.atc)seq.push({t:it.atc,radio:1});
 seq.push({beep:1},{wait:xCar.pause},{show:'a'});if(it.vocab){seq.push({t:it.ans,o:{rate:.85}});if(it.ex)seq.push({wait:.5},{t:it.ex,o:{rate:.9}})}else seq.push({t:it.ans,radio:1});seq.push({wait:1.8});
 xCarSay(seq,tok,function(){xCar.n++;state.carN=(state.carN||0)+1;if(xCar.n%5===0){markAct('c',5);save()}xCarNext()})}
async function xCarStart(){xCar.on=true;xCar.n=0;xACtx();try{if('wakeLock' in navigator)xCar.lock=await navigator.wakeLock.request('screen')}catch(e){}
 try{if('mediaSession' in navigator){navigator.mediaSession.metadata=new MediaMetadata({title:'ICAO – tryb audio',artist:'ICAO Flight Academy'});navigator.mediaSession.setActionHandler('pause',xCarStop);navigator.mediaSession.setActionHandler('nexttrack',xCarSkip)}}catch(e){}xCarNext()}
function xCarStop(){xCar.on=false;xCar.tok++;try{speechSynthesis.cancel()}catch(e){}xHissOff();try{if(xCar.lock)xCar.lock.release()}catch(e){}xCar.lock=null;if(page==='car')xPageCar()}
function xCarSkip(){if(!xCar.on)return;try{speechSynthesis.cancel()}catch(e){}xCarNext()}
function xCarUI(){var el=$('xCarNow');if(!el)return;var it=xCar.cur;if(!it){el.innerHTML='<p class="muted">Naciśnij Start. Aplikacja mówi sytuację, kontroler nadaje, a po sygnale masz czas na odpowiedź. Potem usłyszysz wzór.</p>';return}
 el.innerHTML='<div class="muted small">'+esc(it.label)+' · '+(xCar.n+1)+'</div><p class="xcarq">'+esc(it.pl||'')+'</p>'+(it.atc?'<div class="xatc">'+esc(it.atc)+'</div>':'')+(xCar.stage==='a'?'<div class="xcara">'+esc(it.ans)+'</div>':'<div class="xcara muted">Twoja kolej…</div>')}
function xPageCar(){var o=function(arr,cur,fn){return '<div class="xseg xwrap">'+arr.map(function(a){return '<button class="'+(cur===a[0]?'on':'')+'" onclick="'+fn+'='+JSON.stringify(a[0]).replace(/"/g,"'")+';xPageCar()">'+a[1]+'</button>'}).join('')+'</div>'};
 $('main').innerHTML='<div class="hero"><h2>Tryb audio</h2><p>Nauka bez patrzenia w ekran – w samochodzie, na spacerze, w kuchni. Słuchasz, mówisz na głos w przerwie, słyszysz wzór.</p></div>'+
 '<div class="panel xcar"><div id="xCarNow"></div><div class="row" style="justify-content:center;margin:14px 0">'+(xCar.on?btn('⏸ Pauza','xCarStop()','xbig')+btn('⏭ Dalej','xCarSkip()'):btn('▶ Start','xCarStart()','xbig'))+'</div></div>'+
 '<div class="panel"><h3>Co ćwiczyć</h3>'+o([['sim','Symulator'],['rb','Readbacki'],['vocab','Słownictwo'],['mine','Moje słowa']],xCar.src,'xCar.src')+'<h3>Czas na odpowiedź</h3>'+o([[3,'3 s'],[5,'5 s'],[8,'8 s']],xCar.pause,'xCar.pause')+
 '<label class="xtoggle"><input type="checkbox" '+(xCar.pl?'checked':'')+' onchange="xCar.pl=this.checked"><span><b>Polski lektor</b><small>Czyta opis sytuacji po polsku (jeśli telefon ma polski głos).</small></span></label><label class="xtoggle"><input type="checkbox" '+(state.simFx?'checked':'')+' onchange="state.simFx=this.checked;save()"><span><b>📻 Dźwięk radia</b><small>Szum i trzaski przy komunikatach.</small></span></label>'+
 '<p class="muted small">Ekran pozostaje włączony podczas słuchania. Przesłuchane komunikaty: '+(state.carN||0)+'. Nie obsługuj telefonu podczas jazdy – ustaw wszystko przed ruszeniem.</p></div>';xCarUI()}
// --- navigation & pages ---
(function(){var at=XPAGES.findIndex(function(p){return p[0]==='exam'});XPAGES.splice(at+1,0,['wx','Pogoda','🌦️',0],['car','Audio','🚗',0],['words','Moje słowa','⭐',0])})();
var xRM11=renderMain;renderMain=function(){if(page!=='car'&&xCar.on)xCarStop();xBadgeCheck();
 if(page==='wx'||page==='car'||page==='words'){xSheetClose();try{xExamStop();xMicStop();xMicLongStop();xM.tok++;xHissOff()}catch(e){}if(page!=='wx')xW.cur=null;return page==='wx'?xPageWx():page==='car'?xPageCar():xPageWords()}
 xRM11()};
xMyInject();
// ===== start on the Today screen =====
try{xSrsSync()}catch(e){}
page='today';render();
