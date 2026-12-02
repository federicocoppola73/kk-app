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
