{
const $=id=>document.getElementById(id);
const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const canSpeak='speechSynthesis' in window;
const say=t=>{try{const u=new SpeechSynthesisUtterance(t);u.lang='fr-FR';u.rate=.9;speechSynthesis.cancel();speechSynthesis.speak(u)}catch(e){}};
const FAM={
danger:{n:'Danger',d:'Triangle à bord rouge : attention, un danger arrive.',i:'A14'},
priorite:{n:'Priorité',d:'Formes spéciales (STOP, cédez, losange) : qui passe en premier.',i:'AB6'},
interdiction:{n:'Interdiction',d:'Cercle à bord rouge : tu n’as pas le droit.',i:'B0'},
obligation:{n:'Obligation',d:'Cercle bleu : tu dois le faire.',i:'B21b'},
fin:{n:'Fin',d:'Panneau barré : la règle d’avant s’arrête.',i:'B31'},
indication:{n:'Indication',d:'Carré bleu : une information utile.',i:'C12'},
zone:{n:'Zones et routes',d:'Ils changent les règles dans toute une zone.',i:'B30'},
services:{n:'Services',d:'Carré bleu avec dessin dans un cadre blanc : un service proche.',i:'CE16'},
panonceau:{n:'Panonceaux',d:'Petit panneau sous un autre : il le précise (distance, véhicules…).',i:'M1'},
temporaire:{n:'Temporaire',d:'Fond jaune : travaux, il passe avant les panneaux habituels.',i:'AK5'}
};
const GF=['danger','priorite','interdiction','obligation','fin','indication'];
let SIGNS=[],BY={};
const pic=(s,label)=>s.v.replace('<svg ',`<svg role="img" aria-label="${esc(label===undefined?s.n:label)}" `);
const tagOf=s=>s.o?'':' <span class="tag">dessin simplifié</span>';
const byFam=f=>f==='all'?SIGNS:SIGNS.filter(s=>s.f===f);

const KEY='panneaux-connus-v2';
let known=new Set();
try{known=new Set(JSON.parse(localStorage.getItem(KEY)||'[]'))}catch(e){}
const meter=()=>{const n=SIGNS.filter(s=>known.has(s.c)).length;$('kn').textContent=n;$('tot').textContent=SIGNS.length;$('mt').style.width=(SIGNS.length?n/SIGNS.length*100:0)+'%'};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify([...known]))}catch(e){}meter()};
const toggleKnown=s=>{known.has(s.c)?known.delete(s.c):known.add(s.c);save()};

const chips=(el,sel,onPick,fams=Object.keys(FAM))=>{
el.innerHTML=['all',...fams].map(f=>`<button class="chip" data-f="${f}" aria-pressed="${f===sel}">${f==='all'?'Tous':FAM[f].n}</button>`).join('');
el.onclick=e=>{const b=e.target.closest('.chip');if(!b)return;el.querySelectorAll('.chip').forEach(c=>c.setAttribute('aria-pressed',c===b));onPick(b.dataset.f)};
};

/* Remise à zéro */
const renderReset=(ask=false)=>{
$('reset').innerHTML=ask?`<span>Effacer toute ta progression ?</span><button class="rbtn danger" id="ryes">Oui, remettre à zéro</button><button class="rbtn" id="rno">Annuler</button>`:`<button class="rbtn" id="rask">Remettre à zéro</button>`;
if(ask){$('ryes').onclick=()=>{known.clear();save();renderTiles();refreshSlides();startCards();renderReset();$('rask').focus()};$('rno').onclick=()=>{renderReset();$('rask').focus()};$('rno').focus()}
else $('rask').onclick=()=>renderReset(true);
};

/* Navigation */
const VIEWS=['apprendre','cartes','quiz','familles','defiler','examen'];
let current='apprendre';
const show=v=>{if(!VIEWS.includes(v))v='apprendre';if(v!=='examen'&&exRun)exPause();current=v;VIEWS.forEach(x=>{$('v-'+x).hidden=x!==v});document.querySelectorAll('.tab').forEach(t=>{if(t.dataset.v===v)t.setAttribute('aria-current','page');else t.removeAttribute('aria-current')});if(v==='familles'&&!fs)nextF();if(v==='defiler')updPos()};
document.querySelector('.tabs').onclick=e=>{const t=e.target.closest('.tab');if(!t)return;if(location.hash!=='#'+t.dataset.v)location.hash=t.dataset.v;show(t.dataset.v)};
window.addEventListener('hashchange',()=>show(location.hash.slice(1)));

/* 1. Apprendre */
let lf='all',lq='',list=[],cur=0,lastFocus=null,onDlgClose=null;
const norm=t=>t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
const renderTiles=()=>{
const q=norm(lq.trim());
list=byFam(lf).filter(s=>!q||norm(s.n+' '+s.s+' '+s.c).includes(q));
$('lcount').textContent=list.length+' panneau'+(list.length>1?'x':'');
$('tiles').innerHTML=list.length?list.map((s,i)=>`<button class="tile${known.has(s.c)?' known':''}" data-i="${i}"><span class="well">${pic(s)}</span><span>${esc(s.n)}</span>${s.o?'':'<span class="tag">dessin simplifié</span>'}${known.has(s.c)?'<small>Je connais</small>':''}</button>`).join(''):'<p class="empty">Aucun panneau ne correspond. Essaie un autre mot, par exemple « vitesse » ou « vélo ».</p>';
};
const fillDlg=()=>{const s=list[cur];$('dsvg').innerHTML=pic(s);$('dfam').innerHTML='Famille : '+FAM[s.f].n+' · '+esc(s.c)+tagOf(s);$('dname').textContent=s.n;$('dsens').textContent=s.s;$('dtip').textContent='Astuce : '+(s.t||FAM[s.f].d);$('dknow').textContent=known.has(s.c)?'Je le connais (enlever)':'Je le connais';$('dknow').classList.toggle('on',known.has(s.c));$('dprev').disabled=cur===0;$('dnext').disabled=cur===list.length-1};
const openDlg=(i,after)=>{cur=i;onDlgClose=after||null;fillDlg();$('dlg').hidden=false;$('dclose').focus()};
const closeDlg=()=>{$('dlg').hidden=true;if(onDlgClose){onDlgClose();return}renderTiles();const t=$('tiles').querySelector(`[data-i="${cur}"]`);(t||lastFocus)?.focus?.()};

/* 2. Cartes mémoire */
let cf='all',deck=[],flipped=false,total=0;
const startCards=()=>{deck=shuffle(byFam(cf).filter(s=>!$('onlynew').checked||!known.has(s.c)));total=deck.length;flipped=false;renderCard()};
const renderCard=()=>{
const st=$('cstage');
if(!deck.length){st.innerHTML=`<div class="center"><h3 style="font-size:28px;margin-bottom:10px">${total?'Bravo, paquet terminé !':'Aucune carte ici'}</h3><p class="intro" style="margin:0 auto 18px">${total?'Tu as revu toutes les cartes de ce paquet. Recommence un peu plus tard : c’est en revoyant plusieurs fois qu’on retient.':'Tu connais déjà tous les panneaux de ce paquet. Décoche la case pour tout revoir.'}</p><button class="btn main" id="crestart">Recommencer</button></div>`;$('crestart').onclick=startCards;return}
const s=deck[0];const done=total-deck.length;
st.innerHTML=`<div class="meta"><span>Il reste ${deck.length} carte${deck.length>1?'s':''}</span><span>${FAM[s.f].n}</span></div><div class="bar"><i style="width:${done/total*100}%"></i></div>
<button class="flash${flipped?' back':''}" id="flash" aria-label="${flipped?'Carte retournée':'Retourner la carte'}">
<div class="big">${pic(s,flipped?s.n:'Panneau à deviner')}</div>
${flipped?`<h3>${esc(s.n)}</h3><p>${esc(s.s)}</p><p class="tip">Astuce : ${esc(s.t||FAM[s.f].d)}</p>`:`<p class="hint">Qu’est-ce que ce panneau veut dire ? Dis-le à voix haute, puis touche la carte.</p>`}
</button>
<div class="row" style="justify-content:center;margin-top:18px">${flipped?`${canSpeak?'<button class="btn" id="csay">Écouter</button>':''}<button class="btn kob" id="cagain">Je ne savais pas</button><button class="btn main" id="cknew">Je savais</button>`:'<button class="btn main" id="cflip">Retourner la carte</button>'}</div>`;
const flip=()=>{if(!flipped){flipped=true;renderCard();$('cknew').focus()}};
$('flash').onclick=flip;if($('cflip'))$('cflip').onclick=flip;
if(flipped){
if($('csay'))$('csay').onclick=()=>say(s.n+'. '+s.s);
$('cagain').onclick=()=>{deck.shift();deck.splice(Math.min(3,deck.length),0,s);known.delete(s.c);save();flipped=false;renderCard()};
$('cknew').onclick=()=>{deck.shift();known.add(s.c);save();flipped=false;renderCard();$('cflip')?.focus()};
}
};

/* 3. Quiz */
const QN=20;
let qf='all',lvl='facile',qs=[],qi=0,score=0,miss=[];
const qMsg=t=>{const m=$('qmsg');if(m)m.textContent=t};
const sheetBtn='<button class="btn" id="qsheet">Télécharger la feuille de réponses à imprimer</button>';
const quizSetup=()=>{
$('qstage').innerHTML=`<div class="setup"><h3>Quels panneaux ?</h3><div class="chips" id="qchips"></div><h3>Niveau</h3><div class="chips" id="qlvl"><button class="chip" data-l="facile" aria-pressed="${lvl==='facile'}">Facile : réponses de familles différentes</button><button class="chip" data-l="difficile" aria-pressed="${lvl==='difficile'}">Difficile : réponses de la même famille</button></div></div>
<p class="note"><b>Sur papier :</b> imprime la feuille de réponses (20 questions, 4 cases chacune, barème sur 20). Pendant le quiz, coche sur ta feuille le numéro de la réponse choisie, de 1 à 4.</p>
<div class="row"><button class="btn main" id="qgo">Commencer le quiz (${QN} questions)</button>${sheetBtn}</div><p class="hint" id="qmsg" aria-live="polite"></p>`;
chips($('qchips'),qf,f=>{qf=f});
$('qlvl').onclick=e=>{const b=e.target.closest('.chip');if(!b)return;lvl=b.dataset.l;$('qlvl').querySelectorAll('.chip').forEach(c=>c.setAttribute('aria-pressed',c===b))};
$('qgo').onclick=()=>startQuiz(shuffle(byFam(qf)).slice(0,QN));
$('qsheet').onclick=()=>saveHtml('feuille-quiz-panneaux.html',quizSheet(),qMsg);
};
const makeOpts=s=>{
let pool=SIGNS.filter(x=>x.c!==s.c&&(lvl==='difficile'?x.f===s.f:x.f!==s.f));
if(pool.length<3)pool=SIGNS.filter(x=>x.c!==s.c);
return shuffle([s,...shuffle(pool).slice(0,3)]);
};
const startQuiz=sel=>{qs=sel.map(s=>({s,type:Math.random()<.5?'name':'pic',opts:makeOpts(s),pick:-1}));qi=0;score=0;miss=[];renderQ()};
const num=i=>`<span class="num" aria-hidden="true">${i+1}</span>`;
const renderQ=()=>{
if(qi>=qs.length)return endQuiz();
const {s,type,opts}=qs[qi];
$('qstage').innerHTML=`<div class="meta"><span>Question ${qi+1} sur ${qs.length}</span><span>Score : ${score} / ${qs.length}</span></div><div class="bar"><i style="width:${qi/qs.length*100}%"></i></div>
${type==='name'?`<div class="big">${pic(s,'Panneau mystère')}</div><p class="q">Comment s’appelle ce panneau ?</p><div class="opts">${opts.map((o,i)=>`<button class="opt" data-i="${i}" aria-label="Réponse ${i+1} : ${esc(o.n)}">${num(i)}<span>${esc(o.n)}</span></button>`).join('')}</div>`
:`<p class="q">Quel panneau veut dire : « ${esc(s.n)} » ?</p><div class="opts pics">${opts.map((o,i)=>`<button class="opt pic" data-i="${i}" aria-label="Réponse ${i+1}">${num(i)}${pic(o,'Réponse '+(i+1))}</button>`).join('')}</div>`}
<p class="hint center" style="margin-top:12px">Sur ta feuille : coche une case à la ligne ${qi+1}. Au clavier, tape 1, 2, 3 ou 4.</p>
<div id="qfb"></div>`;
$('qstage').querySelector('.opts').onclick=e=>{const b=e.target.closest('.opt');if(b&&!b.disabled)answer(+b.dataset.i)};
};
const answer=i=>{
const q=qs[qi],{s,opts}=q;const ok=opts[i].c===s.c;q.pick=i;
const good=opts.findIndex(o=>o.c===s.c);
[...$('qstage').querySelectorAll('.opt')].forEach((b,j)=>{b.disabled=true;if(j===good)b.classList.add('good');else if(j===i)b.classList.add('bad')});
if(ok){score++;known.add(s.c)}else{miss.push(s);known.delete(s.c)}
save();
$('qfb').innerHTML=`<div class="fb ${ok?'ok':'ko'}" aria-live="polite"><strong>${ok?'Bonne réponse !':'Pas tout à fait.'}</strong>${ok?'':`<p>La bonne réponse : <b>n° ${good+1} – ${esc(s.n)}</b>.</p>`}<p>${esc(s.s)}</p><p>Astuce : ${esc(s.t||FAM[s.f].d)}</p></div><div class="row" style="margin-top:14px">${canSpeak?'<button class="btn" id="qsay">Écouter</button>':''}<button class="btn main" id="qnext">${qi+1<qs.length?'Question suivante':'Voir mon résultat'}</button></div>`;
if($('qsay'))$('qsay').onclick=()=>say(s.n+'. '+s.s);
$('qnext').onclick=()=>{qi++;renderQ();$('qstage').scrollIntoView?.({block:'nearest'})};
$('qnext').focus();
};
const endQuiz=()=>{
const n=qs.length,r=score/n;
const msg=r===1?'Parfait, tu connais tous ces panneaux !':r>=.7?'Très bien ! Encore un petit effort sur les erreurs.':r>=.4?'C’est un bon début. Revois les panneaux ratés, puis rejoue.':'Pas de panique : regarde les bonnes réponses ci-dessous, puis rejoue tes erreurs.';
const rows=qs.map((q,i)=>{const good=q.opts.findIndex(o=>o.c===q.s.c);const ok=q.pick===good;return `<div class="arow${ok?' aok':' ako'}"><b>${i+1}</b>${pic(q.s)}<div><div class="aname">Bonne réponse : n° ${good+1} – ${esc(q.s.n)}</div><div class="hint">${q.type==='name'?'Question : le nom de ce panneau':'Question : retrouver ce panneau'}</div></div><span class="amark">${q.pick<0?'Pas répondu':ok?'Juste · 1/1':'Faux (tu as mis n° '+(q.pick+1)+') · 0/1'}</span></div>`}).join('');
$('qstage').innerHTML=`<p class="score">${score} / ${n}</p><p class="center" style="font-size:20px;margin:10px 0 0">${msg}</p>
<div class="row" style="justify-content:center;margin-top:18px">${miss.length?'<button class="btn main" id="qmiss">Rejouer mes erreurs</button>':''}<button class="btn" id="qnew">Nouveau quiz</button>${sheetBtn}</div><p class="hint center" id="qmsg" aria-live="polite"></p>
<h3 style="font-size:24px;margin-top:28px">Toutes les bonnes réponses</h3><p class="hint">Compare avec ta feuille : chaque ligne vaut 1 point.</p><div class="answers">${rows}</div>`;
if($('qmiss'))$('qmiss').onclick=()=>startQuiz(shuffle(miss));
$('qnew').onclick=quizSetup;
$('qsheet').onclick=()=>saveHtml('feuille-quiz-panneaux.html',quizSheet(),qMsg);
};
const quizSheet=()=>{
const rows=Array.from({length:QN},(_,i)=>`<div class="r"><b>${i+1}.</b><span class="boxes">${[1,2,3,4].map(k=>`<span class="bx"><i></i>${k}</span>`).join('')}</span><span class="pts">…… / 1</span></div>`).join('');
return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>Feuille de réponses – Quiz panneaux</title><style>
@page{size:A4;margin:14mm}body{font-family:Arial,Helvetica,sans-serif;color:#111;margin:0;background:#fff}
.bar{padding:12px 16px;background:#FFE9A8;font-size:15px;display:flex;gap:12px;align-items:center;flex-wrap:wrap}.bar button{font:inherit;font-weight:700;padding:8px 16px;border-radius:8px;border:2px solid #111;background:#F2C230;cursor:pointer}
.sheet{padding:8mm 0}h1{font-size:20pt;margin:0 0 4mm}p{margin:0 0 5mm;font-size:11pt}
.id{display:flex;gap:8mm;font-size:12pt;margin-bottom:6mm}.id span{flex:1;border-bottom:1px solid #444;padding-bottom:1mm}
.r{display:flex;align-items:center;gap:6mm;height:9.6mm;border-bottom:1px solid #ccc;font-size:13pt}.r>b{width:10mm}
.boxes{display:flex;gap:9mm;flex:1}.bx{display:inline-flex;align-items:center;gap:2mm}.bx i{display:inline-block;width:5.5mm;height:5.5mm;border:1.5px solid #111;border-radius:1mm}
.pts{white-space:nowrap;font-size:12pt}
.total{display:flex;justify-content:flex-end;gap:4mm;align-items:center;margin-top:5mm;font-size:16pt;font-weight:700}.total span{border:2px solid #111;border-radius:2mm;padding:3mm 6mm}
.scale{margin-top:3mm;font-size:10.5pt;color:#333}
@media print{.bar{display:none}.sheet{padding:0}}
<\/style><\/head><body>
<div class="bar"><button onclick="print()">Imprimer</button><span>Ou Ctrl+P (Cmd+P sur Mac). Une feuille A4 pour un quiz de ${QN} questions.</span></div>
<div class="sheet"><h1>Quiz panneaux · Feuille de réponses</h1>
<div class="id"><span>Nom :</span><span>Date :</span><span>Niveau :</span></div>
<p>Pour chaque question, coche une seule case : le numéro de la réponse choisie (1, 2, 3 ou 4).</p>
${rows}
<div class="total">Total <span>…… / ${QN}</span></div>
<p class="scale">Barème : 1 point par bonne réponse, 0 point par mauvaise réponse ou sans réponse.</p></div>
<\/body><\/html>`;
};
document.addEventListener('keydown',e=>{if(current!=='quiz'||!$('dlg').hidden||/INPUT|TEXTAREA/.test(document.activeElement.tagName))return;const k=+e.key;if(k>=1&&k<=4){const b=$('qstage').querySelector(`.opt[data-i="${k-1}"]`);if(b&&!b.disabled){e.preventDefault();answer(k-1)}}});

/* 4. Jeu des familles */
let fpool=[],fs=null,fscore=0,fturns=0,fstreak=0,fbest=0,ftimer=0;
const nextF=()=>{
clearTimeout(ftimer);
let s;do{s=fpool[Math.floor(Math.random()*fpool.length)]}while(fs&&s.c===fs.c);fs=s;
$('fstage').innerHTML=`<div class="stats"><span>Score <b>${fscore}</b> / ${fturns}</span><span>Série <b>${fstreak}</b></span><span>Record <b>${fbest}</b></span></div>
<div class="big">${pic(s,'Panneau mystère')}</div><p class="q">À quelle famille appartient ce panneau ?</p>
<div class="famopts">${GF.map(f=>`<button class="famopt" data-f="${f}">${pic(BY[FAM[f].i],'')}<span>${FAM[f].n}</span></button>`).join('')}</div><div id="ffb"></div>`;
$('fstage').querySelector('.famopts').onclick=e=>{const b=e.target.closest('.famopt');if(b&&!b.disabled)pickF(b.dataset.f)};
};
const pickF=f=>{
const s=fs,ok=f===s.f;fturns++;
$('fstage').querySelectorAll('.famopt').forEach(b=>{b.disabled=true;if(b.dataset.f===s.f)b.classList.add('good');else if(b.dataset.f===f)b.classList.add('bad')});
if(ok){fscore++;fstreak++;fbest=Math.max(fbest,fstreak)}else fstreak=0;
$('ffb').innerHTML=`<div class="fb ${ok?'ok':'ko'}" aria-live="polite"><strong>${ok?'Oui !':'Non, c’est : '+FAM[s.f].n}</strong><p>${esc(s.n)}. ${FAM[s.f].d}</p></div><div class="row" style="margin-top:14px"><button class="btn main" id="fnext">Panneau suivant</button></div>`;
$('fnext').onclick=nextF;$('fnext').focus();
if(ok)ftimer=setTimeout(()=>{if(current==='familles'&&$('fnext'))nextF()},1600);
};

/* 5. Défiler */
let sf='all',slides=[];
const renderSlides=()=>{
slides=byFam(sf);
$('track').innerHTML=slides.map((s,i)=>`<article class="slide" aria-roledescription="diapositive" aria-label="${i+1} sur ${slides.length}"><div class="big">${pic(s)}</div><p class="famname">${FAM[s.f].n} · ${esc(s.c)}${tagOf(s)}</p><h3>${esc(s.n)}</h3><p>${esc(s.s)}</p><p class="tip">Astuce : ${esc(s.t||FAM[s.f].d)}</p><div class="row">${canSpeak?`<button class="btn" data-say="${i}">Écouter</button>`:''}<button class="btn okb${known.has(s.c)?' on':''}" data-know="${i}">${known.has(s.c)?'Je le connais (enlever)':'Je le connais'}</button></div></article>`).join('');
$('track').scrollLeft=0;updPos();
};
const refreshSlides=()=>{$('track').querySelectorAll('[data-know]').forEach(b=>{const s=slides[+b.dataset.know];b.textContent=known.has(s.c)?'Je le connais (enlever)':'Je le connais';b.classList.toggle('on',known.has(s.c))})};
const step=()=>{const a=$('track').children;return a.length>1?a[1].offsetLeft-a[0].offsetLeft:$('track').clientWidth};
const idx=()=>{const w=step();return w>0?Math.round($('track').scrollLeft/w):0};
const updPos=()=>{if(!slides.length){$('spos').textContent='';return}const i=Math.min(slides.length-1,Math.max(0,idx()));$('spos').textContent=(i+1)+' / '+slides.length;$('sprev').disabled=i===0;$('snext').disabled=i===slides.length-1};
const go=d=>{const i=Math.min(slides.length-1,Math.max(0,idx()+d));const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;$('track').scrollTo({left:i*step(),behavior:reduce?'auto':'smooth'})};
let st=0;$('track').addEventListener('scroll',()=>{cancelAnimationFrame(st);st=requestAnimationFrame(updPos)});
$('sprev').onclick=()=>go(-1);$('snext').onclick=()=>go(1);
$('track').onclick=e=>{const k=e.target.closest('[data-know]'),sp=e.target.closest('[data-say]');if(k){toggleKnown(slides[+k.dataset.know]);refreshSlides();renderTiles()}if(sp){const s=slides[+sp.dataset.say];say(s.n+'. '+s.s+' '+(s.t||''))}};

/* 6. Examen chrono */
let exSet=[],exI=0,exDur=10,exFam='main',exEnd=0,exRem=0,exRun=false,exTick=0,DL=null;
const EXMAIN=[...GF,'zone','temporaire'];
const newSeries=()=>{const pool=exFam==='all'?SIGNS:SIGNS.filter(s=>EXMAIN.includes(s.f));exSet=shuffle(pool).slice(0,30)};
const exMsg=t=>{const m=$('exmsg');if(m)m.textContent=t};
const exSetup=()=>{
exStop();
$('estage').innerHTML=`<div class="setup"><h3>Quels panneaux ?</h3><div class="chips" id="exfam"><button class="chip" data-v="main" aria-pressed="${exFam==='main'}">Les principaux (danger, priorité, interdiction, obligation, fin, indication, zones)</button><button class="chip" data-v="all" aria-pressed="${exFam==='all'}">Tous, avec services et panonceaux</button></div>
<h3>Temps par panneau</h3><div class="chips" id="exdur">${[5,10,15,20].map(d=>`<button class="chip" data-v="${d}" aria-pressed="${d===exDur}">${d} secondes</button>`).join('')}</div></div>
<p class="note"><b>Comment faire :</b> télécharge la version à imprimer et imprime la feuille de réponses. Lance ensuite le chrono et écris chaque réponse sur la ligne du même numéro. La même série sert pour l’écran et pour le papier.</p>
<div class="row"><button class="btn main" id="exgo">Lancer le chrono</button><button class="btn" id="exnew">Nouvelle série au hasard</button><button class="btn" id="exdl">Télécharger la version à imprimer</button></div>
<p class="hint" id="exmsg" aria-live="polite">Série prête : 30 panneaux.</p>`;
$('exfam').onclick=e=>{const b=e.target.closest('.chip');if(!b)return;exFam=b.dataset.v;$('exfam').querySelectorAll('.chip').forEach(c=>c.setAttribute('aria-pressed',c===b));newSeries();exMsg('Nouvelle série prête : 30 panneaux.')};
$('exdur').onclick=e=>{const b=e.target.closest('.chip');if(!b)return;exDur=+b.dataset.v;$('exdur').querySelectorAll('.chip').forEach(c=>c.setAttribute('aria-pressed',c===b))};
$('exgo').onclick=()=>{exI=0;exShow()};
$('exnew').onclick=()=>{newSeries();exMsg('Nouvelle série prête : 30 panneaux, dans un nouvel ordre.')};
if($('exdl'))$('exdl').onclick=exDownload;
};
const exStop=()=>{clearInterval(exTick);exRun=false};
const exPaint=()=>{const left=Math.max(0,exEnd-Date.now());const t=$('extime');if(!t)return;t.textContent=Math.ceil(left/1000);const b=$('exbar');b.firstChild.style.width=(left/(exDur*1000)*100)+'%';b.classList.toggle('warn',left<=3000);if(left<=0)exNext()};
const exStart=ms=>{exEnd=Date.now()+ms;exRun=true;clearInterval(exTick);exTick=setInterval(exPaint,100);exPaint()};
const exPause=()=>{exRem=Math.max(0,exEnd-Date.now());exStop();const p=$('expause');if(p)p.textContent='Reprendre'};
const exShow=()=>{
const s=exSet[exI];
$('estage').innerHTML=`<div class="meta"><span>Panneau ${exI+1} sur ${exSet.length}</span><span>Écris ta réponse à la ligne ${exI+1}</span></div>
<div class="exbig">${pic(s,'Panneau numéro '+(exI+1))}</div>
<p class="timer" id="extime" aria-hidden="true">${exDur}</p><div class="tbar" id="exbar"><i></i></div>
<div class="row" style="justify-content:center"><button class="btn" id="expause">Pause</button><button class="btn" id="exskip">Panneau suivant ›</button><button class="btn kob" id="exquit">Arrêter</button></div>`;
$('expause').onclick=()=>{if(exRun)exPause();else{exStart(exRem);$('expause').textContent='Pause'}};
$('exskip').onclick=exNext;
$('exquit').onclick=exFinish;
exStart(exDur*1000);
};
const exNext=()=>{exStop();exI++;if(exI>=exSet.length)exFinish();else exShow()};
const exFinish=()=>{
exStop();
$('estage').innerHTML=`<h3 style="font-size:28px;margin-bottom:6px">Corrigé</h3><p class="hint">Compare avec ta feuille et coche les réponses justes.</p>
<p class="score" id="exscore" aria-live="polite">0 / ${exSet.length}</p>
<div id="exkey">${exSet.map((s,i)=>`<div class="krow"><b>${i+1}</b>${pic(s)}<div><div style="font-weight:700">${esc(s.n)}</div><div class="hint">${esc(s.s)}</div></div><label><input type="checkbox" data-i="${i}"> Juste</label></div>`).join('')}</div>
<div class="row" style="margin-top:20px"><button class="btn main" id="exagain">Refaire la même série</button><button class="btn" id="exnew2">Nouvelle série</button><button class="btn" id="exdl2">Télécharger la version à imprimer</button></div><p class="hint" id="exmsg" aria-live="polite"></p>`;
$('exkey').onchange=e=>{const c=e.target.closest('input');if(!c)return;const s=exSet[+c.dataset.i];if(c.checked)known.add(s.c);else known.delete(s.c);save();renderTiles();refreshSlides();$('exscore').textContent=$('exkey').querySelectorAll('input:checked').length+' / '+exSet.length};
$('exagain').onclick=()=>{exI=0;exShow()};
$('exnew2').onclick=()=>{newSeries();exSetup()};
if($('exdl2'))$('exdl2').onclick=exDownload;
$('estage').scrollIntoView?.({block:'start'});
};
const printDoc=()=>{
const d=new Date().toLocaleDateString('fr-FR');
const lines=exSet.map((s,i)=>`<div class="line"><b>${i+1}.</b><span></span></div>`).join('');
const cells=p=>exSet.slice(p*15,p*15+15).map((s,i)=>`<div class="cell"><b>${p*15+i+1}</b>${s.v}<span class="ans"></span></div>`).join('');
const key=exSet.map((s,i)=>`<div class="k"><b>${i+1}.</b>${s.v}<span>${esc(s.n)}</span></div>`).join('');
return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>Examen panneaux du ${d}</title><style>
@page{size:A4;margin:12mm}body{font-family:Arial,Helvetica,sans-serif;color:#111;margin:0}
.bar{padding:12px 16px;background:#FFE9A8;font-size:15px;display:flex;gap:12px;align-items:center;flex-wrap:wrap}.bar button{font:inherit;font-weight:700;padding:8px 16px;border-radius:8px;border:2px solid #111;background:#F2C230;cursor:pointer}
.page{padding:8mm 0;break-after:page;page-break-after:always}.page:last-child{break-after:auto}
h1{font-size:19pt;margin:0 0 3mm}h2{font-size:14pt;margin:0 0 3mm}p{margin:0 0 4mm;font-size:11pt}
.id{display:flex;gap:10mm;font-size:12pt;margin-bottom:6mm}.id span{flex:1;border-bottom:1px solid #444;padding-bottom:1mm}
.lines{columns:2;column-gap:12mm}.line{display:flex;gap:3mm;align-items:flex-end;height:14mm;break-inside:avoid;font-size:12pt}.line b{width:9mm}.line span{flex:1;border-bottom:1px solid #444}
.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:3mm}
.cell{border:1px solid #999;border-radius:3mm;padding:2mm 3mm;height:41mm;display:flex;flex-direction:column;break-inside:avoid}
.cell b{font-size:12pt}.cell svg{width:100%;height:23mm;margin:1mm 0}.cell .ans{margin-top:auto;border-bottom:1px solid #444;height:7mm}
.keys{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:repeat(15,auto);grid-auto-flow:column;gap:1mm 8mm}.k{display:flex;gap:3mm;align-items:center;height:15mm;border-bottom:1px solid #ccc;font-size:10.5pt;break-inside:avoid}.k b{width:8mm}.k svg{width:14mm;height:12mm;flex:none}
@media print{.bar{display:none}.page{padding:0}}
<\/style><\/head><body>
<div class="bar"><button onclick="print()">Imprimer</button><span>Ou Ctrl+P (Cmd+P sur Mac). La page 1 sert avec le chrono à l’écran ; les pages 2 et 3 servent pour le test sur papier ; la dernière page est le corrigé.</span></div>
<div class="page"><h1>Examen panneaux · Feuille de réponses</h1><div class="id"><span>Nom :</span><span>Date : ${d}</span><span>Score : &nbsp;&nbsp;&nbsp;&nbsp; / 30</span></div><p>Lance le chrono sur l’écran : chaque panneau reste ${exDur} secondes. Écris ce qu’il veut dire sur la ligne du même numéro.</p><div class="lines">${lines}</div></div>
<div class="page"><h1>Examen panneaux · Test sur papier (1 à 15)</h1><p>Écris sous chaque panneau ce qu’il veut dire.</p><div class="grid">${cells(0)}</div></div>
<div class="page"><h2>Test sur papier (16 à 30)</h2><div class="grid">${cells(1)}</div></div>
<div class="page"><h1>Corrigé</h1><p>À regarder seulement à la fin.</p><div class="keys">${key}</div></div>
<\/body><\/html>`;
};
const saveHtml=async(filename,html,msg)=>{
if(DL){
try{await DL.save({filename,data:html});msg('Fichier enregistré. Ouvre-le, puis clique sur « Imprimer ».')}
catch(e){msg(e&&e.code==='declined'?'Téléchargement annulé.':e&&e.code==='host_unavailable'?'Ouvre le site dans un navigateur sur ordinateur pour télécharger la feuille.':'Le téléchargement n’a pas marché. Réessaie dans un instant.')}
return}
try{const url=URL.createObjectURL(new Blob([html],{type:'text/html'}));const a=document.createElement('a');a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000);msg('Fichier téléchargé. Ouvre-le, puis clique sur « Imprimer ».')}
catch(e){msg('Le téléchargement n’a pas marché dans ce navigateur.')}
};
const exDownload=()=>saveHtml('examen-panneaux.html',printDoc(),exMsg);

document.addEventListener('keydown',e=>{
if(!$('dlg').hidden){if(e.key==='Escape')closeDlg();if(e.key==='ArrowRight')$('dnext').click();if(e.key==='ArrowLeft')$('dprev').click();return}
if(current==='defiler'&&!/INPUT|TEXTAREA/.test(document.activeElement.tagName)){if(e.key==='ArrowRight'){e.preventDefault();go(1)}if(e.key==='ArrowLeft'){e.preventDefault();go(-1)}}
});

/* Démarrage */
const init=data=>{
SIGNS=data;BY=Object.fromEntries(SIGNS.map(s=>[s.c,s]));
fpool=SIGNS.filter(s=>GF.includes(s.f));
$('loading').remove();
$('fams').innerHTML=Object.entries(FAM).map(([k,f])=>`<div class="fam">${pic(BY[f.i],f.n)}<div><b>${f.n}</b><span>${f.d}</span></div></div>`).join('');
chips($('lchips'),lf,f=>{lf=f;renderTiles()});
$('search').oninput=e=>{lq=e.target.value;renderTiles()};
$('tiles').onclick=e=>{const t=e.target.closest('.tile');if(t){lastFocus=t;openDlg(+t.dataset.i)}};
$('dsay').hidden=!canSpeak;
$('dsay').onclick=()=>{const s=list[cur];say(s.n+'. '+s.s+' '+(s.t||''))};
$('dknow').onclick=()=>{toggleKnown(list[cur]);fillDlg();refreshSlides()};
$('dprev').onclick=()=>{if(cur>0){cur--;fillDlg()}};
$('dnext').onclick=()=>{if(cur<list.length-1){cur++;fillDlg()}};
$('dclose').onclick=closeDlg;
$('dlg').onclick=e=>{if(e.target===$('dlg'))closeDlg()};
chips($('cchips'),cf,f=>{cf=f;startCards()});
$('onlynew').onchange=startCards;
chips($('schips'),sf,f=>{sf=f;renderSlides()});
renderReset();renderTiles();startCards();quizSetup();renderSlides();meter();
newSeries();exSetup();
show(location.hash.slice(1));
try{const u=window.claude&&window.claude.use&&window.claude.use('downloads');if(u&&u.then)u.then(x=>{DL=x||null;if(DL&&!exRun&&$('exgo'))exSetup()}).catch(()=>{})}catch(e){}
};
fetch('signs.json').then(r=>{if(!r.ok)throw new Error(r.status);return r.json()}).then(init).catch(()=>{$('loading').textContent='Les panneaux n’ont pas pu se charger. Recharge la page pour réessayer.'});
}
