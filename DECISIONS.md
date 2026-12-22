# Decisions made where the design was silent

| Decision | Reason |
| --- | --- |
| Plain HTML, CSS and JavaScript modules, no libraries or build step | Fewest things for a beginner to break; GitHub Pages can serve it as it is. |
| `npm start` runs a small server without dependencies | One command, no installation of packages. |
| JSON keys are Croatian without diacritics, code is English | You edit the data, so its keys should read naturally. |
| Most polls at 10.4 % | The sheet only says Most is growing; this fits its 15-seat middle. |
| Other small parties hold about 13 weighted seats | The middle results of the three lists add up to 139 of 140, so all lists shrink slightly to make room. |
| HDZ seats in the range table exclude the 3 diaspora seats | The Izbori sheet gives 72 as the maximum and 75 with the diaspora. |
| District names are approximate regions, the map is schematic | A readable tile map works better on a phone than exact borders. |
| Answers show the direction of immediate effects, not the size; delayed effects stay hidden | Informed choices without turning the game into arithmetic. |
| 12 random events have one version for government and opposition | They concern the party or the campaign itself, so the role changes nothing. Policy events have both versions. |
| Week 8 has a "last day" event before the seven-question debate | Keeps the fixed event of the week and the debate as separate moments. |
| Dirty moves are offered by a fictional consultant, who is also exposed | Real-inspired characters must not get invented scandals. |
| Media keep the names from the Mediji sheet, and the final article is marked as fictional | The sheet is the source of truth, but no real outlet should seem to be quoted. |
| Leaders missing in the sheets (IDS, suverenisti, HNS, HSU, Centar, Fokus) are fictional | The sheet marks them as unverified or gives no name. |
| Spokespeople, union leaders, defectors, the mayor and similar roles are fictional | Rule 4: all affairs involve fictional minor characters. |
| At most three pre-election partners | Forces a choice for the lists with six candidates. |
| Most, as player, can enter government only with HDZ | Most and Možemo! are incompatible and no other route reaches 76. |
| Most usually gets the deputy prime minister; it can refuse and win the top post only with a strong result | A small club leading the government should be rare but possible. |
| Možemo! continues playing as deputy prime minister if SDP is larger | The design ends the game only outside government. |
| Extra incompatibilities: Možemo! with DP and suverenisti, suverenisti with SDSS | They follow the party profiles in the Stranke sheet. |
| SDP and Možemo! must still sign a coalition agreement after the election | Gives both parties demands, as required for every party. |
| Three defectors are fictional | Buying a seat is an accusation no real-inspired character should carry. |
| Party unity continues to matter in government, shown in the overview | The rival needs a way to act during the term. |
| Fourteen fictional non-party experts can become ministers in any government | HDZ had no free characters left, so its ministers could not really be replaced. |
| The player can enter their own character names, stored only on the device | Private renaming works on the public page without changing what others see, and saves stay valid. |
| One major reform a year | Gives promises a concrete way to be kept. |
| The budget falls in autumn and has two readings | Matches the political calendar and gives one chance to repair a mistake. |
| Later terms wear faster | Without this a careful player would never lose. |
| Saved games: automatic, three slots and a text code | Safari can delete site data after weeks of no visits; a code can be kept elsewhere. |
| The random seed is part of the save | Reloading cannot change an outcome. |
| `data/mapiranje_imena.json` is never loaded by the game | It only documents the renaming; a test checks that no real surname appears elsewhere in the data. |
| Party unity is raised to at least 32 when taking office | A player who accepts every demand should get a chance to govern before the party revolts. |
