# Estrazione database da Wikidata (pilota)

Script per costruire il database di carriere (giocatori e allenatori) di Kit & Kick da **Wikidata** (licenza CC0).
Si lancia sul proprio computer con Python 3.9 o superiore, senza installare nulla.

```
python extract.py --selftest
python extract.py --role player --country Q38 --country Q414 --country Q155 --out pilota-giocatori.json
python extract.py --role coach  --country Q38 --country Q414 --country Q155 --out pilota-allenatori.json
```

- `--country` è il Paese **del club** (QID: Italia Q38, Argentina Q414, Brasile Q155, USA Q30, Messico Q96, Germania Q183, Francia Q142, Spagna Q29, Portogallo Q45, Paesi Bassi Q55, Regno Unito Q145).
- Si scartano nazionali, giovanili, riserve e squadre B; i prestiti sono segnalati (`loan: true`).
- Una carriera si tiene solo con almeno 3 club senior e anno di inizio (`--min-clubs`).
- La difficoltà (`iconic`, `known`, `hard`, `expert`) deriva dal numero di lingue della pagina Wikipedia.
- Il risultato è un JSON ordinato per fama, con la forma `{id, name, birthYear, nationality, position, links, difficulty, clubs:[{name, country, flag, from, to, loan}]}`.

Wikidata limita le richieste lunghe: lo script divide per Paese e per gruppi di anni di nascita e aspetta tra una richiesta e l'altra, quindi un pilota di 3 Paesi può richiedere qualche decina di minuti.
Crediti da citare nell'app: dati da Wikidata (CC0).

## Dati biografici per Player ID (`estrai_bio.py`)

La sfida Player ID usa i giocatori gia' scaricati piu' un file `bio.json` con luogo e data di nascita, altezza, piede preferito
e premi principali (Pallone d'Oro, FIFA World Player, Scarpe d'oro, Golden Boy...). Si lancia sul proprio computer:

```
python estrai_bio.py --kk-data C:\percorso\kk-data
```

Legge `generated/wikidata-players/giocatori-*.json`, tiene i giocatori con almeno 30 lingue (`--min-links`), scrive
`bio.json` e aggiorna `manifest.json` (nuova `versione`). Se si interrompe basta rilanciarlo: riparte da `bio-parziale.json`.
Poi: commit e push di kk-data (ramo `dati-wikidata`). Senza `bio.json` l'app usa i 20 giocatori fissi.
Gli indizi: nazionalita', luogo e data di nascita, periodo di attivita', ruolo e fisico, carriera in numeri e premi.

## colori_wikipedia.py

Completa i colori dei club che su Wikidata non li hanno, leggendo il campo "colori" dell'infobox delle voci Wikipedia (de, it, fr, es, pt, en, nl, pl).
Un club entra solo se tutte le parole sono colori riconosciuti e le lingue non si contraddicono; il resto finisce in `colori-wikipedia-revisione.txt`.

    python colori_wikipedia.py club-stadi.json --out colori-wikipedia.json

Poi: `python pubblica_club_stadi.py club-stadi.json --colori colori-wikipedia.json colori-manuali.json --out ...` (l'ultimo file ha la precedenza).

## stadi_wikipedia.py

Recupera anno di apertura e capienza degli stadi dove Wikidata non li ha, dall'infobox delle voci Wikipedia (8 lingue), solo per gli stadi dove gioca un club gia' pubblicato.

    python stadi_wikipedia.py club-stadi.json --clubs ../../../kk-data/generated/wikidata-clubs/clubs.json --out stadi-wikipedia.json
    python pubblica_club_stadi.py club-stadi.json --colori colori-wikipedia.json colori-manuali.json --stadi-extra stadi-wikipedia.json --out ../kk-data/generated/wikidata-clubs
