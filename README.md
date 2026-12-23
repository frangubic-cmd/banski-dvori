# Banski dvori

Politička simulacija u pregledniku. Vodiš HDZ, SDP, Možemo! ili Most kroz kampanju, izbore, pregovore i vladanje.

Igra je fikcija. Likovi su nadahnuti javnim ulogama, a događaji, afere i izjave su izmišljeni.

## Što sve ima u igri

- **Radni stol**: svaki tjedan i svako tromjesečje počinju na istom mjestu. Vidiš vrpcu s onim što dolazi, stanje i područja (Vlada, Sabor, Proračun, Mediji...). Sam biraš čime ćeš početi.
- **Obavezno i neobavezno**: krize i proračun moraš riješiti, a ostalo može čekati do roka. Šutnja ima svoju cijenu, a zanemareni problem može narasti.
- **Energija i vlastiti potezi**: 41 potez, od sjednice Vlade u županiji do skupa na trgu. Svaki ima cijenu, učinak, a neki i rizik. Energije nikad nema za sve.
- **Nejasne brojke**: rejting je raspon, a raspoloženje partnera riječ, dok ne naručiš anketu.
- **Izbori između izbora**: lokalni, europski i predsjednički, u pravim godinama.
- **Javne financije**: deficit, javni dug i mogući postupak Europske komisije.
- **Sastav Vlade**: sam biraš ministre prema stručnosti, odanosti i riziku od afere.
- **Afere u više poglavlja**: uvijek o izmišljenim službenicima.
- **Vanjska politika**: summiti, susjedi, energija, obrana i migracije.
- **Stanovništvo**: iseljavanje, povratnici, strani radnici i mirovine.
- **Karta Hrvatske**: rezultati izbora i potpora po županijama i jedinicama.
- **Mediji i mreže**: naslovi i komentari nakon svake odluke.
- **Kronika i postignuća**: povijest cijele partije. Postignuća ostaju na uređaju.
- **Tri težine**: lako, normalno i teško.
- **Stranački izbori**: suparnik skuplja delegate. Ako izgubiš vodstvo, igra je gotova.
- **Zakoni u Saboru**: skupljaš 76 glasova i nudiš ustupke. I reforme prolaze kroz glasanje.
- **Ciljevi mandata**: biraš tri cilja, a birači ih na kraju ocjenjuju.
- **Pravi protivnik**: vođa oporbe sprema poteze, a ti čuješ što se šuška i odgovaraš.
- **Odluke koje se vraćaju**: važna odluka može se javiti i nakon nekoliko godina.
- **Život u oporbi**: poraz nije kraj. Vodiš oporbu, rušiš Vladu i vraćaš se na vlast.

## Kako pokrenuti igru

### Na iPhoneu

Kad je GitHub Pages uključen (upute su niže), otvori u Safariju:

**https://frangubic-cmd.github.io/banski-dvori/**

Savjet: u Safariju dodirni **Dijeli**, pa **Dodaj na početni zaslon**. Igra se tada otvara kao aplikacija.

### Na računalu

1. Instaliraj [Node.js](https://nodejs.org) (verzija 18 ili novija).
2. Otvori terminal u mapi igre.
3. Upiši:

   ```
   npm start
   ```

4. U pregledniku otvori `http://localhost:8000`. Za prekid pritisni `Ctrl + C`.

Datoteka `index.html` ne radi ako je samo dvaput klikneš. Treba joj ova naredba ili GitHub Pages.

## Kako uključiti GitHub Pages

To se radi jednom:

1. Na GitHubu otvori ovaj repozitorij i klikni **Settings**.
2. Besplatni GitHub račun objavljuje stranice samo iz javnog repozitorija. Na dnu stranice **General** pronađi **Change visibility** i odaberi **Public**. Tada svi mogu vidjeti sve datoteke, i `podaci.xlsx` i `data/mapiranje_imena.json`.
3. U izborniku lijevo klikni **Pages**.
4. Pod **Source** odaberi **Deploy from a branch**, zatim granu **main** i mapu **/ (root)**, pa **Save**.
5. Pričekaj minutu ili dvije i otvori link iznad.

Poslije toga svaka promjena na grani `main` sama stiže u igru.

## Kako se igra

1. Pogledaj vrpcu na vrhu i pročitaj Novosti.
2. Riješi obavezne teme (crvena brojka). One su besplatne.
3. Potroši energiju. Neobavezna tema stoji 1, a vlastiti potez od 1 do 3. Dodirni **Potezi** uz mjerač energije i vidjet ćeš sve što možeš učiniti.
4. Pritisni **Dalje**. Do 3 neiskorištene energije prenosi se u sljedeće razdoblje.

Ne možeš stići sve. Na kartici svake teme piše što gubiš ako je preskočiš.

## Spremanje

Igra se sama sprema nakon svakog poteza, u pregledniku na tom uređaju. U izborniku postoje i tri mjesta za ručno spremanje. Safari može obrisati podatke stranice koju dugo ne otvaraš, pa za dulju stanku odaberi **Izradi kôd** i spremi taj tekst u Bilješke.

## Kako urediti likove

Otvori `data/likovi.json`. Svaki lik izgleda ovako:

```json
{
  "id": "andrija-plencic",
  "ime": "Andrija Plenčić",
  "stranka": "HDZ",
  "funkcija": "Predsjednik HDZ-a",
  "poznatost": 5,
  "rizik": 2,
  "avatar": { "kosa": "kratka", "boja": "siva", "naocale": false, "brada": false }
}
```

- Slobodno mijenjaj `ime`, `funkcija`, `opis`, `poznatost` (1 do 5) i `avatar`. Novo ime pojavit će se u cijeloj igri.
- Lik sa strankom `Nestranački` može postati ministar u svakoj vladi. Polje `resori` kaže za koja je ministarstva stručan.
- **Ne mijenjaj `id`**, jer ga koriste druge datoteke.
- `kosa` može biti `kratka`, `razdjeljak`, `celava`, `bob` ili `duga`. `boja` može biti `siva`, `crna`, `tamna`, `smeđa`, `plava` ili `crvena`.

### Vlastita imena samo na tvom uređaju

U glavnom izborniku otvori **Vlastita imena**. U svaki red upiši ime iz igre, znak `=` i svoje ime, pa dodirni **Spremi imena**. Drugi igrači to ne vide.

## Kako urediti događaje

| Datoteka u mapi `data` | Što sadrži |
| --- | --- |
| `kampanja_fiksni.json` | osam stalnih događaja kampanje |
| `kampanja_nasumicni.json` | nasumični događaji kampanje |
| `nastupi.json`, `debata.json` | intervjui i TV sučeljavanje |
| `krize.json` | krize tijekom vladanja |
| `konferencije.json`, `aktualni_sat.json` | pitanja novinara i oporbe |
| `proracun.json`, `reforme.json` | proračun i velike reforme |
| `rast.json` | događaji o gospodarskom rastu |
| `bdp.json` | BDP po stanovniku svih država, trendovi, naslovi i pravila rasta |
| `izbori.json`, `medjuizbori.json` | lokalni, europski i predsjednički izbori |
| `predsjednik.json` | sukobi i suradnja s Pantovčakom |
| `financije.json`, `fiskalno.json` | deficit, javni dug i postupak Europske komisije |
| `afere.json` | osam afera u četiri poglavlja, sve s izmišljenim službenicima |
| `vanjska.json` | summiti, susjedi, energija, obrana i migracije |
| `stanovnistvo.json`, `demografija.json` | stanovništvo, migracije i događaji o njima |
| `karta.json` | karta županija i izbornih jedinica (izvor: Natural Earth) |
| `odjeci.json` | predlošci za naslovnice i komentare na mrežama |
| `postignuca.json` | nazivi i opisi postignuća |
| `tezine.json` | brojke za lako, normalno i teško |
| `vodstvo.json`, `vodstvo_pravila.json` | stranački izbori, delegati i raskol |
| `zakoni.json`, `sabor.json` | zakoni po resorima, stavovi stranaka, ustupci, opstrukcija i veto |
| `tempo.json` | koliko događaja stane u tromjesečje |
| `ciljevi.json` | ciljevi mandata, njihova težina i nagrade |
| `protivnik.json`, `potezi.json` | protivnikova pravila, najave i potezi |
| `nastavci.json` | događaji koji se vraćaju zbog starih odluka |
| `oporba.json` | pravila oporbe, potezi, odluke druge Vlade i ciljevi |
| `oporba_dogadjaji.json` | događaji dok si u oporbi |
| `lokalno.json` | županije, gradovi i općine: čelnici, vijeća i rezultati izbora 2025. (izmijenjena imena) |
| `kategorije.json` | područja na radnom stolu: naziv, ikona, koji događaji i koraci pripadaju kojem području i koje preglede pokazuje |
| `zanemareno.json` | što se dogodi kad tema ostane bez odgovora: učinci i tekstovi po vrsti |
| `eskalacije.json` | događaji u koje prerastu zanemarene teme |
| `akcije.json` | energija i vlastiti potezi: cijene, stanke, učinci, rizik i tekstovi |
| `posebni.json` | udar u stranci, ultimatumi, razotkrivanja |
| `partneri.json`, `pregovori.json` | partneri i njihovi zahtjevi |
| `stranke.json`, `teme.json` | stranke, rasponi mandata i teme |

Jedan odgovor izgleda ovako:

```json
{
  "tekst": "“Zamrzavamo cijene struje do kraja godine.”",
  "odmah": { "rejting": 1.5, "imidz": -3, "jedinstvo": 2 },
  "odgodjeno": { "uvjet": "pobjeda", "nakon": 1, "ucinci": { "proracun": -10 }, "tekst": "…" },
  "reakcija": { "lik": "financije", "odnos": -10, "tekst": "{financije} nezadovoljno zatvara mapu…" }
}
```

- `odmah` se događa odmah, a `odgodjeno` poslije `nakon` tjedana ili tromjesečja. `"uvjet": "pobjeda"` znači da vrijedi samo ako uđeš u vladu.
- Učinak `bdp` piši samo u `odgodjeno`, s `nakon` od 2 do 6. Vrijednost `0.2` znači 0,2 boda prema prosjeku EU-a (100).
- Riječi u vitičastim zagradama igra sama zamijeni: `{Vok}` je obraćanje igraču, `{financije}` trenutačni ministar, a `{@ivo-anusevic}` točno određeni lik.
- Novi događaj najlakše je dodati tako da kopiraš postojeći i daš mu novi `id`.
- Pazi na zareze i navodnike. Ako negdje pogriješiš, igra na početku napiše u kojoj je datoteci greška.

Nakon izmjena možeš upisati `npm test`. To provjerava jesu li svi događaji potpuni i može li se igra odigrati do kraja.

## Gdje staviti portrete

U mapu `assets/portraits`, s imenom `id` lika, na primjer `andrija-plencic.png`. Vrijede `.png`, `.jpg` i `.webp`. Naziv slike upiši i u `assets/portraits/popis.json`. Ako slike nema, igra koristi crtani portret.

## Ostale datoteke

- `GAME_DESIGN.md`: točna pravila i formule
- `DECISIONS.md`: odluke donesene tijekom izrade
- `data/mapiranje_imena.json`: popis stvarnih i izmišljenih imena, igra ga ne koristi
