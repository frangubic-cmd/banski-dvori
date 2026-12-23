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
| The 2025 values in `bdp.json` are taken from the request as given | They were supplied as the source; the game marks everything after 2025 as fictional. |
| Croatia's trend of 0.8 applies up to 2028, then the base is about 0.4 a year | With 0.8 a year even a passive government would reach 88, so decisions would not matter. |
| Other countries' trends are our own estimates | The request gave the direction, not the numbers. |
| "Q4" is every fourth quarter of the term, in spring | It closes each year of government and matches Eurostat's spring estimate. |
| The Eurostat report has no answers | It is a result of earlier decisions, not a new one. |
| Later growth is shown on answers as an arrow, other delayed effects stay hidden | The trade between popularity and growth has to be visible to be a choice. |
| Growth events come in winter and spring | Summer has the reform and autumn the budget, so every quarter stays about equally long. |
| Growth decided late in a term carries over to the next | Otherwise reforms in the last year and a half would be worthless. |
| Chasing popularity alone leaves Croatia slightly below its starting index | Popular answers are usually the ones that cost growth. |
| Only EU countries count in the report and for public support | The ranking the public hears about is the EU one. |
| Losing index points costs no final points | The report and lost milestones already punish it. |
| "Obrazovanje" and "Ceste i pruge" in the budget became "Obrazovanje i znanost" and "Infrastruktura" | Science and infrastructure needed a place without adding a longer form. |
| Average play is measured with a bot that decides half sensibly and half at random | Purely random players rarely last two terms, so their result says little about 32 quarters. |
| Local elections are played in the spring quarter, European ones in the following summer quarter | May and June would otherwise fall into the same, very long quarter. |
| Base vote shares per county are our own estimates | They only need to look familiar; the file says so. |
| European lists of SDP and Možemo! are separate, local ones are joint | The seats per party are more interesting, and the local table stays short. |
| The president found in office is neutral and cannot run again | He has served two terms. Relations change only after the first presidential election. |
| Older saves past 2030 hold the presidential election in their next winter | Nobody loses the feature, and the later calendar stays the official one. |
| A clash with Pantovčak replaces the press conference | The quarter keeps its length. |
| The party leader and the party rival cannot run for president | One would end the game, the other would remove the main opponent in the party. |
| Deficit is shown as a positive number, the EU comparison as a signed balance | A deficit of 2.8 is how people speak; the comparison also has surpluses. |
| The comparison lists only countries whose 2025 balance we could confirm | Eurostat's site is not reachable from the build machine, and guessed numbers would look real. |
| Fiscal reviews start in summer 2029 | The first summer belongs to the previous government. |
| The procedure ends at the first check with 3.0 % or less | The real rule is slower, but the player needs a clear goal. |
| Competence and loyalty are calculated from field of work, party and relations, not written per person | It stays neutral towards characters inspired by real people and follows what happens in the game. |
| "Risk" is shown as risk in the ministry | It is never a statement about the minister. |
| The proposed cabinet is complete, so one tap is enough | Seventeen choices in a row would be tiring on a phone. |
| The leader of the opposing party can never be a minister | He or she would sit on both sides of the table. |
| The accused in affairs are eight invented officials who exist only in the story text | No character of the game, and nobody inspired by a real person, is ever suspected. A test checks it. |
| Only one affair runs at a time, in place of the press conference | The story stays easy to follow and the quarter does not grow. |
| The same affair returns only after all eight were played | Variety across several terms. |
| Foreign leaders appear only as "Ljubljana", "Beograd" or "saveznici" | No words are put in the mouth of a real foreign politician. |
| Foreign events are written without a final verdict on open disputes | The game shows the price of each path and does not pick a side. |
| The number of foreign workers is shown in grey, neither good nor bad | It helps growth and heats up the debate; the game does not judge people. |
| Start values are rounded from 2025 data | DZS: 3,874,993 people in mid-2025, net migration +19,180, natural change −17,528. About 113 thousand foreigners had valid permits. |
| Events about foreign workers never make them the joke | Satire is aimed at offices, landlords and politicians. |
| County outlines come from Natural Earth (public domain) through the `datamaps` package (MIT) | Free to use, small after simplification (about 20 kB). |
| Each county belongs to one district on the map | The real district borders cut through counties and Zagreb; exact borders would not be readable on a phone. |
| Districts 1, 2, 6 and 7 are repeated in an enlarged Zagreb circle | They would be a few pixels wide otherwise. |
| Comments come only from invented citizens and commentators | Nobody inspired by a real person is quoted. |
| Headlines name real media from `mediji.json` but only describe the effect in general words | No invented facts or accusations under a real newspaper's name. |
| Achievements are stored apart from saved games | They belong to the player, not to one game; deleting a save keeps them. |
| A game saved before this feature starts its chronicle with the decisions it still remembers | Older elections and affairs were not recorded. |
| Harm from answers and later growth do not depend on difficulty | GDP stays realistic on every level. |
| The final score is multiplied and the level is written next to it | A result on hard should be worth more. |
| Games saved before this feature continue on normal | Nothing changes for them. |
| The new party is called "Novi stol" | An invented, harmless name that does not resemble any existing party. |
| The old "x-puc" event stays for a party whose unity collapses | It is about the whole party, the contest is about the rival. |
| "Novi stol" is not a partner in coalition talks | A rival who has just left would not sign. |
| Party elections take the place of the growth event and question time | The quarter keeps its length. |
| 76 votes are needed for every law | One simple rule for the player, although real ordinary laws need fewer. |
| The third-quarter growth event became the law proposal | The year keeps its length. The growth event stays in the fourth quarter. |
| Clear positions never change at the vote, only undecided groups do | The player can trust the forecast. |
| The base growth went down to 0.005 a quarter | Laws bring growth of their own; the average result had to stay realistic. |
| Positions of parties on laws are plausible estimates | They follow the public political direction of each party, not real votes. |
| An outcome under its question is not counted as a new screen | The page does not change, only the answers give way to the result. |
| Theme and terrain no longer have their own confirmation | Their effects are listed in the weekly overview. |
| Everyday events that do not fit in a quarter are dropped, not postponed | Postponed events would pile up. |
| The regular growth test allows a best result from 86.5 | Fewer events bring slightly less growth. |
| A missed easy goal costs more than a missed hard one | Voters forgive ambition sooner than carelessness. |
| Goals are judged only when a full term ends | A government that falls has no list to defend. |
| An older save gets goals up to the 8th quarter of a term | Later there is too little time to reach them. |
| The opponent is stronger against popular governments | It keeps careful play interesting without crushing a player who already struggles. |
| The opponent's memory takes over the extra campaign event in weeks 3 and 6 | The campaign does not get longer. |
| Growth base raised from 0.005 to 0.04; growth-first play now ends at 84 to 89 after two terms | The opponent lowers public support and with it growth. |
| Repeats are avoided by order of playing, not by a date | One list is enough, and older saves already have it. |
| The opponent prefers kinds of moves whose events were not played yet | Fewer repeats without more events. |
| An ally offers help at most every nine quarters (was five) | It was the most repeated event of all. |
| Defeat is a choice screen, not an automatic change | The player keeps the old ending and sees the score first. |
| The other government lives in `state.vlada` with the mark `tudja`, its parties in `state.oporba` | Economy, finance and population need no second copy of the rules. |
| Early elections wait for spring | Budgets, laws and the real election calendar depend on the season. |
| Wear counts terms in a row (`state.niz`), not the number of the term | A party back from opposition should not carry the wear of its predecessors. |
| Losing the party vote, a party coup and giving up still end the game | Asked for in the task; a coup is a lost leadership too. |
| Ministers under attack are named only by department | Other parties' people are inspired by real politicians, so nothing is claimed about a person. |
| Open promises are dropped after a lost election, but broken after a fall inside the term | Without power nobody could keep them. |
| Growth of the other government's decisions was halved | Long opposition made the country richer than careful play. |
| Follow-ups wait during opposition and are still forgotten after 24 quarters | Their texts speak to the government. |
| The camp outside the government starts ahead in presidential elections, but does not always win | Voters like a counterweight; a certain result would leave nothing to play for. |
| Most in opposition may back the presidential candidate of the big party next to it | Its own candidate starts far behind. |
| Names of councillors and local heads are altered and the real ones are not stored in the repository | Most are not national public figures. Only public results are used. |
| Local elections start from the result in each unit, not from national polls | The strength of parties by region is the point of local elections. |
| Independent lists are one group in the tables | There are hundreds of them, each in one town. |
| The mapping test checks whole names, not surnames, for people added later | With hundreds of people common surnames repeat. |
| The queue became an inbox, but interrupts stay in a short queue | The order of topics is the player's choice. A coup is not. |
| Events are drawn when the period opens, not when the card is opened | The card needs a title, and closing and opening again must not change the question. |
| The overview of a period moved to the hub of the next one | One screen less, and the news stands where decisions are made. |
| The reform and the bill split into a proposal and a vote | The player can look for hands first and vote later in the same quarter. |
| Shortcuts of the campaign are played from their own panel, still one a week | They used to hide under the theme of the week. |
| GDP moved from the main meters to the national strip, unity took its place | Unity decides votes and the leadership. GDP stands in the economy category. |
| "Sljedeća tema" stands on the hub too | It keeps the number of taps close to the old one. |
| Pictures of characters are listed in `popis.json` | Looking for missing files filled the console with errors. |
| Follow-ups in a campaign stand under Događaji | A campaign has no Vlada or Sabor. |
| Growth event, reform and law proposals are optional with a deadline of one or two periods | They are chances, not duties. Missing one costs little, so the budget and crises keep their weight. |
| The card shows the cost of silence before the topic is opened | A choice between topics needs something to compare. |
| Silence has its own multiplier per level instead of the usual one for good effects | Default outcomes are all bad, so the usual multiplier would change nothing. |
| A closing campaign or term settles all optional topics at once | Nothing may be carried into another phase. |
| Eight new events for escalation, the other thirty lead to existing crises, affairs and ultimatums | Players already know those, and they get a second way to appear. |
| An escalated affair starts only when none is running | One affair at a time is an old rule. |
| Automatic players see only what the card shows when they choose a topic | "Careful" must not know the answers in advance. They handle at most three optional topics a period, which stands for limited attention until energy exists. |
| Four places for everyday topics instead of three | With three nobody had to skip anything. |
| "Average" picks by importance half of the time and otherwise takes any topic | Skipping half of the topics made it nearly as weak as random play. |
| One energy for all three phases, the old strength of the opposition is gone | One resource is easier to learn than two. |
| Base income 4 / 5 / 4 instead of the suggested 5 a week and 6 a quarter | With 6 or 7 careful players won 96 to 99 % on normal, because nothing had to be left out. |
| Fatigue counts quarters in power, not terms | It grows inside a long rule instead of jumping at an election. |
| Own moves run on the hub without a screen of their own | A move is one tap and its result stands in the same place. |
| The meter opens a list of all moves, and each card offers a target | With moves only inside categories a quarter needed about 24 taps. |
| Laws, reforms and ministers are paid when chosen | Looking at the list must not cost anything. |
| New games no longer get "reform of the year", "law proposals", "terrain" and "opposition work" as topics | They are moves now. Older saves that still hold them can finish them. |
| The period can end straight from the last outcome | It saves a tap when nothing else can be done. |
| Three places for everyday topics instead of four, on hard no fifth one | Energy already makes the player skip some. Fewer questions keep the pace. |
| Campaign score starts lower (−6), partners on hard 1.1 instead of 1.2 | Tuned with starting values, counts, income and costs. No existing answer changed. |
| Ratings are a range, partners and opponent words; changes after an answer stay exact | The player must see what a choice did. Only the level is uncertain. |
| The range is fixed for a period | It would otherwise give the true number after a few openings of the page. |
| The shape of the poll chart stays | The trend is public, the number is not. |
| Intelligence decides the opponent's move at that moment | What the sources say must come true, unless the move becomes impossible. |
| Questions from Pantovčak are dropped when a new president is elected | A topic could outlive the president it was about. |
| Reports give both focused and careful play | Careful play spends every point of energy, so it taps the most. |
