# Ricette SANDER (lavori che si ripetono)

COSA | comando o script | trappole | la prossima volta

Import FIPAV | `cd scripts/content-instagram && node fipav/import.mjs` | se FIPAV risponde 403 fermarsi; se mancano alcuni file di dettaglio, ci riprova il giorno dopo | se l'esito è ok non serve avvisare Alex

Ricarica Buffer (ogni sera 21:13) | skill `sander-instagram`: `bash refill.sh`, poi `bash run.sh A|B <lunedì>` per ogni riga stampata | parte solo con almeno 4 posti liberi su 10; `fresh.mjs` scarta varianti già uscite (storico Buffer), con liste finite scrivere varianti nuove in `work/extra-content.json`; le foto AI le fa `bgai.mjs` da solo (righe `[bgai]`; credito: `curl -sS https://ai-gateway.vercel.sh/v1/credits`), se falliscono resta la grafica disegnata | post sempre 12:00, storie 12:30; Playwright va lanciato con `executablePath: "/opt/pw-browsers/chromium"`

Reel da un video di altri | ffmpeg: scala e ritaglia a 1080×1920; PNG trasparente con il gancio da 0 a 3 s con dissolvenza; xfade sulla schermata finale; audio originale con afade | zone sicure dei reel: in alto 270 px, in basso dal pixel 1248; la griglia del profilo taglia a 3:4 (y da 240 a 1680); il testo lime sopra la rete gialla non si legge, serve un gradiente scuro sotto | prima serve il permesso dell'autore; su Buffer: `assets:[{video:{url,metadata:{thumbnailOffset:500}}}]` con `metadata.instagram {type:"reel", shouldShareToFeed:true}`

Caricare file per Buffer | Higgsfield: `media_upload`, poi curl PUT (con `If-None-Match: *` per zip e video), poi `media_confirm` | il risultato di `media_upload` non contiene il nome del file: abbinare i file per ordine; se il PUT dà 520, riprovare | —

Spostare o cambiare un post Buffer | `editPost(input:{id, text})` per il testo, `editPost(input:{id, mode:"customScheduled", dueAt})` per la data, `deletePost(input:{id})` per cancellare | — | —

Lanciare l'app in locale con Postgres | `pg_ctl -l /var/tmp/pg5544/log` | con `-l` serve il percorso di un file, non di una cartella | —

Build Android per Play (sul PC di Alex) | in `android/`: `$env:JAVA_HOME="C:\Program Files\Android\Android Studio\jbr"`, `$env:ANDROID_HOME="$env:LOCALAPPDATA\Android\Sdk"`, `.\gradlew bundleRelease` → `app/build/outputs/bundle/release/app-release.aab` | alzare sempre `versionCode` in `app/build.gradle` (un Pull o Discard di GitHub Desktop lo può riportare indietro); R8 attivo | prima di agire sul PC dire cosa si fa e chiedere conferma
Sfondo AI di prova | `node` con `curl` a `https://ai-gateway.vercel.sh/v1/images/generations` (`model`, `prompt`, `size`, `response_format:"b64_json"`) | Node `fetch` salta il proxy e arriva senza chiave (401): usare curl; FLUX 3 esce sempre ~1 MP qualunque `size`; Seedream mette la filigrana «AI generated»; senza credito comprato i modelli migliori danno 403 | la prossima volta: scene e modelli sono in `bgai.mjs`
Sostituire post già in coda Buffer | 1) `deletePost` dei vecchi (curl GraphQL su api.buffer.com); 2) `bash run.sh A <lun>`; 3) carica e pubblica A; 4) solo dopo, `run.sh B` | cancellare PRIMA di renderizzare: `fresh.mjs` vede anche i post in coda e salterebbe le varianti; B dopo la pubblicazione di A | per pubblicare solo i post, copia in una cartella `work/stX/out` i jpg `*-post-*` con il captions.json filtrato
Upload Higgsfield in blocco | `media_upload` files[] → script che legge gli upload_url dal transcript e fa PUT con `If-None-Match: *` → `media_confirm` | gli URL di uno stesso lotto possono avere X-Amz-Date con secondi diversi: filtrare per prefisso (es. `20261130T07485`) | lo script del 30/11 era `scratchpad/up.py`, rifarlo se lo scratchpad è vuoto
Modificare liste in content.mjs | sostituire il blocco intero fra `export const X = [` e la sua `]` di chiusura (riga esatta) | lo slicing python sulla prima `]` rompe il file (le voci hanno array dentro) | dopo, `node -e 'import("./content.mjs")…'` per contare le voci
FOTO VERE POST (Openverse) | lista scelta a vista in `scripts/content-instagram/photos-real.json` (tag: action, net, friends, sunset, court, ball); `realphoto.mjs` ne prende una per tema e la segna usata | Flickr dà 429 da qui: Alex scarica con `scarica-foto-sander.sh/.ps1` sul suo PC e le carica su Drive; io le copio in `work/real-cache/<id>.jpg` | la prossima volta: aggiungere foto nuove alla lista e rigenerare gli script
