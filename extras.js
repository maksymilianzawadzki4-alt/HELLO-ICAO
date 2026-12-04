// ===== ICAO Flight Academy 5.3 — extras (core, nav, Today, settings, audio) =====
// Built on top of the 5.2 script: reuses its globals (state, save, day, page, tab, DATA, WORDS5 ...).
var XV = '5.3';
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
// --- values per flight: fixed defaults, or random when state.simRand ---
function xSimVars(s){var v=Object.assign({},s.v);if(!state.simRand)return v;var R=function(a,b){return a+Math.floor(Math.random()*(b-a+1))};
 v.qnh=String(R(998,1031));var wd=Math.round((s.wc+R(-40,40))/10)*10;wd=(wd+360)%360||360;v.wd=String(wd).padStart(3,'0');v.ws=String(R(3,14));
 if(!/^7[0-7]00$/.test(s.v.sq)){var q;do{q=''+R(1,6)+R(0,7)+R(0,7)+R(0,7)}while(/^(7500|7600|7700|7000|2000)$/.test(q));v.sq=q}return v}
function xSimSubV(o,v){return JSON.parse(JSON.stringify(o).replace(/\{(qnh|sq|wd|ws)\}/g,function(_,k){return v[k]}))}
// --- state & UI ---
var xM={sid:null,i:0,q:[],mode:'learn',res:null,scores:{},hint:false};
function xStars(p){return p>=90?3:p>=75?2:p>=50?1:0}
function xStarStr(n){return '<span class="xstars" aria-label="'+n+' z 3 gwiazdek">'+'★★★'.slice(0,n)+'<i>'+'★★★'.slice(n)+'</i></span>'}
function xSimStart(id,only){var s=XSIM.find(function(x){return x.id===id});var q=only&&only.length?only:s.steps.map(function(_,i){return i});xM={sid:id,i:0,q:q,mode:xM.mode||'learn',res:null,scores:{},hint:false,v:xSimVars(s),full:!(only&&only.length)};xPageSim();window.scrollTo(0,0);setTimeout(xSimAtc,350)}
function xSimCur(){var s=XSIM.find(function(x){return x.id===xM.sid});if(!s)return null;var idx=xM.q[xM.i];return {s:s,idx:idx,st:xSimSubV(s.steps[idx],xM.v)}}
function xSimAtc(){var c=xSimCur();if(!c||!c.st.atc||xM.done)return;speak(xRadioSpeak(c.st.atc),.92)}
function xSimModel(){var c=xSimCur();if(c)speak(xRadioSpeak(c.st.say),.9)}
function xSimCheck(text){var c=xSimCur();if(!c)return;text=text!=null?text:($('xSimAns')?$('xSimAns').value:'');if(!String(text).trim()){var m=$('xMicMsg');if(m)m.textContent='Najpierw powiedz albo wpisz komunikat.';return}
 xM.res=xSimCompare(c.st.say,text);xM.res.text=text;xM.scores[c.idx]=Math.max(xM.scores[c.idx]||0,xM.res.score);markAct('m');save();xPageSim()}
function xSimCheckAlts(text,alts){var c=xSimCur();if(!c)return;var best=text,bs=-1;[text].concat(alts||[]).forEach(function(t){var r=xSimCompare(c.st.say,t).score;if(r>bs){bs=r;best=t}});xSimCheck(best)}
function xSimNext(){var c=xSimCur();if(!c)return;xM.res=null;xM.hint=false;if(xM.i+1<xM.q.length){xM.i++;xPageSim();window.scrollTo(0,0);setTimeout(xSimAtc,350);return}
 xM.done=true;var avg=Math.round(xM.q.reduce(function(a,i){return a+(xM.scores[i]||0)},0)/xM.q.length);
 state.sim||={};var r=state.sim[c.s.id]||(state.sim[c.s.id]={best:0,runs:0}),prevWeak=r.weak||[];r.runs++;if(xM.full){r.best=Math.max(r.best,avg);r.last=avg}
 r.weak=c.s.steps.map(function(_,i){return i}).filter(function(i){return xM.q.indexOf(i)>=0?(xM.scores[i]||0)<85:prevWeak.indexOf(i)>=0});save();xM.avg=avg;xPageSim();window.scrollTo(0,0)}
function xSimRetry(){xM.res=null;xPageSim()}
function xSimExit(){try{speechSynthesis.cancel()}catch(e){}xM={sid:null,i:0,q:[],mode:xM.mode,res:null,scores:{},hint:false};xPageSim()}
function xSimHint(say){return esc(say).split(' ').map(function(w){return w.replace(/([A-Za-z0-9])([A-Za-z0-9'\-]*)/g,function(_,a,b){return a+b.replace(/[A-Za-z0-9]/g,'·')})}).join(' ')}
function xPageSim(){var c=xSimCur();state.sim||={};
 if(!c){var tot=0,got=0;XSIM.forEach(function(s){tot+=3;got+=xStars((state.sim[s.id]||{}).best||0)});
  var h='<div class="hero"><h2>Symulator kokpitu</h2><p>Widzisz sytuację z kabiny, słyszysz kontrolera i mówisz właściwy komunikat. Aplikacja pokazuje słowo po słowie, co powiedziałeś dobrze.</p><div class="xseg">'+[['learn','Nauka – tekst widoczny'],['test','Sprawdzian – bez podpowiedzi']].map(function(o){return '<button class="'+(xM.mode===o[0]?'on':'')+'" onclick="xM.mode=\''+o[0]+'\';xPageSim()">'+o[1]+'</button>'}).join('')+'</div>'+
   '<label class="xtoggle"><input type="checkbox" '+(state.simRand?'checked':'')+' onchange="state.simRand=this.checked;save()"> Losowe wartości – za każdym razem inne QNH, squawk i wiatr</label><p class="xstarsum">'+xStarStr(Math.min(3,Math.floor(got/tot*3+.0001)))+' zebrane gwiazdki: <b>'+got+'/'+tot+'</b></p></div>';
  [1,2,3].forEach(function(l){h+='<h3 class="xlvl">'+XLVL[l]+'</h3>';XSIM.filter(function(s){return s.lvl===l}).forEach(function(s){var r=state.sim[s.id],weak=r&&r.weak&&r.weak.length?r.weak:null;
   h+='<div class="panel xsimcard"><div class="xsimthumb">'+xScene(xSimSubV(s.steps[0].sc,s.v))+'</div><div class="xsimtx"><h3>'+esc(s.title)+'</h3><p class="muted">'+esc(s.sub)+' · '+s.steps.length+' '+xPl(s.steps.length,'krok','kroki','kroków')+'</p>'+(r?'<p class="small">'+xStarStr(xStars(r.best))+' najlepszy wynik <b>'+r.best+'%</b> · przeloty: '+r.runs+'</p>':'')+'<div class="row">'+btn(r?'Leć ponownie':'Start','xSimStart(\''+s.id+'\')','')+(weak?btn('Powtórz słabe kroki ('+weak.length+')','xSimStart(\''+s.id+'\','+JSON.stringify(weak)+')'):'')+'</div></div></div>'})});
  $('main').innerHTML=h;return}
 if(xM.done){var avg=xM.avg,stars=xStars(avg),weakNow=xM.q.filter(function(i){return (xM.scores[i]||0)<85});
  $('main').innerHTML='<div class="hero"><h2>'+(avg>=85?'Lot zakończony ✈️':'Lądowanie zaliczone')+'</h2><p class="xbigstars">'+xStarStr(stars)+'</p><p>'+esc(c.s.title)+(xM.full?'':' · powtórka słabych kroków')+' · średnia zgodność komunikatów: <b>'+avg+'%</b></p></div><div class="panel">'+xM.q.map(function(i){var st=xSimSubV(c.s.steps[i],xM.v),p=xM.scores[i]||0;return '<div class="word"><span>'+esc(st.say)+'</span><b class="'+(p>=85?'ok':p>=60?'pt':'no')+'">'+p+'%</b></div>'}).join('')+
   '<p class="row">'+(weakNow.length?btn('Powtórz słabe kroki ('+weakNow.length+')',"xSimStart('"+c.s.id+"',"+JSON.stringify(weakNow)+")",''):'')+btn('Leć jeszcze raz',"xSimStart('"+c.s.id+"')",weakNow.length?'secondary':'')+btn('Wybierz inny lot','xM.done=false;xSimExit()','secondary')+'</p></div>';return}
 var st=c.st,SR=!!xSR(),res=xM.res,show=xM.mode==='learn'||res;
 $('main').innerHTML='<div class="panel xsim"><div class="row spread"><b>'+esc(c.s.title)+'</b><span class="muted">krok '+(xM.i+1)+'/'+xM.q.length+'</span></div><div class="xprog" style="margin:8px 0 12px"><i style="width:'+Math.round(xM.i/xM.q.length*100)+'%"></i></div>'+
  '<div class="xscenebox">'+xScene(st.sc)+'</div><p class="xsit">'+esc(st.sit)+'</p>'+
  (st.atc?'<div class="xatcrow"><span class="muted small">Kontroler</span><div class="xatc">'+esc(st.atc)+'</div>'+btn('▶ Odsłuchaj','xSimAtc()')+'</div>':'')+
  '<div class="xsaybox"><span class="muted small">'+(st.atc?'Ty odpowiadasz':'Ty mówisz')+'</span>'+(show?'<div class="xsay">'+(res?res.marks.map(function(m){return '<span class="w '+(m.ok?'ok':m.part?'pt':'no')+'">'+esc(m.w)+'</span>'}).join(' '):esc(st.say))+'</div>'+btn('🔊 Posłuchaj wzoru','xSimModel()'):
   (xM.hint?'<div class="xsay xhint">'+xSimHint(st.say)+'</div>':'<div class="xsay muted">Sprawdzian: powiedz komunikat bez podpowiedzi.</div>'+btn('💡 Podpowiedź','xM.hint=true;xPageSim()')))+'</div>'+
  (st.tip&&(xM.mode==='learn'||res)?'<details class="xtip"'+(res&&res.score<85?' open':'')+'><summary>Dlaczego tak?</summary><p>'+esc(st.tip)+'</p></details>':'')+
  (res?'<div class="note"><b>'+(res.score>=85?'✓ Świetnie – '+res.score+'%':res.score>=60?'Prawie – '+res.score+'%':'Spróbuj jeszcze raz – '+res.score+'%')+'</b><br><small>Usłyszałem: „'+esc(res.text)+'”</small>'+(res.score<85?'<br><small>Czerwone słowa pominąłeś lub przekręciłeś.</small>':'')+'</div><p class="row">'+btn(xM.i+1<xM.q.length?'Dalej ▶':'Zakończ lot','xSimNext()','')+btn('Powtórz krok','xSimRetry()')+'</p>':
   (SR?'<div style="text-align:center"><button id="xMicBtn" class="xmic" onclick="xMic(\'xMicBtn\',\'xSimAns\',xSimCheckAlts)" aria-label="Mów">🎤</button><div id="xMicMsg" class="muted small">Stuknij i powiedz komunikat</div></div>':'<p id="xMicMsg" class="muted small">Ta przeglądarka nie rozpoznaje mowy – wpisz komunikat.</p>')+
   '<textarea id="xSimAns" class="xans" style="min-height:64px" placeholder="'+(SR?'…albo wpisz tutaj':'Wpisz komunikat')+'"></textarea><p class="row spread">'+btn('Sprawdź','xSimCheck()','')+'<span class="row">'+btn('Pomiń','xSimNext()')+btn('Wyjdź','xSimExit()')+'</span></p>')+'</div>'}
// progress page: simulator summary
var xProgress1=progress;progress=function(){xProgress1();state.sim||={};var rows=XSIM.map(function(s){var r=state.sim[s.id];return '<div class="word"><span>'+esc(s.title)+'</span><b>'+(r?xStarStr(xStars(r.best))+' '+r.best+'%':'<span class="muted">jeszcze nie</span>')+'</b></div>'}).join('');
 $('main').insertAdjacentHTML('beforeend','<div class="panel" style="margin-top:15px"><h3>🛩️ Symulator kokpitu</h3>'+rows+'<p>'+btn('Otwórz symulator',"navigate('sim')",'')+'</p></div>')};
// ===== start on the Today screen =====
try{xSrsSync()}catch(e){}
page='today';render();
