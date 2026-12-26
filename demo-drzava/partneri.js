// Parties that can make a majority of 76 with the player. interes: how close they start to 60.
// Demands: resor (a ministry with their person), poluga (a lever step with a deadline), saldo (money), snaga (your own party grumbles).
// pamti: points for every promise kept in the last term. crta: the lever move they never vote for. ne: parties they will not sit with.
export const MAJORITY = 76, SIGN = 60;
export const PARTNERS = [
  { id: 'MANJINE', naziv: 'Manjine', boja: '#8aa1b8', lik: 'fulvio-radetti', mandati: 5, interes: 38, uvod: 'Mi ne rušimo vlade. Samo pamtimo koje su nas zvale prve.', crta: ['ulaganja', -1, 'rezanje cesta, pruga i škola'],
    zahtjevi: [{ id: 'skole', tekst: 'Novac za manjinske škole i kulturne domove', v: 14, saldo: -0.12 }, { id: 'ceste', tekst: 'Više za ceste u pograničnim općinama', v: 12, poluga: ['ulaganja', 1] }, { id: 'odbor', tekst: 'Vođenje Odbora za ljudska prava', v: 10, snaga: -2 }] },
  { id: 'SDSS', naziv: 'SDSS', boja: '#4a6fa5', lik: 'milan-pupic', mandati: 3, interes: 32, ne: ['DP', 'MOST', 'SUVERENISTI'], uvod: 'Znam sve sporazume od 2003. i koji članak nije ispunjen.', crta: ['mirovine', -1, 'rezanje mirovina'],
    zahtjevi: [{ id: 'prava', tekst: 'Zakon o manjinskim pravima u prvoj godini', v: 18, snaga: -4 }, { id: 'sela', tekst: 'Vodovod, struja i ceste u povratničkim selima', v: 14, saldo: -0.12 }, { id: 'potpr', tekst: 'Potpredsjednik Vlade za ljudska prava', v: 14, snaga: -3 }] },
  { id: 'DP', naziv: 'Domovinski pokret', boja: '#6b4a2b', lik: 'ivo-penavic', mandati: 4, interes: 30, ne: ['SDSS'], uvod: 'Jednom su nas već izbacili. Drugi put izlazimo sami.', crta: ['mirovine', -1, 'rezanje mirovina'],
    zahtjevi: [{ id: 'resor', tekst: 'Ministarstvo rada i mirovina', v: 18, resor: 'socijala', osoba: 'mladen-baracic' }, { id: 'istok', tekst: 'Dvjesto milijuna eura za istok Slavonije', v: 12, saldo: -0.18 }, { id: 'odbor', tekst: 'Vođenje Odbora za ratne veterane', v: 8, snaga: -2 }] },
  { id: 'IDS', naziv: 'IDS', boja: '#3aa6a0', lik: 'livio-matosevic', mandati: 2, interes: 30, uvod: 'Donio sam kartu Istre i bocu ulja. Karta je važnija.', crta: ['zdravstvo', -1, 'rezanje zdravstva'],
    zahtjevi: [{ id: 'pruga', tekst: 'Dovršetak pruge u Istri', v: 14, poluga: ['ulaganja', 1] }, { id: 'zupanije', tekst: 'Više prihoda ostaje županijama', v: 14, saldo: -0.15 }, { id: 'jezik', tekst: 'Jača zaštita dvojezičnosti', v: 8, snaga: -1 }] },
  { id: 'NPS', naziv: 'Platforma Sjevera', boja: '#7a9e3d', lik: 'matej-posavac', mandati: 2, interes: 36, uvod: 'Brza cesta, bolnica, željeznica. Tim redom.', crta: ['ulaganja', -1, 'rezanje cesta, pruga i škola'],
    zahtjevi: [{ id: 'resor', tekst: 'Ministarstvo prometa', v: 18, resor: 'promet', osoba: 'matej-posavac' }, { id: 'bolnica', tekst: 'Obnova čakovečke bolnice', v: 16, poluga: ['zdravstvo', 1] }, { id: 'lokalno', tekst: 'Zakon o decentralizaciji', v: 10, snaga: -2 }] },
  { id: 'NEZAVISNI', naziv: 'Nezavisni', boja: '#7d7d7d', lik: 'nino-raspic', mandati: 2, interes: 28, uvod: 'Odgovorit ću na pitanje koje još niste postavili, a zatim i na vaše.', crta: ['place', -1, 'rezanje plaća u školama i bolnicama'],
    zahtjevi: [{ id: 'osijek', tekst: 'Projekti za Osijek i zagrebačke škole', v: 14, saldo: -0.12 }, { id: 'sloboda', tekst: 'Sloboda glasanja po savjesti', v: 14, snaga: -2 }, { id: 'odbor', tekst: 'Vođenje jednog saborskog odbora', v: 12, snaga: -2 }] },
  { id: 'HSLS', naziv: 'HSLS', boja: '#d9b21f', lik: 'darijo-hrebic', mandati: 1, interes: 42, uvod: 'Jedan mandat, dobro postavljen, vrijedi kao tri.', crta: ['dohodak', 1, 'viši porez na dohodak'],
    zahtjevi: [{ id: 'porez', tekst: 'Niži porez na dohodak', v: 14, poluga: ['dohodak', -1] }, { id: 'cesta', tekst: 'Dovršetak brze ceste do Bjelovara', v: 12, saldo: -0.08 }, { id: 'tajnik', tekst: 'Državni tajnik u gospodarstvu', v: 8, snaga: -1 }] },
  { id: 'HSS', naziv: 'HSS', boja: '#2f7d46', lik: 'kresimir-beljan', mandati: 1, interes: 22, uvod: 'Gdje se u programu spominje selo? Stranica i odlomak.', crta: ['pdv', 1, 'viši PDV'],
    zahtjevi: [{ id: 'fond', tekst: 'Fond za male otkupljivače i zadruge', v: 14, saldo: -0.1 }, { id: 'tajnik', tekst: 'Državni tajnik za selo', v: 16, snaga: -2 }, { id: 'zemlja', tekst: 'Zabrana prodaje velikih posjeda fondovima', v: 10, snaga: -1 }] },
  { id: 'SUVERENISTI', naziv: 'Suverenisti', boja: '#5b5470', lik: 'krunoslav-baric', mandati: 1, interes: 26, ne: ['SDSS'], uvod: 'Počet ću od suverenosti, a završiti brojem mjesta.', crta: ['dohodak', 1, 'viši porez na dohodak'],
    zahtjevi: [{ id: 'djeca', tekst: 'Veće naknade za obitelji s troje i više djece', v: 14, saldo: -0.15 }, { id: 'vijece', tekst: 'Čvršći stav u Vijeću EU-a', v: 16, saldo: -0.08 }, { id: 'potpr', tekst: 'Potpredsjednik Sabora', v: 12, snaga: -2 }] },
  { id: 'MOST', naziv: 'Most', boja: '#d08a1d', lik: 'niksa-grmic', mandati: 15, interes: -22, pamti: 10, ne: ['SDSS'], uvod: 'Rekli smo da s vama nećemo. Uvjerite me da smo pogriješili.', crta: ['pdv', 1, 'viši PDV'],
    zahtjevi: [{ id: 'resor', tekst: 'Ministarstvo pravosuđa i uprave, bez miješanja', v: 26, resor: 'uprava', osoba: 'tena-grubesic-vuk' }, { id: 'povj', tekst: 'Istražna povjerenstva o svim aferama', v: 24, snaga: -6 }, { id: 'agencije', tekst: 'Rezanje plaća i agencija u javnom sektoru', v: 20, poluga: ['place', -1] }] },
];
export const PARTNER = Object.fromEntries(PARTNERS.map((p) => [p.id, p]));
// The other lists. HDZ seats follow the score; these share the rest.
export const LISTS = [{ id: 'LIJEVI', naziv: 'SDP i Možemo!', boja: '#b3282d', mandati: 64 }];
export const OWN = { id: 'HDZ', naziv: 'HDZ', boja: '#1f4e8c', min: 33, mid: 57, max: 71, dijaspora: 3 };
