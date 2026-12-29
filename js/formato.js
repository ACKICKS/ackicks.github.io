/* Scrive il catalogo in un file leggibile: una riga per ogni paio. Usato dal pannello. */
window.scriviCatalogo = C => {
  const j = JSON.stringify, righe = l => l.length ? '[\n' + l.map(x => '    ' + j(x)).join(',\n') + '\n  ]' : '[]';
  return `/* ACKICKS: tutto quello che si vede sul sito sta in questo file.
   Il modo più semplice per cambiarlo è il pannello gestione.html.
   A mano: ogni riga di "nuovo" e "used" è un paio.
   - "tag": sottocategorie in cui compare (anche più di una)
   - "express": taglie già in magazzino; [] = solo su ordinazione
   - "prezzo": numero, oppure null = su richiesta */
window.CATALOGO = {
  "aggiornato": ${j(C.aggiornato)},
  "impostazioni": ${j(C.impostazioni, null, 2).replace(/\n/g, '\n  ')},
  "categorie": ${righe(C.categorie)},
  "nuovo": ${righe(C.nuovo)},
  "used": ${righe(C.used)}
};
`;
};
