# Stato SANDER — 30/11/2026 (post Instagram in stile poster)

## Dove siamo
- Post Instagram nel nuovo stile poster (`scripts/content-instagram/poster.mjs`): locandine da running club, foto mossa con grana, pennello bianco, retino. I toni delle foto ruotano (caldo, freddo/verde, naturale, B/N) e due post di fila non hanno mai lo stesso tono.
- Calendario dei post: Lun FIPAV del weekend, Mer Modalità Scopri, Gio Frasi da rete (più flirt), Ven «Lo sapevi?», Dom glossario (settimane dispari) o curiosità (pari). Tolti la «bacheca» chat e «Manca uno».
- Le storie restano in `glow.mjs`, con foto AI (`bgai.mjs`).
- Coda Buffer: 9 contenuti fino a dom 06/12, post già nel nuovo stile. La ricarica serale riparte da sola quando ci sono almeno 4 posti liberi.
- PR #101 unita in main (8ca2783); il branch di produzione è allineato.

## Aperto / in corso
- Vedere con Alex come rendono i primi poster (da oggi, 30/11, alle 12:00).
- Contenuti dei poster: `CURIOSITA` 12 e `SCOPRI_POSTER` 6 in `content.mjs`. Quando finiscono, la ricarica scrive varianti nuove in `work/extra-content.json`.
- Il prompt della ricarica serale (trig_017VM89jHtYpjJLMN1ho7KDg) cita ancora «stile glow.mjs»: funziona lo stesso (run.sh usa i poster), ma va aggiornato alla prima occasione.
- Lun senza FIPAV → curiosità; torneo SANDER → ancora grafica vecchia (glow/formats).
- Automazioni: import FIPAV ogni giorno 06:37 (trig_01UEkWwoifzQw32yqTcy8FdS); ricarica Instagram 21:13.

## Prossimo passo consigliato
Sentire Alex sui primi poster usciti. Se piacciono, portare lo stile poster anche alle storie e al post del torneo SANDER.

## Decisioni di Alex ancora valide
- Post in stile poster, non sempre in bianco e nero (30/11).
- Frasi da rete più flirt: doppi sensi leggeri, mai promesse di appuntamenti (30/11).
- Via le copertine «bacheca» chat (30/11).
- Birra ammessa nelle foto, ogni tanto protagonista, non in ogni post. Persone a piedi nudi, senza loghi.
- Mai post ripetitivi né lo stesso sfondo (ogni foto esce una volta sola).
- Post alle 12:00, storie alle 12:30. Frasi da rete ogni giovedì. Solo Instagram.
- Niente sanderbv.it nelle grafiche; didascalie senza richieste di commento (CTA solo «Link in bio», «Salvalo», «Swipe»).

## Attenzione
- Merge solo con «merge»; chiedere prima del push (va in produzione); mai force push. Gli avvisi automatici «unpushed commits» non sono un sì.
- GitHub solo con `gh api` (REST): gli strumenti mcp__github__ sono stati ritirati.
- Mai scrivere o stampare chiavi (Buffer, AI Gateway, CRON_SECRET); le chiavi non si chiedono in chat.
- `prisma db push` solo aggiunte; FIPAV 403 → fermarsi.
