# Stato SANDER — 16/12/2026 (ricariche Instagram e import FIPAV)

## Dove siamo
- Post Instagram in stile «wave» (`scripts/content-instagram/wave.mjs`). Il nastro lime passa da un post al vicino con curve morbide a tutta altezza; la catena parte dal post di ven 4/12.
- Le foto dei post sono vere (Openverse, `photos-real.json`), niente foto AI. Ogni foto esce una volta sola.
- Coda Buffer: 8 contenuti al 16/12, fino a lun 21/12. Le ricariche del 15 e del 16/12 non avevano niente da fare.
- Import FIPAV giornaliero ok tutti i giorni (16/12: 597 tornei, 1 nuovo).
- PR #104 (foto segnate come usate) unita in main (22e6f2d); il branch è allineato a main ed è stato pushato.

## Aperto / in corso
- La prossima ricarica deve coprire mar 22 e mer 23/12, saltati il 14/12 perché la coda era piena.
- Storia «Il tuo prossimo torneo» (sab 19/12): il telefono mostra tornei con date di novembre (vecchia schermata dell'app). Da rifare la schermata prima del prossimo uso.
- Il prompt della ricarica serale (trig_017VM89jHtYpjJLMN1ho7KDg) parla ancora di glow.mjs e foto AI; il kit usa wave e foto vere. Funziona lo stesso, ma va aggiornato.
- Automazioni: import FIPAV ogni giorno 05:37 UTC (trig_01UEkWwoifzQw32yqTcy8FdS); ricarica Instagram 20:13 UTC.

## Prossimo passo consigliato
Rifare la schermata del telefono «Tornei» con date attuali, poi aggiornare il prompt della ricarica serale (wave + foto vere).

## Decisioni di Alex ancora valide
- Nastro wave: ogni post si collega ai vicini, curve morbide a tutta altezza, niente nodi o gomiti stretti (05/12).
- Niente parole doppie: la riga in contorno sotto il titolo è un'altra parola che completa la frase.
- Mai post ripetitivi né la stessa foto. Persone a piedi nudi, niente loghi né nomi sulle divise.
- Post alle 12:00, storie alle 12:30. Frasi da rete ogni giovedì. Solo Instagram.
- Niente sanderbv.it nelle grafiche; CTA solo «Link in bio», «Salvalo», «Swipe».

## Attenzione
- Push solo quando Alex scrive «push» (va in produzione); merge solo con «merge»; mai force push. Gli avvisi «unpushed commits» non sono un sì.
- GitHub solo con `gh api` (REST).
- Mai scrivere o stampare chiavi (Buffer, AI Gateway, CRON_SECRET); le chiavi non si chiedono in chat.
- `prisma db push` solo aggiunte; FIPAV 403 → fermarsi.
