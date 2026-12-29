# Sito ACKICKS

## Metterlo online con Cloudflare Pages (gratis)
1. Crea un account su dash.cloudflare.com e conferma l'email.
2. Apri **Workers & Pages**, poi **Create application, Get started, Drag and drop your files**.
3. Scrivi il nome del progetto, per esempio `ackicks`: il sito sarà su `https://ackicks.pages.dev`.
4. Trascina la cartella `ackicks` intera e premi **Deploy site**.

Tieni la cartella `ackicks` sul computer: serve per gli aggiornamenti.

## Aggiornare il catalogo
1. Apri `gestione.html` sul tuo sito, sempre dallo stesso browser.
2. Fai le modifiche. Restano in una bozza su quel dispositivo, il sito non cambia ancora.
3. Premi **Anteprima** per controllare, poi **Scarica aggiornamento**.
4. Segui i passaggi che compaiono: sostituisci il file nella cartella `ackicks` e la trascini di nuovo su Cloudflare.

Il pannello non ha password perché da solo non può cambiare il sito: per pubblicare serve il tuo accesso a Cloudflare.

Il sito funziona anche su GitHub Pages: in quel caso il pannello mostra i passaggi per GitHub.

## Prezzi
- **Express**: apri **Modifica** sul paio e scrivi il prezzo delle taglie Express, quello pieno e quello scontato. Quando gli sconti scadono, il sito passa da solo al prezzo pieno, o a quello che hai scritto in "quando finiscono gli sconti".
- **Su ordinazione**: il prezzo si scrive nella riga del paio. Un prezzo scritto a mano resta fermo: l'aggiornamento automatico lo salta.
- Un prezzo vuoto sul sito diventa "su richiesta".
- Se usi l'aggiornamento automatico, prima di modificare il catalogo ricarica la pagina del pannello, così parti dai prezzi dell'ultima settimana.

## Best seller, nuove release e garanzie
- **Best seller**: apri **Modifica** sul paio e metti la spunta. L'ordine è quello della lista.
- **Nuove release**: in **Modifica** scrivi il mese di uscita. Il paio resta nella sezione 12 mesi, poi esce da solo.
- **Riquadri delle categorie**: foto, nome e destinazione si cambiano in **Impostazioni**.
- **Garanzie**: i tre testi si cambiano in **Impostazioni**.

## Prima di dare il link ai clienti
- Dal telefono, prova il pulsante **Scrivimi su Instagram**.
- Controlla che le taglie Express siano ancora disponibili.

## Sezione ACKICKS Used
In **Impostazioni** scegli tra Nascosta, In arrivo e Aperta. Ora è **Nascosta**.
Tutto ciò che carichi online è pubblico, anche le paia di una sezione nascosta e le loro foto: per un drop a sorpresa, carica le paia solo al momento del lancio.

## Cosa c'è nella cartella
- `dati/catalogo.js`: paia, categorie, testi
- `foto/`: foto delle paia
- `loghi/`: i tuoi loghi
- `css/stile.css`: colori e grafica (i colori sono nelle prime righe)
- `index.html`, `js/`, `font/`: il sito, da non toccare
