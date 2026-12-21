# Banski dvori: precise mechanics

This file turns `dizajn.md` into rules the code follows. Numbers come from `podaci.xlsx` where it has them. Everything else was set by simulation (`node tools/simulate.js 100`).

## 1. Flow

`preparation → 8 weeks → debate → election night → talks (6 rounds) → 16 quarters → new preparation …`

The game ends on failed talks, a rival who reaches 76 first, a lost confidence vote, a budget rejected twice, or a party coup. `js/engine/game.js` holds a queue of steps (`state.red`) and the open screen (`state.ekran`). The state is plain JSON and is saved after each step.

## 2. Indicators

| Phase | Key | Scale | Start |
| --- | --- | --- | --- |
| Campaign | `rejting` | poll % of the list | HDZ 26.2, SDP + Možemo! 30.5, Most 10.4 |
| Campaign | `budzet`, `jedinstvo`, `imidz` | 0–100 | per party in `stranke.json` |
| Governing | Sabor | number of hands | election and talks |
| Governing | `javnost`, `proracun`, `bruxelles` | 0–100 | 52 / 54 / 58 |

- Image below 35: poll gains × 0.75, losses × 1.25. Above 65: gains × 1.15, losses × 0.85.
- Calm tone: poll gains × 0.92, losses × 0.8.
- A governing indicator above 62 grows more slowly: gain × max(0.2, 1 − (value − 62) / 40).
- The effect `sabor` changes the satisfaction of every coalition partner. Unity below 30 costs one hand per started 10 points.

## 3. Campaign week

1. **Theme.** Gain = (0.3 + 0.14 × party affinity (−2 to 2) + 0.25 if it is a main theme) × 0.6 ^ times already used.
2. **Dirty move (optional).** Leak and unsigned ads come out each week with chance 7 % + 6 % × number of moves. The portal can break only in week 8, with chance 45 % + 10 % × number of moves.
3. **Fixed event, random event, media appearance.** Three answers each.
4. **Terrain.** Three visits, 3 budget per money unit. Visit gain 0.12 / (1 + 0.45 × earlier visits), money 0.08 / (1 + 0.22 × earlier units).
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
2. First quarter of the year: one major reform or none.
3. Crisis (40, no repeats until all are used).
4. Autumn: a budget event, then the budget.
5. Press conference.
6. Question time. Every second one returns to a promise or an earlier decision.
7. Close: public −(2.2 to 4) and partners −(1.4 to 3.2), more in later terms, plus effects of very low or high indicators.

**After every event** the game checks, in order: fewer than 76 hands (confidence vote), unity under 22 (coup), partner satisfaction under 32 (ultimatum), public under 24 (protest), budget under 18, Brussels under 24, a minister with relation −16 or worse (resignation), an ally with +16 or better (favour). A partner under 18 leaves.

**Confidence vote.** Each missing hand is sought up to (missing + 3) times, 8 at most, with chance 22 % + public / 160 + unity / 500, between 20 % and 80 %.

**Budget.** Every department raised costs 2.2 budget points. Higher taxes bring 5 and cost 4.5 public support. A partner moves by 5 for each favoured department, up to 10, and votes against when below 30. Without 76 votes there is a second reading; failing again ends the government.

**Reshuffle.** One minister a quarter: public +2 adjusted by name recognition, unity −3 or −5, relation −30.

**Promises.** Main themes and some answers create promises. A full reform of the theme fulfils all of them, a partial one counts half.

## 7. New term

Starting poll = base poll + (public − 48) × 0.12. Score bonus = (public − 48) × 0.45 (from −18 to 14) − 11 per extra term.

## 8. Final score

| Part | Points |
| --- | --- |
| Seats | 2 per seat won in every election |
| Governing | 12 per quarter |
| Legacy | 25 per full reform, 12.5 per partial, 15 per fulfilled promise, 7 per partly fulfilled |
| State of the country | (public + budget + Brussels) / 2 |

Grades: 0 Predizborni plakat, 220 Tehnički premijer, 400 Krizni upravitelj, 560 Vješt koalicionar, 760 Reformator, 1050 Državnik.

## 9. Balance

80 automatic games per row. "Careful" always picks the best visible effects, "random" picks blindly, "poor" picks the worst.

| Party | Play | Reached government | Finished a full term | Average first score |
| --- | --- | --- | --- | --- |
| HDZ | careful | 100% | 98% | 88.7 |
| HDZ | random | 90% | 69% | 51.9 |
| HDZ | poor | 19% | 1% | 2.4 |
| SDP | careful | 100% | 100% | 79.5 |
| SDP | random | 89% | 58% | 57.8 |
| SDP | poor | 0% | 0% | 25.9 |
| Možemo! | careful | 100% | 100% | 74.2 |
| Možemo! | random | 71% | 46% | 50.9 |
| Možemo! | poor | 0% | 0% | 14.8 |
| Most | careful | 100% | 100% | 73.4 |
| Most | random | 90% | 49% | 53.2 |
| Most | poor | 66% | 0% | 37.4 |
