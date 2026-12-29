/* Pannello di gestione: lavora su una bozza salvata in questo browser. Non pubblica nulla da solo. */
(async () => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), copia = x => JSON.parse(JSON.stringify(x));
const CH = 'ackicks-bozza', corpo = $('#corpo'), fin = $('#finestra');

/* legge sempre l'ultima versione online, saltando la cache */
await new Promise(ok => { const s = document.createElement('script'); s.src = 'dati/catalogo.js' + (location.protocol === 'file:' ? '' : '?v=' + Date.now()); s.onload = s.onerror = ok; document.head.append(s); });
if (!window.CATALOGO) { corpo.innerHTML = '<h1>Catalogo non leggibile</h1><p>Il file dati/catalogo.js manca oppure contiene un errore. Ricarica su GitHub l’ultima versione funzionante.</p>'; return; }
const online = window.CATALOGO; let B = null, foto = {}, avvisi = '';
try { B = JSON.parse(localStorage.getItem(CH)); } catch {}
if (B && !B.n) B = null;
if (B?.dopo && B.cat.aggiornato === online.aggiornato && B.base !== online.aggiornato) { B.base = online.aggiornato; B.n = B.dopo; B.dopo = 0; }
if (B && B.cat.aggiornato === online.aggiornato && B.base !== online.aggiornato) { B = null; localStorage.removeItem(CH); await fotoBozza.svuota().catch(() => {}); avvisi = 'Il tuo ultimo aggiornamento è online.'; }
const conflitto = B && B.n && B.base !== online.aggiornato;
if (!B) B = { base: online.aggiornato, n: 0, cat: copia(online) };
let C = B.cat;
try { for (const [n, b] of Object.entries(await fotoBozza.tutte())) foto[n] = { blob: b, url: URL.createObjectURL(b) }; } catch {}

let tT, ultima = null;
const toast = (t, annulla) => { $('#toast span').textContent = t; $('#annulla').hidden = !annulla; $('#toast').classList.add('su'); clearTimeout(tT); tT = setTimeout(() => $('#toast').classList.remove('su'), annulla ? 8000 : 4000); };
const stato = () => { $('#stato').textContent = B.n ? `${B.n} ${B.n === 1 ? 'modifica' : 'modifiche'} da mettere online` : 'Nessuna modifica'; $('#scarica').disabled = $('#scarta').disabled = !B.n; };
const salva = () => { try { localStorage.setItem(CH, JSON.stringify(B)); } catch { toast('Questo browser non riesce a salvare la bozza: scarica subito l’aggiornamento.'); } stato(); };
const cambia = (f, messaggio) => { ultima = copia(C); f(); B.n += 1; if (C.aggiornato !== B.base) B.dopo = (B.dopo || 0) + 1; salva(); disegna(); if (messaggio) toast(messaggio, true); else $('#toast').classList.remove('su'); };
$('#annulla').onclick = () => { if (!ultima) return; B.cat = C = ultima; ultima = null; salva(); disegna(); $('#toast').classList.remove('su'); };

const tutteSotto = () => C.categorie.flatMap(c => c.sotto);
const nomeTag = t => tutteSotto().find(s => s.id === t)?.nome;
const slug = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'x';
const unico = (s, usati) => { let b = slug(s), i = b, n = 2; while (usati.includes(i)) i = b + '-' + n++; return i; };
const src = f => foto[f]?.url || f;
const numT = t => { const [a, f] = String(t).split(' '), [n, d] = (f || '0/1').split('/'); return parseFloat(a) + n / d; };
const prezzo = p => p.prezzo == null ? 'su richiesta' : p.prezzoMax ? p.prezzo + '-' + p.prezzoMax + ' €' : (p.taglie && !p.prezzoFisso ? 'da ' : '') + String(p.prezzo).replace('.', ',') + ' €';
const aMano = (p, v) => { p.prezzo = v; delete p.prezzoMax; delete p.prezzi; if (v == null) delete p.prezzoManuale; else { delete p.suRichiesta; p.prezzoManuale = true; } };
const mini = p => `<div class="min">${p.foto?.[0] ? `<img src="${esc(src(p.foto[0]))}" alt="">` : 'Senza foto'}</div>`;

/* ---------- schede ---------- */
let scheda = 'nuovo', cerca = '', filtro = '', quante = 60;
const nomi = { nuovo: 'Nuovo', used: 'Used', categorie: 'Categorie', impostazioni: 'Impostazioni' };
const disegna = () => {
  $('#schede').innerHTML = Object.entries(nomi).map(([k, n]) => `<button data-scheda="${k}"${k === scheda ? ' aria-current="page"' : ''}>${n}</button>`).join('');
  ({ nuovo: listaNuovo, used: listaUsed, categorie: listaCat, impostazioni: impost })[scheda](); stato();
};
$('#schede').onclick = e => { const b = e.target.closest('button'); if (b) { scheda = b.dataset.scheda; disegna(); scrollTo(0, 0); } };
const azioni = (i, n, id) => `<div class="atti" data-id="${esc(id)}"><button class="freccia" data-az="cima" aria-label="Porta in cima" title="Porta in cima"${i ? '' : ' disabled'}>⇈</button><button class="freccia" data-az="su" aria-label="Sposta su"${i ? '' : ' disabled'}>↑</button><button class="freccia" data-az="giu" aria-label="Sposta giù"${i < n - 1 ? '' : ' disabled'}>↓</button><button data-az="modifica">Modifica</button><button data-az="duplica">Duplica</button><button data-az="elimina" class="pericolo">Elimina</button></div>`;
const esempi = k => { const n = C[k].filter(p => p.esempio).length; return n ? `<button class="picc pericolo" data-esempi="${k}">Elimina i ${n} esempi</button>` : ''; };

const listaNuovo = () => {
  corpo.innerHTML = `<div class="g-capo"><h1>Nuovo</h1><div class="bottoni">${esempi('nuovo')}<button class="bott" data-nuovo="nuovo">Aggiungi un paio</button></div></div><p>L’interruttore sposta il paio da “su ordinazione” a “Express”. Per mettere Express solo alcune taglie, apri Modifica. Il prezzo lo scrivi direttamente nella riga: Invio passa al paio dopo, vuoto vuol dire “su richiesta”. Il primo della lista è il primo sul sito.</p>
<div class="cerca"><input type="search" id="cerca" placeholder="Cerca un modello" aria-label="Cerca un modello" value="${esc(cerca)}"><select id="filtro" aria-label="Filtra"><option value="">Tutte le sottocategorie</option><option value="*prezzo">Prezzo da inserire</option><option value="*express">Solo Express</option><option value="*best">Best seller</option><option value="*release">Con mese di uscita</option>${C.categorie.map(c => `<optgroup label="${esc(c.nome)}">${c.sotto.map(s => `<option value="${esc(s.id)}">${esc(s.nome)}</option>`).join('')}</optgroup>`).join('')}</select></div><div id="righe"></div>`;
  $('#filtro').value = filtro; if ($('#filtro').selectedIndex < 0) { filtro = ''; $('#filtro').value = ''; }
  $('#cerca').oninput = e => { cerca = e.target.value; quante = 60; righe(); }; $('#filtro').onchange = e => { filtro = e.target.value; quante = 60; righe(); };
  righe();
};
const righe = () => {
  const l = C.nuovo.map((p, i) => [p, i]).filter(([p]) => (!cerca || p.nome.toLowerCase().includes(cerca.toLowerCase())) && (!filtro || (filtro === '*express' ? p.express.length : filtro === '*best' ? p.bestSeller : filtro === '*release' ? p.uscita : filtro === '*prezzo' ? p.prezzo == null && !p.suRichiesta : p.tag.includes(filtro))));
  $('#righe').innerHTML = `<p class="quante" style="margin:0 0 6px">${l.length} paia</p>` + (l.slice(0, quante).map(([p, i]) => `<div class="riga">${mini(p)}<div><b>${esc(p.nome)}</b><small>${esc(p.tag.map(nomeTag).filter(Boolean).join(', ') || 'Nessuna sottocategoria: si vede solo in “Tutto il nuovo”')}</small><small>${p.taglie.length} taglie${p.express.length ? `, Express: ${esc(p.express.join(', '))}` : ''}${p.nascosto ? ', nascosto dal sito' : ''}</small></div><label class="pr"><span>${p.prezzoFisso ? '' : 'da'}</span><input type="text" inputmode="decimal" data-prezzo="${esc(p.id)}" aria-label="Prezzo di ${esc(p.nome)}" value="${p.prezzo == null ? '' : esc(String(p.prezzo).replace('.', ','))}" placeholder="su richiesta"><span>€</span></label><label class="levetta"><input type="checkbox" data-express="${esc(p.id)}"${p.express.length ? ' checked' : ''}> Express</label>${azioni(i, C.nuovo.length, p.id)}</div>`).join('') || '<p>Nessun paio trovato.</p>') + (l.length > quante ? '<button class="bott vuoto altre" data-altre>Mostra altre</button>' : '');
};
const listaUsed = () => {
  const s = C.impostazioni.used;
  corpo.innerHTML = `<div class="g-capo"><h1>Used</h1><div class="bottoni">${esempi('used')}<button class="bott" data-nuovo="used">Aggiungi un paio usato</button></div></div><p>La sezione sul sito ora è: <b>${{ nascosto: 'nascosta', arrivo: '“in arrivo”, senza paia', aperto: 'aperta' }[s]}</b>. Si cambia in Impostazioni.${s !== 'aperto' && C.used.some(p => !p.esempio) ? ' <span class="errore">Attenzione: chi apre il file del catalogo può leggere anche i paia di una sezione nascosta. Se il drop è a sorpresa, metti online le paia solo al lancio.</span>' : ''}</p>
${C.used.map((p, i) => `<div class="riga">${mini(p)}<div><b>${esc(p.nome)}</b><small>Taglia ${esc(p.taglia)}, ${esc(p.voto)}/10, ${p.legit ? 'legit check fatto' : 'legit check da fare'}</small><small>${esc(prezzo(p))}</small></div><label class="levetta"><input type="checkbox" data-venduto="${esc(p.id)}"${p.venduto ? ' checked' : ''}> Venduto</label>${azioni(i, C.used.length, p.id)}</div>`).join('') || '<p>Nessun paio usato. Aggiungi il primo.</p>'}`;
};
const listaCat = () => {
  const frecce = (i, n) => `<button class="freccia" data-cz="su" aria-label="Sposta su"${i ? '' : ' disabled'}>↑</button><button class="freccia" data-cz="giu" aria-label="Sposta giù"${i < n - 1 ? '' : ' disabled'}>↓</button>`;
  corpo.innerHTML = `<div class="g-capo"><h1>Categorie</h1><button class="bott" data-cz="nuovacat">Aggiungi una categoria</button></div><p>Per rinominare, scrivi nel campo. Se elimini una sottocategoria, le paia restano nel catalogo e perdono solo quell’etichetta.</p>
${C.categorie.map((c, i) => `<section class="catbox" data-c="${i}"><div class="riga testa"><input type="text" data-nome aria-label="Nome categoria" value="${esc(c.nome)}"><div class="atti">${frecce(i, C.categorie.length)}<button data-cz="elimina" class="pericolo">Elimina</button></div></div>${c.sotto.map((s, k) => `<div class="riga" data-s="${k}"><input type="text" data-nome aria-label="Nome sottocategoria" value="${esc(s.nome)}"><div class="atti"><span class="quante">${C.nuovo.filter(p => p.tag.includes(s.id)).length} paia</span>${frecce(k, c.sotto.length)}<button data-cz="elimina" class="pericolo">Elimina</button></div></div>`).join('')}<button class="picc" data-cz="nuovasotto" style="margin-top:12px">Aggiungi sottocategoria a ${esc(c.nome)}</button></section>`).join('')}`;
};
// elenchi modificabili di Impostazioni: banner, domande, recensioni
const locale = d => { const x = new Date(d); return new Date(x - x.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); };
const mete = () => { const s = C.impostazioni; return [['nuovo', 'Tutto il nuovo'], ['express', 'Express'], ['best', 'Best seller'], ['release', 'Nuove release'], ...(s.gruppi || []).map(g => ['g-' + g.id, g.nome + ', tutte']), ...C.categorie.flatMap(c => [['c-' + c.id, c.nome + ', tutte'], ...c.sotto.map(x => ['s-' + x.id, x.nome])])]; };
const listaDi = k => { const s = C.impostazioni; return k === 'recensioni' ? (s.recensioni ??= { lista: [] }).lista : s[k] ??= []; };
const elenco = (k, titolo, nota, l = [], piu) => {
  const riga = (c, e, v, area) => area ? `<textarea rows="3" data-ek="${c}" aria-label="${e}" placeholder="${e}">${esc(v)}</textarea>` : `<input type="text" data-ek="${c}" aria-label="${e}" placeholder="${e}" value="${esc(v)}">`;
  return `<div class="campo" data-el="${k}"><b>${titolo}</b><small>${nota}</small>${l.map((x, i) => `<details data-i="${i}" style="border-top:1px solid var(--riga);padding:10px 0"><summary style="cursor:pointer;padding:6px 0">${esc(k === 'domande' ? x.d : k === 'banner' ? x.titolo : (x.nome || 'Cliente') + ': ' + x.testo.slice(0, 60))}</summary><div style="display:grid;gap:8px;padding:8px 0">${k === 'domande' ? riga('d', 'Domanda', x.d) + riga('r', 'Risposta', x.r, 1) : k === 'banner' ? `<img src="${esc(src(x.foto))}" alt="" style="width:120px">` + riga('titolo', 'Titolo', x.titolo) + riga('testo', 'Testo', x.testo) + riga('bottone', 'Scritta del pulsante', x.bottone) + `<select data-ek="va" aria-label="Dove porta">${mete().map(([v, n]) => `<option value="${esc(v)}"${v === x.va ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>` : riga('nome', 'Nome, senza cognome', x.nome) + riga('testo', 'Testo', x.testo, 1)}<div class="atti"><button class="freccia" data-ez="-1" aria-label="Sposta su"${i ? '' : ' disabled'}>↑</button><button class="freccia" data-ez="1" aria-label="Sposta giù"${i < l.length - 1 ? '' : ' disabled'}>↓</button>${k === 'banner' ? '<label class="picc" style="cursor:pointer;display:inline-flex;align-items:center">Cambia foto<input type="file" accept="image/*" data-ef hidden></label>' : ''}<button data-ez="via" class="pericolo">Elimina</button></div></div></details>`).join('')}<button class="picc" data-ez="piu" style="justify-self:start">${piu}</button></div>`;
};
const impost = () => {
  const s = C.impostazioni, t = (k, e, a = '') => `<label class="campo"><span>${e}</span><input type="text" data-im="${k}" value="${esc(s[k])}">${a ? `<small>${a}</small>` : ''}</label>`;
  corpo.innerHTML = `<div class="g-capo"><h1>Impostazioni</h1></div><div style="display:grid;gap:22px;max-width:720px">
<label class="campo"><span>Sezione ACKICKS Used</span><select data-im="used"><option value="nascosto">Nascosta: sul sito non se ne parla</option><option value="arrivo">In arrivo: solo un annuncio, senza paia</option><option value="aperto">Aperta: si vedono le paia</option></select></label>
${t('avviso', 'Barra in alto', 'Lascia vuoto per toglierla.')}${t('titolo', 'Titolo in home')}${t('sottotitolo', 'Testo sotto il titolo')}${t('consegna', 'Consegna su ordinazione', 'Vale per tutte le paia che non hanno un tempo loro.')}${t('usedTesto', 'Testo della sezione Used')}${t('usedArrivo', 'Testo “in arrivo” della sezione Used')}${t('instagram', 'Nome utente Instagram', 'Senza la chiocciola.')}
<div class="campo"><b>Garanzie</b><small>Compaiono in home e nella scheda di ogni paio. Senza titolo, la garanzia sparisce.</small>${[0, 1, 2].map(i => `<div class="due"><input type="text" data-gar="${i}" data-k="titolo" aria-label="Titolo garanzia ${i + 1}" value="${esc(s.garanzie?.[i]?.titolo)}"><input type="text" data-gar="${i}" data-k="testo" aria-label="Testo garanzia ${i + 1}" value="${esc(s.garanzie?.[i]?.testo)}"></div>`).join('')}</div>
<div class="campo"><b>Riquadri “Scegli la categoria”</b><small>Quelli con la foto, a scorrimento in home. Rendono meglio foto verticali.</small>${(s.vetrina || []).map((v, i, l) => `<div class="riga" data-v="${i}" style="grid-template-columns:auto 1fr"><div class="min"><img src="${esc(src(v.foto))}" alt=""></div><div style="display:grid;gap:8px"><input type="text" data-vet="nome" aria-label="Nome del riquadro" value="${esc(v.nome)}"><select data-vet="va" aria-label="Dove porta">${(s.gruppi || []).map(g => `<option value="g-${esc(g.id)}">${esc(g.nome)}, tutte</option>`).join('')}${C.categorie.map(c => `<option value="c-${esc(c.id)}">${esc(c.nome)}, tutte</option>${c.sotto.map(x => `<option value="s-${esc(x.id)}">${esc(x.nome)}</option>`).join('')}`).join('')}</select><div class="atti"><button class="freccia" data-vz="-1" aria-label="Sposta su"${i ? '' : ' disabled'}>↑</button><button class="freccia" data-vz="1" aria-label="Sposta giù"${i < l.length - 1 ? '' : ' disabled'}>↓</button><label class="picc" style="cursor:pointer;display:inline-flex;align-items:center">Cambia foto<input type="file" accept="image/*" data-vf hidden></label><button data-vz="via" class="pericolo">Elimina</button></div></div></div>`).join('')}<label class="picc" style="justify-self:start;cursor:pointer;display:inline-flex;align-items:center">Aggiungi un riquadro con foto<input type="file" accept="image/*" data-vf="nuovo" hidden></label></div>
${elenco('banner', 'Banner in home', 'Le lastre che scorrono in cima. Quella degli sconti si aggiunge da sola finché durano. Se cambi la foto, la grafica speciale lascia il posto alla tua foto.', s.banner, 'Aggiungi una lastra')}
<div class="campo"><b>Sconti sulle paia Express</b><small>Il conto alla rovescia segue questa data. Scaduta, sezione e timer spariscono e tornano i prezzi pieni.</small><div class="due"><input type="text" data-sco="nome" aria-label="Nome degli sconti" value="${esc(s.sconti?.nome)}"><input type="datetime-local" data-sco="fino" aria-label="Scadenza" value="${s.sconti?.fino ? locale(s.sconti.fino) : ''}"></div><input type="text" data-sco="nota" aria-label="Nota sugli sconti" placeholder="Nota, per esempio: Spedizione gratuita in Italia" value="${esc(s.sconti?.nota)}"></div>
${elenco('domande', 'Domande frequenti', 'Le prime quattro si vedono anche in home.', s.domande, 'Aggiungi una domanda')}
${elenco('recensioni', 'Recensioni', 'Solo messaggi veri dei clienti, senza cognome.', s.recensioni?.lista, 'Aggiungi un messaggio ricevuto in DM')}
<div class="campo"><b>In evidenza in home</b><small>Ogni sottocategoria scelta ha una sua fila di paia.</small><div class="gett">${tutteSotto().map(x => `<button data-ev="${esc(x.id)}" aria-pressed="${s.inEvidenza.includes(x.id)}">${esc(x.nome)}</button>`).join('')}</div></div></div>`;
  $('[data-im=used]').value = s.used; $$('[data-vet=va]').forEach((x, i) => { x.value = s.vetrina[i].va; });
};

/* ---------- comandi nelle liste ---------- */
const sposta = (l, i, d) => { const [x] = l.splice(i, 1); l.splice(i + d, 0, x); };
corpo.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.nuovo) return modulo(d.nuovo);
  if ('altre' in d) { quante += 60; return righe(); }
  if (d.esempi) return cambia(() => { C[d.esempi] = C[d.esempi].filter(p => !p.esempio); }, 'Esempi eliminati.');
  if (d.ez) {
    const k = b.closest('[data-el]').dataset.el, l = listaDi(k), i = +b.closest('[data-i]')?.dataset.i;
    if (d.ez === 'piu') { cambia(() => l.push(k === 'domande' ? { d: 'Nuova domanda', r: '' } : k === 'banner' ? { titolo: 'Nuovo titolo', testo: '', bottone: 'Guarda', va: 'nuovo', foto: l[0]?.foto || C.nuovo.find(p => p.foto.length).foto[0] } : { da: 'dm', nome: '', testo: '' })); const n = $(`[data-el="${k}"] details:last-of-type`); n.open = true; return n.querySelector('input,textarea').focus(); }
    return d.ez === 'via' ? cambia(() => l.splice(i, 1), 'Eliminata.') : cambia(() => sposta(l, i, +d.ez));
  }
  if (d.vz) { const l = C.impostazioni.vetrina, i = +b.closest('[data-v]').dataset.v; return d.vz === 'via' ? cambia(() => l.splice(i, 1), 'Riquadro eliminato.') : cambia(() => sposta(l, i, +d.vz)); }
  if (d.ev) return cambia(() => { const l = C.impostazioni.inEvidenza, i = l.indexOf(d.ev); i < 0 ? l.push(d.ev) : l.splice(i, 1); });
  if (d.az) {
    const l = C[scheda], i = l.findIndex(p => p.id === b.parentNode.dataset.id), p = l[i];
    if (d.az === 'modifica') modulo(scheda, p);
    if (d.az === 'duplica') modulo(scheda, { ...copia(p), nome: p.nome + ' (copia)', foto: [] }, true);
    if (d.az === 'elimina') cambia(() => l.splice(i, 1), `${p.nome}: eliminato.`);
    if (d.az === 'cima') cambia(() => sposta(l, i, -i), `${p.nome}: ora è in cima.`);
    if (d.az === 'su') cambia(() => sposta(l, i, -1)); if (d.az === 'giu') cambia(() => sposta(l, i, 1));
  }
  if (d.cz) {
    if (d.cz === 'nuovacat') { cambia(() => C.categorie.push({ id: unico('nuova', C.categorie.map(c => c.id)), nome: 'Nuova categoria', sotto: [] })); const n = $$('.catbox').at(-1).querySelector('input'); n.scrollIntoView({ block: 'center' }); return n.select(); }
    const ci = +b.closest('[data-c]').dataset.c, c = C.categorie[ci], r = b.closest('[data-s]'), l = r ? c.sotto : C.categorie, i = r ? +r.dataset.s : ci;
    if (d.cz === 'nuovasotto') { cambia(() => c.sotto.push({ id: unico(c.nome + ' nuova', tutteSotto().map(s => s.id)), nome: 'Nuova sottocategoria' })); const n = $$(`[data-c="${ci}"] input`).at(-1); return n.select(); }
    if (d.cz === 'su') cambia(() => sposta(l, i, -1)); if (d.cz === 'giu') cambia(() => sposta(l, i, 1));
    if (d.cz === 'elimina') { const via = r ? [l[i].id] : c.sotto.map(s => s.id); cambia(() => { const n = l[i].nome; l.splice(i, 1); C.nuovo.forEach(p => p.tag = p.tag.filter(t => !via.includes(t))); C.impostazioni.inEvidenza = C.impostazioni.inEvidenza.filter(t => !via.includes(t)); return n; }, 'Eliminata.'); }
  }
});
corpo.addEventListener('change', async e => {
  const t = e.target, d = t.dataset;
  if (d.ek) { const r = t.closest('[data-i]'), k = t.closest('[data-el]').dataset.el, i = +r.dataset.i; cambia(() => listaDi(k)[i][d.ek] = t.value.trim()); const n = $(`[data-el="${k}"] [data-i="${i}"]`); if (n) n.open = true; return; }
  if (d.sco) { if (d.sco === 'fino' && !t.value) return; return cambia(() => (C.impostazioni.sconti ??= { nome: 'Sconti', fino: new Date().toISOString(), nota: '' })[d.sco] = d.sco === 'fino' ? new Date(t.value).toISOString() : t.value.trim()); }
  if ('ef' in d) {
    const f = t.files[0], i = +t.closest('[data-i]').dataset.i; if (!f) return;
    try { const blob = await riduci(f), nome = `foto/banner-${Date.now().toString(36)}.jpg`; foto[nome] = { blob, url: URL.createObjectURL(blob) }; await fotoBozza.metti(nome, blob).catch(() => toast('Foto non salvata nella bozza: scarica l’aggiornamento prima di chiudere la pagina.')); cambia(() => { const b = C.impostazioni.banner[i]; b.foto = nome; delete b.stile; delete b.scarpe; delete b.nomi; }, 'Foto cambiata.'); } catch { toast(`Non riesco a leggere ${f.name}. Usa una foto JPG o PNG.`); }
    return;
  }
  if (d.vet) { const i = +t.closest('[data-v]').dataset.v; return cambia(() => C.impostazioni.vetrina[i][d.vet] = t.value.trim()); }
  if ('vf' in d) {
    const i = d.vf === 'nuovo' ? -1 : +t.closest('[data-v]').dataset.v, f = t.files[0]; if (!f) return;
    try {
      const blob = await riduci(f), nome = `foto/categoria-${Date.now().toString(36)}.jpg`;
      foto[nome] = { blob, url: URL.createObjectURL(blob) }; await fotoBozza.metti(nome, blob).catch(() => toast('Foto non salvata nella bozza: scarica l’aggiornamento prima di chiudere la pagina.'));
      cambia(() => { const l = C.impostazioni.vetrina ??= [], c = C.categorie[0]; i < 0 ? l.push({ nome: c.nome, va: 'c-' + c.id, foto: nome }) : l[i].foto = nome; }, i < 0 ? 'Riquadro aggiunto: scrivi il nome e scegli dove porta.' : 'Foto cambiata.');
    } catch { toast(`Non riesco a leggere ${f.name}. Usa una foto JPG o PNG.`); }
    return;
  }
  if (d.express) { const p = C.nuovo.find(x => x.id === d.express); if (t.checked && !p.taglie.length) { t.checked = false; return toast('Prima aggiungi almeno una taglia.'); } cambia(() => p.express = t.checked ? [...p.taglie] : [], t.checked ? (p.taglie.length > 1 ? 'Tutte le taglie sono ora Express. Se ne hai solo alcune, apri Modifica.' : 'Ora è Express.') : 'Ora è su ordinazione.'); }
  if ('prezzo' in d) {
    const p = C.nuovo.find(x => x.id === d.prezzo), v = t.value.trim().replace(/[€\s]/g, '').replace(',', '.');
    if (v && !(+v > 0)) { t.value = p.prezzo == null ? '' : String(p.prezzo).replace('.', ','); return toast('Il prezzo deve essere un numero, oppure vuoto per “su richiesta”.'); }
    aMano(p, v ? +v : null); B.n += 1; if (C.aggiornato !== B.base) B.dopo = (B.dopo || 0) + 1; ultima = null; $('#toast').classList.remove('su'); salva();
  }
  if (d.venduto) { const p = C.used.find(x => x.id === d.venduto); cambia(() => p.venduto = t.checked, t.checked ? 'Segnato come venduto.' : 'Di nuovo disponibile.'); }
  if (d.gar) cambia(() => { const g = [0, 1, 2].map(i => { const v = k => $(`[data-gar="${i}"][data-k=${k}]`).value.trim(); return { titolo: v('titolo'), testo: v('testo') }; }); C.impostazioni.garanzie = g.filter(x => x.titolo); });
  if (d.im) cambia(() => C.impostazioni[d.im] = d.im === 'instagram' ? t.value.trim().replace(/^@/, '') : t.value.trim());
  if ('nome' in d) { const c = C.categorie[t.closest('[data-c]').dataset.c], r = t.closest('[data-s]'), o = r ? c.sotto[r.dataset.s] : c; if (!t.value.trim()) { t.value = o.nome; return; } cambia(() => o.nome = t.value.trim()); }
});

corpo.addEventListener('keydown', e => { if (e.key === 'Enter' && 'prezzo' in e.target.dataset) { const l = $$('[data-prezzo]'); (l[l.indexOf(e.target) + 1] || e.target).focus(); if (document.activeElement === e.target) e.target.blur(); } });

/* ---------- modulo di un paio ---------- */
const modulo = (tipo, orig, nuovo = !orig) => {
  const us = tipo === 'used', p = copia(orig || (us ? { nome: '', taglia: '', voto: 9, legit: false, prezzo: null, venduto: false, foto: [], note: '' } : { nome: '', tag: filtro && filtro[0] !== '*' ? [filtro] : [], prezzo: null, taglie: [], express: [], consegna: '', foto: [], note: '' }));
  if (nuovo) delete p.esempio;
  fin.innerHTML = `<form novalidate><h2>${nuovo ? (us ? 'Nuovo paio usato' : 'Nuovo paio') : 'Modifica'}</h2>
<label class="campo"><span>Modello</span><input type="text" id="fNome" value="${esc(p.nome)}" placeholder="Jordan 1 Low Travis Scott Olive"></label>
<div class="campo"><b>Foto</b><div class="fotine" id="fFoto"></div><label class="picc" style="justify-self:start;display:inline-flex;align-items:center;cursor:pointer">Aggiungi foto<input type="file" id="fFile" accept="image/*" multiple hidden></label><small>La prima è la copertina. Rendono meglio quadrate; vengono rimpicciolite da sole.</small></div>
${us ? `<div class="due"><label class="campo"><span>Taglia EU</span><input type="text" id="fTaglia" value="${esc(p.taglia)}" placeholder="42.5"></label><label class="campo"><span>Condizioni, voto su 10</span><input type="number" id="fVoto" min="1" max="10" step="0.5" value="${esc(p.voto)}"></label></div>`
  : `<div class="campo"><b>Sottocategorie</b><small>Scegline quante vuoi: il paio compare in tutte.</small><div class="tagset" id="fTag"></div></div>
<div class="campo"><b>Taglie EU</b><small>Un tocco: su ordinazione. Due tocchi: Express. Tre tocchi: tolta.</small><div class="taglie scala" id="fScala"></div><div class="atti"><button type="button" id="fTutte">Tutte su ordinazione</button><button type="button" id="fNessuna">Nessuna</button></div></div>`}
<div class="due"><label class="campo"><span>Prezzo in euro</span><input type="text" inputmode="decimal" id="fPrezzo" value="${p.prezzo == null ? '' : esc(String(p.prezzo).replace('.', ','))}" placeholder="Vuoto = su richiesta"></label>${us ? '' : `<label class="campo"><span>Consegna su ordinazione</span><input type="text" id="fConsegna" value="${esc(p.consegna)}" placeholder="${esc(C.impostazioni.consegna)}"></label>`}</div>
${us ? '' : `<label class="levetta"><input type="checkbox" id="fBest"${p.bestSeller ? ' checked' : ''}> Best seller</label><label class="campo"><span>Mese di uscita</span><input type="month" id="fUscita" value="${esc(p.uscita || '')}" placeholder="2026-12"><small>Il paio compare in “Nuove release” per 12 mesi, poi esce da solo.</small></label><div class="due"><label class="campo"><span>Prezzo delle taglie Express</span><input type="text" inputmode="decimal" id="fEx" value="${esc(String(p.prezzoExpress?.prezzo ?? '').replace('.', ','))}" placeholder="Vuoto = come le altre"></label><label class="campo"><span>Express scontato, fino al ${esc((C.impostazioni.sconti?.fino || '').slice(0, 10).split('-').reverse().join('/') || 'giorno scelto')}</span><input type="text" inputmode="decimal" id="fExS" value="${esc(String(p.prezzoExpress?.scontato ?? '').replace('.', ','))}" placeholder="Vuoto = nessuno sconto"></label></div><label class="campo"><span>Prezzo Express quando finiscono gli sconti</span><input type="text" inputmode="decimal" id="fExD" value="${esc(String(p.prezzoExpress?.dopo ?? '').replace('.', ','))}" placeholder="Vuoto = prezzo pieno"></label><label class="levetta"><input type="checkbox" id="fFisso"${p.prezzoFisso ? ' checked' : ''}> Prezzo fisso, senza “da”</label><label class="levetta"><input type="checkbox" id="fNasc"${p.nascosto ? ' checked' : ''}> Nascondi dal sito</label>`}
${us ? `<label class="levetta"><input type="checkbox" id="fLegit"${p.legit ? ' checked' : ''}> Legit check fatto</label><label class="levetta"><input type="checkbox" id="fVend"${p.venduto ? ' checked' : ''}> Venduto</label>` : ''}
<label class="campo"><span>Note</span><textarea id="fNote" rows="2" placeholder="${us ? 'Senza scatola, lacci extra, difetti' : 'Facoltative'}">${esc(p.note)}</textarea></label>
<p class="errore" id="fErr" role="alert" hidden></p>
<div class="piede"><button class="bott" type="submit">${nuovo ? 'Aggiungi' : 'Salva'}</button><button class="bott vuoto" type="button" id="fChiudi">Annulla</button></div></form>`;
  const aggiunte = [];
  const dFoto = () => { $('#fFoto').innerHTML = p.foto.map((f, i) => `<div><img src="${esc(src(f))}" alt="Foto ${i + 1}"><div class="atti"><button type="button" data-prima="${i}"${i ? '' : ' disabled'}>Prima</button><button type="button" data-via="${i}" aria-label="Togli foto">×</button></div></div>`).join(''); };
  $('#fFoto').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.via) p.foto.splice(b.dataset.via, 1); if (b.dataset.prima) p.foto.unshift(...p.foto.splice(b.dataset.prima, 1)); dFoto(); };
  $('#fFile').onchange = async e => {
    for (const f of [...e.target.files]) try {
      const blob = await riduci(f), nome = `foto/${slug($('#fNome').value || 'paio')}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}.jpg`;
      foto[nome] = { blob, url: URL.createObjectURL(blob) }; await fotoBozza.metti(nome, blob).catch(() => toast('Foto non salvata nella bozza: scarica l’aggiornamento prima di chiudere la pagina.')); aggiunte.push(nome); p.foto.push(nome); dFoto();
    } catch { errore(`Non riesco a leggere ${f.name}. Usa una foto JPG o PNG.`); }
    e.target.value = '';
  };
  const errore = t => { const x = $('#fErr'); x.textContent = t; x.hidden = !t; if (t) x.scrollIntoView({ block: 'center' }); };
  if (!us) {
    const dTag = () => { $('#fTag').innerHTML = C.categorie.map(c => `<div><h4>${esc(c.nome)}</h4><div class="gett">${c.sotto.map(s => `<button type="button" data-t="${esc(s.id)}" aria-pressed="${p.tag.includes(s.id)}">${esc(s.nome)}</button>`).join('')}</div></div>`).join(''); };
    const scala = () => { const c = C.categorie.find(c => c.sotto.some(s => s.id === p.tag[0])), S = C.impostazioni.scale; return S[c?.id] || S.base; };
    const dSc = () => { $('#fScala').innerHTML = [...new Set([...scala(), ...p.taglie])].sort((a, b) => numT(a) - numT(b)).map(t => { const s = p.express.includes(t) ? 2 : p.taglie.includes(t) ? 1 : 0; return `<button type="button" data-t="${esc(t)}" data-st="${s}" aria-label="${esc(t)}, ${['non disponibile', 'su ordinazione', 'Express'][s]}"><span>${esc(t)}${s === 2 ? '<small>Express</small>' : ''}</span></button>`; }).join(''); };
    $('#fTag').onclick = e => { const t = e.target.closest('button')?.dataset.t; if (!t) return; const i = p.tag.indexOf(t); i < 0 ? p.tag.push(t) : p.tag.splice(i, 1); dTag(); dSc(); };
    $('#fScala').onclick = e => { const b = e.target.closest('button'); if (!b) return; const t = b.dataset.t, s = (+b.dataset.st + 1) % 3; p.taglie = p.taglie.filter(x => x !== t); p.express = p.express.filter(x => x !== t); if (s) p.taglie.push(t); if (s === 2) p.express.push(t); dSc(); $(`#fScala [data-t="${CSS.escape(t)}"]`).focus(); };
    $('#fTutte').onclick = () => { p.taglie = [...scala()]; p.express = []; dSc(); }; $('#fNessuna').onclick = () => { p.taglie = []; p.express = []; dSc(); };
    dTag(); dSc();
  }
  dFoto();
  $('#fChiudi').onclick = () => fin.close();
  fin.onclose = () => { aggiunte.forEach(n => { if (!JSON.stringify(C).includes(n)) { delete foto[n]; fotoBozza.togli(n).catch(() => {}); } }); };
  $('form', fin).onsubmit = e => {
    e.preventDefault(); p.nome = $('#fNome').value.trim(); if (!p.nome) return errore('Scrivi il nome del modello.');
    const pr = $('#fPrezzo').value.trim().replace(/[€\s]/g, '').replace(',', '.'); if (pr && !(+pr > 0)) return errore('Il prezzo deve essere un numero, oppure vuoto per “su richiesta”.');
    if ((pr ? +pr : null) !== p.prezzo) { if (us) p.prezzo = pr ? +pr : null; else aMano(p, pr ? +pr : null); } p.note = $('#fNote').value.trim();
    if (us) {
      p.taglia = $('#fTaglia').value.trim().replace(',', '.'); p.voto = +$('#fVoto').value; if (!(numT(p.taglia) > 0)) return errore('Scrivi la taglia, per esempio 42.5.'); if (!(p.voto >= 1 && p.voto <= 10)) return errore('Il voto va da 1 a 10.');
      p.legit = $('#fLegit').checked; p.venduto = $('#fVend').checked;
    } else {
      const num = q => { const v = $(q).value.trim().replace(/[€\s]/g, '').replace(',', '.'); return v ? +v : 0; }, x = num('#fEx'), y = num('#fExS'), z = num('#fExD');
      if (!(x >= 0 && y >= 0 && z >= 0) || (y && !x) || (y && y >= x)) return errore('Prezzo Express: scrivi un numero. Quello scontato deve essere più basso del prezzo pieno.');
      const m = $('#fUscita').value.trim(); if (m && !/^\d{4}-(0[1-9]|1[0-2])$/.test(m)) return errore('Scrivi il mese di uscita come 2026-12.');
      if (m) p.uscita = m; else delete p.uscita; if ($('#fBest').checked) p.bestSeller = true; else delete p.bestSeller;
      if (x) p.prezzoExpress = y ? { prezzo: x, scontato: y } : { prezzo: x }; else delete p.prezzoExpress;
      if (x && y && z) p.prezzoExpress.dopo = z;
      p.consegna = $('#fConsegna').value.trim(); p.taglie.sort((a, b) => numT(a) - numT(b)); p.express.sort((a, b) => numT(a) - numT(b));
      if ($('#fFisso').checked) p.prezzoFisso = true; else delete p.prezzoFisso; if ($('#fNasc').checked) p.nascosto = true; else delete p.nascosto;
    }
    cambia(() => { const l = C[tipo]; if (nuovo) { p.id = unico(p.nome + (us ? ' ' + p.taglia : ''), l.map(x => x.id)); l.unshift(p); } else l[l.findIndex(x => x.id === orig.id)] = p; }, nuovo ? 'Aggiunto in cima alla lista.' : 'Salvato.');
    fin.close();
  };
  fin.showModal(); fin.scrollTop = 0;
};
const riduci = async f => {
  const url = URL.createObjectURL(f);
  try { const i = new Image(); i.src = url; await i.decode(); const k = Math.min(1, 1200 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height); return await new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(), 'image/jpeg', .84)); }
  finally { URL.revokeObjectURL(url); }
};

/* ---------- scarica ---------- */
const crcT = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = u => { let c = ~0; for (const b of u) c = crcT[(c ^ b) & 255] ^ (c >>> 8); return ~c >>> 0; };
const zip = async file => {
  const parti = [], indice = []; let pos = 0; const T = new TextEncoder(), d = new Date(), ora = d.getHours() << 11 | d.getMinutes() << 5, data = (d.getFullYear() - 1980) << 9 | (d.getMonth() + 1) << 5 | d.getDate();
  for (const [nome, blob] of file) {
    const n = T.encode(nome), u = new Uint8Array(await blob.arrayBuffer()), c = crc(u);
    const testa = (firma, extra) => { const h = new DataView(new ArrayBuffer(extra ? 46 : 30)); let o = 0; const s = v => { h.setUint16(o, v, true); o += 2; }, l = v => { h.setUint32(o, v, true); o += 4; }; l(firma); if (extra) s(20); s(20); s(0x800); s(0); s(ora); s(data); l(c); l(u.length); l(u.length); s(n.length); s(0); if (extra) { s(0); s(0); s(0); l(0); l(pos); } return h.buffer; };
    indice.push(testa(0x02014b50, true), n); parti.push(testa(0x04034b50), n, u); pos += 30 + n.length + u.length;
  }
  const lung = indice.reduce((a, x) => a + x.byteLength, 0), f = new DataView(new ArrayBuffer(22)); f.setUint32(0, 0x06054b50, true); f.setUint16(8, file.length, true); f.setUint16(10, file.length, true); f.setUint32(12, lung, true); f.setUint32(16, pos, true);
  return new Blob([...parti, ...indice, f.buffer], { type: 'application/zip' });
};
const scaricaFile = (blob, nome) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); };
$('#scarica').onclick = async () => {
  C.aggiornato = new Date().toISOString(); B.dopo = 0; salva();
  const usate = [...[...C.nuovo, ...C.used].flatMap(p => p.foto), ...[...(C.impostazioni.vetrina || []), ...(C.impostazioni.banner || [])].map(v => v.foto)].filter(f => foto[f]), js = new Blob([scriviCatalogo(C)], { type: 'text/javascript' });
  if (usate.length) scaricaFile(await zip([['dati/catalogo.js', js], ...[...new Set(usate)].map(f => [f, foto[f].blob])]), 'aggiornamento-ackicks.zip'); else scaricaFile(js, 'catalogo.js');
  const u = location.hostname.match(/^(.+)\.github\.io$/), repo = u && (location.pathname.split('/').length > 2 ? location.pathname.split('/')[1] : u[1] + '.github.io'), gh = repo && `https://github.com/${u[1]}/${repo}/upload/main${usate.length ? '' : '/dati'}`;
  const link = gh ? `<a href="${esc(gh)}" target="_blank" rel="noopener">Apri la pagina di caricamento su GitHub</a>.` : usate.length ? 'Apri il tuo repository su GitHub, poi Add file, Upload files.' : 'Apri il tuo repository su GitHub, entra nella cartella <b>dati</b>, poi Add file, Upload files.';
  fin.onclose = null;
  const cf = `<li>${usate.length ? 'Apri <b>aggiornamento-ackicks.zip</b> appena scaricato: escono le cartelle <b>dati</b> e <b>foto</b>.' : 'Hai scaricato <b>catalogo.js</b>. Se il computer l’ha chiamato “catalogo (1).js”, rinominalo catalogo.js.'}</li><li>Nella cartella <b>ackicks</b> che hai sul computer ${usate.length ? 'copia le foto nuove dentro <b>foto</b> e sostituisci <b>catalogo.js</b> dentro <b>dati</b>' : 'sostituisci <b>catalogo.js</b> dentro <b>dati</b>'}.</li><li><a href="https://dash.cloudflare.com/?to=/:account/workers-and-pages" target="_blank" rel="noopener">Apri Cloudflare</a>, entra nel progetto e premi <b>Create deployment</b>.</li><li>Trascina lì tutta la cartella <b>ackicks</b> e conferma.</li>`;
  fin.innerHTML = `<div class="dlg"><h2>Ora mettilo online</h2><ol class="guida">${/\.pages\.dev$/.test(location.hostname) || !u && location.protocol.startsWith('http') ? cf : `${usate.length ? `<li>Apri <b>aggiornamento-ackicks.zip</b> appena scaricato ed estrai le due cartelle, <b>dati</b> e <b>foto</b>.</li><li>${link}</li><li>Trascina lì le due cartelle insieme.</li>` : `<li>Hai scaricato <b>catalogo.js</b>. Se il computer l’ha chiamato “catalogo (1).js”, rinominalo catalogo.js.</li><li>${link}</li><li>Trascina lì il file.</li>`}<li>Premi <b>Commit changes</b>. Il sito si aggiorna in qualche minuto.</li>`}</ol><button class="bott" id="ok">Ho capito</button></div>`;
  $('#ok').onclick = () => fin.close(); fin.showModal();
};
const chiedi = (titolo, testo, si, no, fai) => { fin.onclose = null; fin.innerHTML = `<div class="dlg"><h2>${titolo}</h2><p>${testo}</p><div class="bottoni"><button class="bott" id="si">${si}</button><button class="bott vuoto" id="no">${no}</button></div></div>`; $('#si').onclick = () => { fin.close(); fai(); }; $('#no').onclick = () => fin.close(); fin.showModal(); };
const scarta = async () => { B = { base: online.aggiornato, n: 0, cat: copia(online) }; C = B.cat; foto = {}; localStorage.removeItem(CH); await fotoBozza.svuota().catch(() => {}); disegna(); };
$('#scarta').onclick = () => chiedi('Scartare le modifiche?', 'Torni alla versione che è online ora. Le modifiche e le foto non ancora caricate si perdono.', 'Scarta', 'Tienile', scarta);
fin.addEventListener('click', e => { if (e.target === fin && $('.dlg', fin)) fin.close(); });

salva(); disegna();
if (avvisi) toast(avvisi);
if (conflitto) chiedi('Il sito online è cambiato', 'La tua bozza parte da una versione precedente. Se la tieni e la carichi, sostituisce quella online.', 'Usa la versione online', 'Tieni la mia bozza', scarta);
})();
