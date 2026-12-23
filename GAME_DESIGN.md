# Banski dvori: precise mechanics

This file turns `dizajn.md` into rules the code follows. Numbers come from `podaci.xlsx` where it has them. Everything else was set by simulation (`node tools/simulate.js 100`).

## 1. Flow

`preparation → 8 weeks → debate → election night → talks (6 rounds) → 16 quarters → new preparation …`

Failed talks, a rival who reaches 76 first, a lost confidence vote or a budget rejected twice put the player in opposition (7q). A party coup, a lost party leadership or giving up ends the game. `js/engine/game.js` holds a queue of steps (`state.red`) and the open screen (`state.ekran`). The state is plain JSON and is saved after each step.

## 2. Indicators

| Phase | Key | Scale | Start |
| --- | --- | --- | --- |
| Campaign | `rejting` | poll % of the list | HDZ 26.2, SDP + Možemo! 30.5, Most 10.4 |
| Campaign | `budzet`, `jedinstvo`, `imidz` | 0–100 | per party in `stranke.json` |
| Governing | Sabor | number of hands | election and talks |
| Governing | `bdp` | GDP per capita in PPS, EU27 = 100, one decimal shown | 81.4 (projected) |
| Governing | `javnost`, `proracun`, `bruxelles` | 0–100 | 52 / 54 / 58 |

- Image below 35: poll gains × 0.75, losses × 1.25. Above 65: gains × 1.15, losses × 0.85.
- Calm tone: poll gains × 0.92, losses × 0.8.
- A governing indicator above 62 grows more slowly: gain × max(0.2, 1 − (value − 62) / 40).
- The effect `sabor` changes the satisfaction of every coalition partner. Unity below 30 costs one hand per started 10 points.

## 3. Campaign week

1. **Theme.** Gain = (0.3 + 0.14 × party affinity (−2 to 2) + 0.25 if it is a main theme) × 0.6 ^ times already used.
2. **Dirty moves** are own moves now (7t). Leak and unsigned ads come out each week with chance 7 % + 6 % × number of moves. The portal can break only in week 8, with chance 45 % + 10 % × number of moves.
3. **Fixed event, random event, media appearance.** Three answers each.
4. **The ground.** Visits and money are own moves (7t): +0.2 rating each, visit / (1 + 0.45 × earlier visits), money / (1 + 0.35 × earlier units). At most two of each a week.
5. **Close.** Poll wear per week is `trosenje` ± 0.4 (HDZ 2.0, SDP 2.5, Možemo! 2.8, Most 2.5). Image moves 12 % towards 50 and unity 8 % towards 60. Income is 6, or 8 with image above 60. Unity below 40, image below 30 and an empty treasury in weeks 7–8 cost extra poll points.

## 4. Score to seats

`score = 50 + term bonus + 3 × (poll − starting poll) − 1.8 × (rival poll − rival start) + 0.22 × (image − 50) + 0.18 × (unity − 60) + 2.5 × (average candidate value − 4)`, limited to 0–100.

Candidate value is name recognition (1–5), plus 1 on home ground.

- Score 0–50: `min + (poll − min) × (1 − cos(score / 50 × 90°))`
- Score 50–100: `poll + (max − poll) × sin((score − 50) / 50 × 90°)`

Partners raise the minimum by their full value and the middle by half of it. The maximum never changes, so no list reaches 76.

**Other lists.** The remaining 140 seats are shared by polling strength with the largest remainder method. HDZ then gets 3 diaspora seats; minorities have 8 (SDSS 3, others 5). A 10 × lists table is fitted so that each district has 14 seats and each list keeps its total. District strength, candidates, visits, money and partners decide where the player's seats fall.

**Joint list.** The split is 55 : 45 for SDP. The player's party moves it by (score − 40) / 4.5, from 0 to 10 points. The larger party gets the prime minister.

## 5. Talks

- Six rounds with two meetings each. A partner signs when interest reaches 60.
- Interest = base + relation / 4 + (score − 50) × 0.3 (from −14 to 10) − 3 per extra term + value of accepted demands + about 2.5 per meeting.
- HDZ's interest in Most also gets (Most seats − 15) × 0.9.
- The rival's interest grows by 7–16 a round. At 76 or more, and above the player's, that partner signs with the rival. One partner can be lost per round.
- Incompatible pairs come from the design, extended in `stranke.json` under `nespojivi`.
- Three fictional defectors can be approached, with a 60–80 % chance that drops by 15 points for each success.
- 60 % of the cost of every accepted demand is charged when taking office. Demanded ministries go to the partner's people.
- Party unity is at least 32 on taking office. A second government keeps part of the old indicators: public 40 % + 32, budget 70 % + 16, Brussels 70 % + 17.

## 6. Governing quarter

1. Results of earlier decisions.
2. Own moves at any time: reforms, laws, reshuffles, polls, visits (7t).
3. Crisis (40, no repeats until all are used).
4. Autumn: a budget event, then the budget.
5. Winter and spring: one growth event (14 in `rast.json`).
6. Press conference.
7. Question time. Every second one returns to a promise or an earlier decision.
8. Spring quarter (every fourth): the Eurostat report.
9. Close: public −(2.2 to 4) and partners −(1.4 to 3.2), more in later terms, plus effects of very low or high indicators.

**After every event** the game checks, in order: fewer than 76 hands (confidence vote), unity under 22 (coup), partner satisfaction under 32 (ultimatum), public under 24 (protest), budget under 18, Brussels under 24, a minister with relation −16 or worse (resignation), an ally with +16 or better (favour). A partner under 18 leaves.

**Confidence vote.** Each missing hand is sought up to (missing + 3) times, 8 at most, with chance 22 % + public / 160 + unity / 500, between 20 % and 80 %.

**Budget.** Every department raised costs 2.2 budget points. Higher taxes bring 5 and cost 4.5 public support. A partner moves by 5 for each favoured department, up to 10, and votes against when below 30. Without 76 votes there is a second reading; failing again ends the government.

**Reshuffle.** One minister a quarter: public +2 adjusted by name recognition, unity −3 or −5, relation −30.

**Promises.** Main themes and some answers create promises. A full reform of the theme fulfils all of them, a partial one counts half.

## 7. Economy: Croatia and the other countries

`js/engine/europe.js` holds the rules, `data/bdp.json` the countries and constants.

**Start.** Every country goes from its 2025 value to 2028 with its own trend: `value + 3 × trend`, others ± 0.3 from the seeded generator. Croatia: 79 + 3 × 0.8 = 81.4. While the player governs, the other countries move each quarter by `(trend + yearly noise) / 4`, with yearly noise ± 0.35.

**Croatia per quarter** = base + decisions ± 0.04.

- Base: 0.04 − 0.012 × (index − 82) above 82, or + 0.02 × (81.5 − index) below 81.5. Catching up gets harder near the average and easier far from it.
- Budget below 32: −0.05, below 20: −0.09.
- Brussels below 38: −0.05, below 25: −0.09, above 60: +0.04, above 75: +0.07.
- Public support below 25 (strikes): −0.04.

**Decisions** change `bdp` only through `odgodjeno`, 2 to 6 quarters later: 0.05 to 0.25 for ordinary answers, up to 0.4 for growth events and 0.65 for the largest reform. Answers show the direction as "Rast kasnije ▲/▼". Campaign answers carry `uvjet: "pobjeda"`. Growth still on its way at the end of a term arrives in the next one, if the player governs.

**Budget screen.** Education and science ± 0.15 after 6 quarters, infrastructure ± 0.1 after 4, higher taxes −0.15 and lower taxes +0.15 after 3.

**Eurostat report.** Compares the EU ranking (rounded to one decimal, a tie counts for Croatia) with the last report. Public support: 2.5 for each country overtaken, −2.5 for each that overtakes, at most ± 6, and +1 per milestone. Milestones count once: 85, 90, Portugal, Poland, Lithuania, Slovenia.

**Realism** (`node tools/growth.js 40`, index after two terms, lowest and highest party median):

| Play | Median | Best tenth |
| --- | --- | --- |
| Growth first | 87.7 to 89.3 | 89.4 to 91.0 |
| Average (half sensible, half random) | 83.3 to 85.0 | 85.1 to 86.5 |
| Popularity only | 79.6 to 81.0 | 81.5 to 82.4 |
| Against growth | 74.8 to 75.7 | 76.0 to 76.8 |

Only games that lasted all 32 quarters count. Purely random players seldom do.

**Older saves** get the economy on loading, from the quarter they are in.

## 7a. Elections between parliamentary ones

Rules in `js/engine/midterm.js`, numbers in `data/izbori.json`, events in `medjuizbori.json` and `predsjednik.json`.

| Election | When | Player decides | Good / poor result |
| --- | --- | --- | --- |
| Local | spring 2029, 2033, every 4 years | 3 events | unity +5 / −5, public +3 / −2, rival delegates −40 / +60 |
| European | summer 2029, 2034, every 5 years | 2 events | unity +3 / −4, public +3 / −2, Brussels +5 / −3, delegates −30 / +45 |
| President | winter 2029/30, 2034/35, every 5 years | candidate, 2 events, 1 more before a run-off | win: unity +5, public +4, delegates −50; loss: −4, −2, +40 |

**Swing** (points of vote) = 0.2 × (public − 44) + 0.1 × (unity − 50) + 0.9 × campaign momentum ± 1.5, limited to ± 13. A swing of 2 or more is good, −3 or less is poor. It moves the player's share in every county and city, smaller lists move less. European seats: 12, D'Hondt, 5 % threshold.

**President.** First-round share = strength of the camp + 3 × (fame − 4) + swing. Without a majority the best two go on: 50 + 0.55 × first-round gap + momentum ± 3. Until the first vote the president found in office stays and is neutral. An opposing president starts **cohabitation**: each quarter a 45 % chance of a clash (returned laws, ambassadors, security heads, public attacks). A friendly one brings a favour with 25 %. These events replace the press conference.

**Rival delegates** (0 to 1000, start 280) are the party rival's support.

## 7b. Public finances under EU rules

Rules in `js/engine/finance.js`, numbers in `data/financije.json`, events in `fiskalno.json`.

- **Deficit** (% of GDP, start 2.8) moves each quarter 20 % of the way to 2.65 + 0.055 × (44 − budget indicator), ± 0.06. The yearly budget adds 0.1 per raised department and takes away 0.3 for higher taxes. Answers can move it directly.
- **Debt** (% of GDP, start 55) changes each quarter by deficit / 4 − debt × nominal growth / 400. Nominal growth = 3.6 + 2 × yearly change of `bdp`, so faster growth lowers the ratio.
- **Review** every summer from 2029. Deficit above 3.0: a warning. Again next summer: an excessive deficit procedure. While it is open there is a check every half a year: measures, deadline, then suspended funds.
- **Cost of the procedure**: Brussels −1 a quarter, from the third check also budget −1.5. At 3.0 or less it closes: public +3, Brussels +6, 10 legacy points.

## 7c. Ministers

Rules in `js/engine/cabinet.js`. After the talks the player confirms or changes all 17 ministries. Departments promised to a partner go to that partner's people.

- **Competence** (1 to 5): 4 in the person's own field, 3 in a neighbouring one, 2 elsewhere, shifted by at most 1. In events brought by the ministry each step above 3 makes good effects 8 % stronger and bad ones 8 % weaker (half as much for `bdp`); below 3 the other way round.
- **Loyalty** (1 to 5): own party 4, others 3, the leader's staff 5, the party rival 1, plus relation / 14. Each quarter unity changes by 0.6 × (average − 3.4). A minister with 2 or less may meet the rival: +12 to 26 delegates.
- **Risk in the ministry** (low, medium, high) says how likely an invented official there causes trouble (section 7d).

## 7d. Affairs in chapters

Rules in `js/engine/affairs.js`, stories in `data/afere.json`. Eight affairs, one per ministry, four chapters in four consecutive quarters: tip-off, media or search, indictment, verdict (convicted or acquitted).

- **Start**: from the third quarter, at least 4 quarters after the last one ended. Chance each quarter 0.12 + 0.07 × average risk weight (low 1, medium 2.5, high 5). Risky ministries are drawn more often.
- **Choices**: dismiss the official, inquiry, silence, defence; in chapter 3 the minister can leave for political reasons. After a dismissal or an inquiry, public losses in later chapters are 30 % smaller. Each inquiry adds 10 % to the 55 % chance of a conviction.
- **Partners**: until somebody is dismissed the least satisfied partner demands it: +4 for a dismissal, −4 for anything else.

## 7e. Foreign policy

18 events in `data/vanjska.json`: EU and NATO summits, Slovenia, Serbia, Bosnia and Herzegovina, Hungary, Italy, the Western Balkans, migration, energy, defence. One is played every summer and winter quarter. Four of them have a second version for cohabitation, brought by the president, whose answers also change the relation with Pantovčak. A quarter with an affair or a president's event skips question time, so its length stays the same.

## 7f. Population

Rules in `js/engine/population.js`, numbers in `data/stanovnistvo.json`, 10 events in `demografija.json` (one every spring). All in thousands of people.

- Start: 3870 people, net migration +14 a year, births minus deaths −17.5, 115 foreign workers.
- Net migration moves a quarter of the way each quarter to 12 + 1.6 × (`bdp` − 81.5) + 0.06 × (public − 50) + effect of policies (fades 3 % a quarter), ± 1.
- Foreign workers grow by 0.6 a quarter; answers change them.
- **Growth**: 0.0012 per thousand of net migration above 14 and 0.0004 per thousand workers above 115, at most ± 0.035 a quarter.
- **Pensions**: every 10 thousand people fewer than at the start cost 0.12 budget points a quarter, at most 1.2. More people bring the same.
- **Debate**: above 150 thousand foreign workers public support falls by 0.12 a quarter per 10 thousand, at most 0.8.

## 7g. Map

`data/karta.json` holds simplified outlines of the 21 counties, `js/ui/map.js` draws them as SVG. Election night: winner and seats per district. Local elections: winner per county. "Stanje Vlade": support per district = public + 3.5 × (seats of the government's lists there − average).

## 7h. Headlines and comments

`js/ui/feed.js` builds 1 to 3 headlines and 2 to 4 comments after every decision from `data/odjeci.json`: a set of templates for every indicator, up and down, strongest effect first. It has its own dice made from the event and the current random state, so redrawing gives the same text and the game's own dice are not touched.

## 7i. Chronicle and achievements

`js/engine/chronicle.js`: `note()` writes one line with its date (decisions, elections, governments, affairs, budgets, countries overtaken, procedures), `mark()` counts events for achievements. The chronicle is open from the menu and on the last screen, up to 600 lines. 33 achievements (`data/postignuca.json`) are checked after every move and kept on the device for all games together.

## 7j. Difficulty

`data/tezine.json`, chosen with the party at the start of a game. Normal is the base for every other table in this document.

| | Easy | Normal | Hard |
| --- | --- | --- | --- |
| Start: polls, unity, money, image | +1.5, +6, +10, +4 | 0 | −1.5, −5, −10, −4 |
| Start of every term: public, budget, Brussels | +6 | 0 | −5 |
| Good effects of answers | × 1.12 | × 1 | × 0.88 |
| Crises per quarter | none in 25 % of quarters | 1 | a second one in 30 % |
| Partners: loss of satisfaction, threshold to sign | × 0.8, −4 | × 1, 0 | × 1.2, +3 |
| Final score | × 0.8 | × 1 | × 1.3 |

## 7k. Party leadership

Rules in `js/engine/leadership.js`, numbers in `data/vodstvo_pravila.json`, events in `vodstvo.json`.

- **Delegates** (1000). Each quarter the rival gains 10 + 0.6 × (58 − public) + 0.9 × (46 − unity) + 0.05 × (360 − delegates) ± 6, at least −16, at most +48. With a post the gain is × 0.6. Elections between the parliamentary ones and many answers move it too.
- **Contest** in the 12th quarter of every term, or early when the rival has 560 delegates and 7 quarters have passed.
- **First choice**: a post (minister, deputy prime minister or party vice-president), a fight, or pushing the rival out. A fight brings two campaign events.
- **Vote**: delegates ± 45. More than 500 for the rival ends the game. A win gives unity +5 and public +2, and the rival keeps 75 % of the votes.
- **Split**: a rival pushed out (75 %) or beaten below 300 (leaves with 60 %) may found "Novi stol". It takes 1 to 4 MPs now, about 4 seats and 4 points of the campaign score for the next two elections. Another known member of the party becomes the new rival, with 240 delegates.

## 7l. Laws in the Sabor

Rules in `js/engine/laws.js`, laws, positions and numbers in `data/zakoni.json`, events in `sabor.json`.

- **Two kinds of bills.** In the third quarter of each year the player may propose one of 17 laws, one per ministry. The yearly reform (first quarter) is a **key law**: its full and partial version go through the same vote, giving up does not.
- **The chamber** always has 151 members: own party, partners, single supporters, opposition.
- **Expected votes.** Own party: all, less one for each started 8 points of unity below 50, more if the law goes against its positions. Partner: −1 + 9 × position (−3 to 3) + 0.5 × (satisfaction − 50). Opposition: −36 + 11 × position + 0.35 × (public − 50) + 0.2 × relation. From 9 up is for, from −9 down against, between is undecided and decided by chance at the vote. Difficulty moves partners and opposition.
- **Concessions**, at most three: amendments (+9 for everybody, effects × 0.75), money for regions (+18 for regional parties; budget −3, deficit +0.05), a post (+22 for the largest open group; unity −3, delegates +15), support for a partner's law (+20; other partners −4).
- **Obstruction**: 40 % when at least 40 opposition members are against.
- **Vote**: 76 needed. A failed key law costs public −4 and unity −4, another law −2 and −2, a withdrawn one −1 and −1.
- **Veto**: under cohabitation the president returns a passed law with 40 % chance, once. The player repeats the vote, accepts remarks (effects × 0.75) or withdraws.
- A passed law applies its effects, also the later ones (`bdp`), and keeps the promises of a reform.

## 7m. Pace

Numbers in `data/tempo.json`, measured with `node tools/pace.js`.

- **Outcome in place.** After an answer the question stays, only the chosen answer remains and the effects, the reaction and the headlines open under it. A passed law shows the vote and its effects together, coalition talks show the reply on the table.
- **One overview a week and one a quarter.** Theme, terrain, delayed news, Eurostat and the drift are joined there. The two strongest consequences are in front, everything else opens on tap. News of the next quarter arrive at the end of the current one.
- **Everyday events** (affair, crisis, Pantovčak, world, population, question time, press) compete for 3 places in a quarter, in that order (see 7s; numbers for a busy or calm quarter can be set apart).
- **Campaign week**: theme, fixed event, one more event (street in odd weeks, media in even ones), terrain, overview. The campaign score starts at 44 (`osnovaKampanje` −6), because energy gives the player more chances to gain.

| | Before | After |
| --- | --- | --- |
| Screens per quarter | 14.5 to 15.3 | 7.2 to 7.7 (room for the changes below) |
| Screens before government | 118 to 124 | 55 to 59 |

## 7n. Goals of the term

Rules in `js/engine/goals.js`, 33 goals and all numbers in `data/ciljevi.json`.

- **Offer.** In the first quarter of a term the player sees six goals and picks three. The party's own ground and the themes of the campaign come up more often. There is at most one goal per subject (debt, deficit, growth, laws, ...), so two goals never repeat or contradict each other, and the offer mixes easy, medium and hard ones.
- **Only sensible goals.** A goal is skipped if it is already met, already lost, or cannot be reached in the time that is left (no more elections, laws, reforms or promises).
- **Targets** depend on the state of the country: debt lower than now, the next country within reach, more people than now.
- **Following.** The list stands at the top of "Stanje Vlade" and in the overview at half of the term.
- **Judgement** at the end of the term: a met goal gives the next campaign +2 / +3.5 / +6 and 15 / 35 / 60 points (easy / medium / hard), a missed one −3 / −2.5 / −2. The sum is limited to −9 to +14.

## 7o. The opponent

Rules in `js/engine/opponent.js`, numbers and rumours in `data/protivnik.json`, 16 events in `data/potezi.json`, strength per level in `data/tezine.json`.

- **Six moves**: attack the weakest indicator, court the least happy partner, read out open or broken promises, obstruct the next law, a motion of no confidence, an own programme before the elections. Each has a price in strength (20 to 45).
- **Strategy**: at the end of a quarter every sensible move that can be paid gets a weight from the state (low indicators, unhappy partners, number of open promises, few hands, last year of the term). The last move counts for 40 %. The highest weight wins, with 30 % luck.
- **No cheating**: strength starts at 30 and grows by a fixed income per level, a little more against a popular government and less against a weak one. The same dice and the same parliament are used for everybody.
- **Rhythm**: rumour in the overview (`Šuška se`) → next quarter an event with an answer → the strike at the end of that quarter.
- **Answers**: counter (35 % of the strike, costs the opponent 8 strength), deal (30 %), take over the topic (45 %, costs 14), ignore (100 %).
- **Motion of no confidence**: partners below a limit may stay away, up to four hands can be found among independents. Surviving gives public +3, hands +2, unity +2 and takes 25 strength from the opponent.
- **Memory**: broken promises, failed laws, failed first readings of the budget, convictions in affairs and bad results in other elections (at most 8). Used in question time (45 % of cases), in weeks 3 and 6 of the next campaign and in the fourth round of the debate. The least used memory comes first.

## 7p. Decisions that come back

Rules in `js/engine/followups.js`, 42 follow-up events in `data/nastavci.json`.

- **Tags.** An answer that has a sequel is kept in `state.odluke` with the date, the number of the answer and its text.
- **Sequels.** `od` names the earlier event, the keys of `inacice` name the answers they belong to (`0+1` covers two), `min` and `max` give the delay in quarters (4 to 24). A sequel is played at most once per game and is forgotten after 24 quarters.
- **Chains.** Eleven chains have three steps (hospitals, housing, the data centre, the whistleblower, the earthquake, kindergartens, the shipyard, the chip factory, waste storage, the village school, state companies). Three of them end in the next campaign (`gdje: kampanja`).
- **Reforms.** A half-done reform comes back after 5 to 12 quarters. Its first answer completes it and fulfils the promise. The list of reforms no longer offers it in the meantime; a rejected reform returns after 14 quarters.
- **Reminder.** The event shows when and what the player decided.
- **Priority.** One sequel per quarter comes before affairs, crises and other everyday events, two when more than two wait.
- **Fewer repeats.** An event returns only after all others of its kind were played, and then only one of the third played longest ago. Special events, the opponent's moves, budget nights, obstruction, vetoes and letters from the Commission got 34 more events, because those repeated most.

## 7q. Life in opposition

Rules in `js/engine/opposition.js`, numbers and texts in `data/oporba.json`, 29 events in `data/oporba_dogadjaji.json`.

- **When**: lost election, failed talks, a rival who signs 76 first, a lost confidence vote or a budget rejected twice. The screen offers two ways: go on in opposition, or end the game with the score shown. A lost party leadership, a party coup and giving up still end the game.
- **Cost of defeat**: rival +80 delegates (+45 when the government falls inside a term), and 130 more for a second defeat in a row, which also opens a leadership contest at once. At 560 delegates the rival can call one at any time.
- **A quarter**: moves paid with energy (7t), one or two events, the report.

| Move | Energy / budget | What it does |
| --- | --- | --- |
| Attack a minister | 2 / 2 | rating up, government support and its partners down; may backfire |
| Own law | 2 / 3 | better chance with unhappy or courted partners and a good image |
| Court a partner | 2 / 1 | partner −5 to −9 towards the government, warmer to the player; unity −2 |
| Visit the regions | 1 / 4 | rating +0.7, unity +2, rival −12 delegates |
| Shadow cabinet (4 steps) | 1 / 2 | image, delegates; +2 public support a step after the return |
| Programme (4 chapters) | 2 / 3 | +1.4 campaign score each |
| No-confidence vote | 3 / 3 | once in 4 quarters; hands and odds are shown before |

- **The other government** gets a coalition from the real seats of the last election. Every quarter it makes one of 18 decisions, picked by its weakest indicator, and GDP, deficit, debt and population move by the same formulas as for the player. Partners under 20 leave.
- **When it falls** the player may talk to parties in the same Sabor (three rounds of the usual talks, courted parties are warmer) or ask for early elections. A new majority inherits the rest of the term. Failed talks give the same party a second government. Early elections are always held next spring, so seasons stay in step; the first quarter of each term is in `state.pocetci`.
- **Way back**: campaign bonus = −3 + (50 − government support) × 0.3 + (rating − base poll) × 0.8 + programme + 1.5 per goal, from −12 to 11. The wear of long rule (`state.niz`) starts again from zero. Laws, reforms, growth decisions and follow-ups stay.
- **Two goals** out of five offered. Points: 4 a quarter, 8 per law, 12 per goal, 20 for a government brought down, 30 for a return. A quarter in power is worth 12.
- Local, European and presidential elections are full races here too: the same steps as in government, with `oporba` variants of the events. In such a quarter there are no everyday opposition events. An unpopular government, the player's rating above the usual one and unity help the opposition. If the parliament is dissolved early, elections on the way to spring are still played (`waitForSpring`).
- Presidential elections favour the camp outside the government (`predsjednicki.protuteza` in `data/izbori.json`). Bots win about 40–45 % of them from government and about 70 % from opposition. A friendly president raises partners' interest when the player collects a new majority.

### Local power and party people

`data/lokalno.json` holds the real starting point: 20 counties, 128 cities (Zagreb is both) and 428 municipalities, with the head, first-round percentages, run-off and every council list. The source is the official result of the 2025 local elections. All 7115 councillors and every candidate have altered names.

- `js/engine/local.js` runs all 576 races for a head and all councils (5 % threshold, D'Hondt over the real number of seats). The start of each race is its own result from last time, so HDZ stays weak in Istria and SDP in Lika.
- The national swing moves each unit (`lokalni.osjetljivost`), a county has a common mood (`regija`), and each race has its own noise (`nemir`). Without a majority there is a run-off, where other voters go to the nearer side.
- Before the vote the player picks up to three counties for the campaign (`lokalniPlan`): `teziste` points there, `tezisteDrugdje` less elsewhere.
- The result shows county heads, mayors, municipal heads and councillors against the time before. The page "Lokalna vlast" in the menu goes from the map to every council. New seats go to made-up people from the same county.
- `state.lokalno` is null until the first local elections in the game, which means the data as it is.
- `likovi.json` has 151 party people without an office at the start (`kadar`). Lists for a ministry show the player's party first, then allies, then up to five outside experts.

## 7r. Hub and inbox

Every period (campaign week, quarter in government, quarter in opposition) is played from a hub. Rules are in `js/engine/inbox.js` and `js/engine/timeline.js`, screens in `js/ui/hub.js`, `js/ui/status.js` and `js/ui/campaign.js`, the map of events and steps to categories in `data/kategorije.json`.

- **Hub**: a scrollable strip with this period and the next eight (budget, Eurostat, all elections, the party contest, the end of the term, the opponent's announced move), the status line, the news of the period behind, tiles of the categories and the button "Dalje".
- **Categories**: nine in government, six in a campaign, six in opposition. An event belongs to the category of its pool, single events can be moved, a follow-up goes where its first event was. Under the open items stand the resolved ones and the status pages of the category.
- **Item**: `{ id, kategorija, vrsta, ref, obavezno, rok, zadano, eskalacija, nakon, cijena }`. `ref` is the step that opens it, with the event drawn in advance (`ref.dog`), so the card can show its title. `nakon` is the item that has to be resolved first (budget event before the vote, race events before the result).
- **Period**: `startWeek`, `startQuarter` and the opposition quarter make the same list of steps as before, in the same order of dice, and turn it into items. "Dalje" runs the closing step of the period; its overview becomes the news of the next one. Only the last overview of a term stays a full screen.
- **Queue**: `state.red` now holds only what must follow at once: the check of the situation after every event, its interrupts, a contest or a vote that has begun. Interrupts open over the hub and cannot be put back.
- **Putting back**: an open question may return to the hub as long as nothing was decided.
- **Older saves**: a save from the middle of a queue turns the rest of the queue into items of its period. `tests/fixtures` holds such saves and quarters of the old version, and the tests compare them.

## 7s. Required, optional, deadlines and silence

Rules by type are in `data/kategorije.json` (`neobavezno`: type and number of periods it may wait), default outcomes in `data/zanemareno.json`, exceptions in the events themselves. Code: `js/engine/neglect.js`.

- **Required** (blocks "Dalje"): theme and fixed event of the week, budget event and vote, crises, affair chapters, laws already put to a vote, party contests, all election steps, an empty treasury, escalated topics, everything that interrupts.
- **Optional**: press, question time, the opponent's move, memory attacks, media appearances, random campaign events: 1 period. Pantovčak, foreign policy, growth, population, letters of the Commission, opposition events, follow-ups, frozen funds: 2. An ally's favour: 3. An event may set its own `rok` (0 makes it required).
- **Deadline**: `rok` drops at every "Dalje". The card says how long it still waits, what silence costs and whether it can grow into something worse; the strip marks the periods in which topics run out. In the last period of a term or a campaign everything optional runs out.
- **Silence**: effects and one of at least four texts by type, or the event's own `zanemareno` (41 events). The opponent's move counts as the answer "ignore". The result stands in the next "Novosti" and on the front pages. The costs are multiplied by `zanemarivanje` of the level: 0.7 / 1.3 / 1.4.
- **Escalation**: 38 events can grow (`eskalacija` with a chance): into an existing crisis, one of eight new events in `data/eskalacije.json`, an affair, a partner's ultimatum, a protest, frozen funds or a step in the excessive deficit procedure. What grew is required in the next period.
- **How many**: a quarter has 3 places for everyday topics (carried-over ones count, at least 1 new).

## 7t. Energy and own moves

Numbers, texts and moves are in `data/akcije.json`, rules in `js/engine/energy.js` and `js/engine/actions.js`, cards in `js/ui/actions.js`.

- **Income** at the start of every period: 4 in a campaign, 5 in government, 4 in opposition. One more or one less for unity (under 38, from 72), public support in government (under 38, from 66) or the poll against the usual one (−2, +2), and image (under 35, from 65). One less after 8 and again after 40 quarters in power in a row. One more on easy. Always between 3 and 9. Up to 3 unused points carry over, none into another phase.
- **Costs**: required topics are free, an optional topic costs 1, a move 1 to 3. An optional topic put back without an answer returns the energy. A law, a reform and a reshuffle are paid when something is chosen, not when the list is opened.
- **Move**: `{ id, kategorija, naziv, opis, cijena, hladenje, ucinci, rizik, neuspjeh, meta, uvjet, kasnije, otkriva, zalet, uspjehTekst, neuspjehTekst }`. `kategorija` gives a category for every phase in which the move exists, a block named after a phase replaces fields there. `hladenje` is the rest in periods, `rizik` the chance to backfire with `neuspjeh` and its own texts, `meta` the kind of target. 41 moves: 26 in government, 11 in a campaign, 13 in opposition (some in more than one).
- **Folded in**: reshuffle, law proposals, reforms, visits and money in the campaign, dirty moves and all moves of the opposition (`oporbeni` points to `data/oporba.json`). Opposition strength is gone, energy took its place.
- **Special effects**: an audit lowers the weight of affairs in that ministry to 15 % for 4 quarters and the relation with the minister by 8; lobbying adds 7 to the mood of partner and opposition groups for the votes of this quarter; visits to counties add up to 3 points of head start (`zalet`) for the next race and count as extra focus in local elections; stronger candidates add 2.5 for local ones; investments and the returnees' programme act on growth or population later.
- **What is known**: ratings are shown as a range about five points wide that always holds the true number, partners' satisfaction and the opponent's strength as words. A poll makes them exact for 3 periods. Intelligence shows the opponent's strength and picks and reveals the next move before the rumour. Hands in the Sabor are always exact.
- **Screen**: the meter stands above "Dalje" and opens the list of all moves with the source of energy. Every card shows cost, direction of effects, risk, rest and the offered target, so a move takes one tap; another target is behind a link. The same cards stand under the topics of their category. Moves that cannot be made are folded together with the reason.
- **Older saves** get the income of the running period; the old work plan of the opposition is dropped (`upgradeEnergy`).
- **Automatic players** (`tests/bots.js`): careful play takes the best visible value per point among topics and moves, average play does so half of the time and otherwise picks from the better half, random play spends blindly, poor play only on dirty moves. "Focused" play is careful, but uses energy at most twice a period. `node tools/energy.js` shows where the energy goes.

## 8. New term

Starting poll = base poll + (public − 48) × 0.12. Score bonus = (public − 48) × 0.45 (from −18 to 14) − 11 per term governed in a row + result of the goals − the programme of the opponent. After opposition see 7q.

## 9. Final score

| Part | Points |
| --- | --- |
| Seats | 2 per seat won in every election |
| Governing | 12 per quarter |
| Legacy | 25 per full reform, 12.5 per partial, 15 per fulfilled promise, 7 per partly fulfilled, 10 per index point of `bdp` gained in office (a loss gives 0), 15 per growth milestone |
| Opposition | 4 per quarter, 8 per own law, 12 per goal, 20 per government brought down, 30 per return |
| State of the country | (public + budget + Brussels) / 2, from the last government the player led |

Grades: 0 Predizborni plakat, 220 Tehnički premijer, 400 Krizni upravitelj, 560 Vješt koalicionar, 760 Reformator, 1050 Državnik.

## 10. Balance and pace

"Careful" always picks the best visible effects, "average" does so half of the time, "random" picks blindly, "poor" picks the worst. They spend energy in the same spirit (7t).

### Finished the first term

100 automatic games per number, order HDZ / SDP / Možemo! / Most, in percent.

| Level | Careful | Target | Average | Target | Random | Poor |
| --- | --- | --- | --- | --- | --- | --- |
| Easy | 100 / 100 / 100 / 100 | 95 to 100 | 100 / 99 / 99 / 100 | | 70 / 31 / 17 / 37 | 0 |
| Normal | 98 / 87 / 84 / 90 | 80 to 90 | 68 / 46 / 36 / 56 | 50 to 65 | 2 / 0 / 0 / 0 | 0 |
| Hard | 82 / 61 / 70 / 60 | 55 to 70 | 15 / 12 / 9 / 18 | | 0 | 0 |

Measured with `node tools/survival.js 100`. Targets hold for the average of the four parties.

### Opposition

`node tools/opposition.js 10 normalno`, 10 long games per row. "Returned" includes new majorities inside a term; "ended there" are games lost in a party vote in opposition.

| Level | Party | Play | Went into opposition | Returned | Governments fell | Party votes | Ended there | Screens / quarter | Quarters governing / opposition per game |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Easy | HDZ | careful | 4 | 0% | 1 | 0 | 0 | 3.5 | 99 / 4 |
| Easy | HDZ | average | 7 | 100% | 2 | 1 | 0 | 2.8 | 98 / 3 |
| Easy | HDZ | random | 39 | 92% | 12 | 1 | 1 | 2.6 | 82 / 46 |
| Easy | SDP | careful | 10 | 100% | 11 | 0 | 0 | 3.3 | 92 / 13 |
| Easy | SDP | average | 18 | 89% | 20 | 0 | 0 | 3.3 | 85 / 18 |
| Easy | SDP | random | 57 | 77% | 22 | 8 | 0 | 2.5 | 65 / 76 |
| Easy | Možemo! | careful | 16 | 63% | 13 | 0 | 0 | 3.1 | 85 / 22 |
| Easy | Možemo! | average | 19 | 89% | 17 | 0 | 0 | 3.3 | 82 / 25 |
| Easy | Možemo! | random | 71 | 59% | 32 | 22 | 0 | 2.7 | 52 / 92 |
| Easy | Most | careful | 13 | 77% | 8 | 0 | 0 | 3.2 | 88 / 16 |
| Easy | Most | average | 15 | 80% | 10 | 0 | 0 | 3.2 | 88 / 18 |
| Easy | Most | random | 59 | 56% | 21 | 21 | 3 | 2.7 | 47 / 69 |
| Normal | HDZ | careful | 17 | 100% | 3 | 0 | 0 | 3.2 | 86 / 18 |
| Normal | HDZ | average | 30 | 97% | 17 | 2 | 0 | 3.2 | 74 / 27 |
| Normal | HDZ | random | 70 | 64% | 11 | 20 | 6 | 2.6 | 32 / 74 |
| Normal | SDP | careful | 26 | 92% | 11 | 0 | 0 | 3.4 | 72 / 37 |
| Normal | SDP | average | 52 | 88% | 20 | 2 | 0 | 3.2 | 56 / 57 |
| Normal | SDP | random | 55 | 15% | 8 | 38 | 9 | 2.7 | 4 / 65 |
| Normal | Možemo! | careful | 35 | 83% | 12 | 1 | 1 | 3.3 | 59 / 42 |
| Normal | Možemo! | average | 50 | 88% | 15 | 0 | 0 | 3.2 | 55 / 64 |
| Normal | Možemo! | random | 60 | 15% | 11 | 43 | 10 | 2.7 | 5 / 76 |
| Normal | Most | careful | 30 | 87% | 7 | 0 | 0 | 3.3 | 70 / 39 |
| Normal | Most | average | 43 | 86% | 5 | 1 | 0 | 3.1 | 62 / 45 |
| Normal | Most | random | 35 | 6% | 5 | 25 | 10 | 2.8 | 2 / 38 |
| Hard | HDZ | careful | 23 | 83% | 3 | 3 | 2 | 3.2 | 50 / 22 |
| Hard | HDZ | average | 47 | 89% | 11 | 4 | 0 | 3.2 | 66 / 39 |
| Hard | HDZ | random | 59 | 37% | 11 | 33 | 9 | 2.6 | 10 / 69 |
| Hard | SDP | careful | 35 | 86% | 9 | 1 | 1 | 3.3 | 51 / 46 |
| Hard | SDP | average | 56 | 86% | 14 | 6 | 2 | 3.2 | 47 / 56 |
| Hard | SDP | random | 51 | 2% | 11 | 40 | 10 | 2.7 | 1 / 64 |
| Hard | Možemo! | careful | 30 | 83% | 9 | 4 | 1 | 3.3 | 45 / 37 |
| Hard | Možemo! | average | 55 | 82% | 17 | 5 | 0 | 3.2 | 39 / 58 |
| Hard | Možemo! | random | 50 | 2% | 4 | 40 | 10 | 2.7 | 0 / 63 |
| Hard | Most | careful | 42 | 81% | 10 | 4 | 3 | 3.3 | 42 / 47 |
| Hard | Most | average | 40 | 75% | 1 | 8 | 4 | 3.3 | 31 / 38 |
| Hard | Most | random | 34 | 6% | 1 | 26 | 10 | 2.7 | 1 / 39 |

### Energy

`node tools/energy.js 3`, careful play on normal. Energy at the start of a period: campaign 4.3, government 3.4, opposition 5.3. Optional topics take a third to a half of it in government and opposition. The most used move takes 13 % of all energy (a visit in the campaign), the next ones about 6 % (reform, regions); the limit is 25 %. Focused play finishes the first term in 57 % of games on normal.

### Pace

`node tools/pace.js 6 normalno`. Taps are counted as a player of the hub would make them (`tools/taps.js`): question, outcome, own moves from the list of moves, "Dalje".

| Party | Play | Taps / campaign week | Taps / quarter | Taps / opposition quarter | Screens / quarter | Events / quarter | Screens before government | Repeated by term | Opposition screens / quarter |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| HDZ | focused | 13.7 | 13.7 | 7.9 | 6.3 | 3.4 | 47.0 | 0% / 2% / 17% | 3.1 |
| HDZ | careful | 15.9 | 15.6 | 10.7 | 6.6 | 3.7 | 47.3 | 1% / 7% / 19% | 3.3 |
| HDZ | average | 15.8 | 16.8 | 9.9 | 7.0 | 3.7 | 46.5 | 0% / 3% / 16% | 3.2 |
| SDP | focused | 13.6 | 13.7 | 8.0 | 6.2 | 3.3 | 50.2 | 0% / 3% / 8% | 3.2 |
| SDP | careful | 15.5 | 16.0 | 11.2 | 6.6 | 3.8 | 49.5 | 0% / 5% / 13% | 3.5 |
| SDP | average | 15.4 | 18.0 | 10.2 | 7.1 | 3.8 | 49.7 | 0% / 5% / 12% | 3.2 |
| Možemo! | focused | 13.6 | 13.6 | 7.9 | 6.2 | 3.3 | 52.5 | 0% / 6% / 12% | 3.1 |
| Možemo! | careful | 15.4 | 16.1 | 10.7 | 6.7 | 3.7 | 50.5 | 1% / 13% / 13% | 3.4 |
| Možemo! | average | 15.3 | 18.3 | 10.2 | 7.7 | 4.0 | 50.7 | 0% / 4% / 8% | 3.3 |
| Most | focused | 13.7 | 13.7 | 8.2 | 6.2 | 3.4 | 50.5 | 0% / 12% / 17% | 3.2 |
| Most | careful | 15.4 | 15.8 | 10.8 | 6.5 | 3.7 | 49.5 | 1% / 8% / 17% | 3.4 |
| Most | average | 15.0 | 16.8 | 10.0 | 6.9 | 3.8 | 49.3 | 1% / 6% / 18% | 3.3 |

Taps per quarter before the hub: 12 to 13.7, after the first phase 13.7 to 15.5, after the second 15.1 to 16. The goal of 8 to 12 taps for a focused player is **not** met in government (about 13.7) and in the campaign (13.6), it is in opposition (about 8). Required topics alone need 8 to 10 taps a quarter and 9 a week, two for every question. Going lower would mean fewer events.
