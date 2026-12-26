# PLAYBOOK — Instagram @sanderbeachvolley

Kit che legge i dati veri di SANDER, disegna post e storie con le schermate dell'app in un mockup di telefono e li programma su Buffer. Metodo FantaTitano, adattato a SANDER.

## Contenuto del kit
| File | Cosa fa |
|---|---|
| `run.sh A\|B [lunedì]` | dati → piano → grafiche in `work/` |
| `plan.mjs` | calendario settimanale e rotazioni (per settimana ISO) |
| `render.mjs` | sceglie il formato di ogni slot e scrive le didascalie; storie 1080×1920 |
| `formats.mjs` | i formati dei post del 17/11/2026 (1080×1350): gancio, chat, gioco, notifiche, flag, carta, citazione, Frase da rete, FIPAV numero, più le slide app, lista e chiusura |
| `content.mjs` | funzioni dell'app, titoli e didascalie a rotazione |
| `publish.mjs` | Buffer: doppioni, orari passati, coda max 10, controllo storie |
| `refill.sh` | controllo giornaliero: se Buffer ha almeno 4 posti liberi, dice quali finestre (A/B) riempire |
| `history.mjs` | tutto quello che è già su Buffer (uscito o in coda), in `work/history.json` |
| `fresh.mjs` | mai niente di uguale: sceglie solo varianti non ancora usate |
| `fipav/` | lettore del calendario FIPAV (`fipav.mjs`, `cli.mjs`) e `feed.mjs`, che lo aggiunge ai dati del giro |
| `screens/` | schermate vere dell'app (dati di prova, nessuna persona reale) |
| `screens-seed.mjs`, `screens-shot.mjs` | rifanno le schermate da un'app locale con dati di prova e date attuali (RICETTE) |
| `fonts/`, `assets/` | font di SANDER (Bricolage Grotesque, Figtree, Gochi Hand; Inter per le storie), icona dell'app, `assets/faces/` (facce di prova dell'app, mai persone vere) |

## Fonte dati
`https://www.sanderbv.it/api/social/feed`: pubblico, in sola lettura, niente dati personali.
- `tournaments`: tornei SANDER delle prossime 4 settimane.
- `openMatches`: partite aperte dei prossimi 4 giorni.
- `fipav`: calendario FIPAV senza nomi di atleti, senza tornei giovanili. Nel feed dell'app oggi è vuoto: FIPAV blocca i server di Vercel finché non autorizza SANDER.

**FIPAV letto dal giro.** Se il feed non ha tornei FIPAV, `run.sh` lancia `node fipav/feed.mjs`: legge i JSON pubblici del calendario (media.myvolley.net, gli stessi del sito federvolley.it) dall'ambiente del giro, con cache di 6 ore e una richiesta alla volta, e li scrive in `work/data.json` con `fipavSource`. Tiene solo Serie Beach, Campionato Italiano e Società, niente giovanili, niente nomi né podi. Se FIPAV non risponde, il giro continua senza.
- Finché i dati arrivano dal kit, il calendario FIPAV in app resta nascosto: le grafiche FIPAV non mandano in «Gioca → Tornei → Calendario FIPAV», mostrano Scopri («il compagno per il torneo») e scrivono «Fonte: FIPAV».
- Se FIPAV dovesse rispondere con un blocco (403) anche qui, non aggirarlo: il giro va avanti con tornei SANDER e funzioni.
- `NO_FIPAV=1 bash run.sh …` salta la lettura.

**FIPAV nell'app.** `node fipav/import.mjs` legge gli stessi file pubblici (calendario, classifiche assolute, dettagli dei tornei della settimana, risultati dei profili collegati) e li carica su `/api/fipav/import`, che li salva con il codice dell'app. Chiave: `Authorization: Bearer CRON_SECRET`, aggiunta dal proxy dell'ambiente per www.sanderbv.it (mai scriverla o stamparla). Va lanciato ogni giorno. Quando l'app ha i dati, il feed li contiene e le grafiche tornano a mandare al calendario FIPAV in app.

Scelte di Alex (13/11/2026): tornei FIPAV di tutta Italia; solo calendario (niente podi, niente nomi); categorie Serie Beach, Campionato Italiano, Società; finché FIPAV è vuoto, al loro posto tornei SANDER o funzioni.

## Calendario (Europe/Rome)
Orari fissi (Alex, 23/11/2026): **tutti i post alle 12:00, tutte le storie alle 12:30**.

| Giorno | Tipo | Contenuto |
|---|---|---|
| Lun 12:00 | post | poster FIPAV del weekend (fondo nero, righe del campo lime, numero in pennarello) + lista di 5 tornei + chiusura → altrimenti prossimo torneo SANDER → altrimenti una curiosità |
| Mar 12:30 | storia ×3 | tutorial di una funzione |
| Mer 12:00 | post | **Modalità Scopri** (`SCOPRI_POSTER`): titolo a pennello, giocatori a retino, poi «In tre mosse» e chiusura |
| Gio 12:00 | post | **Frasi da rete**, appuntamento fisso: una frase numerata (n. 01 = 19/11/2026) da `FRASI` in `content.mjs`, tono flirt (Alex, 30/11/2026), poi chiusura |
| Gio 12:30 | storia | questo weekend si gioca (FIPAV → SANDER → partite aperte → funzione) |
| Ven 12:00 | post | **Lo sapevi?**: una curiosità verificata (`CURIOSITA`), poi chiusura |
| Ven 12:30 | storia | «Chi gioca stasera?» con la schermata di crea partita |
| Sab 12:30 | storia | facoltativa: torneo del weekend o una funzione |
| Dom 12:00 | post | glossario da spiaggia nel look poster (settimane dispari) o un'altra curiosità (pari) |
| Dom 12:30 | storia | countdown al prossimo torneo (SANDER, se no FIPAV con la schermata SANDER) |

**Slot speciali:** `SPECIALS` in `plan.mjs` sostituisce il formato di un giorno preciso (per id slot), con una foto sua (`photoFile`, mai una di `photos-real.json`). Primo uso: lancio del padel domenica 27/12/2026 (post «Ora si gioca anche a padel», foto Higgsfield `photos/padel-lancio.jpg`, e storia con `screens/padel-partite.jpg`), scelta di Alex del 19/12/2026. **Padel sempre azzurro (Alex, 19/12/2026):** negli slot padel nastro, accenti e fondo colorato sono azzurri (`#5aa9ff`, lo stesso `--padel` dell'app), mai il lime del beach volley: `render.mjs` chiama `PO.sport("PADEL")` per ogni slot con `kind` che inizia per `padel`.

Mai più di un giorno senza post. Niente post «numeri della settimana». Titoli e didascalie ruotano di settimana in settimana.

## Giro (ricarica automatica, ogni sera)
Dal 22/11/2026 (scelta di Alex) il giro non ha più giorni fissi: ogni sera alle 21:13 `bash refill.sh` legge la coda Buffer.
- Meno di 4 posti liberi → niente da fare, nessun messaggio.
- Almeno 4 liberi → stampa le finestre da riempire (`A 2026-11-23` = lun–mer, `B 2026-11-23` = gio–dom, solo giorni entro 8 giorni). Per ognuna, in ordine, fai i passi 2–8 con `bash run.sh A|B <lunedì>`.

**Stile «wave» dei post (Alex, 03/12/2026, sostituisce il poster del 30/11):** `wave.mjs`, come i manifesti incollati al muro: carta stropicciata, un nastro spesso lime che attraversa la pagina, maiuscole corsive pesanti (Archivo Black Italic), **mai parole doppie** (Alex, 05/12/2026): la riga in contorno sotto il titolo è un'altra parola che completa la frase («Il compagno giusto / IN CAMPO», «1996 / STORIA», «2 / GIORNI / al via»), mai una parola già presente nella slide (`accent()` in `wave.mjs`, liste `ACCENTS`), foto tagliata in una forma morbida con un filo di contorno, stemma SANDER in un angolo. Tre fondi a rotazione (nero, lime, crema; mai lo stesso in due post di fila, e in un carosello ogni slide cambia fondo). Stesse funzioni di `poster.mjs` (curiosita, scopri, fipav, frase, infoPoster, ctaPoster): in `render.mjs` cambia solo l'import `PO`. Didascalie: solo «Link in bio», «Salvalo», «Swipe». Dal 03/12 sera anche le storie sono «wave» (`storyStep`, `storyPhone`, `storyList`, `storyCountdown` in `wave.mjs`, 1080×1920, testo tra y 270 e 1540, schermate dell'app in un telefono). **Niente più foto AI (Alex, 03/12):** le copertine usano foto vere libere da `photos-real.json` (Openverse, CC0/PD/CC BY), scelte per tema da `realphoto.mjs`, ognuna usata una volta sola, credito in fondo alla didascalia. **Nastro a rete (03/12):** come nel riferimento, il nastro è un'unica linea che attraversa la griglia del profilo. Ogni post eredita i punti dove il nastro taglia il lato destro (dal post precedente) e quello in basso (dal post di tre prima), e ne sceglie di nuovi a sinistra (e in alto solo per Scopri, che ha la foto in alto). **Ogni post si collega sempre ai due vicini di lato (Alex, 05/12/2026):** a sinistra c'è sempre almeno un punto, a qualsiasi altezza ma lontano da quello di destra, meglio dove questo post e quello dopo hanno meno testo (il formato del giorno dopo è noto: lun FIPAV, mer Scopri, gio Frase, ven e dom Curiosità). **Linee curve, morbide, a tutta altezza (Alex, 05/12/2026):** sulle copertine il nastro passa anche dietro il testo (il testo resta sopra con il suo bordo del colore del fondo, lo stemma resta libero), così entra ed esce a ogni altezza, anche dall'alto e dal basso, e attraversa il post in diagonale. `route()` passa per uno o due punti e scarta i tratti dritti, piatti o bassi (`flat()`), i gomiti stretti (`bends()`) e gli incroci (`knots()`). Le slide interne e le storie tengono invece il nastro lontano dal testo. I punti si ricostruiscono da soli anche su una macchina nuova (ricarica notturna): `ribbon-anchor.json` fissa solo ven 4/12, il primo post wave già uscito, i post dopo scelgono i loro punti dal solo id dello slot, e `render.mjs` rifà la catena dallo storico Buffer (`history.mjs` → `posts`) prima di disegnare; lo stesso fa con le foto vere già uscite (`replayUsed`), così una foto non torna mai. `work/ribbon-edges.json` è solo una copia di lavoro. Dentro il post le curve evitano i titoli; dove non si può, il testo ha un bordo del colore del fondo. Nei caroselli il nastro continua da una slide all'altra.

**Glow-up (Alex, 23/11/2026):** `glow.mjs` ridisegna copertine, slide interne e storie con tre stili, ognuno con il suo compito: **Tabellone** (griglia scura, numero gigante lime: FIPAV, liste, conto alla rovescia, notifiche), **Poster lime** (parole nere giganti: «Manca uno», citazioni), **Telefono in campo** (sabbia al tramonto, telefono inclinato, note a mano: app, tutorial, storie), più la rubrica **Glossario da spiaggia** (`GLOSSARIO` in `content.mjs`, nella rotazione della domenica). **Sfondi AI (Alex, 26/11/2026):** ogni copertina di post e ogni storia (dal 26/11 sera: anche FIPAV, chat, Frase da rete, conto alla rovescia, tutorial, liste, glossario, notifiche) ha una foto nuova generata da `bgai.mjs` con Vercel AI Gateway (FLUX 3 per i post, GPT Image 2 per le storie, FLUX.2 Klein di riserva; circa 3–5 centesimi a foto, credito Gateway di Alex). Testo glow sopra una sfumatura scura in alto, scena in basso. Le scene sono in `SCENES` (una su quattro con la birra). La chiave è un network secret su `ai-gateway.vercel.sh` aggiunto dal proxy alle chiamate curl; se la generazione fallisce, lo slot esce con la grafica disegnata. Copertina chat = «bacheca» (Alex, 26/11/2026: niente schermo WhatsApp): foto come polaroid col nastro lime, messaggi su foglietti, l'ultimo barrato in rosso, timbro rosso, card della partita pinzata. Restano disegnati i format vecchi gioco, flag e carta. **Slide interne sempre diverse (Alex, 29/11/2026):** slide app e chiusura hanno 6 layout ciascuna (app: sabbia, passi, bacheca, taglio, dettaglio, rivista; chiusura: lime, icona, biglietto, adesivo, sale, manifesto). Nello stesso carosello due slide non hanno mai lo stesso tipo di fondo; tra un post e l'altro vince il layout usato meno di recente (`work/layouts-used.json`). «dettaglio» e «adesivo» riusano un particolare della foto di copertina, in grigio con tinta lime. Scene in `SCENES` (24), una scena non torna prima di 12 foto (`work/scenes-used.json`). **Mai lo stesso sfondo**: ogni foto è generata nuova e salvata in `work/photos-new/<id-slot>.jpg`; per rifarne una basta cancellare quel file e rilanciare.

**Mai niente di uguale.** `run.sh` legge prima lo storico Buffer (`history.mjs`); `render.mjs` usa solo varianti che non compaiono in nessuna didascalia uscita o in coda (le storie si riconoscono dal testo «🏐 …» che `publish.mjs` salva su Buffer). Se una lista non ha più niente di nuovo, lo slot non viene disegnato e `work/out/needs.json` dice quale lista. Allora scrivi varianti nuove in `work/extra-content.json` (stessa forma di `content.mjs`, per esempio `{ "GANCI": [ … ] }`, rispettando le Regole), rilancia `run.sh` e riporta le varianti nuove nel riepilogo, così Alex può aggiungerle a `content.mjs`. Mai riusare una variante.

1. **Kit.** Scarica lo zip in una cartella vuota, poi `cd content-instagram`.
2. **Dati.** `bash run.sh A|B <lunedì>`. Se il feed non risponde, riprova una volta dopo 2 minuti. Se fallisce ancora, scrivilo nel riepilogo e fermati.
3. **Controllo grafiche.** Guarda TUTTE le immagini in `work/out` con Read:
   - testi non tagliati;
   - niente sovrapposizioni tra testo, telefono e pulsante;
   - nelle storie niente di importante nei 270 px in alto né nei 380 px in basso.
   Se una grafica è sbagliata, correggi `render.mjs` e rilancia.
4. **Caricamento.** Per ogni JPG: Higgsfield `media_upload` → `curl -X PUT -H "Content-Type: image/jpeg" --data-binary @file upload_url` → `media_confirm` (type image). Scrivi `work/urls.json` con `{ "nome-file.jpg": "https://…cloudfront…" }`.
5. **Prova a vuoto.** `node publish.mjs work/out/captions.json work/urls.json --dry-run`: mostra cosa verrebbe creato e cosa viene saltato (doppioni, coda piena).
6. **Modalità: automatica** (scelta di Alex del 13/11/2026). Programma subito, senza aspettare conferma; le grafiche arrivano ad Alex nel riepilogo.
7. **Programmazione.** `node publish.mjs work/out/captions.json work/urls.json`.
   - Gli slot già occupati (stesso giorno e stesso tipo, in coda o già usciti) vengono saltati.
   - La coda resta a 10 al massimo: prima si toglie la storia facoltativa del sabato, poi gli slot più lontani.
8. **Storie.** `publish.mjs` controlla l'ultima storia Instagram su Buffer:
   - se è uscita da sola (`storiesAutoPublish: true`), le storie si programmano;
   - se Buffer non l'ha pubblicata, le storie non vanno in coda: finiscono in `manualStories` e le mandi ad Alex con SendUserFile, con giorno e ora, da caricare a mano.
   Al **primo giro** controlla nel giro successivo che la prima storia programmata sia davvero uscita.
9. **Riepilogo** per Alex, breve e in italiano:
   - giorno/ora, tipo, rubrica e anteprima per ogni contenuto;
   - cosa è stato saltato e perché;
   - eventuali storie da caricare a mano.
   La notifica push ed email arriva dall'attività pianificata.

## Regole
- **Formati del 17/11/2026 (scelta di Alex):** ogni post deve far capire subito che si parla di beach volley (sabbia, rete, 2v2, bagno, diagonale, «SANDER · beach volley» in basso). Prima la battuta o la scena che tutti hanno vissuto, poi l'app. Titoli in Bricolage maiuscolo, la parola chiave a mano in lime (Gochi Hand), testo in Figtree. Il flirt è una sfumatura (Scopri, flag); più marcato nelle Frasi da rete (doppi sensi leggeri, mai promesse di appuntamenti). Le varianti ruotano per settimana in `content.mjs` (`FRASI`, `GANCI`, `CHATS`, `CITAZIONI`, `GIOCHI`, `NOTIFICHE`, `FLAGS`, `CARTE`): quando finiscono, scrivine di nuove nello stesso tono.
- **Frasi da rete:** ogni giovedì, mai saltata. Se le frasi in `FRASI` stanno per finire (26 settimane), aggiungine di nuove in fondo, senza riprendere battute già uscite.
- **Didascalie:** in italiano, tono SANDER, mai chiedere di commentare. CTA solo «Link in bio», «Salvalo», «Swipe». Le storie non hanno testo.
- **Contenuti:** sport prima di tutto, niente promesse di appuntamenti o amore; birra ok, ogni tanto anche protagonista ma non in ogni post (Alex, 26/11). Persone a piedi nudi e senza loghi (vale anche per eventuali foto future).
- **FIPAV:** sempre «Fonte: FIPAV», mai nomi di atleti, mai tornei giovanili.
- **Ripetizioni:** non ripetere titoli già usati sull'account (elenco in `scripts/content-storie/README.md`). Se aggiungi varianti, controlla lì.
- **Chiave Buffer:** la aggiunge il proxy dell'ambiente. Non chiederla, non scriverla, non stamparla.
- **Doppioni:** prima di creare, sempre `--dry-run`.
- **Modifiche al kit:** rifai lo zip (senza `work/`), caricalo con Higgsfield e aggiorna l'URL nelle due attività pianificate.
