/* ACKICKS: legge dati/catalogo.js e disegna le pagine. Per cambiare i prodotti non serve toccare questo file. */
(async () => {
let C = window.CATALOGO;
const inProva = new URLSearchParams(location.search).has('anteprima');
if (inProva) try { C = JSON.parse(localStorage.getItem('ackicks-bozza')).cat || C; } catch {}
const fotoNuove = {};
if (inProva) try { for (const [n, b] of Object.entries(await window.fotoBozza.tutte())) fotoNuove[n] = URL.createObjectURL(b); } catch {}

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const main = $('#contenuto'), S = C.impostazioni;
const igChat = 'https://ig.me/m/' + encodeURIComponent(S.instagram), igProfilo = 'https://www.instagram.com/' + encodeURIComponent(S.instagram) + '/';

/* ---------- dati ---------- */
const sotto = {}, padre = {};
C.categorie.forEach(c => c.sotto.forEach(s => { sotto[s.id] = s; padre[s.id] = c; }));
const nuovi = C.nuovo.filter(p => !p.nascosto);
const usati = S.used === 'aperto' ? C.used : [];
const inCat = (p, id) => p.tag.some(t => padre[t]?.id === id);
const numT = t => { const [a, f] = String(t).split(' '); const [n, d] = (f || '0/1').split('/'); return parseFloat(a) + n / d; };
const perT = (a, b) => numT(a) - numT(b);
const expr = p => p.express || [];
// elenchi trasversali: best seller (spunta nel pannello) e nuove release (mese di uscita, restano 12 mesi)
const mesi = m => { const [a, b] = m.split('-').map(Number), o = new Date(); return (o.getFullYear() - a) * 12 + o.getMonth() + 1 - b; };
const recente = p => !!p.uscita && mesi(p.uscita) < (S.mesiRelease || 12);
// paia già in casa: prezzo proprio, scontato finché durano gli sconti
const natale = S.sconti && Date.now() < Date.parse(S.sconti.fino) ? S.sconti : null;
// saldi: partono e finiscono da soli; prima e dopo vale il prezzo pieno. taglie = eccezioni [saldo, pieno]
const promo = S.promo && Date.now() >= Date.parse(S.promo.dal) && Date.now() < Date.parse(S.promo.fino) ? S.promo : null;
const saldi = natale || promo;
nuovi.forEach(p => {
  const x = p.saldo; if (!x) return;
  const v = promo ? x.prezzo : x.pieno, k = promo ? 0 : 1;
  p.prezzi = Object.fromEntries(p.taglie.map(t => [t, x.taglie?.[t]?.[k] ?? v])); p.prezzo = v; p.prezzoFisso = !x.taglie; delete p.prezzoMax;
  if (promo) { p.prima = x.pieno; delete p.prezzoExpress; }
});
const prEx = p => p.prezzoExpress && expr(p).length ? (natale && p.prezzoExpress.scontato ? { ora: p.prezzoExpress.scontato, prima: p.prezzoExpress.prezzo } : { ora: !natale && p.prezzoExpress.dopo || p.prezzoExpress.prezzo }) : null;
const scontato = p => !!(prEx(p)?.prima || promo && p.saldo);
// stesso modello in versione uomo e GS: si riconoscono dal nome
const gs = p => / \(GS\)$/.test(p.nome), base = p => p.nome.replace(/ \((GS|W)\)$/, '');
const coppia = p => nuovi.find(x => x !== p && gs(x) !== gs(p) && base(x) === base(p));
const minimo = p => { const x = prEx(p); return x && p.prezzo != null ? Math.min(x.ora, p.prezzo) : x ? x.ora : p.prezzo; };
const LISTE = { ...(saldi && { sconti: { nome: saldi.nome, si: scontato } }), best: { nome: 'Best seller', si: p => p.bestSeller && !(gs(p) && coppia(p)) }, release: { nome: 'Nuove release', si: recente }, sotto150: { nome: 'Sotto i 150 €', si: p => minimo(p) != null && minimo(p) < 150 } };
// gruppi: più sottocategorie in una pagina sola (es. Jordan 1 = High, Low e Mid)
const gruppi = Object.fromEntries((S.gruppi || []).map(g => [g.id, g]));
const inLista = k => { const l = nuovi.filter(LISTE[k].si); return k === 'release' ? l.sort((a, b) => b.uscita.localeCompare(a.uscita)) : k === 'sconti' ? l.sort((a, b) => quanto(b) - quanto(a)) : l; };
const vociMenu = () => { const v = liste.map(k => [k, LISTE[k].nome]); if (nuovi.some(p => expr(p).length)) v.splice(v[0]?.[0] === 'sconti' ? 1 : 0, 0, ['express', 'Express']); return v; };
// sconto in percentuale, per difetto
const quanto = p => { const x = prEx(p) || p.prima && { ora: p.prezzo, prima: p.prima }; return x?.prima ? Math.floor((1 - x.ora / x.prima) * 100) : 0; };
const liste = Object.keys(LISTE).filter(k => nuovi.some(LISTE[k].si));
const garanzie = (c, h) => S.garanzie?.length ? `<ul class="${c}">${S.garanzie.map(g => `<li><${h}>${esc(g.titolo)}</${h}><p>${esc(g.testo)}</p></li>`).join('')}</ul>` : '';
const euro = n => Number(n).toLocaleString('it-IT', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }) + ' €';
const prezzo = p => p.prezzo == null ? 'Prezzo su richiesta' : p.prezzoMax ? euro(p.prezzo).replace(' €', '') + '–' + euro(p.prezzoMax) : (p.taglie && p.prezzoFisso !== true ? 'da ' : '') + euro(p.prezzo);
const barrato = (p, t) => p.prima ? ` <s>${euro(p.saldo.taglie?.[t]?.[1] ?? p.prima)}</s>` : '';
const euroEx = x => euro(x.ora) + (x.prima ? ` <s>${euro(x.prima)}</s>` : '');
// fasce di prezzo del filtro: un paio compare in ogni fascia toccata dai suoi prezzi
const FASCE = [[0, 100, 'Meno di 100 €'], [100, 150, '100–150 €'], [150, 200, '150–200 €'], [200, 300, '200–300 €'], [300, 500, '300–500 €'], [500, 1000, '500–1000 €'], [1000, Infinity, 'Oltre 1000 €']];
const prezziDi = p => {
  const sc = F.taglie.size ? p.taglie.filter(t => F.taglie.has(t)) : p.taglie, ex = expr(p), casa = prEx(p), l = [];
  if (casa && sc.some(t => ex.includes(t))) l.push([casa.ora, casa.ora]);
  const altre = sc.filter(t => !(casa && ex.includes(t)));
  if (F.express || p.prezzo == null || !altre.length && casa) return l.length || !F.express || p.prezzo == null ? l : [[p.prezzo, p.prezzoMax || p.prezzo]];
  if (p.prezzi) return l.concat(altre.filter(t => p.prezzi[t]).map(t => [p.prezzi[t], p.prezzi[t]]));
  return l.concat([[p.prezzo, p.prezzoMax || p.prezzo]]);
};
const inFascia = (p, i) => prezziDi(p).some(([a, b]) => a < FASCE[i][1] && b >= FASCE[i][0]);
const voto = v => String(v).replace('.', ',') + '/10';
const alta = p => /\b(high|mid)\b|jordan (3|4|5|11)\b/i.test(p.nome);
const fraTaglie = l => { const o = [...l].sort(perT); return !o.length ? 'Taglie su richiesta' : o.length === 1 ? 'Taglia ' + o[0] : `Taglie ${o[0]}–${o.at(-1)}`; };

/* ---------- pezzi ---------- */
const immagine = (f, nome, pigra) => `<img src="${esc(fotoNuove[f] || f)}" alt="${esc(nome)}"${pigra ? ' loading="lazy"' : ''}>`;
const vuota = p => window.sagoma(p.id, alta(p)) + '<span class="attesa">Foto in arrivo</span>';
const targa = (t, c = '') => `<span class="targa ${c}">${esc(t)}</span>`;
const esempio = p => p.esempio ? targa('Esempio', 'lieve') : '';
const scheda = p => `<a class="paio" href="#p-${esc(p.id)}"><div class="foto">${p.foto?.[0] ? immagine(p.foto[0], p.nome, 1) : vuota(p)}<div class="targhe">${quanto(p) ? targa('−' + quanto(p) + '%', 'saldo') : ''}${expr(p).length ? targa('Express 24-48h') : ''}${esempio(p)}</div></div>
<h3>${esc(p.nome)}</h3><p class="prezzo">${prEx(p) ? euroEx(prEx(p)) : prezzo(p) + barrato(p)}</p><p class="tg">${!(promo && p.saldo) && expr(p).length && expr(p).length < p.taglie.length ? 'Express: ' + expr(p).map(esc).join(', ') : esc(fraTaglie(p.taglie))}</p>${prEx(p) && expr(p).length < p.taglie.length ? `<p class="tg">Altre taglie: ${prezzo(p).toLowerCase()}</p>` : ''}</a>`;
const schedaU = p => `<a class="paio${p.venduto ? ' venduto' : ''}" href="#u-${esc(p.id)}"><div class="foto">${p.foto?.[0] ? immagine(p.foto[0], p.nome, 1) : vuota(p)}<div class="targhe">${targa(voto(p.voto), 'scura')}${esempio(p)}</div>${p.venduto ? '<span class="venduta">Venduto</span>' : ''}</div>
<h3>${esc(p.nome)}</h3><p class="prezzo">${prezzo(p)}</p><p class="tg">Taglia ${esc(p.taglia)}${p.legit ? ', legit check fatto' : ''}</p></a>`;
const fila = (titolo, testo, link, lista, fn) => lista.length ? `<section class="sez dentro"><div class="capo"><div><h2>${esc(titolo)}</h2>${testo ? `<p>${esc(testo)}</p>` : ''}</div><a href="${link}">Vedi tutte</a></div><div class="fila">${lista.slice(0, 10).map(fn).join('')}</div></section>` : '';

/* ---------- testata ---------- */
// conto alla rovescia: un solo orologio per tutti i timer della pagina
const fine = saldi && Date.parse(saldi.fino);
const pezzi = () => { const s = Math.max(0, Math.floor((fine - Date.now()) / 1000)); return [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60]; };
const due = n => String(n).padStart(2, '0');
const NOMI = [['giorno', 'giorni'], ['ora', 'ore'], ['min', 'min'], ['sec', 'sec']];
const timer = () => `<span class="timer" role="timer" data-timer aria-label="Tempo rimasto">${pezzi().map((n, i) => `<span><b>${i ? due(n) : n}</b><small>${NOMI[i][n === 1 ? 0 : 1]}</small></span>`).join('')}</span>`;
const breve = () => { const [g, o, m, s] = pezzi(); return (g ? g + 'g ' : '') + due(o) + ':' + due(m) + ':' + due(s); };
const ultime = () => fine - Date.now() < 864e5 ? 'Ultime ore' : fine - Date.now() < 4 * 864e5 ? 'Ultimi giorni' : `Hai tempo fino al ${new Date(fine).toLocaleDateString('it-IT', { day: 'numeric', month: 'long' })}`;
const batti = () => {
  if (Date.now() >= fine) return location.reload(); // finiti gli sconti la pagina si ricarica con i prezzi nuovi
  const p = pezzi();
  $$('[data-timer]').forEach(t => p.forEach((n, i) => { const c = t.children[i]; c.firstChild.textContent = i ? due(n) : n; c.lastChild.textContent = NOMI[i][n === 1 ? 0 : 1]; }));
  $$('[data-breve]').forEach(t => t.textContent = breve());
};
if (saldi && inLista('sconti').length) { $('#avviso').innerHTML = `<a href="#sconti">${esc(saldi.nome)}: finiscono tra <b data-breve>${breve()}</b></a>`; $('#avviso').hidden = false; setInterval(batti, 1000); }
else if (S.avviso) { $('#avviso').textContent = S.avviso; $('#avviso').hidden = false; }
if (inProva) $('#avviso').insertAdjacentHTML('beforebegin', '<p class="prova">Anteprima della tua bozza: la vedi solo tu, su questo dispositivo.</p>');
$$('[data-ig]').forEach(a => a.href = igChat);
$$('[data-ig-profilo]').forEach(a => { a.href = igProfilo; a.textContent = '@' + S.instagram; });
$('#menu').innerHTML = vociMenu().map(([k, n]) => `<div><a class="voce" href="#${k}">${n}</a></div>`).join('') + C.categorie.map(c => `<div><a class="voce" href="#c-${esc(c.id)}">${esc(c.nome)}</a>${c.sotto.length ? `<button class="piu" aria-label="Sottocategorie ${esc(c.nome)}" aria-expanded="false">+</button><div class="sotto">${c.sotto.map(s => `<a href="#s-${esc(s.id)}">${esc(s.nome)}</a>`).join('')}</div>` : ''}</div>`).join('')
  + `<div class="solo-menu"><a class="voce" href="#recensioni">Recensioni</a></div><div class="solo-menu"><a class="voce" href="#domande">Domande frequenti</a></div>`
  + (S.used !== 'nascosto' ? '<a class="voce usato" href="#used"><span>Used</span></a>' : '');
const menu = v => { $('#menu').classList.toggle('aperto', v); $('#menuApri').setAttribute('aria-expanded', v); };
$('#menuApri').onclick = e => { e.stopPropagation(); menu(!$('#menu').classList.contains('aperto')); };
$('#menu').onclick = e => {
  const b = e.target.closest('.piu'); if (b) { const v = b.parentNode.classList.toggle('espanso'); b.setAttribute('aria-expanded', v); b.textContent = v ? '–' : '+'; }
  if (e.target.closest('a')) { menu(false); document.activeElement.blur(); }
};
document.addEventListener('click', e => { if (!e.target.closest('#menu')) menu(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { menu(false); $('.filtri')?.classList.remove('aperto'); } });

let tToast;
const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('su'); clearTimeout(tToast); tToast = setTimeout(() => e.classList.remove('su'), 4200); };

/* ---------- home ---------- */
// riquadri a scorrimento: foto grande, nome, link a una categoria o sottocategoria
const vetrina = () => {
  const l = (S.vetrina || []).filter(v => v.foto && (sotto[v.va.slice(2)] || gruppi[v.va.slice(2)] || C.categorie.some(c => 'c-' + c.id === v.va)));
  return l.length ? `<section class="sez dentro" aria-label="Categorie"><div class="capo"><h2>Scegli la categoria</h2><div class="frecce"><button data-scorri="-1" aria-label="Categorie precedenti"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><button data-scorri="1" aria-label="Categorie successive"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button></div></div><div class="vetrina" id="vetrina">${l.map(v => `<a href="#${esc(v.va)}">${immagine(v.foto, '', 1)}<span>${esc(v.nome)}</span></a>`).join('')}</div></section>` : '';
};
const frecce = () => { const v = $('#vetrina'); if (!v) return; const [a, b] = $$('[data-scorri]'), max = v.scrollWidth - v.clientWidth; a.disabled = v.scrollLeft < 4; b.disabled = v.scrollLeft > max - 4; a.parentNode.hidden = max < 4; };
addEventListener('resize', frecce);
// grafiche speciali dei banner: ogni stile ha la sua scena, senza stile si vede la foto
const fig = (f, pigra = 1) => `<img src="${esc(f)}" alt=""${pigra ? ' loading="lazy"' : ''}>`;
const SCENE = {
  nastri: f => [0, 1, 2].map(r => { const l = f.filter((_, i) => i % 3 === r); return `<div class="nastro">${[...l, ...l].map(x => fig(x, 0)).join('')}</div>`; }).join(''),
  colori: (f, n = []) => f.map((x, i) => `<div class="colore"><b>${esc(n[i] || '')}</b>${fig(x)}</div>`).join(''),
  adesivi: f => f.map(x => fig(x)).join(''),
  fette: f => f.map(x => `<div class="fetta"><b>9060</b>${fig(x)}</div>`).join(''),
};
const scena = b => `<div class="scena">${SCENE[b.stile](b.scarpe, b.nomi)}</div>`;
// banner a scorrimento: la lastra degli sconti compare da sola finché durano
const giro = sc => {
  const l = [...(sc.length ? [{ sconti: 1, titolo: saldi.nome, testo: `${ultime()} per prenderle a questo prezzo. ${natale ? 'Paia già in magazzino, spedite in 24-48h.' : saldi.testo || ''}`, bottone: 'Vedi gli sconti', va: 'sconti', foto: saldi.foto || sc[0].foto[0] }] : []), ...(S.banner?.length ? S.banner : [{ titolo: S.titolo, testo: S.sottotitolo, bottone: 'Guarda il catalogo', va: 'nuovo', foto: 'loghi/ackicks-tondo.png' }])];
  return `<section class="giro" aria-roledescription="carosello" aria-label="In primo piano"><div class="lastre" id="lastre">${l.map((b, i) => `<div class="lastra${b.sconti ? ' saldi' : SCENE[b.stile] && b.scarpe?.length ? ' ' + b.stile : ''}" role="group" aria-roledescription="diapositiva" aria-label="${i + 1} di ${l.length}"><div class="lastra-testo"><h${i ? 2 : 1}>${esc(b.titolo)}</h${i ? 2 : 1}><p>${esc(b.testo)}</p>${b.sconti ? timer() : ''}<a class="bott bianco" href="#${esc(b.va)}">${esc(b.bottone)}</a></div>${b.sconti && saldi.scarpe?.length ? `<div class="botto"><p class="cifra"><small>fino al</small>−${quanto(sc[0])}%</p>${saldi.scarpe.map(f => `<img src="${esc(f)}" alt="">`).join('')}</div>` : SCENE[b.stile] && b.scarpe?.length ? scena(b) : `<div class="lastra-foto"><img src="${esc(fotoNuove[b.foto] || b.foto)}" alt=""${i ? ' loading="lazy"' : ' fetchpriority="high"'}></div>`}</div>`).join('')}</div>${l.length > 1 ? `<div class="giro-com"><button class="ferma" id="ferma" aria-label="Ferma lo scorrimento"><svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg></button>${l.map((b, i) => `<button class="tacca" data-lastra="${i}" aria-label="Vai a ${esc(b.titolo)}"></button>`).join('')}</div>` : ''}</section>`;
};
let tGiro;
const gira = () => {
  clearInterval(tGiro); const v = $('#lastre'), t = $$('.tacca'); if (!v || !t.length) return;
  const dove = () => Math.round(v.scrollLeft / v.clientWidth), calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const segna = () => { const k = dove(); t.forEach((b, i) => i === k ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')); [...v.children].forEach((x, i) => x.classList.toggle('qui', i === k)); };
  const va = i => v.scrollTo({ left: v.clientWidth * i, behavior: calmo ? 'auto' : 'smooth' });
  let fermo = calmo, sopra = false;
  const icona = () => { const f = $('#ferma');  f.setAttribute('aria-label', fermo ? 'Riprendi lo scorrimento' : 'Ferma lo scorrimento'); f.innerHTML = `<svg viewBox="0 0 24 24"><path d="${fermo ? 'M8 5l11 7-11 7z' : 'M8 5v14M16 5v14'}"/></svg>`; };
  v.onscroll = segna; segna(); icona();
  t.forEach((b, i) => b.onclick = () => { fermo = true; icona(); va(i); });
  $('#ferma').onclick = () => { fermo = !fermo; icona(); v.parentNode.classList.toggle('fermo', fermo); };
  const g = v.parentNode; g.onmouseenter = g.onfocusin = () => sopra = true; g.onmouseleave = g.onfocusout = () => sopra = false;
  v.addEventListener('focusin', () => sopra = true); v.addEventListener('focusout', () => sopra = false);
  v.addEventListener('touchstart', () => { fermo = true; icona(); }, { passive: true });
  tGiro = setInterval(() => { if (!v.isConnected) return clearInterval(tGiro); if (!fermo && !sopra && !document.hidden) va((dove() + 1) % t.length); }, 5500);
};
const offerta = sc => `<section class="offerta"><div class="dentro sez"><div class="offerta-capo"><div><h2>${esc(saldi.nome)}</h2><p>${ultime()}. Allo scadere del tempo i prezzi risalgono.${saldi.nota ? ' ' + esc(saldi.nota) + '.' : ''}</p></div>${timer()}</div><div class="fila">${sc.map(scheda).join('')}</div><a class="bott bianco" href="#sconti">Vedi tutte le offerte</a></div></section>`;
const dom = () => (S.domande || []).filter(x => !x.solo || (x.solo === 'sconti' ? natale : promo));
const fisarmonica = l => `<div class="domande">${l.map(x => `<details><summary>${esc(x.d)}</summary><p>${esc(x.r)}</p></details>`).join('')}</div>`;
// recensioni: Trustpilot e messaggi ricevuti in DM
const REC = S.recensioni?.lista || [];
const stelle = n => `<span class="stelle" role="img" aria-label="${n} stelle su 5">${'★'.repeat(n)}<i>${'★'.repeat(5 - n)}</i></span>`;
const voce = r => `<figure class="voce-c${r.da === 'dm' ? ' dm' : ''}">${r.stelle ? stelle(r.stelle) : ''}<blockquote>${r.titolo ? `<b>${esc(r.titolo)}</b>` : ''}${esc(r.testo)}</blockquote><figcaption>${r.da === 'dm' ? esc(r.nome || 'Cliente') + ', messaggio su Instagram' : esc(r.nome) + (r.data ? ', ' + esc(r.data) : '')}</figcaption></figure>`;
const voto5 = () => S.recensioni?.voto ? `<p class="voto5"><b>${esc(S.recensioni.voto)}</b> su 5 su <a href="${esc(S.recensioni.link)}" target="_blank" rel="noopener">Trustpilot</a>, con ${esc(S.recensioni.quante)} recensioni</p>` : '';
const dicono = () => { const tp = REC.filter(r => r.da !== 'dm'), dm = REC.filter(r => r.da === 'dm'), l = tp.flatMap((r, i) => dm[i] ? [r, dm[i]] : [r]).slice(0, 8); return l.length ? `<section class="sez dentro"><div class="capo"><div><h2>Cosa dicono i clienti</h2>${voto5()}</div><a href="#recensioni">Tutte le recensioni</a></div><div class="fila larga">${l.map(voce).join('')}</div></section>` : ''; };
const paginaRecensioni = () => {
  const tp = REC.filter(r => r.da !== 'dm'), dm = REC.filter(r => r.da === 'dm');
  main.innerHTML = `<div class="dentro pagina"><h1>Recensioni</h1>${voto5()}${tp.length ? `<h2>Da Trustpilot</h2><p class="fonte">Lasciate dai clienti sul vecchio sito ackicks.com.</p><div class="muro">${tp.map(voce).join('')}</div>` : ''}${dm.length ? `<h2>Dai messaggi in DM</h2><p class="fonte">Quello che mi scrivono quando arrivano le scarpe.</p><div class="muro">${dm.map(voce).join('')}</div>` : ''}<h2>Hai comprato da me?</h2><p>Mandami in DM una foto delle tue scarpe e due righe: le aggiungo qui.</p><a class="bott" href="${igChat}" target="_blank" rel="noopener">Scrivimi su Instagram</a></div>`;
};
const paginaDomande = () => { main.innerHTML = `<div class="dentro pagina"><h1>Domande frequenti</h1>${fisarmonica(dom())}<h2>Hai un altro dubbio?</h2><p>Scrivimi su Instagram: ti rispondo io.</p><a class="bott" href="${igChat}" target="_blank" rel="noopener">Scrivimi su Instagram</a></div>`; };
// tutto il riquadro porta alle domande frequenti
const come = () => `<a class="sez come" href="#domande"><div class="dentro"><div class="capo"><h2>Come si compra</h2><span class="vai">Domande frequenti</span></div><ol class="passi"><li><h3>Scegli il paio</h3><p>Apri la scheda e tocca la tua taglia.</p></li><li><h3>Scrivimi su Instagram</h3><p>Il messaggio è già pronto: si copia da solo, in chat ti basta incollarlo.</p></li><li><h3>Ci accordiamo in DM</h3><p>Confermo disponibilità e prezzo, poi definiamo pagamento e consegna.</p></li></ol></div></a>`;
const home = () => {
  const ex = nuovi.filter(p => expr(p).length);
  const sc = saldi ? inLista('sconti') : [];
  main.innerHTML = `${giro([])}
${S.garanzie?.length ? `<section class="dentro" aria-label="Le garanzie di ACKICKS">${garanzie('sicure', 'h2')}</section>` : ''}
${fila('Express, partono in 24-48h', 'Paia già in magazzino, nelle taglie indicate.', '#express', ex.filter(p => !sc.includes(p)), scheda)}
${fila('Best seller', 'I modelli più richiesti.', '#best', inLista('best'), scheda)}
${sc.length ? offerta(sc) : ''}
${come()}
${fila('Nuove release', 'Le ultime uscite, dalla più recente.', '#release', inLista('release'), scheda)}
${fila('Sotto i 150 €', 'Modelli con almeno una taglia sotto i 150 €.', '#sotto150', inLista('sotto150'), scheda)}
${vetrina()}
${(S.inEvidenza || []).filter(id => sotto[id]).map(id => fila(sotto[id].nome, '', '#s-' + id, nuovi.filter(p => p.tag.includes(id)), scheda)).join('')}
${dicono()}
${dom().length ? `<section class="sez dentro"><div class="capo"><h2>Domande frequenti</h2><a href="#domande">Vedi tutte</a></div>${fisarmonica(dom().slice(0, 4))}</section>` : ''}
${S.used === 'nascosto' ? '' : `<section class="fascia"><div class="dentro sez">${S.used === 'arrivo' ? presto('h2') : `<div class="capo"><div><h2>ACKICKS Used</h2><p>${esc(S.usedTesto)}</p></div><a href="#used">Vedi tutte</a></div><div class="fila">${usati.slice(0, 8).map(schedaU).join('')}</div>`}</div></section>`}`;
  gira();
  if ($('#vetrina')) { $('#vetrina').onscroll = frecce; frecce(); }
};
const presto = h => `<div class="solo"><${h}>ACKICKS Used</${h}><p>${esc(S.usedArrivo)}</p><a class="bott bianco" href="${igProfilo}" target="_blank" rel="noopener">Segui @${esc(S.instagram)}</a></div>`;

/* ---------- catalogo ---------- */
const F = { taglie: new Set(), fasce: new Set(), express: false, q: '', ordine: 'novita', quante: 24 };
const FU = { taglie: new Set(), libere: false };
let ambito = {};
const norma = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const testoDi = p => norma([p.nome, p.codice, ...p.tag.flatMap(t => [sotto[t]?.nome, padre[t]?.nome])].join(' '));
const diAmbito = (p, a = ambito) => a.l ? !!LISTE[a.l].si(p) : a.g ? p.tag.some(t => gruppi[a.g].tag.includes(t)) : a.s ? p.tag.includes(a.s) : a.c ? inCat(p, a.c) : true;
const passa = (p, senzaTaglia, senzaFascia) => (!F.express || expr(p).length)
  && (senzaFascia || !F.fasce.size || [...F.fasce].some(i => inFascia(p, i)))
  && (senzaTaglia || !F.taglie.size || (F.express ? expr(p) : p.taglie).some(t => F.taglie.has(t)))
  && (!F.q || norma(F.q).split(/\s+/).every(w => testoDi(p).includes(w)));

const catalogo = a => {
  ambito = a; F.quante = 24;
  const c = a.s ? padre[a.s] : C.categorie.find(x => x.id === a.c), titolo = a.l ? LISTE[a.l].nome : a.g ? gruppi[a.g].nome : a.s ? sotto[a.s].nome : c ? c.nome : lista === 'express' ? 'Express' : 'Tutto il nuovo';
  main.innerHTML = `<div class="testa-cat"><div class="dentro"><p class="briciole"><a href="#home">Home</a> / ${c ? `<a href="#nuovo">Nuovo</a>${a.s ? ` / <a href="#c-${esc(c.id)}">${esc(c.nome)}</a>` : ''}` : a.l || a.g ? `<a href="#nuovo">Nuovo</a> / ${esc(titolo)}` : 'Nuovo'}</p><h1>${esc(titolo)}</h1>
<div class="gett">${c ? `<a href="#c-${esc(c.id)}"${a.s ? '' : ' aria-current="page"'}>Tutte</a>` + c.sotto.map(s => `<a href="#s-${esc(s.id)}"${s.id === a.s ? ' aria-current="page"' : ''}>${esc(s.nome)}</a>`).join('') : a.g ? `<a href="#g-${esc(a.g)}" aria-current="page">Tutte</a>` + gruppi[a.g].tag.filter(t => sotto[t]).map(t => `<a href="#s-${esc(t)}">${esc(sotto[t].nome)}</a>`).join('') : liste.map(k => `<a href="#${k}"${a.l === k ? ' aria-current="page"' : ''}>${LISTE[k].nome}</a>`).join('') + C.categorie.map(x => `<a href="#c-${esc(x.id)}">${esc(x.nome)}</a>`).join('')}</div></div></div>
<div class="dentro cat"><aside class="filtri" id="filtri" aria-label="Filtri"></aside><div>
<div class="barra"><input type="search" id="q" placeholder="Cerca un modello" aria-label="Cerca un modello" value="${esc(F.q)}"><button class="bott vuoto apri-filtri" id="apriFiltri">Filtri</button><select id="ordine" aria-label="Ordina">${[['novita', 'Consigliati'], ['su', 'Prezzo crescente'], ['giu', 'Prezzo decrescente'], ['nome', 'Nome A-Z']].map(([v, t]) => `<option value="${v}"${F.ordine === v ? ' selected' : ''}>${t}</option>`).join('')}</select></div>
<div class="attivi" id="attivi"></div><div id="lista"></div></div></div>`;
  $('#q').oninput = e => { F.q = e.target.value.trim(); F.quante = 24; elenco(); };
  $('#ordine').onchange = e => { F.ordine = e.target.value; elenco(); };
  $('#apriFiltri').onclick = () => $('#filtri').classList.add('aperto');
  elenco();
};
const elenco = () => {
  let l = (ambito.l ? inLista(ambito.l) : nuovi.filter(p => diAmbito(p))).filter(p => passa(p));
  const pr = (p, v) => minimo(p) ?? v;
  if (F.ordine === 'su') l.sort((a, b) => pr(a, 1e9) - pr(b, 1e9));
  if (F.ordine === 'giu') l.sort((a, b) => pr(b, -1) - pr(a, -1));
  if (F.ordine === 'nome') l.sort((a, b) => a.nome.localeCompare(b.nome, 'it'));
  const attivo = F.express || F.taglie.size || F.fasce.size || F.q;
  $('#attivi').innerHTML = `<span class="conta" role="status">${l.length === 1 ? '1 modello' : l.length + ' modelli'}</span>${F.express ? '<button data-togli="express">Solo Express ×</button>' : ''}${[...F.taglie].sort(perT).map(t => `<button data-togli="t" data-t="${esc(t)}">Taglia ${esc(t)} ×</button>`).join('')}${[...F.fasce].sort().map(i => `<button data-togli="f" data-f="${i}">${FASCE[i][2]} ×</button>`).join('')}${F.q ? `<button data-togli="q">“${esc(F.q)}” ×</button>` : ''}${attivo ? '<button class="via" data-togli="tutto">Azzera filtri</button>' : ''}`;
  $('#lista').innerHTML = l.length ? `<div class="griglia">${l.slice(0, F.quante).map(scheda).join('')}</div>${l.length > F.quante ? `<button class="bott vuoto altre" id="altre">Mostra altri ${Math.min(24, l.length - F.quante)}</button>` : ''}`
    : `<div class="nulla"><h2>Nessun paio con questi filtri</h2><p>Cerchi un modello o una taglia che non vedi? Scrivimi su Instagram: posso cercarlo su ordinazione.</p><div class="bottoni"><a class="bott" href="${igChat}" target="_blank" rel="noopener">Scrivimi su Instagram</a>${attivo ? '<button class="bott vuoto" data-togli="tutto">Azzera filtri</button>' : ''}</div></div>`;
  filtri();
};
const filtri = () => {
  const conta = a => nuovi.filter(p => diAmbito(p, a) && passa(p)).length;
  const cAtt = ambito.s ? padre[ambito.s].id : ambito.c, box = $('#filtri'), y = box.scrollTop;
  const riga = (h, n, k, on) => `<a href="${h}"${on ? ' aria-current="page"' : ''}><span>${esc(n)}</span><span class="n">${k}</span></a>`;
  const disp = [...new Set([...nuovi.filter(p => diAmbito(p) && passa(p, 1)).flatMap(p => F.express ? expr(p) : p.taglie), ...F.taglie])].sort(perT);
  const perFascia = nuovi.filter(p => diAmbito(p) && passa(p, 0, 1));
  box.innerHTML = `<fieldset><label class="levetta"><input type="checkbox" id="soloExpress"${F.express ? ' checked' : ''}> Solo Express</label></fieldset>
<fieldset><legend>Prezzo</legend><div class="fasce">${FASCE.map((f, i) => { const n = perFascia.filter(p => inFascia(p, i)).length; return `<button data-fascia="${i}" aria-pressed="${F.fasce.has(i)}"${n || F.fasce.has(i) ? '' : ' disabled'}><span>${f[2]}</span><span class="n">${n}</span></button>`; }).join('')}</div></fieldset>
<fieldset><legend>Taglia EU</legend><div class="taglie">${disp.map(t => `<button data-taglia="${esc(t)}" aria-pressed="${F.taglie.has(t)}">${esc(t)}</button>`).join('') || 'Nessuna taglia'}</div></fieldset>
<fieldset><legend>Categoria</legend><ul class="albero"><li>${riga('#nuovo', 'Tutte', conta({}), !cAtt && !ambito.l && !ambito.g)}</li>${liste.map(k => `<li>${riga('#' + k, LISTE[k].nome, conta({ l: k }), ambito.l === k)}</li>`).join('')}${C.categorie.map(c => `<li>${riga('#c-' + esc(c.id), c.nome, conta({ c: c.id }), cAtt === c.id && !ambito.s)}${cAtt === c.id ? `<ul>${c.sotto.map(s => `<li>${riga('#s-' + esc(s.id), s.nome, conta({ s: s.id }), ambito.s === s.id)}</li>`).join('')}</ul>` : ''}</li>`).join('')}</ul></fieldset>
<button class="bott chiudi-filtri" id="chiudiFiltri">Mostra i risultati</button>`;
  box.scrollTop = y;
};
main.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.taglia) { const t = b.dataset.taglia, s = b.closest('#filtriU') ? FU.taglie : F.taglie; s.has(t) ? s.delete(t) : s.add(t); F.quante = 24; s === F.taglie ? elenco() : elencoU(); $(`[data-taglia="${CSS.escape(t)}"]`)?.focus({ preventScroll: true }); }
  if (b.dataset.scorri) { const v = $('#vetrina'); v.scrollBy({ left: b.dataset.scorri * v.clientWidth * .8, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }
  if (b.dataset.fascia) { const i = +b.dataset.fascia; F.fasce.has(i) ? F.fasce.delete(i) : F.fasce.add(i); F.quante = 24; elenco(); $(`[data-fascia="${i}"]`)?.focus({ preventScroll: true }); }
  if (b.dataset.togli) { const k = b.dataset.togli; if (k === 't') F.taglie.delete(b.dataset.t); if (k === 'express' || k === 'tutto') F.express = false; if (k === 'f') F.fasce.delete(+b.dataset.f); if (k === 'tutto') { F.taglie.clear(); F.fasce.clear(); } if (k === 'q' || k === 'tutto') { F.q = ''; $('#q').value = ''; } elenco(); }
  if (b.id === 'altre') { F.quante += 24; elenco(); }
  if (b.id === 'chiudiFiltri') $('#filtri').classList.remove('aperto');
});
main.addEventListener('change', e => {
  if (e.target.id === 'soloExpress') { F.express = e.target.checked; elenco(); $('#soloExpress').focus({ preventScroll: true }); }
  if (e.target.id === 'soloLibere') { FU.libere = e.target.checked; elencoU(); }
});

/* ---------- usato ---------- */
const paginaUsed = () => {
  if (S.used !== 'aperto') { main.innerHTML = `<section class="fascia"><div class="dentro sez">${presto('h1')}</div></section>`; return; }
  main.innerHTML = `<section class="fascia"><div class="dentro sez"><h1>ACKICKS Used</h1><p style="margin-top:14px;max-width:36em;font-size:19px">${esc(S.usedTesto)}</p><ul class="garanzie"><li>Legit check indicato su ogni paio</li><li>Condizioni con voto su 10</li><li>Foto del paio reale</li></ul></div></section>
<div class="dentro" style="padding-block:28px 80px"><div class="barra" id="filtriU"></div><div id="listaU"></div></div>`;
  elencoU();
};
const elencoU = () => {
  const tg = [...new Set(usati.map(p => p.taglia))].sort(perT);
  $('#filtriU').innerHTML = `<label class="levetta" style="margin-right:20px"><input type="checkbox" id="soloLibere"${FU.libere ? ' checked' : ''}> Solo disponibili</label><div class="taglie" style="display:flex;flex-wrap:wrap">${tg.map(t => `<button data-taglia="${esc(t)}" style="min-width:62px" aria-pressed="${FU.taglie.has(t)}">${esc(t)}</button>`).join('')}</div>`;
  const l = usati.filter(p => (!FU.libere || !p.venduto) && (!FU.taglie.size || FU.taglie.has(p.taglia))).sort((a, b) => !!a.venduto - !!b.venduto);
  $('#listaU').innerHTML = l.length ? `<div class="griglia">${l.map(schedaU).join('')}</div>` : '<div class="nulla"><h2>Nessun paio usato qui</h2><p>Prova un’altra taglia, oppure segui la pagina Instagram per il prossimo drop.</p></div>';
};

/* ---------- pagina prodotto ---------- */
const galleria = p => { const f = p.foto || []; return `<div><div class="galleria" tabindex="0" aria-label="Foto">${f.length ? f.map((x, i) => `<div class="foto">${immagine(x, `${p.nome}, foto ${i + 1}`)}</div>`).join('') : `<div class="foto">${vuota(p)}</div>`}</div>${f.length > 1 ? `<div class="mini">${f.map((x, i) => `<button data-foto="${i}" aria-label="Foto ${i + 1}"${i ? '' : ' aria-current="true"'}>${immagine(x, '')}</button>`).join('')}</div>` : ''}</div>`; };
const contatto = () => `<p class="messaggio" id="msg"></p><div class="bottoni"><a class="bott" id="scrivi" href="${igChat}" target="_blank" rel="noopener">Scrivimi su Instagram</a><button class="bott vuoto" id="copia">Copia messaggio</button></div><p class="aiuto">Il pulsante copia il messaggio e apre la chat con @${esc(S.instagram)}: lì ti basta incollarlo.</p>`;
const attiva = p => {
  const copia = async ok => { try { await navigator.clipboard.writeText($('#msg').textContent); toast(ok); } catch { toast('Copia non riuscita: seleziona il testo del messaggio e copialo a mano.'); } };
  $('#scrivi')?.addEventListener('click', () => copia('Messaggio copiato: incollalo nella chat di Instagram.'));
  $('#copia')?.addEventListener('click', () => copia('Messaggio copiato.'));
  const g = $('.galleria'), m = $$('.mini button');
  m.forEach((b, i) => b.onclick = () => g.scrollTo({ left: g.clientWidth * i, behavior: 'smooth' }));
  g.onscroll = () => { const i = Math.round(g.scrollLeft / g.clientWidth); m.forEach((b, j) => j === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')); };
};
const prodotto = p => {
  const tg = [...p.taglie].sort(perT), finite = (p.esaurite || []).filter(t => !p.taglie.includes(t)), ex = expr(p), T = p.tag.filter(t => sotto[t]);
  let sc = tg.length === 1 ? tg[0] : F.taglie.size === 1 && tg.includes([...F.taglie][0]) ? [...F.taglie][0] : null;
  const cons = p.consegna || S.consegna;
  main.innerHTML = `<div class="dentro"><a class="indietro" href="#s-${esc(T[0] || '')}" data-indietro>Indietro</a><div class="prod">${galleria(p)}<div class="info"><p class="briciole">${T.map(t => `<a href="#s-${esc(t)}">${esc(sotto[t].nome)}</a>`).join(', ')}</p><h1>${esc(p.nome)}</h1>${p.codice ? `<p class="codice">Codice modello: <b>${esc(p.codice)}</b></p>` : ''}<p class="prezzo" id="pr" aria-live="polite">${prezzo(p) + barrato(p)}</p><p class="prnota" id="prn"></p>${scontato(p) ? `<div class="scade" id="scade"><span>L’offerta finisce tra</span>${timer()}</div>` : ''}
<div class="targhe" style="margin-top:14px">${ex.length ? targa('Express 24-48h') : targa('Su ordinazione', 'scura')}${p.esempio ? targa('Esempio', 'scura') : ''}</div>${p.note ? `<p>${esc(p.note)}</p>` : ''}
<h2>Taglia EU</h2><div class="taglie" id="tg"></div><p class="consegna" id="cons"></p><h2>Il tuo messaggio</h2>${contatto()}${garanzie('sicure-p', 'h3')}</div></div></div>
${fila('Altre ' + (sotto[T[0]]?.nome || ''), '', '#s-' + (T[0] || ''), [coppia(p), ...nuovi.filter(x => x !== p && x !== coppia(p) && T[0] && x.tag.includes(T[0]))].filter(Boolean), scheda)}`;
  const agg = () => {
    $('#tg').innerHTML = [...tg, ...finite].sort(perT).map(t => finite.includes(t) ? `<button disabled><span><s>${esc(t)}</s><small>Esaurito</small></span></button>` : `<button data-sc="${esc(t)}" aria-pressed="${t === sc}"><span>${esc(t)}${ex.includes(t) ? '<small>Express</small>' : ''}</span></button>`).join('') || 'Taglie su richiesta';
    const e = sc && ex.includes(sc), casa = prEx(p), mio = casa && (e || !sc), suo = mio && e ? casa.ora : p.prezzi && sc ? p.prezzi[sc] : null;
    if (mio) $('#pr').innerHTML = euroEx(casa); else $('#pr').innerHTML = (suo ? euro(suo) : p.prezzi && sc ? 'Prezzo su richiesta' : prezzo(p)) + (e ? '' : barrato(p, sc));
    $('#prn').textContent = mio ? `${ex.length === 1 ? 'Taglia' : 'Taglie'} ${ex.join(', ')} in pronta consegna.${casa.prima ? ` ${S.sconti.nome} fino al ${new Date(S.sconti.fino).toLocaleDateString('it-IT', { day: 'numeric', month: 'long' })}.` : ''}${casa.prima && S.sconti.nota ? ` ${S.sconti.nota}.` : ''}${!e && ex.length < tg.length ? ` Altre taglie su ordinazione: ${prezzo(p).toLowerCase()}.` : ''}` : promo && p.saldo ? `${promo.nome} fino al ${new Date(promo.fino).toLocaleDateString('it-IT', { day: 'numeric', month: 'long' })}${p.saldo.taglie ? '. Tocca la tua taglia per vedere il prezzo.' : ', stesso prezzo per tutte le taglie.'}` : p.prezzo == null ? 'Scrivimi e ti dico il prezzo in DM.' : suo ? `Prezzo per la taglia ${sc}. Te lo confermo in DM.` : p.prezzi ? (sc ? 'Per sapere il prezzo di questa taglia contattaci in DM.' : 'Tocca la tua taglia per vedere il prezzo.') : `Prezzo indicativo: quello esatto per la tua taglia te lo dico in DM su Instagram.${p.prezzoMax ? ' Le taglie più rare possono costare di più.' : ''}`;
    if ($('#scade')) $('#scade').hidden = !mio && !(promo && p.saldo);
    $('#cons').textContent = !sc && ex.length && ex.length < tg.length ? `Consegna: 24-48h per le taglie Express, ${cons} per le altre (tempi indicativi).` : e || (!sc && ex.length) ? 'Consegna: già in magazzino, 24-48h.' : `Consegna: ${cons} (tempi indicativi).`;
    $('#msg').textContent = `Ciao! Mi interessano le ${p.nome}${p.codice ? `, codice ${p.codice}` : ''}${sc ? `${p.codice ? ',' : ''} in taglia ${sc} EU` : ''}${e ? ', in consegna Express' : ''}. ${suo ? `Sono disponibili a ${euro(suo)}?` : p.prezzo == null || (mio && !sc) ? 'Sono disponibili e a che prezzo?' : 'Sono disponibili? Mi dici il prezzo esatto?'}`;
  };
  $('#tg').onclick = e => { const b = e.target.closest('button'); if (!b) return; sc = b.dataset.sc === sc ? null : b.dataset.sc; agg(); $(`[data-sc="${CSS.escape(b.dataset.sc)}"]`).focus({ preventScroll: true }); };
  agg(); attiva(p);
};
const prodottoU = p => {
  main.innerHTML = `<div class="dentro"><a class="indietro" href="#used" data-indietro>Indietro</a><div class="prod${p.venduto ? ' venduto' : ''}">${galleria(p)}<div class="info"><p class="briciole"><a href="#used">ACKICKS Used</a></p><h1>${esc(p.nome)}</h1><p class="prezzo">${prezzo(p)}</p>
<div class="targhe" style="margin-top:14px">${p.venduto ? targa('Venduto', 'scura') : targa('Disponibile')}${p.esempio ? targa('Esempio', 'scura') : ''}</div>
<dl class="dati"><dt>Taglia</dt><dd>${esc(p.taglia)} EU</dd><dt>Condizioni</dt><dd class="voto">${esc(voto(p.voto))}<i><b style="width:${Math.min(100, Math.max(0, p.voto * 10))}%"></b></i></dd><dt>Legit check</dt><dd>${p.legit ? 'Fatto' : 'Non ancora fatto'}</dd>${p.note ? `<dt>Note</dt><dd style="font-weight:400">${esc(p.note)}</dd>` : ''}</dl>
${p.venduto ? `<p style="margin:24px 0">Questo paio è già andato. Se ne cerchi uno simile, scrivimi.</p><a class="bott" href="${igChat}" target="_blank" rel="noopener">Scrivimi su Instagram</a>` : `<h2>Il tuo messaggio</h2>${contatto()}`}</div></div></div>`;
  if (!p.venduto) $('#msg').textContent = `Ciao! Mi interessano le ${p.nome} usate, taglia ${p.taglia} EU, condizioni ${voto(p.voto)}${p.prezzo == null ? '. Sono ancora disponibili e a che prezzo?' : `, a ${euro(p.prezzo)}. Sono ancora disponibili?`}`;
  attiva(p);
};

/* ---------- navigazione ---------- */
const quote = {}; let ora = null, lista = null, daClic = false, passi = 0;
const vai = () => {
  const h = decodeURIComponent(location.hash.slice(1)) || 'home', t = h.slice(0, 2), id = h.slice(2);
  if (h === 'contenuto') return;
  menu(false);
  let v;
  // il filtro Express acceso dalla pagina Express non deve seguire chi passa a una categoria
  if (h === 'express' || h === 'nuovo' || LISTE[h] || ['c-', 'g-', 's-'].includes(t)) { if (lista === 'express' && h !== 'express') F.express = false; lista = h; }
  if (h === 'express') { F.express = true; F.taglie.clear(); F.fasce.clear(); F.q = ''; catalogo({}); }
  else if (h === 'nuovo') catalogo({});
  else if (LISTE[h]) catalogo({ l: h });
  else if (t === 'c-' && C.categorie.some(c => c.id === id)) catalogo({ c: id });
  else if (t === 'g-' && gruppi[id]) catalogo({ g: id });
  else if (t === 's-' && sotto[id]) catalogo({ s: id });
  else if (h === 'domande') paginaDomande();
  else if (h === 'recensioni' && REC.length) paginaRecensioni();
  else if (h === 'used' && S.used !== 'nascosto') paginaUsed();
  else if (t === 'p-' && (v = nuovi.find(p => p.id === id))) prodotto(v);
  else if (t === 'u-' && (v = usati.find(p => p.id === id))) prodottoU(v);
  else if (h === 'home') { F.express = false; F.taglie.clear(); F.fasce.clear(); F.q = ''; home(); }
  else main.innerHTML = '<div class="dentro nulla"><h1>Questo paio non c’è più</h1><p>Il link è vecchio oppure il paio è stato tolto dal catalogo.</p><a class="bott" href="#nuovo">Guarda il catalogo</a></div>';
  document.title = (h === 'home' ? 'ACKICKS, sneakers nuove e limitate' : ($('h1')?.textContent || '') + ' | ACKICKS');
  const cat = t === 'c-' ? id : t === 's-' ? padre[id]?.id : h === 'used' || t === 'u-' ? 'used' : ['domande', 'recensioni'].includes(h) ? h : '';
  $$('#menu .voce').forEach(a => a.getAttribute('href') === (cat === 'used' ? '#used' : LISTE[h] || h === 'express' || cat === h ? '#' + h : '#c-' + cat) ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  ora = h; scrollTo(0, daClic ? 0 : quote[h] || 0); daClic = false;
};
addEventListener('scroll', () => { if (ora) quote[ora] = scrollY; }, { passive: true });
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'); if (!a) return;
  if ('salta' in a.dataset) { e.preventDefault(); main.focus(); return; }
  if ('indietro' in a.dataset && passi > 0) { e.preventDefault(); passi -= 1; history.back(); return; }
  if (a.hash === (location.hash || '#home')) { e.preventDefault(); scrollTo(0, 0); $('#filtri')?.classList.remove('aperto'); return; }
  daClic = true; passi += 1;
});
$('#cercaApri').onclick = () => { const f = () => $('#q')?.focus(); if ($('#q')) { scrollTo(0, 0); f(); } else { daClic = true; passi += 1; location.hash = 'nuovo'; setTimeout(f, 60); } };
addEventListener('hashchange', vai);
vai();
})();
