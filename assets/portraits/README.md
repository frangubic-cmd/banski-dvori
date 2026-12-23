# Portreti

Ovdje stavi sliku lika i igra će je prikazati umjesto crtanog portreta.

1. U `data/likovi.json` pronađi lik i prepiši njegov `id`, na primjer `andrija-plencic`.
2. Sliku nazovi točno tako: `andrija-plencic.png`. Vrijede i `.jpg` i `.webp`.
3. Stavi je u ovu mapu. Najbolje izgleda uspravna slika omjera 10 : 11, na primjer 600 × 660, s licem u gornjoj polovici.
4. U datoteku `popis.json` u ovoj mapi upiši naziv slike pod navodnike: `["andrija-plencic.png"]`. Više slika odvoji zarezom.

Ako slike nema, igra crta portret prema poljima `avatar` iz `data/likovi.json`.
