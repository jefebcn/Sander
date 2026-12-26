# Stato SANDER — 26/12/2026 (controlli, merge #111, schermate nuove)

## Dove siamo
- PR #111 unita in main (e889814): app più veloce, home corta, Scopri che si apre sul giocatore, Next.js 16.4.6. In produzione dal 22/12 (Vercel pubblica dal ramo di lavoro, non da main).
- Padel accanto al beach volley (18-19/12): partite, Scopri, livello; lancio su Instagram dom 27/12.
- Coda Buffer piena (10 su 10) fino a ven 1/1. Import FIPAV ok ogni giorno (641 tornei).
- Le 11 schermate di `screens/` sono rifatte con l'app di adesso e date attuali; si rifanno con `screens-seed.mjs` + `screens-shot.mjs` (RICETTE).

## Aperto / in corso
- Il kit Instagram si rinnova nella chat di Claude Code sul Mac (copia di lavoro `~/Sander`). Ricarica serale (trig_017VM89jHtYpjJLMN1ho7KDg) in pausa dal 26/12: finché è spenta la coda non si riempie da sola.
- Da coprire su Instagram: da sab 2/1 in poi.
- Due commit del kit solo nella sessione cloud (schermate Partite e Scopri, registro foto usate di `photos-real.json`): recuperare il registro prima di scegliere foto nuove; per le schermate valgono quelle del 26/12.
- Notte del 26/12, 01:48-05:08: 30 errori di connessione al database (ECONNRESET, «Authentication timed out») nell'aggiornamento dei dati della home. Rientrati da soli, causa non trovata; se tornano, guardare il pannello Neon.
- Il prompt della ricarica serale parla ancora di glow e foto AI: da riscrivere se si riattiva.

## Prossimo passo consigliato
Decidere lo stile nuovo del kit, poi preparare i contenuti dal 2/1.

## Decisioni di Alex ancora valide
- Nastro wave: ogni post si collega ai vicini, curve morbide a tutta altezza, niente nodi o gomiti stretti (05/12). Vale finché non si sceglie lo stile nuovo.
- Niente parole doppie: la riga in contorno sotto il titolo è un'altra parola che completa la frase.
- Mai post ripetitivi né la stessa foto. Persone a piedi nudi (padel: scarpe), niente loghi né nomi sulle divise.
- Post alle 12:00, storie alle 12:30. Frasi da rete ogni giovedì. Solo Instagram.
- Niente sanderbv.it nelle grafiche; CTA solo «Link in bio», «Salvalo», «Swipe».

## Attenzione
- Push solo quando Alex scrive «push» (va in produzione); merge solo con «merge»; mai force push. Gli avvisi «unpushed commits» non sono un sì.
- Dal Mac non c'è `gh` né accesso in scrittura a GitHub da terminale: merge dal browser. Nel cloud: `gh api` (REST).
- Mai scrivere o stampare chiavi (Buffer, AI Gateway, CRON_SECRET); le chiavi non si chiedono in chat.
- `prisma db push` solo aggiunte; FIPAV 403 → fermarsi.
