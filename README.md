# Lindblom Coaching + Coachvy

Ett projekt, två ytor:

- **Den publika sajten** på `/` — Lindblom Coachings hemsida. Ljus, säljande,
  serverrenderad för SEO.
- **Coachvy** på `/app` — coachplattformen bakom inloggning. Mörk, där du
  hanterar adepter, testresultat och planer.

Samma varumärke, samma kodbas, samma Supabase. Sidhuvudet på den publika sajten
läser sessionen: en besökare ser "Logga in", du ser "Min översikt".

Byggt hittills:

- **Fas 1** – skelettet: inloggning, registrering, sidhuvud, vänstermeny och en
  tom dashboard.
- **Fas 2** – Adepter och Testmodulen, med riktig CRUD mot Supabase.
- **Fas 3** – den publika sajten inflyttad från `lindblom-performance-hub`,
  appen flyttad till `/app`, kontaktformuläret kopplat till databasen.
- **Fas 4** – VLamax-kalkylen portad från `vlamax_calc_app` (Streamlit/Python).
- **Fas 5** – critical power, critical speed och den metabola profilen portade
  från `metabolic-insights-dashboard`.

Planer, Kalender, AI Coach Assistant och Community är fortfarande tomma
platshållare och byggs modul för modul.

## Teknik

| Del        | Val                                     |
| ---------- | --------------------------------------- |
| Ramverk    | Next.js 16 (App Router) + TypeScript    |
| Styling    | Tailwind CSS v4                         |
| Auth & DB  | Supabase (auth + Postgres med RLS)      |
| Diagram    | recharts                                |
| Ikoner     | lucide-react                            |

## Två ytor, ett designsystem

Designsystemet står i `DESIGN.md`: hållning, alla tokens, typografi, form och
komponenterna med regler. Sajten och appen är byggda i Linears anda – nästan
svart och sval (`#08090B`), Geist, hårfina linjer i stället för skuggor och den
orange accenten bara för det man ska göra. Sajten och appen delar samma palett,
så att steget från startsidan in i Coachvy inte byter värld; Lindblom
Coachings Montserrat lever kvar i logotypen.

Färgerna är semantiska tokens i `src/app/globals.css` — de heter efter vad de
gör (`canvas`, `surface`, `line`, `text`, `text-muted`), inte efter hur mörka de
är. Utskriften pekar om hela skalan till ljust på ett ställe, så att en
testrapport blir en vit sida på papper.

Den råa `ink-*`-skalan finns kvar för vyer som aldrig skrivs ut.

Coachvys märke – ett C med en topp inuti – är en liten SVG i
`src/components/logo.tsx` (`CoachvyMark`), och favicon, `icon.svg` och
`apple-icon.png` i `src/app` är samma märke på en mörk platta. Märket är ritat
efter regler som står under *Märket* i `DESIGN.md`. Vill du ändra det: ändra
banorna i `SHAPES`, och räkna om favicon och Apple-ikonen.

Redigera färgerna i `globals.css`, aldrig i enskilda komponenter.
Kontaktuppgifterna och bilden under Om mig ligger i `src/lib/site.ts`: lägg en
ny bild i `public/brand` och ändra `aboutImage`, eller sätt den till `null` för
att visa sektionen utan bild. Bilden högst upp på startsidan är ett laktattest
med påhittade värden (`test-preview.tsx`), inte ett foto.

## Kom igång

```bash
npm install
cp .env.example .env.local   # fyll i värdena från Supabase
npm run dev                  # http://localhost:3000
```

Utan Supabase-nycklar startar appen ändå: inloggningen är då inaktiv och
skelettet går att bläddra igenom i "demoläge".

### Supabase

1. Skapa ett projekt på [supabase.com](https://supabase.com).
2. Kör migrationerna i SQL Editor, i ordning. För ett nytt projekt: först
   `supabase/migrations/20260826000000_init.sql`, sedan hela
   `supabase/samlad/efter-init.sql`, som är alla övriga i en fil. Eller
   `supabase db push` om du länkat CLI:t. En databas som redan har de
   tidigare migrationerna behöver bara de nya, i ordning – senast
   `20261007090000_reference_levels.sql`,
   `20261007120000_plan_library.sql`,
   `20261008090000_plan_library_example.sql`,
   `20261008120000_plan_library_paces_rounds.sql` och
   `20261009120000_plan_library_pace_source.sql`.
3. Registrera dig i appen som coach och gör kontot till medlem:
   ```sql
   update public.coaches set plan = 'medlem'
   where id = (select id from public.profiles where email = 'din@adress');
   ```

### Mejl med Resend

Två saker, båda med samma Resend-konto och verifierade domän:

1. **Supabase skickar inloggningens mejl** – bekräftelse, återställt
   lösenord – via Resend. Utan egen SMTP skickar Supabase bara till
   projektets egna medlemmar, så nya adepter får inget bekräftelsemejl.
   Supabase → Authentication → Emails → SMTP Settings: host
   `smtp.resend.com`, port `465`, användare `resend`, lösenord = en
   Resend-nyckel, avsändare på den verifierade domänen. Höj sedan
   gränsen under Authentication → Rate Limits.
2. **Appen skickar sina egna** – inbjudningar, påminnelser om samtycke,
   kontaktformuläret och mejl om nya meddelanden – med `RESEND_API_KEY` och
   `EMAIL_FROM` i Vercel (se `.env.example`). Utan dem fungerar allt, men
   inbjudan kopieras för hand och ingen får mejl om nya meddelanden.
3. **Morgonmejlet till coacherna** kräver dessutom
   `SUPABASE_SERVICE_ROLE_KEY` och `CRON_SECRET`. `vercel.json` anropar
   `/api/cron/morgon` 05.15 UTC varje dag.

### Publicera på Vercel

1. Importera repot på [vercel.com](https://vercel.com) (Add New → Project).
2. Lägg in miljövariablerna från Supabase, Project Settings → API:
   `NEXT_PUBLIC_SUPABASE_URL` och `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Valfritt
   `ANTHROPIC_API_KEY` för passbyggaren och AI-coachen.
3. Deploya. I Supabase, Authentication → URL Configuration: sätt **Site URL**
   till Vercel-adressen och lägg till `https://<adressen>/auth/callback` som
   redirect-URL. Utan den leder bekräftelsemejlet fel.

Lokalt i stället: samma två variabler i `.env.local`, och
`http://localhost:3000/auth/callback` som redirect-URL.

## Datamodell

```
auth.users
    └── profiles        id, role ('coach' | 'adept'), full_name, email,
        │               accepted_terms_at, health_consent_at
        ├── coaches     id, company_name
        │      ▲
        │      │ coach_id
        └── adepts      id, coach_id → coaches.id, profile_id → profiles.id,
               ▲        full_name, email, sport, goal, current_level,
               │        last_active_at
               │ adept_id
          test_results  id, test_type_id → test_types.id, value, unit,
                        tested_on, comment, created_by
          workouts      id, title, sport, basis, reference, critical,
                        reserve, blocks (jsonb), prompt, scheduled_for
          adept_profiles  bakgrunden: träningsår, veckovolym, skador,
                        styrkor, svagheter, mål
          adept_checkins  en per dag: session_rpe, duration_minutes,
                        sleep, fatigue, soreness, stress
          adept_races   tävlingarna: name, race_date, sport, distance,
                        priority ('A' | 'B' | 'C'), target
          training_blocks  säsongsplanens perioder: phase, name,
                        starts_on, ends_on, focus
          activities.intensity  coachens klassning efter huvudsyfte (null =
                        automatisk)
          activity_summaries  AI-sammanfattning per pass: headline, purpose,
                        intensity, body, edited, shared_at
          zone_reviews  coachens beslut om zonförslag ur träningen:
                        sport, decision, proposed_critical, session_id
          coach_messages  tråden mellan coach och adept, med read_at och
                        call_id för ett videosamtal
          coach_calls   videosamtal: starts_at, duration_minutes, topic,
                        url, cancelled_at
          ai_conversations  coachens AI-tråd per adept
              └── ai_messages

    test_types          id, coach_id (null = inbyggd), label, default_unit
```

En trigger på `auth.users` (`handle_new_user`) skapar profilen och rätt rollrad
utifrån metadatan som registreringsformuläret skickar med.

**Adepten har en egen nyckel.** En coach ska kunna lägga upp en adept långt
innan personen skaffat ett konto, så `adepts.id` är fristående och
`adepts.profile_id` är null tills ett konto kopplas på. (I fas 1 var
`adepts.id` samma som profilens id — fas 2-migrationen flyttar över befintliga
rader.)

**Enheten sparas per resultat**, inte bara på testtypen: samma test mäts olika
beroende på sport, och historiken ska inte skrivas om retroaktivt när en typs
standardenhet ändras.

### Row Level Security

Åtkomsten ligger i databasen, inte i applikationskoden — frågorna filtrerar
inte på `coach_id` för hand, utan litar på policyerna:

| | Coach | Adept |
|---|---|---|
| adepter | ser och redigerar sina egna (`coach_id = auth.uid()`) | ser bara sin egen rad (`profile_id = auth.uid()`) |
| testresultat | läser och skriver för sina adepter | läser sina egna, skriver inga |
| testtyper | ser inbyggda + sina egna, skapar egna | ser inbyggda + sin coachs |
| profiler | sin egen + sina adepters | sin egen + sin coachs |
| tävlingar | läser och skriver för sina adepter | läser och skriver sina egna |
| perioder | läser och skriver för sina adepter | läser; skriver bara utan coach |

Policyerna går via `security definer`-hjälpfunktioner (`is_coach_of`,
`can_view_adept`, `is_adept_coach`, `current_coach_id`) så att de kan läsa
relationen utan att fastna i RLS på tabellen de själva skyddar.

Kopplingen sätts på `adepts.coach_id`. Inbjudningsflödet som låter en adept
själv koppla sitt konto till en coach byggs i en senare fas — tills dess sätts
den av coachen när adepten läggs upp.

## Struktur

```
src/
  app/
    (public)/          publika sajten – ljus yta, sidhuvud + sidfot
      page.tsx         startsidan (hero, hållning, coaching, testning, om mig, verktyg, kontakt)
      integritetspolicy/
    (auth)/            logga-in, registrera – egen layout
    app/               allt bakom inloggning – mörk yta, vänstermeny
      oversikt/        dashboard efter inloggning
      adepter/         lista, ny adept, [id] med flikarna Översikt/Test/Pass
      pass/            passbyggaren
      ai-coach/        bollplank om en adept
      testresultat/    slussar adepten till sin egen testflik
      planer/ progression/ kalender/ ai-coach/ community/ installningar/
    auth/callback/     växlar Supabase-koden mot en session
    not-found.tsx      404 i varumärket
  components/
    public/            sidhuvud, sidfot och marknadsföringssektionerna
    adepts/ tests/     appens moduler
    workouts/          passbyggarens vy, graf och stegtabell
    training/          incheckning, belastningsgraf och skala
    season/            säsongens tidslinje, perioder och tävlingar
    calendar/          månadsrutnätet och dagspanelen
    overview/          översikten för coach och adept
    settings/          namn, lösenord och samtycke
    messages/          tråden mellan coach och adept
    ai-coach/          chatten
    ui/                delade primitiver (button, field, card)
  lib/
    auth/              server actions för in-/utloggning + sessionsläsning
    adepts/            frågor och server actions för adepter
    tests/             frågor och server actions för testmodulen
    workouts/          passmodellen, W′bal, underlaget och genereringen
    training/          sRPE-belastning och återhämtning
    season/            tävlingar och perioder: frågor, åtgärder, beräkningar
    calendar/          det som har ett datum, för kalendern
    overview/          vem som är värd en titt, och frågorna bakom
    settings/          kontots egna åtgärder
    messages/          frågor och server actions för tråden
    ai-coach/          trådar och modellanropet
    leads/             kontaktformulärets server action
    site.ts            företagsuppgifter och menyn på publika sajten
    routes.ts          alla sökvägar på ett ställe
    supabase/          klienter för browser, server och proxy
  proxy.ts             uppdaterar sessionen och skyddar /app
```

`src/proxy.ts` heter så eftersom Next.js 16 döpt om `middleware.ts` till
`proxy.ts`. Skyddet är strukturellt: allt under `/app` kräver session, resten är
öppet. En ny publik sida kan alltså inte råka bli inloggningsskyddad för att
någon glömde lägga till den i en lista.

## Kalkyler

`/app/kalkyler` samlar fyra räknare. Beräkningarna ligger som rena funktioner i
`src/lib/calculators/` och är därför testbara utan gränssnitt.

| Kalkyl | Modell | In |
|---|---|---|
| Critical power | W = CP·t + W' (Monod & Scherrer) | Testlängd och medeleffekt |
| Critical speed | D = CS·t + D' | Tid och distans, löpning eller simning |
| Metabol profil | Mader & Heck (1986) | VO2max, VLamax, effekt vid VO2max |
| VLamax | Regression mot profileringsmätningar | Kroppssammansättning och sprinteffekt |

### Vad som ändrades i portningen

Originalen räknade rätt i huvudsak, men fyra saker rättades:

- **Påhittade anpassningsmått.** Två testpunkter definierar en linje exakt.
  Originalet rapporterade ändå "99 %" för critical power och "0,97" för
  critical speed. Nu står det att måttet inte går att beräkna, och att ett
  tredje test krävs för det.
- **VO2max ur critical speed** räknades som `m/s · 3,5 · kroppsvikt`, vilket är
  dimensionellt fel och gav storleksordningen 1000 ml/kg/min. Nu används ACSM:s
  löpekvation (≈ 3,5 ml/kg/min per km/h).
- **VO2max ur critical power** räknades som `0,2 · W/kg + 45`, som i praktiken
  ger ~46 för varje tänkbar atlet. Ersatt med ACSM:s cykelekvation.
- **Tre loppprognoser blev en.** Originalet visade "perfekt", "normal" och "tuff"
  fart, men skillnaden satt bara på D'-termen — några sekunder även på maraton.
  Tre nästan identiska kolumner antyder en precision modellen inte har.

Dessutom: fettoxidationen i den metabola modellen använde absolutbeloppet av
nettolaktatet, vilket fick fettförbränningen att *stiga* igen ovanför tröskeln.
Den klamras nu till noll där.

## VLamax-kalkylen

`/app/vlamax` skattar VLamax från ett sprinttest, i `src/lib/vlamax/model.ts`:
sprinteffekt per kilo fettfri massa och kön in — VLamax ut. Tre parametrar,
minsta kvadrat.

Portningen från Streamlit-appen hade fem variabler: fettfri massa,
sprintlängd, snitteffekt, toppeffekt och kön, var för sig. När tre
profileringsrapporter lades till visade sig formen vara fel. Den tyngsta atleten
fick 0,75 mot uppmätta 0,60 när han lämnades utanför – modellen såg massan och
watten var för sig och missade att hans sprint per kilo muskel var lägre än en
lättare atlets. Korsvaliderat (leave-one-out):

| Modell | 13 atleter | 16 atleter |
|---|---|---|
| Fem variabler | ± 0,031 | ± 0,058 |
| W/kg fettfri massa + kön | ± 0,031 | ± 0,037 |

Toppeffekten tillförde ingenting ens i den gamla formen och är borttagen.

Referensdatan ligger i koden, `src/lib/vlamax/reference.ts`: de 13 ursprungliga
plus 3 nya, alla anonymiserade. Filen får bara importeras på servern. Coachens
egna mätningar ligger kvar i `vlamax_samples` och läggs till ovanpå; modellen
tränas om vid nästa sidladdning.

- **Felmarginalen visas**, från korsvalideringen. Att bara gissa medelvärdet
  ger 0,098, så modellen gör verklig nytta – men siffran är en skattning.
- **Extrapolation flaggas.** Utanför referensdatans spann i sprint per kilo
  fettfri massa, sprintlängd eller fettfri massa visas en varning, och
  kalkylen låter inte resultatet sparas.

## Metabol profil som testprotokoll

En 20-sekunders sprint och maxinsatser på 3, 6 och 12 minuter, plus vikt,
kroppsfett och kön. Ett testtillfälle ger allt på en gång, i fyra steg som var och ett går att pröva för sig:

1. **CP och W′** ur de tre längre insatserna – den vanliga hyperbolen.
2. **VLamax** ur sprinten, med modellen ovan.
3. **VO2max** ur 6-minuten med ACSM-ekvationen. Profileringens syreupptagskurva
   är ACSM-lik (den återger dess %VO2max vid tröskeln inom en procentenhet), och
   dess effekt vid VO2max ligger på 6-minuten.
4. **Tröskel och FatMax** ur Mader-modellen med VO2max och VLamax.

Prövat mot tre externa metabola profileringar av samma atleter:

| | VO2max | Tröskel | FatMax |
|---|---|---|---|
| Steg 4 med profileringens egna VO2max och VLamax | – | 301/294/374 mot 303/303/374 W | 205/207/252 mot 198/205/245 W |
| Hela kedjan, rena test (atleten utelämnad ur VLamax-datan) | −1,2 och −0,1 | −6 och −17 W | +6 och −6 W |

Mader-modellen stämmer alltså; det som skiljer är indatan. Det tredje testet
hade en för lugnt körd 6-minut, och hela kedjan missade där. Två kontroller
fångar det nu:

- **6-minuten mot hyperbolen.** Kurvan genom 3 och 12 minuter förutsäger
  6-minuten. På rena test ligger den faktiska 12–16 W över; under är ett tecken
  på pacing, och det står i resultatet.
- **Tröskel mot CP.** Två oberoende vägar till ungefär samma ställe. Hamnar
  tröskeln under 88 % av CP stämmer något i kedjan inte.

Sprinten ingår inte i CP, och insatser på 1–2 minuter används inte alls –
för långa för VLamax-modellen, för korta för hyperbolen. Saknas 6-minuten tas
effekten vid VO2max ur hyperbolen i stället. Kroppsfett och kön sparas på
testtillfället (`test_sessions.body_fat_pct`, `sex`) så att testet kan räknas om
med de värden som gällde då, och varningarna räknas om varje gång testet
öppnas. VLamax, VO2max, tröskel och FatMax följer med till passbyggaren och
AI-coachen.

## Metabol profil för löpning

Den metabola kalkylen räknar både cykel och löpning. Modellen är densamma –
Mader-modellen beskriver musklernas omsättning, inte grenen. Det som skiljer är
hur syreupptaget blir belastning: på cykel kostar en watt nästan lika mycket
syre för alla, i löpning avgör **löpekonomin** (ml/kg/km) hur fort en viss
syremängd bär. Farten vid VO2max blir VO2max delat med löpekonomin, och den
ersätter effekten vid VO2max som ände på skalan. Resten är exakt samma räkning.

Portad från `metabolic-quest`, med två rättelser:

- **Farten räknades för högt.** Quest lade laktatet som *bildas* till
  energibehovet vid varje intensitet. Under tröskeln förbränns det laktatet,
  och dess syre finns redan i syreupptaget, så det räknades två gånger. Med
  Quests standardvärden gav det tröskeln 3,70 m/s (4:30/km) i stället för 3,40
  (4:54/km).
- **Fettförbränningen steg igen ovanför tröskeln**, samma fel som i den portade
  cykelmodellen. Den klamras till noll där.

Verifierat mot en oberoende omräkning av Quests loop med rättelserna och
Coachvys konstanter: tröskel, FatMax och CarbMax inom ett beräkningssteg i tre
olika löparprofiler, och Quests eget standardfall ger 3,40 m/s med Quests
konstanter.

Två tillägg som gäller båda grenarna:

- **CarbMax** – den intensitet där kolhydratförbrukningen når 90 g/h, ungefär
  vad magen tar upp under ett lopp med blandade sockerarter. Över den töms
  förråden fortare än de går att fylla på.
- **FatMax ur platåns mitt.** Fettkurvan är platt i toppen, och med avrundade
  värden valdes alltid den lägsta intensiteten på platån – 0,05 m/s för långsamt
  i löpning. Nu tas mitten. På cykel flyttar det FatMax 0–2 W.

Löpekonomin kan fyllas i direkt eller räknas ur ett löpbandstest: syreupptaget
vid en jämn fart under tröskeln. Den kan skilja 20–30 % mellan löpare på samma
fart, så ett uppmätt värde gör mer för precisionen än något annat. VLamax ska
vara ett löpvärde – den skiljer sig mellan löpning och cykling hos samma atlet
(Quittmann-gruppen, Deutsche Sporthochschule Köln), så ett cykelvärde går inte
att flytta över.

Inte med: Quests laktatkurva i steady state (förväntat blodlaktat per fart)
och maratonprognosen ur farten vid 2,5 mmol. Kurvan prövades mot ett
löpbandstest med fjorton steg à fyra minuter och håller inte. Formeln säger att
laktatet går mot oändligheten vid tröskeln, medan det uppmätta steg jämnt från
1,4 till 3,1 mmol och sedan vidare till 6,3. Ett stegtest är ingen steady
state: fyra minuter räcker inte för att laktatet ska hinna jämvikt, så värdena
halkar efter belastningen. Ingen kombination av VLamax, elimineringskonstant
och vilolaktat gav en anpassning värd namnet – felet blev minst vid den lägsta
VLamax som prövades, vilket betyder att kurvan inte bestämmer VLamax alls.

Att skatta VLamax och löpekonomi ur ett stegtest kräver i stället en
tidssimulering av själva protokollet, steg för steg, och flera tester att pröva
den mot – helst med gasanalys, så att löpekonomi och VO2max är mätta och inte
antagna.

Samma test gav ändå ett gott tecken för modellen som den är. Med rapportens
egna VO2max och VLamax hamnade löpmodellens tröskel på 14,6 km/h, samma som
Coachvys Dmax på stegen och 4–5 % under deras LT2 (15,3). Det är samma riktning
och storlek som på cykel.

## Stegtestet med all-out-slut

Laktatstegtestet är huvudmetoden för trösklar. **LT2 är ModDmax** (Bishop m.fl.
1998) när den går att räkna ut, och det är den zonerna byggs på. Medianen av
LT2-metoderna sparas bredvid, liksom varje enskild metod.

Testet ska sluta all-out, antingen med en ramp till utmattning eller med ett
VO2max-test. Slutet sparas på testtillfället (`peak_intensity`, `vo2max`,
`peak_lactate`, `peak_heart_rate`):

- **Vmax/Wmax** skrivs in direkt eller räknas ur rampen: sista fullföljda nivån
  plus den andel av nästa som hanns med (Kuipers m.fl. 1985).
- **Uppmätt VO2max**, när testet slutade med ett VO2max-test.
- LT2 i procent av toppen, maxlaktat och maxpuls.

### VLamax ur tröskeln (medlemskap)

Mader-modellen ger en tröskel ur VO2max och VLamax. Här går räkningen åt andra
hållet: tröskeln är uppmätt (ModDmax), toppen också, och frågan är vilken
VLamax som får modellens tröskel att hamna där. Med VLamax på plats ger samma
modell FatMax och CarbMax. Allt räknas på servern och bara för medlemmar.

Det modellen egentligen bestämmer är **VLamax i förhållande till VO2max**. Ett
lägre VO2max ger en proportionellt lägre VLamax för samma tröskel, så ett
uppmätt VO2max gör siffran säkrare. Utan det skattas VO2max ur toppen med
ACSM:s ekvationer, och resultatet visas med ett spann (VO2max ±10 %, toppen
±2 %) och med vad Dmax som ankare hade gett.

Prövat på ett löpbandstest med fjorton steg à fyra minuter, där rapporten från
ett annat analysprogram angav VLamax 0,26 och VO2max 55,4:

| Ankare | VLamax |
|---|---|
| Dmax (14,6 km/h) | 0,27 |
| ModDmax (15,2 km/h) | 0,18 (spann 0,16–0,22) |

Dmax återger rapportens värde, ModDmax ger lägre. Ett test räcker inte för att
avgöra vilket ankare som stämmer bäst mot en labbmätning av VLamax. Därför
används coachens val av tröskel, ModDmax, och Dmax-värdet visas bredvid tills
fler tester har avgjort frågan.

## Medlemskap

Tre nivåer: **admin**, **bas** och **medlem**. Bas är kontot – coachen har sina
adepter, tester, planer och progression; adepten ser sina tester, pass och sin
progression. Medlemskapet (`coaches.plan` / `adepts.plan`) lägger till
verktygen:

| | Bas | Medlem |
|---|---|---|
| Metabol profil, VLamax, metabol kalkyl | – | ✓ |
| VLamax ur stegtestet | – | ✓ |
| Passbyggaren för **adepter** (egna pass) | – | ✓ |
| Community | – | ✓ |
| Bygga egna planer och dela dem (coacher) | – | ✓ |

Coacher bygger pass åt sina adepter oavsett nivå.

- **Publika sidan** visar aldrig protokollet, och ingen del av beräkningen
  följer med dit.
- **Beräkningen körs bara på servern.** `src/lib/tests/metabolic-profile.ts`
  och referensdatan importerar `server-only`, så bygget stoppar om en
  klientkomponent försöker dra in dem. Formuläret förhandsvisar via en server
  action och får bara tillbaka resultatet.
- **Utan medlemskap** syns protokollet låst, kalkylsidorna visar ett
  medlemskort i stället för kalkylen, och server actions för förhandsvisning
  och sparande svarar att funktionen ingår i medlemskapet.
- **Kolumnen kan inte ändras från appen.** En trigger stoppar alla ändringar
  av `plan` som kommer via API:t, också när coachen uppdaterar sin egen rad.
  Den ändras i SQL-editorn eller av en framtida betalningswebhook med
  service-nyckeln:

  ```sql
  update public.coaches set plan = 'medlem'
  where id = (select id from public.profiles where email = 'din@adress');
  ```

Gamla testtillfällen visas och räknas om för alla som får se dem, också om
coachens medlemskap har gått ut – det är deras data.

### Admin

En admin ser alla konton – coacher och adepter – på `/app/admin` och slår på
eller av deras medlemskap där, utan SQL. En admin räknas själv alltid som medlem.

Adminrollen ges bara i SQL-editorn – det finns ingen väg att bli admin från
appen eller API:t:

```sql
insert into public.admins (profile_id)
select id from public.profiles where email = 'din@adress';
```

Sidan läser och skriver via två funktioner i databasen,
`admin_member_overview()` och `admin_set_member_plan()`, som båda kontrollerar
`is_admin()` själva. Admin får alltså antal adepter per coach, men aldrig
läsrätt till adepternas rader. Prövat mot API:t: en vanlig coach får en tom
lista, nekas att ändra medlemskap och kan inte lägga till sig själv som admin;
utloggade nekas helt.

## Community

`/app/community` är ett slutet flöde för medlemmar – coacher och adepter med
medlemskap – och admin. Den som inte är medlem ser vad communityn ger i stället
för flödet; det hen skrivit tidigare ligger kvar. Inlägg, kommentarer och gillningar, i kanalerna
Allmänt, Löpning, Cykel, Simning och Triathlon. Författaren tar bort sina egna
inlägg och kommentarer; admin tar bort vad som helst.

**Delning.** Ett pass eller testresultat läggs i inlägget som en
ögonblicksbild, byggd på servern ur det författaren själv får läsa. Andra ser
exakt det som delades men får ingen läsrätt till passet eller testet. Pass
visas i procent av tröskeln, inte i atletens watt eller tempo, så de går att
använda för vem som helst. Testresultat delar bara adepten själv – coachen ser
sina adepters tester, men att lägga ut dem är adeptens beslut.

**Namn men inte e-post.** Medlemmarna läser inte varandras profiler; flödet
och kommentarerna hämtas via `community_feed` och `community_post_comments`,
som ger namn och roll och inget mer.

### Adepter kopplas till sin coach

1. Coachen lägger till adepten med e-post, och adepten registrerar sig sedan
   med samma adress: kontot tar över coachens adeptrad direkt, med allt coachen
   registrerat. Förutsätter att Supabase kräver e-postbekräftelse (standard),
   annars kan den som registrerar sig med någon annans adress ta över raden.
2. Adepten har redan ett konto: adepten ser en inbjudan på översikten och i
   communityn och tackar ja själv. Det adepten loggat flyttas med – också
   tävlingarna, och säsongsplanen om coachen inte redan gjort en.

Inbjudningarna matchas mot den **bekräftade** adressen i Supabase Auth, inte
mot `profiles.email`. Tidigare gick profilens e-post att ändra från appen, så
ett adeptkonto kunde byta den till någon annans adress och tacka ja till den
personens inbjudan – och ta över adeptraden med allt coachen registrerat.
Migrationen `20260930090000_season_and_consent.sql` stänger det: roll och
e-post på profilen ändras bara av databasen, och e-posten följer kontots när
den byts i Auth.

Kopplingen – vilken coach och vilket konto en adeptrad hör till – ändras bara
av de här två vägarna. Tidigare fick en adept uppdatera hela sin egen rad,
också vilken coach den pekar på, och en coach kunde peka en adeptrad mot vilket
konto som helst. En trigger stoppar nu båda. Samma sak för `adepts.plan`:
adepter kan ha medlemskap som coacher, och det sätts bara av admin.

Rättat samtidigt: sessionen hämtade den inloggade adeptens rad med `id` i
stället för `profile_id`, så inloggade adepter fick aldrig sin egen rad.

## Progression

`/app/progression` visar en adepts tester över tid – coachen väljer adept,
adepten ser sin egen. En gren i taget: flikarna överst visar cykel, löpning
och simning med antalet tester, och under dem vad som finns att se i den
valda grenen – **Översikt** (fyra nyckeltal med förändringen sedan
föregående testdag, och trösklarna över tid), **Laktatkurvor**, **Fartprofil
och lopp** (löpning), **Metabol profil** (cykel), **Syreupptag** och **Alla
värden** i grupper.

**Metabol profil** samlar varje cykeltest som ger VO2max och VLamax – den
metabola profilen och stegtestet med medlemsdelen – omräknade ur rådatan med
dagens modell. Välj ett test för dess laktatbalans, bränsle och karta; kartan
visar hela spåret. En tabell visar VO2max, VLamax, tröskel, FatMax, fett vid
FatMax och CarbMax per test, och *Samma effekt, två tester* läser båda
kurvorna vid det förra testets FatMax: där syns en bättre fettförbränning även
när FatMax inte flyttat sig. Valet
ligger i adressen (`?gren=lopning&vy=fart`), så varje vy går att länka.

Varje tidslinje har från tre tester en svag streckad **trendlinje** (minsta
kvadrat över tid) och en kort kommentar: förändring per år, om det har planat
ut (de tre senaste inom 2 %), om senaste testet ligger klart över eller under
linjen, och om spridningen gör trenden osäker. Översikten får en **kort
analys** ur tidslinjerna: tröskelns och VO2max förändring, vad kombinationen
säger – tröskeln upp utan VO2max betyder utnyttjandegrad, VO2max upp utan
tröskeln betyder att tröskelarbete har mest att ge – och VLamax och FatMax.
Samspelet tolkas bara när serierna täcker ungefär samma period. Allt är
regelbaserat, så samma tester ger alltid samma text.

- **Laktatkurvor mot varandra.** Välj alla tester eller några. Det senaste
  valda är utgångspunkten och det näst senaste vad det jämförs med: LT1, LT2
  (ModDmax), belastning vid 2 och 4 mmol, och laktatet vid den tidigare
  tröskeln – samma belastning, lägre laktat är framsteg. Samma jämförelse finns
  bakom en knapp på adeptens flik Testtillfällen.
- **Varje värde som egen tidslinje** – LT1, LT2, 4 mmol, CP, W′, CS, FTP,
  Wmax, VO2max, VLamax, FatMax, VDOT – med förändringen sedan första testet. Egen
  skala per värde; VLamax visas utan bra/dåligt-färg eftersom rätt riktning
  beror på målet.
- **Samma metoder för alla tester.** Trösklarna räknas om ur rådatan vid
  visning, så ett test från 2023 jämförs med samma metoder som ett från i dag.
  Knappen *Räkna om med dagens metoder* skriver om de sparade värdena också.
- **Äldre tester med få steg.** Ett stegtest med tre steg räcker inte för
  kurvanpassningen, men sparas ändå och får 2 och 4 mmol lästa linjärt mellan
  stegen. Testa gärna gamla rapporter från andra testare: skriv in watt,
  laktat och puls med datumet testet gjordes.

### Insatser ur cykeldatorn och löparklockan

Testerna kan hämta insatserna ur passets **.fit-fil** – Garmin, Wahoo, Coros,
Polar, Suunto, Hammerhead, Zwift. Välj en fil per testdag. För varje längd
letas den insats upp som atleten faktiskt körde eller sprang, med snitt- och
maxpuls och dagen den gjordes.

| Protokoll | Hittar |
|---|---|
| CP-test, metabol profil | sprint 20 s, 3, 5–6, 12 och 20 min – effekt |
| 5 min, 6 min, FTP 20 | insatsen – effekt |
| Critical speed, tidtagna distanser | hela insatser 2–5, 5–10 och 10–20 min – tid och sträcka (1 200/2 400/3 600 m eller 3/6/12 min) |
| Critical speed, 3 och 5 min | 3- och 5-minuterslöpningen – sträcka |
| Critical speed, 3 min all-out | insatsen, delad var 30:e sekund med sträckan hittills |

I löpningen används klockans egen sträcka (farten summerad när sträcka
saknas). Insatsen ska dessutom rymmas i spannet som helhet: en löpning på 3:40
blir ingen "3-minutersinsats".

- **Riktiga insatser, inte bara bästa fönstret.** De bästa 6 minuterna i ett
  pass med en 12-minutersinsats ligger mitt i 12-minuten. En insats räknas
  bara när effekten före och efter är klart lägre, kanterna ligger på
  insatsens nivå, ingen minut i den faller under 75 % av snittet, och den är
  minst 90 % av det bästa passet har på samma längd. Hittas ingen visas bästa
  fönstret med en varning, ovalt.
- **Filen lämnar aldrig webbläsaren.** Den tolkas i webbläsaren
  (fit-file-parser, MIT) och bara tid, effekt och puls används – GPS-spåret
  läses aldrig. Garmins egen FIT SDK används inte: dess licens förbjuder att
  koden görs tillgänglig för tredje part, vilket en webbapp gör.
- **Ett datum per insats.** Sprint och 6 min på torsdagen, 3 och 12 min på
  tisdagen. Den rullande CP-modellen räknar med insatsens egen dag.

Prövat mot en Garmin-fil med 3- och 12-minutersinsats: 574 W (puls 174/184)
och 404 W (177/185), samma som varven i Garmin Connect. 5–6 min, sprint och
20 min hittades korrekt inte som egna insatser. Löpningen är prövad på
syntetiska klockfiler (1 200/2 400/3 600 m på bana, 3 + 5 min, 3 min
all-out): rätt insatser, sträckor på metern, och rätt dag när filerna blandas.

**Adepter som är medlemmar** registrerar egna tester, också ur filer. De tar
bort de tester de själva registrerat, inte coachens.

### VO2max och utnyttjandegrad

VO2max skattas med ekvationen som hör till insatsen:

| Insats | Ekvation |
|---|---|
| 5 min all-out | Sitko m.fl. 2022: 16,6 + 8,87 · W/kg |
| 6 min all-out (eller hyperbolens 6-minut) | ACSM: 10,8 · W/kg + 7 |
| Rampens topp (Wmax) | Hawley & Noakes 1992: (0,01141 · W + 0,435) l/min |

Uppmätt VO2max går alltid före. Tidigare skattades VO2max ur CP, som ligger
långt under effekten vid VO2max – 5 min på 465 W vid 81 kg gav 57 i stället för
67. Prövat mot ett uppmätt 77,0: Hawley & Noakes ur rampens topp gav 73,4,
ACSM 71,3.

**Utnyttjandegraden** samlar alla trösklar adepten har, oavsett vilket test
de kom ur: FatMax, LT1, CarbMax, LT2, anaerob tröskel (Mader), tröskelfart,
FTP, 4 mmol, CP och CS. Varje markör tas ur det senaste testet som har den och
räknas mot det VO2max som ligger närmast det testet i tid. Överst står alla på
en gemensam skala; chips slår av markörer som inte är relevanta, och valet
sparas i webbläsaren. FatMax jämförs med 50–70 %, LT1 med 65–75 %, och LT2,
anaerob tröskel, FTP, 4 mmol och CP med 75–90 %.

Den är syreupptaget vid tröskeln (ACSM) i procent av VO2max,
räknat i absoluta tal så att olika vikt vid olika tester inte stör. Ett
laktattest utan eget VO2max lånar det närmaste i tid från ett annat test i
samma gren. Progressionen visar LT1, LT2 och CP i procent av VO2max mot
referensspannen LT1 65–75 % och LT2 75–90 %, plus LT1 i procent av LT2 – och
varje utnyttjandegrad som en egen tidslinje.

**Vad det säger.** Under markörerna står en diagnos ur den nyaste
tröskelmarkören (LT2, anaerob tröskel, CP, CS, FTP, tröskelfart eller 4 mmol;
vid samma dag i den ordningen): under 75 % av VO2max begränsar utnyttjandet
– tröskel, sweet spot och lugn mängd flyttar den, och en hög VLamax drar ned
den – från 85 % begränsar motorn, och däremellan är de i balans. Ett skattat
VO2max får en reservation, eftersom felet slår igenom på procenten
(`utilisationDiagnosis` i `src/lib/tests/progression.ts`). Det är filosofins
profil A och B (avsnitt 8) som en hypotes att pröva, inte ett recept.

## Mål och referens

Fliken **Mål och referens** under Progression jämför adepten med vedertagen
data och med sin målsättning – aldrig med andra adepter. Tre kort, alla med
samma grafform (`src/components/benchmarks/level-chart.tsx`): nivåerna ligger
på samma höjd i alla kolumner, så att formen på adeptens linje blir det man
läser – en topp där adepten är stark, en dal där mest finns kvar.

### Effektprofil mot Allen & Coggan

Bästa effekt per kilo över 5 s, 1 min, 5 min, 20 min och vid tröskeln, ur
träningen i vald period (90 dagar, 12 månader eller allt), placerad i Allen &
Coggans tabell ur *Training and Racing with a Power Meter* – för män eller
kvinnor efter adeptprofilen (`src/lib/benchmarks/coggan.ts`). Varje kategoris
nedre gräns används, så att ett värde hamnar i exakt en av de åtta kategorierna
från Otränad till Världsklass. 20 minuter jämförs mot tröskelns gränser delade
med 0,95. Tröskeln är det högsta av FTP ur ett test i perioden, bästa timmen
och 95 % av bästa 20 minuterna. Vikten tas från senaste testet med vikt.

Texten säger var adepten är starkast och svagast mot tabellen och vilken form
profilen har – sprinter, förföljare, tempo och klättring, eller tröskeln efter
syreupptaget – med vad det brukar betyda för träningen. Två förbehåll går före
tolkningen: längder som färre än tre pass bär, och en träningskurva som ligger
långt under FTP ur testet. I det senare fallet har passen inte varit maximala,
och formen läses inte alls. Kortet finns också på Lopp och aktiviteter.

### Metabol profil mot referensnivåer

Senaste testvärdet för VO2max, effekt vid VO2max, VLamax, sprint 20 s, CP,
tröskeln (LT2), FatMax och utnyttjandegraden vid LT2, mot referensgrupper –
förvalt Motionär, Ambitiös och Elit för män och kvinnor
(`src/lib/benchmarks/reference-levels.ts`). Watt räknas per kilo med vikten
från samma test. För VLamax, som är lägre hos uthålliga elitatleter, räknas
riktningen ur grupperna, så att uppåt alltid är mot högre nivå.

Det finns ingen publicerad standardtabell för de här måtten som Coggans för
effekt. Utgångsvärdena är därför Coachvys egna, satta ur de spann som brukar
anges för uthållighetsinriktade cyklister, och märkta så i gränssnittet.
Coachen byter dem under **Inställningar → Referensnivåer**: värden per mått och
kön, namn, ordning och upp till fem grupper – till exempel en för svensk elit
ur egna labbdata. De sparas som JSON på coachraden
(`coaches.reference_levels`), kontrolleras när de läses, och adepterna ser
samma nivåer som sin coach.

### Gap mot målet

Coachen sätter en **målnivå** per adept – en av referensgrupperna
(`adepts.target_level`). Gapet räknas mått för mått som andel av målvärdet, åt
det håll som är bättre (`src/lib/benchmarks/gap.ts`), sorterat med störst
avstånd först. Tolkningen följer hur en metabol profil brukar läsas: motorn
(VO2max) mot hur stor del av den tröskeln utnyttjar, en hög VLamax som drar ned
tröskeln och fettförbränningen, FatMax för bränsleekonomin och sprinten.

**Tävlingsmålen** – de kommande tävlingarna i säsongsplanen, A först – tolkas
ur distans och mål i fri text, som "315 km" och "under 9 timmar", "Halvmaraton"
och "sub 1:29:30" (`src/lib/benchmarks/race-goal.ts`). "2:59" kan vara timmar
eller minuter; det som ger en rimlig fart för grenen väljs.

- **Löpning** jämförs mot prognosen ur testerna: adeptens egen fartkurva och
  VDOT. Marginalen, eller hur mycket snabbare fart målet kräver och per vecka
  fram till loppet.
- **Cykling** har ingen sådan prognos – farten beror på bana, vind och klunga.
  I stället räknas effekten målet kräver solo på platt väg (CdA 0,32 i
  underdelen, 0,25 i tempoposition för tempolopp, Crr 0,0033, 9,5 kg cykel och
  utrustning) och läggs mot vad som brukar gå att hålla: hela FTP i en timme och
  omkring 11 % mindre per fördubblad tid – ca 0,89 för 2 h, 0,78 för 4 h och
  0,65 för 9 h. En grov tumregel som stämmer med vanliga IF-nivåer, och
  texten säger att klunga, backar och vind inte räknas.

Samma gap, effektprofil och tävlingsmål går med i AI-coachens underlag
(`src/lib/benchmarks/summary.ts`), så att svaren bygger på samma tal som
coachen ser.

## Tempo och fart i resultat och zoner

Testerna räknar i fart, men visar det atleten känner igen:

- **Löpning** – tempo per km, med farten i km/h bredvid.
- **Simning** – tid per 100 m. CS heter CSS, och zonerna står i tempo.
- **Cykel** – fart på plan väg ur watten, för trösklarna och varje zon.
  Position (CdA 0,23–0,40), däck (Crr 0,0025–0,0070), atletens vikt och
  cykelns vikt går att välja; position och däck minns webbläsaren.

Cykelfarten är portad från Bike-Power-Speed-Calculator-App: effekten vid
hjulet (97,5 %) mot rull- och luftmotstånd, löst med bisektion. Originalet
räknade lufttätheten som 1,225 · 273/(273 + T), men 1,225 kg/m³ gäller vid
15 °C – vid 20 °C blev luften 5 % för tunn. Här är det 1,225 ·
288,15/(273,15 + T). 250 W i nedre styret vid 75 kg blir 37,5 km/h.

## Diagram, pulszoner och intervallzoner på testsidan

Ur `metabolic-navigator` kom idéerna, inte räkningen: dess motor är ingen
Mader-modell utan kurvanpassning på tre atleter (tröskeln som 92 − 24 ·
VLamax procent av VO2max-effekten, W′ som 28 000 · VLamax joule). Diagrammen
här ritas med Coachvys Mader-modell ur testets egna VO2max och VLamax.

- **Metabol profil** – för den metabola profilen och stegtestet med VLamax:
  *Laktatbalans* (produktion mot förbränning, tröskeln där de möts),
  *Bränsle* (fett och kolhydrat i g/h, med FatMax och CarbMax markerade) och
  *Metabol karta* – VO2max mot VLamax med navigatorns cykeltyper som
  områden och adeptens tidigare tester som ett spår. Kurvan räknas på
  servern; webbläsaren får bara punkterna.
- **Bränslet i ett diagram med två axlar** – kolhydrat till vänster, fett
  till höger, eftersom fettet ligger på tiotals gram i timmen och
  kolhydraten på hundratals. Med två skalor säger linjernas korsning
  ingenting, så den verkliga *crossover*-punkten – där fett och kolhydrat
  ger lika mycket energi (9,5 respektive 4,1 kcal/g) – räknas fram och
  markeras. Banden runt kurvorna är samma modell med VLamax ±0,04, och
  tooltipen visar g/h och kcal/h.
- **Syreupptaget i laktatdiagrammet** – VO2 i ml/min på vänster axel,
  laktatproduktion och -förbränning till höger.
- **Bränsle per zon** – fett och kolhydrat vid zonens mitt, i zontabellen.
- **Samma sak i kalkylen** – Kalkyler → Metabol profil har samma sektion,
  karta (cykel) och zontabell med modellens puls, fett och kolhydrat per zon.
- **Kroppsfett ur BMI** – i VLamax-kalkylen och testformuläret, hopfällt:
  Deurenberg m.fl. (1991), 1,20 · BMI + 0,23 · ålder − 10,8 · kön − 5,4, med
  fettfri massa och ett spann på ±4 procentenheter. BMI skiljer inte muskler
  från fett, så för tränade atleter blir det för högt. Känsligheten är låg:
  94 kg och 780 W ger VLamax 0,45 vid 18 % och 0,48 vid 22 % – mindre än
  modellens eget fel, ±0,04.
- **Puls per zon** – ur stegtestets egen pulskurva vid zonernas gränser,
  förlängd linjärt högst 30 % utanför stegen och aldrig över maxpulsen.
  Utan stegtest: Friels zoner ur tröskelpulsen (5 km, 20 minuter, lopp och
  nu också FTP-testet med puls). Procent av maxpuls används inte.
- **Intervallzoner** – mål för åtta vanliga serier, från 10 × 30 s till
  3 × 12 min, ur CP och W′ (CS och D′ i löpning och simning). Målet är den
  högsta nivå där W′bal aldrig går under 10 % genom serien, med Skibas
  återhämtning från 2012 på cykeln – differentialformen återhämtar för fort
  (Bartram 2018). CP 280 W och W′ 18 kJ ger 10 × 30 s på 126 %, 5 × 3 min
  på 110 % och 3 × 12 min på 104 % av CP.
- **Effekt och tid** – CP-modellen över 2–20 minuter med testets insatser
  som punkter; en punkt under linjen är en insats som inte var maximal.

## LSCT – trötthet och form varje vecka

Lamberts och Lamberts submaximala cykeltest (Lamberts m.fl. 2011) är ett eget
testprotokoll, `lsct`: 6 min vid 60 % av maxpuls, 6 vid 80 %, 3 vid 90 % och
90 s sittande utan att trampa. Det tröttar inte och går att köra varje vecka,
som uppvärmning eller som ett eget kort pass. Filosofin beskriver det i
avsnitt 21.

- **Fasta rader.** Protokollet har namngivna rader – steg 1–3 och vilan – i
  stället för numrerade insatser (`rowLabels` i `protocols.ts`). Steg 1–3 tar
  snitteffekt och snittpuls utan första minuten, tiden till målpulsen och RPE
  1–10; vilan tar pulsen efter 60 s. I protokoll med fasta rader räcker
  pulsen för att en rad ska räknas, och RPE sparas i `test_efforts.rpe`.
- **Värdena** (`src/lib/tests/lsct.ts`): effekten i varje steg, effekt per
  pulsslag i steg 3, pulsåterhämtningen (pulsen i steg 3 minus pulsen efter
  60 s – pulsen i steg 3 styrs mot 90 % och är därför också slutpulsen), RPE i
  steg 2 och tiden till 90 %. Över en minut till 90 % ger en varning direkt.
- **Mot normen.** Testsidan jämför med medelvärdet av de senaste, högst sex,
  testen före. Effekt och återhämtning avviker när ändringen är större än två
  standardavvikelser i baslinjen, men aldrig mindre än 4 % respektive 4 slag;
  RPE när den ligger en poäng över normen. Normen räknas från tre tidigare
  test. Flera avvikelser samtidigt ger "lugnt före nästa kvalitetspass", en
  ensam "bevaka", och ett ensamt lyft i effekt med i övrigt normala signaler
  räknas som bättre form.
- **Inte en maxinsats.** LSCT-stegen räknas aldrig in i den rullande CP-modellen.

Passbiblioteket har LSCT som cykelpass i tre nivåer: testet ensamt, med 30
eller med 60 minuter lugnt efteråt. Effekten i strukturen är bara ett
riktvärde – testet styrs på puls, i fritt läge och inte ERG.

## Styrkeloggen

Adepterna planerar ofta i TrainingPeaks och skrev styrkan som en kommentar
där: "FB 4x8 50 kg, RM 4x8 70 kg, BS 5x5 45 kg. Lats, armhävningar, vadlyft
och Deadbugg". `/app/styrka` ersätter kommentaren. Adepten loggar passet i
Coachvy, och både hon och coachen följer progressionen per övning. Coachen
väljer adept överst och kan också logga och rätta.

- **Skriv som du brukar.** Raden tolkas (`parseStrengthText` i
  `src/lib/strength/strength.ts`) till övningar med set, repetitioner, per ben
  och vikt, och läggs i en lista som går att rätta innan passet sparas. Kända
  förkortningar och namn – FB frontböj, RM/RDL rumänsk marklyft, BS bulgarisk
  splitböj, KB knäböj, ML marklyft, lats, vadlyft, deadbugg med flera – blir
  samma övning varje gång; en okänd övning sparas med adeptens namn. Korta
  förkortningar räknas bara som hela namnet, så "rm" i "armhävningar" är
  ingen marklyft. Decimalkomma i vikten delar inte raden.
- **Som förra gången** fyller i det senaste passets övningar.
- **Adeptens översikt** har ett Styrka-kort med senaste passet, antal pass
  den här veckan och "Logga styrkepass", så att loggen ligger ett klick bort
  efter passet.
- **Progressionen** visar per övning det senaste passets tyngsta set och ett
  skattat 1RM (Epley), så att 3×10 på 40 kg och 4×8 på 50 kg går att jämföra,
  med förändringen sedan första passet de senaste sexton veckorna och en
  kurva. Övningar utan vikt räknas som gjorda. Pass per vecka de senaste åtta
  veckorna står överst – filosofin (avsnitt 20) vill två till tre i
  grundperioden och ett för att behålla.
- **AI-coachen** får antal pass per vecka och de viktade övningarna nu mot för
  åtta veckor sedan.

Passen ligger i `strength_sessions` (`20261020120000_strength_log.sql`) med
övningarna som jsonb, och samma åtkomst som incheckningarna: adepten och
hennes coach läser och skriver.

## Simning

CSS-testet (två eller fler distanser, t.ex. 200, 400 och 800 m) ger CSS i
tempo per 100 m, D′, simprofilen och simzonerna. Portat från
`swim-speed-calculator-pro`:

- **Zonerna** som andel av CSS – zon 4, tröskel/CSS, på 97–102 % – med tempo
  per 100, 50 och 25 m.
- **Simprofilen**: utmattningsexponenten ur testerna och fart-tapp per
  dubblad distans. Under 1,05 *dieselmotor*, över 1,09 *bensinmotor*,
  däremellan balanserad – originalets gränser.
- **Loppprognos** för supersprint till maraton sim, från det längsta testet
  med simmarens egen exponent, med referenserna 1,03, 1,04 och 1,06 och med
  CSS-modellen där den gäller.
- **Red Mist-cykler**: tiden per 50 m från CSS och uppåt, en sekund i taget.

Tre saker rättades. **D′** räknades som (snittfart − CSS) · snittid, vilket
inte är linjens skärning: 200/400/800 m på 2:30, 5:15 och 11:00 gav 36,7 m i
stället för 26,5. **SDI** var snabbaste farten delad med den långsammaste och
användes som exponent i prognosen, men en fartkvot beror på vilka distanser
som simmats – samma simmare fick 1,05 med 200 + 400 m och 1,10 med 200 +
800 m. Den anpassade exponenten blir 1,070 respektive 1,069. **Drop-off** i
procent berodde på samma sätt på distanserna; fart-tapp per dubblad distans
gör det inte.

### Simfart i passraden

Simpass skrivs som tillägg till CSS i sekunder per 100 m, inte i procent
(träningsfilosofin, avsnitt 27): `400 m CSS+15; 8x(200 m CSS+8-15 + 20 s vila);
200 m CSS+20`. `CSS-1-+3` går från en sekund snabbare till tre långsammare.
`@IM` och `@703` är adeptens tävlingsfart för Ironman och 70.3, och `@IM-2`
två sekunder snabbare. Vila vid väggen skrivs `20 s vila`, utan mål
(`src/lib/workouts/swim-pace.ts`).

Ett tillägg i sekunder är inte samma andel av farten för alla simmare, så
raden räknas om mot adeptens egen CSS när passet läggs på adepten
(`toAdeptWorkout`). I biblioteket och förhandsvisningen räknas den mot en
nominell CSS på 1:45. Tävlingsfarten är den som står på adeptens profil
(`adept_profiles.swim_im_pace`, `swim_703_pace`,
`20261124090000_swim_race_paces.sql`). Står ingen där används prognosen ur
det senaste simtestet, simmarens egen kurva till 1 900 och 3 800 m
(`swimRacePaces`, `src/lib/adepts/swim-paces.ts`), så farten följer med när
ett nytt test läggs in. Profilformuläret visar testets fart vid fälten. Ett
pass med `@IM` går inte att lägga på en adept utan någon av dem. Pass som
redan ligger i kalendern behåller farten de fick när de lades in.

### Simpassen i passbiblioteket

Biblioteket har Alexanders simsystem som delade pass
(`src/lib/session-library/atlas/swimming.ts`): åtta passfamiljer – Smooth
Criminal, CSS Climber, Aerobic Builder, Threshold Tango, Red Mist, Power Flow,
Long Distance och Open Water Groove – i en Base-, en Build- och en
Race-variant, plus CSS-testet 400 + 200 m, ett återhämtningspass och två pass
för toppningen. Varianterna har fyra nivåer, A–D som planerna, där A är fyra
simpass i veckan och D två; i simsystemets material heter de 4–1. Testerna
kontrollräknar varje nivås totaldistans mot simsystemets reviderade tabell.

Ett pass i biblioteket har nu inga, tre eller fyra nivåer
(`20261124100000_session_library_four_levels.sql`). Race-passen står i
Ironmanfart, `@IM`; mot 70.3 skrivs samma rad med `@703`.

De färdiga passen läses in under Admin → Färdiga pass
(`src/lib/session-library/atlas/import-actions.ts`), med admin som ägare och
delade med alla coacher. Ett pass med samma namn och gren hoppas över, så
inläsningen går att köra igen när atlasen växer.

## Löptester och fartprofil

Tre löptester som registreras varv för varv – en rad per kilometer eller
varv, med tid, sträcka och puls. Summan av varven är testet; varven är
underlaget för pacinganalysen.

| Test | Genomförande | Ger |
|---|---|---|
| 5 km-test | 5 km så fort som möjligt, bana eller plan väg | VDOT, tröskelfart, tröskelpuls, zoner, prognoser, pacing |
| 20 minuters löptest | Så långt som möjligt på 20 minuter | samma |
| Lopp eller tidlopp | Ett lopp på valfri distans; en rad med sträcka och sluttid (h:mm:ss) räcker | samma – pacing bara med varv |

- **VDOT** (Daniels & Gilbert): loppets syrekostnad delad med den andel av
  VO2max som går att hålla så länge. Ett prestationsmått, inte ett uppmätt
  VO2max. Gäller för insatser på 3:30 till 4 timmar.
- **Tröskelfart** är Daniels T-tempo: farten som kostar 88 % av VDOT. Zonerna
  räknas ur den, och passbyggaren använder den när det saknas CS och LT2.
- **Tröskelpuls**: 95 % av snittpulsen när testet tar 15–30 minuter.
- **Prognoser** ur VDOT, och ur CS och D′ när adepten har ett CS-test. CS-
  modellen gäller ungefär 2–20 minuter; prognoser utanför markeras.
- **Pacing** ur varven: halvornas tider, fartvariationen mellan varven och
  första och sista varvet mot snittet. Utfallet blir Jämn, Negativ split,
  Positiv split, För hård start eller Ojämn. Gick starten för hårt säger
  texten det – resultatet är då snarare ett golv än ett tak.

Ur klockfilen hittar 5 km-testet de snabbaste 5 km i passet och delar dem i
kilometervarv där klockans sträcka passerar varje kilometer. 20-minuterstestet
tar 20-minutersinsatsen med kilometervarv och sista biten. Varven och
pacingen syns i förhandsvisningen innan något fylls i. Prövat på syntetiska
klockfiler: ett 5 km på 19:18 med stigande puls blev fem kilometervarv och
positiv split på 2,3 %; ett långpass snabbaste 5 km flaggades som att det
inte var någon insats; 20 minuter gav 5 220 m i fem varv plus 220 m.

Kontrollerat mot Daniels tabeller: 5 km på 20:00 ger VDOT 49,8, och VDOT 50
ger 10 km på 41:20 (tabell 41:21), maraton på 3:10:40 (3:10:49) och
tröskelfart 4:15/km.

### Fartprofilen

Progressionen visar löpares egen kurva: varje maximal insats – CS-test, 5 km,
20 minuter, lopp – är en punkt, och bästa insatsen per durationsband det
senaste året (räknat från den senaste insatsen) bygger kurvan.

- **Utmattningsexponenten** b i T = a·D^b. Riegel satte 1,06 ur tiotusentals
  lopp. Som ett tal en adept förstår: **fart-tapp per dubblad distans**,
  1 − 2^(1−b) – med 1,06 ungefär 4 %. Under 1,04 är profilen *uthållig*,
  över 1,08 *snabbhetsbetonad*, däremellan *balanserad*. Med bara en distans
  används Riegels 1,06.
- **CS och D′** ur punkterna på 2–20 minuter, och **bästa VDOT**.
- **Prognoser i tre kolumner** – egen kurva, VDOT, CS och D′. Där de skiljer
  sig mycket saknas oftast ett test på en distans nära loppet.
- Diagrammet visar fart mot tid på logaritmisk tidsaxel, med CS-kurvan över
  2–20 minuter och de insatser kurvan bygger på.

### Tävlingsplan

Distans, måltid (tomt = den egna kurvans prognos), varvlängd och strategi –
jämn, negativ eller positiv split på 1–6 %. Planen ger tid, tempo och
sammanlagd tid per varv.

- **Sluttiden ligger fast.** Det är halvornas tider som skiljer x %:
  T₁ = T / (2 + s), T₂ = T₁·(1 + s).
- **D′ som budget.** Allt över CS kostar (v − CS)·t, och varvtabellen visar
  D′ kvar. Återhämtning under CS räknas inte – i ett lopp är den liten, och en
  plan som bara håller tack vare den är för tunn.
- Utan återhämtning är den snabbaste sluttid som håller (D − D′) / CS, hur
  farten än fördelas, och jämn fart är den fördelning som når den. Tömmer en
  plan D′ säger noten därför vilket det är: måltiden är för snabb (och vilken
  tid som håller), eller fördelningen för ojämn.
- På maraton jämförs snittfarten med CS: maratonlöpare håller i snitt 85 %
  av sin CS, snabbare löpare en högre andel (Smyth & Muniz-Pumares 2020).

Prövat i webbläsaren på en testadept med 3- och 12-minutersinsats, 5 km,
20 minuter och ett halvmaraton: exponent 1,094 (6,3 % per dubblad distans),
CS 4:01/km och D′ 180 m. Ett 5 km på 19:00 tömmer D′ efter 3,3 km, och 19:22
är den snabbaste tiden som håller.

I tidslinjerna följs VDOT och fartvariationen **per test** – 5 km-test mot
5 km-test, lopp mot lopp. I samma linje skulle en snabbhetsbetonad löpare som
springer ett halvmaraton efter ett 5 km-test se ut att gå bakåt, fast det är
profilen som syns. Tröskelfarten får ingen egen tidslinje: den är 88 % av
VDOT.

### Ur de tidigare projekten

| Projekt | Taget | Rättat |
|---|---|---|
| runner-performance-calculator | Utmattningsexponenten ur flera lopp och tolkningen kring 1,06 | `GPT_APP.py` räknade Daniels ekvation med km/h i stället för m/min och utan andelen av VO2max – 5 km på 20:00 gav VO2max −1,8 |
| running-calculators | CS och D′ ur tidlopp och 3 min all-out | Rättat redan när testprotokollen byggdes: loppprognosen var t = d/CS − D′/CS² (fel enhet; rätt är (d − D′)/CS) – 5 km 36 s för långsamt vid CS 4,2 m/s och D′ 200 m – och 3-minuterstestets D′ räknades som (toppfart − slutfart)·180 s i stället för sträckan över CS |
| runner-metrics-calculator | VDOT, prognoser, splits | Tempoformlerna ur VDOT (`vdot^−0,71` med flera) ger 0,4 s/km och anropades aldrig – inte portade. Splitsens progression flyttade sluttiden när start och slut skilde olika mycket |

`lindblom-performance-hub` är marknadssajten och hade inga löptester att
porta.

## Passbyggare

`/app/pass` bygger ett enskilt pass ur en mening: *"tröskelpass, 4×8 min,
under 75 minuter"*. Passet byggs mot adeptens mätta tröskel – FTP, CP eller,
när bara laktattester finns, LT2.

**W′bal är ett val.** Kryssa i *Bygg mot W′bal* för pass som handlar om den
anaeroba reserven – VO2max-intervaller, lopp med attacker, banan. Då räknas
passet igenom mot reserven och grafen visar var den bottnar. Annars byggs
passet efter coachens och atletens mål utan att reserven styr.

**Adepter som är medlemmar** bygger egna pass mot sina egna tester och sparar
dem bland sina pass. De får ta bort de pass de själva byggt, inte coachens.

**Målen är procent, aldrig watt.** Ett steg sparas som en andel av en referens
— FTP för cykel, critical speed för löpning, CSS för simning. Ett pass på 105 %
av tröskeln är samma träning i februari och i juli; ett pass på 285 W är det
inte. När adepten testar om följer passet med. För löpning och simning är
referensen alltid en **fart**, aldrig ett tempo: 110 % av ett tempo är
långsammare, och den inversionen är precis den sortens detalj som tyst blir fel
i ett genererat pass. Tempo räknas fram vid visning.

**Underlaget kommer ur testtillfällena**, inte ur prompten. CP och W′ (eller CS
och D′) hämtas på servern, med den rullande modellen före det senaste hela
testet — slår adepten sitt 3-minutersbästa i ett intervallpass flyttas kurvan
direkt, och nästa pass byggs mot det nya talet. Saknas ett värde byggs passet
ändå, men vad som saknas står i motiveringen i stället för att gissas.

### W′bal

Grafen under profilen är den anaeroba reserven, sekund för sekund, enligt
differentialformen (Skiba, Clarke, Vanhatalo & Jones 2014):

```
över CP:   dW′bal/dt = −(P − CP)
under CP:  dW′bal/dt =  (CP − P) · (W′ − W′bal) / W′
```

Raden över CP är den hyperboliska modellen skriven som en derivata — vid
konstant effekt tar reserven slut efter W′/(P − CP) sekunder, precis som
t = W′/(P − CP) säger. Raden under CP gör återhämtningen exponentiell med
tidskonstanten τ = W′/(CP − P): ju längre under tröskeln vilan ligger, desto
snabbare fylls reserven på. Samma ekvationer gäller löpning och simning med CS
i stället för CP och D′ (meter) i stället för W′ (joule).

Två förbehåll står i koden och ett av dem även i gränssnittet:
differentialformen återhämtar snabbare än integralmodellen från 2012, och
Bartram m.fl. (2018) fann att den går för fort för elitcyklister. Kurvan ska
läsas som "det här passet ligger på gränsen", inte som en utsaga om sekunden.
Och den förutsätter att atleten träffar målen — ett pass är en plan, inte en
fil från en mätare.

Har passet tre eller fler intervaller på högst en minut över tröskeln står en
rad till under grafen: efter snabb tömning fylls reserven fortare än modellen
räknar med (Caen m.fl. 2021, Welburn m.fl. 2026), så en tom reserv i ett 30/15
betyder inte att passet är omöjligt.

**Intervalleffekt ur W′.** I byggaren, för cykling, räknar ett kort fram
effekten för en serie – antal, längd, vila och hur mycket av W′ som ska vara
kvar efter sista intervallen – med samma modell som grafen
(`intervalTarget` i `src/lib/workouts/balance.ts`). Filosofin sätter
VO₂max-intervaller ur CP och W′ i stället för en fast procent av FTP
(avsnitt 25). Bredvid står tumregeln W′/t, effekten över CP som räcker en
enda intervall. På aktivitetssidan får ett pass klassat som lugnt en rad i
analysen när arbetet över tröskeln motsvarar tre W′ eller mer.

**Två paneler, inte två y-axlar.** Profilen och W′bal ligger under varandra med
samma tidsaxel och samma marginaler i stället för i samma ruta. Två axlar i en
ruta låter läsaren jämföra två storheter som inte är jämförbara, och var
kurvorna korsar varandra styrs då av vilken skala någon råkade välja. Under
varandra betyder avståndet mellan kurvorna ingenting, vilket är sanningen.

### Vad som faktiskt går att ändra

Varje längd och varje mål i tabellen är ett fält. Ändrar du ett varv från fem
till fyra räknas grafen och W′bal om direkt, utan att modellen tillfrågas igen.
Prompten kan också användas en gång till på samma pass — då får modellen det
förra passet *och* vad W′bal sade om det, så att "lite hårdare" har något att
utgå från.

Ett sparat pass kan öppnas i byggaren igen. Då räknas det mot adeptens
**nuvarande** tröskel, inte den det en gång sparades mot, och det som sparas
blir en ny rad. Originalet ligger kvar som det skrevs.

### Profilen

Passet ritas som block (`src/components/workouts/workout-profile.tsx`):
bredden är tiden, höjden målet i procent av referensen och färgen zonen. 30/15
blir en streckkod, en tröskeltrappa blir en trappa. Varje block har ett eget
verktygstips med watt eller tempo, längd, procent och zon, och piltangenterna
stegar genom blocken. Stegtabellen under har samma färger och fungerar som
grafens förklaring.

Zonerna (`src/lib/workouts/intensity.ts`) styr bara färgen, ingenting räknas
på dem. För FTP och LT2 är de Coggans nivåer (55, 75, 90, 105 och 120 %, med
nivå 6 och 7 ihopslagna), för CP flyttade 4 % nedåt, och för CS och CSS egna
gränser i fart – CS är gränsen mot det svåra området, så zon 5 börjar där.

Samma profil i miniatyr (`workout-strip.tsx`) står i adeptens passlista, under
*Kommande pass* på adeptens översikt och i kalenderns dagvy, så att passets
form syns utan att det öppnas.

### Till klockan och cykeldatorn

Under varje pass – i byggaren och på ett sparat pass – finns två nedladdningar,
byggda i webbläsaren ur det som visas, också ändringar som inte sparats:

- **.fit** (`src/lib/workouts/export/fit.ts`) – FIT:s träningsfil, med
  `file_id`, `workout` och ett `workout_step` per steg. Repetitioner skrivs som
  i specifikationen: stegen en gång och ett upprepningssteg som pekar tillbaka.
  Målen står i absoluta tal räknade mot passets referens – watt på cykel, fart
  för löpning – så att coachens föreskrift gäller och inte klockans egen
  FTP-inställning. Ett mål utan spann får ±3 % (minst ±5 W) på cykel och ±2 %
  i fart, annars larmar klockan vid varje pedaltramp; ett spann coachen satt
  står kvar. För Garmin: lägg filen i `GARMIN/NewFiles` via USB.
- **.zwo** (`zwo.ts`), bara cykel – Zwifts format, som flera appar läser.
  Effekten står i procent av FTP; byggdes passet mot CP eller LT2 säger
  beskrivningen vilket värde FTP ska stå på i appen. Två steg som varvas blir
  `IntervalsT`, uppvärmning och nedvarvning med spann blir ramper.

Simpass exporteras inte: bassängpass i FIT kräver banlängd och simsätt per
steg, och fartmål stöds inte på de flesta klockor.

FIT-filerna skrivs med `fit-file-parser`s egen kodare (`fit-file-parser/encoder`)
och kontrollerades mot bibliotekets strikta läsare (`readFitMessages`) –
huvud, CRC och struktur – och genom att läsas tillbaka. Protokollversionen
sätts till 1.0: bibliotekets förval är inget giltigt versionsbyte, och en
klocka kan avvisa filen på det.

### Modellanropet

`src/lib/workouts/generate.ts` anropar Anthropics API med `claude-opus-5`,
strukturerad utdata mot ett JSON-schema, adaptivt tänkande och strömmande svar.
Systemprompten är densamma varje gång och ligger bakom en cachepunkt; atletens
tal ligger efter den. Svaret kontrolleras ändå i `parse.ts` innan det används —
schemat kan garantera att JSON:en stämmer, men inte att 5 000 % av tröskeln är
ett träningspass. Samma kontroll körs om på servern när passet sparas.

Nyckeln läses ur `ANTHROPIC_API_KEY` och är **valfri**: utan den säger
prompt-rutan vad som saknas, och resten av modulen — sparade pass, graf, W′bal,
utskrift — fungerar ändå.

## Återkopplingen

Appen gick länge bara åt ett håll: coachen mätte, räknade och föreskrev.
Passbyggaren förutsäger vad ett pass *ska* kosta – men ingenting kom tillbaka
om hur det faktiskt gick. Den dagliga incheckningen är andra halvan.

Två mått som medvetet aldrig slås ihop.

**Belastning** är sessions-RPE gånger passets längd i minuter (Foster 1998).
RPE:t är Borg CR10 för passet som helhet, satt en stund efteråt: 0 är vila, 10
det hårdaste atleten kan föreställa sig. Sextio minuter som kändes som 7 ger
420 godtyckliga enheter – godtyckliga, men jämförbara med sig själva över tid.

**Återhämtning** är Hoopers fyra frågor (Hooper & Mackinnon 1995): sömn,
trötthet, muskelömhet och stress. Originalet räknar 1 som bäst; här är skalan
vänd så att 5 är bäst, eftersom resten av appen läser högre tal som bättre. En
skala som byter riktning mitt i ett formulär blir ifylld fel.

Att snitta ihop de två – frestande när båda är tal mellan 1 och 10 – ger ett
värde utan innebörd. De mäter olika saker och pekar åt olika håll, och de
redovisas var för sig hela vägen.

### Kvoten, och vad den inte säger

De sju senaste dagarna jämförs med de 21 dessförinnan, inte med ett
28-dagarsfönster som innehåller dem själva. Den vanliga kopplade formen har
akutfönstret inbakat i det kroniska, så täljare och nämnare rör sig ihop och
kvoten dras mot 1 av ren konstruktion (Windt & Gabbett 2019).

**Inga gränser ritas ut i den.** Tröskelvärdena som brukar sättas – "0,8 till
1,3 är tryggt" – vilar på svagare underlag än de framställs som, och
Impellizzeri m.fl. (2020) visade att en stor del av sambandet var en artefakt
av hur måttet konstrueras. Kvoten säger om veckan avviker från månaden före,
ingenting mer.

En dag utan incheckning räknas som noll i summorna – annars går de inte att
räkna alls – men täckningsgraden redovisas, så en tunn period syns som vad den
är i stället för som låg belastning.

### Bakgrunden går med i prompten

`adept_profiles` håller det coachen annars skriver om i varje prompt: skador,
normal veckovolym, mål och datum, styrkor och svagheter. Den och
belastningsläget läggs automatiskt till underlaget i passbyggaren och
AI-coachen, och båda visar vad som faktiskt följer med – coachen ska kunna se
att hälsenan och veckans belastning går med, inte behöva lita på det.

Ett testtillfälle bär också vilken **träningsfas** det togs i. Ett tapp mitt i
ett uppbyggnadsblock betyder inte samma sak som ett tapp i tävlingsperioden.

### Videosamtal

Coachen skriver till adepten i tråden och ringer på video därifrån. Samtalet
går i coachens eget mötesrum – länken till Google Meet, Zoom eller Teams,
sparad en gång under Inställningar (`coaches.meeting_url`). Coachvy håller
ordning på samtalen; själva videon går i mötestjänsten, så inget nytt konto
eller ny kostnad behövs.

- **Ring videosamtal** öppnar rummet för coachen och lägger ett samtalskort i
  tråden. Adepten ser det som ett oläst meddelande och trycker **Gå med**.
- **Boka samtal** sätter dag, klockslag (svensk tid), längd och ämne. Det
  bokade samtalet syns i tråden, i båda kalendrarna, i adeptens Idag och
  under Värt en titt i Läge dagen före och samma dag.
- **Avboka** markerar samtalet som avbokat och säger det i tråden; samtal tas
  inte bort, så tråden behåller sin historia.

Samtalen ligger i `coach_calls` (`20261024090000_video_calls.sql`), med länken
sparad på samtalet – ett bokat samtal leder rätt även om coachen byter rum,
och adepten behöver ingen läsrätt på coachens konto. Coachen bokar och
avbokar; coachen och adepten läser. Tiderna räknas om mellan svensk tid och
UTC via Intl, så att sommar- och vintertid blir rätt
(`src/lib/calls/time.ts`).

## AI Coach

`/app/ai-coach` är ett bollplank om en adept, inte en allmän träningschatt.
Frågan besvaras mot hennes mätta värden: tröskel och anaerob kapacitet ur
testtillfällena, den rullande modellen, bakgrunden, belastningen och de senaste
testerna och passen.

Underlaget byggs om vid varje fråga i stället för att frysas i tråden. Talen
rör sig – ett nytt test, en veckas incheckningar – och ett svar som räknar på
förra månadens CP är sämre än inget svar.

Tråden är coachens arbetsanteckningar om atleten, inte ett samtal med henne.
Adepten ser den inte, och gränssnittet säger det rakt ut så att ingen skriver
något där i tron att hon gör det. Samtalet *med* adepten ligger i stället under
fliken Meddelanden på hennes sida, där båda kan skriva.

### Återkoppling på passet

Under ett genomfört pass skattar adepten passet i två skikt (filosofin,
avsnitt 22): RPE för hela passet och, i kvalitetspass, för den tyngsta
repetitionen, plus en kommentar. Siffrorna sparas i `workout_feedback`, och
skattningen går som ett meddelande kopplat till passet. Under kortet står
samtalet om passet, där coachen svarar; samma meddelanden står i tråden under
Meddelanden med en länk till passet. Att öppna passet markerar bara
passets meddelanden som lästa.

Mottagaren får ett mejl när ett meddelande kommer, men bara för det första
olästa i en följd: nästa mejl kommer när hen har läst. Varje morgon får
coachen ett mejl med det som hänt sedan i går – återhämtning under adeptens
vanliga nivå, belastning som skiljer sig mot månaden före, olästa meddelanden
och skattade pass. Finns inget att säga kommer inget mejl
(`src/lib/overview/morning.ts`).

Modellen är `claude-opus-5-5` med adaptivt tänkande och strömmande svar.
Systemprompten ligger bakom en cachepunkt, och underlaget om atleten bakom en
egen – följdfrågor i samma tråd läser det ur cachen.
`ANTHROPIC_API_KEY` är valfri – utan den säger rutan vad som saknas.

### Frågebiblioteket

Under rutan finns färdiga frågor i kategorier – läget nu, planera i
kalendern, mönster över säsonger, tävlingsförberedelse, fysiologi och
fartstrategi, små vinster, överraska mig och långa linjer
(`src/lib/ai-coach/prompt-library.ts`). En vald fråga läggs i rutan utan att
skickas, så att den går att skärpa först. Text inom hakparenteser, som
`[bana]`, markeras så att den skrivs över direkt.

### Hela historiken i underlaget

Frågorna i biblioteket kräver mer än de senaste veckorna, så underlaget har en
sammanfattning av hela historiken ur de uppladdade passen
(`src/lib/activities/history-digest.ts`):

- **Per månad:** pass, timmar per gren, TSS, antal hårda pass (IF minst 0,85
  eller en kvart i Z4–5), bästa 5 och 20 min effekt eller fart, effektivitet
  (effekt eller fart per hjärtslag på lugna pass), frikopplingen på långpassen
  och incheckningarnas snitt. Månader utan pass står med som luckor.
- **Varje tävling:** resultatet, om den slog testmodellen, de åtta veckorna
  före, de sista tio dagarna dag för dag, de fyra veckorna efter och
  incheckningarna två veckor före och efter.
- **Genombrottspass:** pass minst 2 % över bästa 5 eller 20 min de 90 dagarna
  före.

Tre års historik med tusen pass blir runt 7 000 tokens. Vilopuls och HRV finns
inte i appen; modellen är instruerad att säga det och läsa återhämtningen ur
incheckningarna i stället.

### Träningsfilosofin

`docs/traningsfilosofi.md` är Alexanders träningsfilosofi och grunden för
planmallarna och AI:n. AI-coachen och passbyggarens AI skickar med hela texten
som ett eget block i systemprompten (`src/lib/ai-coach/philosophy.ts`), före
cachepunkten. Filen läses från disk när servern startar och följer med till
Vercel via `outputFileTracingIncludes` i `next.config.ts`. Filosofin ändras i
filen, inte i koden. Samma fil läses in via `CLAUDE.md`, så att den också
styr arbetet med kodbasen och planerna.

**Coachens egen filosofi.** En ansluten coach kan skriva sin egen under
Inställningar → Din träningsfilosofi (`coaches.philosophy`,
`20261020090000_coach_philosophy.sql`) och välja om den

- **kompletterar** grundfilosofin: först grundfilosofin, presenterad som
  Coachvys grund skriven av Alexander, sedan coachens, som går före där de
  skiljer sig och fyller i det grundfilosofin inte säger, eller
- **ersätter** den: bara coachens text.

`philosophyBlocks` i `src/lib/ai-coach/philosophy.ts` gör systemblocken.
Grundfilosofin är lika för alla och cachas för sig; coachens egen får en
egen cachepunkt efter den. AI-coachen använder den inloggade coachens
filosofi, passbyggaren den som bygger – och för en medlemsadept adeptens
coach, som RLS redan låter adepten läsa. Utan egen text gäller
grundfilosofin som förut. Coachens text kan inte stänga sin egen tagg i
prompten, och den är högst 40 000 tecken.

### Planera i kalendern

När coachen ber AI:n planera en säsong, ett block eller en vecka arbetar den
med fyra verktyg (`src/lib/ai-planning/tools.ts`): `kalender` läser perioder,
pass, tävlingar och tester som redan ligger i kalendern, `bibliotek` läser
coachens passbibliotek, `foresla_plan` lägger fram ett förslag och
`hamta_forslag` hämtar det senaste för att ändra i det. Verktygsloopen i
`askCoach` kör högst åtta varv och slutar efter knappt tre minuter;
`maxDuration` på sidan är 300 sekunder.

Ett förslag (`src/lib/ai-planning/draft.ts`) är perioder, format och pass.
Ett format är ett pass ur biblioteket, eller ett nytt pass när inget i
biblioteket passar. Varje pass i förslaget pekar på ett format och får
veckans dos som en nivå (A, B, C) eller en egen passrad i formatets form.
`checkDraft` prövar förslaget mot biblioteket och filosofin innan det sparas:

- **Fel stoppar förslaget:** perioder som överlappar, okända format,
  bibliotekspass som inte finns, datum före i dag, passrader som inte går
  att tolka och löpzoner utan maratonfart som bas. Modellen får felen och
  rättar dem.
- **Varningar följer med:** fler än två kvalitetsformat i ett block (tre om
  perioden är längre än sex veckor, avsnitt 4.2), ett format som ändrar mer än
  en variabel från en vecka till nästa (avsnitt 5), en intensitetsfördelning
  utanför fasens riktmärken räknad per pass (avsnitt 19), veckor där planerad
  TSS ökar mer än 20 % och format som aldrig används.

Förslaget sparas i `ai_plan_drafts` (`20261123090000_ai_plan_drafts.sql`) och
visas som ett kort under tråden: idén, perioderna, veckorna med passen, tid,
TSS och fördelning, och varningarna. Ett nytt förslag ersätter det som
väntar. Inget hamnar i kalendern förrän coachen trycker på Lägg in i
kalendern (`applyPlanDraft` i `src/lib/ai-planning/actions.ts`). Då prövas
förslaget igen mot dagens datum och bibliotek, perioderna skapas, nya pass
sparas i coachens bibliotek och varje pass räknas om mot adeptens tröskel i
passets gren och läggs på sitt datum. Krockar perioderna med perioder som
redan finns stannar inläggningen, om inte coachen väljer att ersätta dem.

Det som skapades sparas på förslaget, så att Ångra tar bort passen och
perioderna och lägger tillbaka de perioder som ersattes. Pass som redan har
passerat ligger kvar, och nya pass i biblioteket ligger kvar. Styrkepass går
inte att lägga in med verktygen än; AI:n skriver dem i svaret.

## Grafen

Testkurvan visar **en testtyp i taget**, valbar med knapparna ovanför
diagrammet. Det är ett medvetet val: FTP mäts i watt och VO2max i ml/kg/min, och
att lägga båda i samma diagram skulle kräva två y-axlar — den enskilt mest
vilseledande diagramformen som finns. Serien ritas i diagrammens huvudfärg,
violett (`#8a78ee`, se `src/lib/calculators/chart-colors.ts`).

## Säsongen: planer, kalender och översikt

Idéerna kommer från tribeiq: tävlingar med prioritet och nedräkning,
periodisering, en coachvy över vem som behöver uppmärksamhet, och en kalender.
Där var allt demodata – beredskapen slumpades fram och korrelationerna var
påhittade. Här räknas allt ur riktiga tester, incheckningar och planer.

### Säsongsplanen

Säsongsplanen (`src/components/season/season-plan.tsx`) är ett ledkort:
fasen, målet och en start före det står i en rad överst, sedan tidslinjen och
under den det som är värt att se över. Den ligger i adeptens
arbetsyta under Plan › Säsong (`/app/adepter/<id>/plan`), och för adepten
själv på `/app/planer`. Den samlar säsongen på en tidslinje: perioderna som band,
tävlingarna som markörer och testerna som punkter, med dagens datum utritat.
Tolv månader i taget, ett halvår framåt eller bakåt med pilarna.

- **Tävlingar** har prioritet A, B eller C. A-loppet är säsongens mål; det är
  det nedräkningen gäller även när ett C-lopp ligger närmare.
- **Perioder** använder samma fem faser som testtillfällets: grund,
  uppbyggnad, specifik, toppning och vila. De får inte överlappa – en dag ska
  ligga i en fas, annars går det inte att säga vilken fas ett test togs i. En
  ny period förifylls där planen slutar, med fasen som brukar komma sedan.
  En period kan få ett eget namn, som "Vinterbas" eller "Höghöjdsläger"
  (`20261013150000_training_block_name.sql`). Namnet visas i stället för
  fasens i listan, tidslinjen, kalendern och sammanfattningen; fasen styr
  fortfarande färgen, testernas fas och AI-underlaget, som får båda.
- **En period planeras i veckor**: startdatum och antal veckor, och
  slutdatumet räknas ut (söndagen när perioden börjar en måndag). Slutdatumet
  går att välja själv för en period som inte är hela veckor. Formuläret visar
  veckonumren, föreslår närmaste måndag när starten hamnar mitt i en vecka,
  och varnar för krockar innan något sparas. "Spara och lägg till nästa"
  sparar perioden och öppnar nästa fas direkt efter, så att en säsong byggs
  period för period.
- **Datumväljaren** (`src/components/ui/date-picker.tsx`) är en svensk
  kalender: måndag först, veckonummer i vänsterkanten och veckodagen i
  fältet. Ett klick på veckonumret väljer veckans måndag, ett klick på
  månaden byter månad och år, och de andra perioderna och tävlingarna syns
  som färgade linjer under dagarna. Den går att styra med tangentbordet:
  pilarna, Page Up/Down för månad (med Shift ett år), Home/End och Escape.
  Tävlingarnas datum väljs med samma kalender.
- **Att se över** pekar ut det som ser ut som en lucka: ett A-lopp utan
  toppning inom tre veckor före, eller dagar mellan perioderna. 8–14 dagars
  nedtrappning, med volymen sänkt och intensiteten behållen, gav störst effekt
  i Bosquet m.fl. (2007).

Fasernas färger är en stege i accentens ton från grund till toppning – så att
ordningen syns i färgen – och vila som neutral grå. Den är validerad som
ordinal ramp mot både den mörka ytan och utskriftens vita.

Coachen planerar perioderna; en adept utan coach planerar sin egen säsong.
Tävlingarna skriver båda, eftersom atleten ofta vet först att ett lopp
tillkommit. "+ Ny › Period i säsongsplanen" i sidhuvudet öppnar planen med
formuläret för en ny period.

### Intensitetsfördelningen

Under tidslinjen räknas varje periods inplanerade pass efter huvudsyfte –
lugnt under LT1, medel mellan trösklarna, högt över LT2 – och jämförs med
fasens riktmärke ur filosofin (avsnitt 19). Det är så fördelningen beskrivs
i studierna (Seiler & Kjerland 2006; Sylta m.fl. 2014): ett VO2max-pass är
ett högintensivt pass även om det mest är uppvärmning och vila.

- **Huvudsyftet** (`sessionGoal` i `src/lib/season/distribution.ts`) räknas
  ur intervallstegen, eller ur distansstegen när passet saknar intervaller.
  Zonen med mest tid avgör; vid lika den högre. Några minuters stegringar
  efter ett distanspass gör det inte hårt, men backsprinter utan distansdel
  är passet. Sexzonsskalans 1–2, 3–4 och 5–6 blir lugnt, medel och högt.
- **Riktmärkena** följer fasen: grunden polariserad (lugnt minst 80 %, medel
  högst 10 %, högt 10–20 %), uppbyggnaden efter blockets fokus (står VO2max
  eller tröskel i fokus jämförs perioden mot det), och den specifika perioden
  pyramidal mot loppets karaktär. Ett långt lopp (70.3, Ironman, maraton,
  halvmaraton, långlopp) flyttar kvaliteten mot medel, ett kort (5–10 km,
  sprint, kriterium, backlopp) mot högt. Karaktären läses ur distans och namn
  på närmaste A-lopp efter periodens start. Toppningen har inga andelar –
  där sjunker volymen men inte intensiteten.
- **Avvikelser** skrivs ut när perioden har minst sex pass. Under det säger
  andelarna för lite.

AI-coachen och passbyggaren får samma sak i säsongsunderlaget: fasens modell
och hur många lugna, medel och höga pass som ligger inplanerade.

**Genomfört bredvid planerat.** Varje period visar också passen ur klockan,
klassade efter huvudsyfte på samma tre nivåer
(`src/lib/activities/intensity-class.ts`):

- **Högt** när minst 8 minuter låg över LT2 – över CP (CS) eller i effektzon
  5 och uppåt – och det är minst 6 % av passet. Med bara puls räcker 6
  minuter i pulszon 5, eftersom pulsen ligger efter i korta intervaller.
- **Medel** när minst 20 minuter låg mellan trösklarna (zon 3–4) och det är
  minst 15 % av passet.
- **Lugnt** annars. Ett distanspass med några stegringar blir alltså lugnt,
  ett 5 × 4-minuterspass högt.

Coachens egen klassning går före – den sätts i passets redigerare och sparas
i `activities.intensity` (`20261023090000_activity_intensity.sql`) – och
därefter AI-sammanfattningens. Passets sida visar klassningen och vad den
bygger på. Tävlingar räknas inte i andelarna, eftersom riktmärkena gäller
träningen, och pass utan klassning (simning, pass utan zoner) räknas för sig.
Läge visar samma sak för perioden som pågår.

### Planen följer med

- Ett nytt testtillfälle får fasen ur planen förvald för testdatumet.
- AI-coachen och passbyggaren får veta fasen atleten är i och vilka tävlingar
  som kommer, och passbyggaren ombeds låta fasen styra upplägget.

### Kalendern

`/app/kalender` visar planerade pass, tester och tävlingar dag för dag, med
veckonummer. Ett pass får sitt datum när det sparas i passbyggaren, eller
senare på passets sida – en medlemsadept flyttar de pass hen byggt själv.
Coachen ser alla adepter på en gång eller en i taget; med en
adept vald färgas dagarna efter fasen och incheckningarna syns. Ett klick på
en dag visar dagen med länkar vidare, och bredvid ligger de närmaste två
veckorna. På en telefon blir innehållet i rutorna prickar och dagspanelen
hamnar under rutnätet.

### Översikten

Coachens översikt börjar med **värt en titt**: det som skiljer sig tydligt hos
någon adept.

- Återhämtningen jämförs med adeptens **eget** snitt den senaste månaden –
  12 av 20 är en dålig dag för den som brukar ligga på 17 och en vanlig dag
  för den som brukar ligga på 12. Utan en månads underlag nämns bara riktigt
  tunga dagar.
- Belastningen nämns när veckan ligger minst 30 % från månaden före, med
  samma formulering som på adeptsidan. Gränsen avgör bara vad som lyfts fram;
  den är ingen riskgräns.
- Olästa meddelanden, en vecka utan incheckning, B- och A-lopp inom två veckor
  och ett A-lopp utan toppning i planen.

Därefter kommande tävlingar, veckans pass och de senaste testerna. Adepten ser
i stället var i säsongen hen är, nedräkningen, dagens incheckning, de närmaste
passen och senaste testet.

Adeptlistan har fått sök, grenfilter, ett filter för dem som är värda en titt,
och kolumner för fas, återhämtning mot eget snitt, nästa tävling och olästa.

## Lopp och aktiviteter

**Lopp och aktiviteter** ligger i adeptens arbetsyta under Träning
(`/app/adepter/<id>/traning`), och för adepten själv på `/app/aktiviteter` –
samma innehåll (`src/components/activities/adept-activities.tsx`).
Ett genomfört lopp eller pass laddas upp som .fit-fil – av coachen eller av
adepten själv. Filen läses och
analyseras i webbläsaren (`fit-file-parser`, samma tolk som testimporten).
Filen sparas inte; det som sparas i `activities` är analysen, en nedsamplad
serie på högst 2 000 punkter för kartan och graferna, och de tröskelvärden
analysen räknades mot.

### Tröskelvärdena som gällde då

Ett lopp i juli läses mot vårens test, inte mot ett som gjordes efteråt och inte
mot dagens värden när sidan öppnas nästa år (`src/lib/activities/reference.ts`).
Varje värde väljs för sig ur det senaste testet på eller före loppdagen, och
bara om inget sådant finns ur det närmaste efter:

- **FTP** för IF, TSS och effektzoner: ett FTP-test, annars CP, annars LT2 i
  watt, och utan test FTP:n som är inställd i cykeldatorn.
- **CP och W′** (cykel) eller **CS och D′** (löpning) för W′bal/D′bal och
  modellens bästa insatser.
- **Tröskelpuls** för Friels pulszoner.

Sidan räknar inte om. Vill man läsa ett gammalt lopp mot ett nytt test tar man
bort aktiviteten och laddar upp filen igen.

### Analysen

Räknad sekund för sekund innan nedsamplingen (`src/lib/activities/analysis.ts`),
regelbaserad som trendanalysen – samma fil ger samma text:

- Normaliserad effekt (30 s rullande, fjärde potens), VI, IF, TSS och arbete.
- Bästa insatser 5 s–60 min (cykel) eller 400 m–maraton (löpning), jämförda
  med vad CP + W′/t eller CS/D′ ur testet säger. Ett lopp som slår modellen
  säger att testet är gammalt.
- W′bal enligt Skiba (2014). Går reserven under noll gav atleten mer än
  modellen tillåter – då är CP eller W′ för lågt satta.
- Frikoppling mellan puls och effekt (eller fart) mellan halvorna, och hur
  andra halvan stod sig mot första.
- Tid i zon, delsträckor var tionde km (cykel) eller varje km (löpning), och
  klockans egna varv.

### Sidan

Karta (Leaflet) med rutten, start och mål. Under den graferna för höjd, fart,
effekt, puls, kadens och W′bal under varandra, med samma x-axel – distans eller
tid – och synkad pekare. Pekaren flyttar en markör på kartan, och en vald
bästa insats markeras både i graferna och på kartan. Effekten jämnas ut över
30 sekunder som i normaliserad effekt, det går att stänga av.

Kartbrickorna kommer från OpenStreetMap. Deras villkor tillåter inte tung
trafik; byt leverantör med `NEXT_PUBLIC_MAP_TILE_URL` och
`NEXT_PUBLIC_MAP_ATTRIBUTION` utan kodändring, och deploya om – variablerna
byggs in i sidan. Adressen ska vara en mall för rasterbrickor med `{z}`, `{x}`
och `{y}`, med en ljus kartstil: mörkläget är ett CSS-filter på brickorna, så
en mörk stil skulle bli ljus. MapTilers och Mapbox 512-pixelsbrickor känns
igen. Saknar adressen `{z}`/`{x}`/`{y}`, eller nekar leverantören brickorna,
används OpenStreetMap i stället och webbläsarkonsolen säger varför.

Aktiviteterna syns också i kalendern, och en tävling i säsongsplanen som har
ett uppladdat lopp länkar till analysen.

### Tävlingar: planerade och oplanerade

En aktivitet markeras som tävling med växeln **Tävling** vid uppladdningen eller
i redigeringen (`activities.is_race`). Med växeln på går den att knyta till en
tävling i säsongsplanen, eller lämnas som **Oplanerad** – ett lopp som inte
stod i planen. En knuten aktivitet är alltid en tävling; slås växeln av släpps
kopplingen. Tävlingarna listas för sig överst, med antalet planerade och
oplanerade.

### Utveckling ur träningen

Ett kort i text överst på sidan och i **Progression**
(`src/lib/activities/development.ts`). Regelbaserat som resten: varje mening
vilar på tal ur passen, samma data ger samma text. Räknat bakåt från i dag,
eller från senaste passet om det är mer än en vecka gammalt:

- **Mängd och kontinuitet** – timmar och pass per vecka och per gren de senaste
  fyra veckorna, TSS, ökning eller minskning mot de fyra före (bara när båda
  perioderna har minst fyra pass) och hur många av de senaste åtta veckorna som
  har pass.
- **Formen ur träningen** – bästa 1, 5 och 20 min effekt eller 5 och 20 min
  fart de senaste sex veckorna mot de sex före, och CP/CS ur 90 dagars träning
  mot senaste testet.
- **Tävlingar** – antal det senaste året, planerade och oplanerade, och om det
  senaste loppet slog modellen ur testet.
- **Hållbarhet och intensitet** – median för frikopplingen på långpass (minst
  75 min, inte tävlingar) och fördelningen låg/mellan/hög ur pulszonerna.

Texten följer med i underlaget till AI Coach.

### Testrapporter: läs in eller klistra in

Ett laktattest från ett labb behöver inte skrivas av. Överst i **Nytt
testtillfälle** finns **Läs in ur labbets rapport**: en PDF eller ett foto av
protokollet läses av Claude (`claude-opus-5-5`, `src/lib/tests/report-actions.ts`)
som svarar med JSON enligt ett schema – gren, enhet, datum, vikt, vilovärde,
stegen med laktat, puls och RPE, toppen och labbets egna tolkningar. Många
rapporter, Aktivitus bland dem, har stegen bara som etiketter i ett diagram,
så sidan läses som bild i stället för med en mall per labb.

Svaret kontrolleras (`report-read.ts`): värden utanför det rimliga stryks och
sägs ut, och modellens egna osäkerheter visas som varningar. **Fyll i
formuläret** sätter laktatstegtest, stegen med vilan som rad 0, datum, vikt
och toppen, och skriver labbets värden i anteckningen. Inget sparas förrän
coachen granskat och tryckt Spara; trösklarna räknas av Coachvy ur stegen.

Rapporten skickas till Anthropic och kan innehålla namn och födelsedatum,
så inläsningen kräver samma samtycke som AI-coachen och kräver
`ANTHROPIC_API_KEY`. Coachvy sparar inte rapporten. Foton skalas ned i
webbläsaren; server actions tar högst 4 MB (`next.config.ts`).

Utan AI: **Klistra in ur Excel** i stegtabellen – också i det fria
verktyget. Markera raderna i kalkylarket, gärna med rubrikraden, och klistra
in. Kolumnerna känns igen på rubrikerna (watt, km/h, tid, puls, laktat, RPE)
eller gissas ur värdena, visas och kan ändras innan tabellen fylls i
(`src/lib/tests/paste-steps.ts`). En rad som heter "vila" blir vilovärdet.

### Multisport

En multisportfil – Garmins triathlon, duathlon eller annan *auto multi
sport* – har en session per gren och en per växling. Varje gren sparas som
en egen aktivitet med sin egen analys (simfart, cykelns effekt, löpningens
tempo), och växlingarna som tider. Grenarna delar en sammanfattning
(`activities.multisport`, migrationen
`20261012090000_activity_multisport.sql`) med loppets delar i ordning, och
aktivitetssidan visar hela loppet som en remsa med länkar mellan grenarna
(`src/lib/activities/multisport.ts`, `fit.ts`).

- **En äldre import av hela filen som ett pass** – samma start, hela
  loppets längd – ersätts när filen laddas upp igen. Kopplingen till
  tävlingen följer med till grenarna.
- **Cykeldatorns pass** blir cykelgrenen i stället för klockans inspelning,
  när det redan finns i samma tid. Laddas cykeldatorns fil upp efteråt och
  har effekt när klockans gren saknar det, tar den grenens plats.
- Historikimporten delar multisportfiler på samma sätt.

### Historikimport

Under listan finns **Importera historik**: en hel export på en gång, för
bästa-kurvorna och profilen ur träningen. Exporten väljs eller släpps som den
kommer – zip, `.fit` eller `.fit.gz`, flera filer på en gång – och läses i
webbläsaren (`src/lib/activities/archive.ts`). Zip-arkivet läses bit för bit
med `Blob.slice` och packas upp med webbläsarens `DecompressionStream`, utan
bibliotek och utan att hela arkivet ligger i minnet. Zip i zip (Garmins export)
och zip64 fungerar; GPX, TCX och allt annat hoppas över och räknas.

Var exporten finns:

- **Garmin:** garmin.com/account → Datahantering → Exportera dina data. Garmin
  mejlar en länk till en zip; passen ligger i en zip inuti den
  (`DI_CONNECT/DI-Connect-Uploaded-Files`). Släpp hela filen.
- **TrainingPeaks:** Inställningar → Exportera data → Passfiler, för ett
  datumspann. Zip-filen med `.fit.gz` släpps direkt.
- **Strava:** Inställningar → Mitt konto → Ladda ner eller radera ditt konto →
  Begär arkiv.

Varje pass analyseras precis som en enskild uppladdning (`prepare.ts`), mot
testet som gällde den dagen, men sparas med 300 punkter i serien i stället för
2 000 – ungefär 20 kB per pass, så att ett år på 300 pass tar några MB.
Kartan och graferna blir grövre; siffrorna är räknade på hela filen. Passen
skickas tio i taget (`importActivities`) och sparas med `upsert … ignore
duplicates` på adept och starttid, så att samma export kan importeras igen
utan dubbletter.

Importen kräver att adepten har godkänt behandlingen av hälsouppgifter – en
historik är år av puls och GPS – och det kontrolleras också på servern.

### Profil ur träningen

Varje pass får en **bästa-kurva** när det läses in (`summary.curve`): bästa
medeleffekt för 1 s–3 h, och för löpning bästa medelfart ur distansen för
10 s–3 h. Effekt över 2 500 W och löpfart över 10 m/s räknas som mätfel. Pass
som laddats upp före kurvan finns inte med; ladda upp dem igen för att ta med
dem.

På fliken visas profilen för en vald period (6 veckor, 90 dagar, 12 månader,
allt), jämförd med lika lång tid före (`src/lib/activities/profile.ts`):

- Kurvan i log-skala, med perioden före och modellen.
- **CP och W′** (cykel) eller **CS och D′** (löpning) ur kurvans punkter på
  3–20 minuter, arbete mot tid som en rät linje – samma modell som CP-testet –
  jämfört med senaste testet. Hamnar W′ utanför 5–40 kJ eller D′ utanför
  50–400 m säger sidan att 3–20 minuter i perioden troligen inte var maximala.
- Bästa värde per längd, med passet det kom ur och hur många pass som bär den
  längden. Färre än tre markeras: en kurva ur träning visar vad adepten
  *minst* klarar.
- För löpning snabbaste tid på distanserna 400 m–maraton.

Listan visar de 20 senaste passen, med en länk till alla.

### Belastning: volym och strain

En sammanslagen poäng som TSS säger hur mycket ett pass kostade, men inte
varför – tre lugna timmar och en timme hårda intervaller kan ge samma tal.
Därför hålls belastningen isär i två delar (`src/lib/activities/load.ts`):

- **Volym** är tiden, arbetet i kJ (cykel) och sträckan.
- **Strain** är arbetet över CP räknat i W′ (sträckan över CS i D′): 1,0 är
  arbete ovanför tröskeln som motsvarar en full anaerob reserv. Analysen räknar
  den när passet läses in (`summary.aboveCriticalWork` och `summary.strain`)
  mot CP/W′ som gällde för passet. Äldre pass får den uppskattad ur den
  sparade, nedsamplade serien och märks som uppskattade – korta toppar jämnas
  ut, så värdet blir där något lågt.

Träningsfliken visar volym och strain per vecka i tolv veckor, som två
diagram (olika enheter, ingen dubbel axel), och senaste sju dagarna mot
snittveckan månaden före i ord: drivs en ökning av mer träning eller av
tätare intensitet? Passets sida har strain som egen ruta, och Läge visar
veckans strain och lägger en rad under Värt en titt när strain senaste veckan
är minst 50 % över snittet (och minst 1 W′).

### Zonförslag ur träningen

När bästa-kurvan ur de senaste 90 dagarnas pass ger en CP (CS) tydligt över
senaste testet föreslår appen nya zoner (`src/lib/tests/zone-suggestion.ts`).
Förslaget visas för coachen överst i Läge och på Tester, och kräver att:

- CP (CS) räknas ur högst sex insatser på 3–20 minuter (helst 3, 5, 7, 10, 15
  och 20 min) med samma modell som CP-testet, och att anpassningen är god
  (R² ≥ 0,95, W′ 5–40 kJ eller D′ 50–400 m),
- minst en insats är gjord efter testet,
- värdet ligger minst 3 % över testet. Förslaget går aldrig nedåt: en kurva ur
  träning visar vad adepten minst klarar.

**Uppdatera zonerna** sparar insatserna som ett vanligt CP-test (cykling) eller
CS-test (löpning) daterat i dag, med varje insats eget datum och passet i
kommentaren, så att zonerna, passbyggaren och progressionen läser det som
vilket test som helst. **Inte nu** sparar en avvisning; förslaget kommer
tillbaka först när träningen ger minst 1 % mer än det avvisade, eller efter
ett nytt test. Besluten ligger i `zone_reviews`. Förslaget räknas om på
servern när coachen beslutar, så det som sparas är det som stod i databasen.

### Durability

Bästa-kurvan säger vad adepten klarar utvilad, men långa lopp avgörs efter
timmar av arbete (Maunder m.fl. 2021). Analysen räknar därför också bästa
medel över 1, 5 och 20 minuter för insatser som *börjar* efter en viss mängd
arbete (`src/lib/activities/durability.ts`, `summary.durability`):

- **Cykling** mot utfört arbete, i steg om 250 kJ.
- **Löpning** mot minuter i rörelse, i steg om 15 minuter – också med
  löpeffekt, så att löppassen jämförs med varandra.

Träningsfliken visar de senaste 90 dagarna som andel av utvilad, cyklingen i
kJ/kg (vikten ur senaste testet; utan vikt i kJ), med ett diagram, en tabell
med värden och antal pass per nivå, var tappet passerar 5 % och hur det
ändrats mot 90 dagar före. Utvilat bästa tas ur bästa-kurvan. Pass lästa
innan durability räknades får nivåerna ur den sparade serien, märkta som
uppskattade – men bara pass långa nog att nå första nivån (500 kJ, 30 min).

Som bästa-kurvan visar den vad adepten minst klarar: värdena blir
rättvisande först med lopp och långa pass med kvalitet mot slutet. Passets
durability följer också med i underlaget till AI-sammanfattningen.

### Sammanfattning per pass

Analysen vid uppladdningen säger vad passet var. På passets sida kan coachen
be AI:n om en **sammanfattning** av vad det betyder i sitt sammanhang
(`src/lib/activities/summary-actions.ts`). Underlaget byggs av
`src/lib/activities/session-brief.ts`, ren och testad:

- passets nyckeltal, zoner, bästa insatser mot testets modell, varven och
  appens egen analys, mot testvärdena som gällde för passet,
- det som låg i kalendern samma dag, incheckningen, perioden i
  säsongsplanen och nästa tävling,
- veckans volym och strain mot månaden före,
- passet mot bästa-kurvan de 90 dagarna före (nya bästa) och de sex senaste
  passen i samma gren,
- adeptens värden och bakgrund som i passbyggaren, och träningsfilosofin.

Modellen är `claude-opus-5-5` med strukturerat svar: en rubrik, passets syfte,
intensiteten efter huvudsyftet (lugnt, medel, högt – filosofins avsnitt 19)
och två till fyra korta stycken. Texten skrivs om passet, inte om personen,
utan namn och pronomen, så att den går att dela. Som AI-coachen kräver den
adeptens samtycke till hälsouppgifter och `ANTHROPIC_API_KEY`.

Coachen äger texten. En ny sammanfattning är odelad tills coachen delar den;
coachen kan rätta texten (märks som rättad) och sluta dela. Adepten ser bara
delade sammanfattningar – det avgör databasen, inte sidan
(`activity_summaries`, `20261022090000_activity_summaries.sql`). En ny
sammanfattning ersätter den gamla och delas inte vidare automatiskt.

### Garmin och direkt synk

Uppladdningen gäller filer. Att få passen direkt från klockan kräver ett
godkänt avtal med tillverkaren – för Garmin deras
[Garmin Connect Developer Program](https://developer.garmin.com/gc-developer-program/),
som tar ansökningar från företag. Med det på plats är det en OAuth-koppling per
adept och en webhook som tar emot varje nytt pass och kör samma analys.

## Planbiblioteket

Färdiga planer mot ett mål: maraton, 70.3, cykel. Planerna som delats med
alla medlemmar ingår i medlemskapet; det en coach delat med sina egna adepter
når de utan medlemskap (se Delning av pass och planer). Adepten väljer plan,
längd och nivå och följer den som den är.
Planen är **statisk**: ingenting i appen ändrar den utifrån sömn, dagsform
eller annan data. Medlemmen loggar passen, flyttar dem och byter nivå själv;
coachen kan göra detsamma åt sina adepter, och AI-coachen kan bara föreslå.

### Mallarna

Coacher med medlemskap och admin skriver sina egna planer under
**Planmallar** (`/app/planbibliotek/mallar`). Listan visar bara de egna; en
plan som delats med coachen kopieras dit med *Kopiera till mina planmallar*
(`copy_plan_template`), som utkast.
En mall har versioner. Ett utkast går att ändra fritt; en publicerad version
är låst av triggrar i databasen, så att en plan som redan startats aldrig
ändras i efterhand. Att redigera en publicerad mall ger ett nytt utkast.

Innehållet är beskrivet för att kunna gå från ospecifikt till specifikt:

- **Nivåer** med rank (A högst) och riktvärden: timmar och pass per vecka,
  intensitetsfördelning. Antalet är fritt.
- **Faser** i ordning, med syfte, fokus, specificitet 1–5, intensitet, fasen i
  säsongsplanen och regeln för hur fasen kortas.
- **Veckor** i faserna, och **pass** på en dag i veckan. Varje pass har en
  variant per nivå; en nivå utan variant har inte passet. Strukturen skrivs
  som en rad – `15 min 65%; 5x(4 min 105% + 2 min 60%); 10 min 60%` – och blir
  samma block som passbyggarens pass (`src/lib/plan-library/structure.ts`).

Sporter och mål ligger i tabeller (`plan_categories`, `disciplines`), inte i
koden.

### Starta en plan

Startguiden räknar fram ett förslag (`periodization.ts`): med ett A-lopp
bakåt från loppveckan, utan lopp framåt från ett startdatum. En kortare plan
kortas fas för fas i mallens ordning och från fasens början, så att den
specifika fasen och tapern står kvar. Medlemmen kan justera veckorna per fas
innan start. Servern räknar om förslaget med samma funktion innan planen
sparas.

### Nivåbyten

Ett byte gäller från nästa vecka, eller en vald vecka. Det kan vara ett
enkelt byte, stegvis (A → C i steg om fyra veckor) eller tillfälligt –
resa, sjukdom, skada, arbete eller familj har förval, men medlemmen väljer
själv hur och när det blir tillbaka. Efter ett uppehåll föreslår planen en
återinträdesnivå med motivering (`reentry.ts`). Hela historiken sparas:
vecka, från, till, orsak och källa (medlem, coach eller AI). Ett planerat
byte kan ångras innan det börjar gälla; historiken skrivs aldrig om.

### Schemat räknas fram

Medlemmens schema lagras inte pass för pass. Det byggs ur versionen,
veckokartan, nivåhistoriken och avvikelserna (`schedule.ts`): flyttade,
ersatta och strukna pass sparas som avvikelser med originalet kvar. Planens
pass syns i kalendern och under Kommande pass, och coachen ser planen under
adeptens flik **Plan**.

### Medlemskapet

En startad plan har en åtkomst (`plan_instances.access`), satt när den
startas: `coach` när adeptens coach delat planen med adepten, annars
`medlem`. En plan från coachen går alltid att ändra för adepten och coachen.
En plan ur medlemskapet går att ändra så länge adepten är medlem. Upphör
medlemskapet blir den skrivskyddad, ingenting raderas, och pausen loggas. När medlemskapet kommer tillbaka erbjuds en återstart: med lopp
ligger datumet fast och nivån anpassas, utan lopp kan planen också skjutas
fram. Hur många aktiva planer en medlem får ha styrs av
`plan_library_settings` (en som utgångspunkt).

### AI-coachen

AI-coachens underlag innehåller planen, nivåhistoriken och vad som
genomförts vecka för vecka (`context.ts`). Ett förslag sparas i
`plan_ai_suggestions` med motivering och blir nivåbyten först när någon
godkänner det. `proposeLevelChange` i `actions.ts` är kontraktet för att
lämna ett förslag.

### Volym, tempon och varv

Migrationen `20261008120000_plan_library_paces_rounds.sql` lägger till fyra
saker för löpplaner av den typ där nivåerna skiljer sig i volym:

- **Volym per nivå och vecka** (`plan_template_week_volumes`), i km eller
  timmar. Mallverktyget har en rad per vecka med ett tal eller ett spann per
  nivå. Planvyn räknar vad nyckelpassen täcker med löparens tempon och
  säger hur mycket lugn löpning som är kvar att fylla på (`volume.ts`).
- **5 km-fart och maratonfart som baser** (`5K` och `MP`). Procenten i
  passen ligger fast; tempona räknas ur formuppskattningen (`paces.ts`):
  den nyaste av testerna och loppen (fartprofilen) och de tider adepten
  eller coachen skrivit in (`fitness_estimates`). Saknas maratontiden
  räknas den ur 5 km-tiden med Riegel – med löparens egen exponent bara när
  kurvan bygger på en lång insats – och sägs vara uträknad. En inskriven
  tid står för sig själv: anges bara maratontiden räknas 5 km ur den.
- **Avstämning** (`plan_template_weeks.checkpoint`): veckor där
  formuppskattningen ses över. Planvyn påminner; ingenting ändras av sig
  självt utöver att ett nytt test eller en ny tid ger nya tempon.
- **Varv** (`plan_instances.rounds`). Är det längre till loppet än planen
  kan vara går den flera varv, var och ett kortat som en kort plan, med
  ett testlopp sist i varje varv före det sista (`rounds.ts`): 24 veckor
  på en plan om 12–18 blir 2 × 12, 36 blir 2 × 18. Hellre ett par veckors
  lugn träning före start än ett varv till, och högst tre varv. Nivån kan
  väljas per varv – den sparas som vanliga byten i nivåhistoriken.

### Zoner och tempokälla

Med maratonfart som bas kan passen skrivas i namngivna zoner –
`22 km @LO + 7 km @MT` – med RK, LO, MT, S, I och WK (`zones.ts`). Zonerna är
andelar av maratonfarten, tagna som medelvärden över maratontider från 2:30
till 4:50 och kontrollerade mot publicerade tempotabeller (inom 2,5 %).
Planvyn visar zonen och löparens tempospann på varje steg, och en zontabell.

Tempona kan räknas ur två källor (`plan_instances.pace_mode`, migrationen
`20261009120000_plan_library_pace_source.sql`): **form**, alltså
formuppskattningen ur tester och inskrivna tider, eller **mål**, en måltid
för planens lopp som medlemmen anger. Valet görs när planen startas och kan
bytas medan den är aktiv. Procenten ändras aldrig, bara tempona.

### Loppdistans och fyra formtider

Migrationen `20261010120000_plan_library_race_distance.sql` gör planerna
oberoende av maraton:

- **Loppdistans per mall** (`plan_templates.race_distance_m`): 5 km, 10 km,
  halvmaraton eller maraton. Den sätts ur kategorin när mallen skapas och kan
  ändras under Översikt. Måltiden gäller den distansen (`races.ts`).
- **Fyra formtider** (`fitness_estimates`): 5 km, 10 km, halvmaraton och
  maraton. Saknade tider räknas ur den inskrivna tid som ligger **närmast i
  distans** (Riegel 1,06) – en 10 km-tid väger tyngre än en 5 km-tid för
  halvmaraton och maraton. Finns tider på båda sidor om en distans används
  löparens egen exponent mellan dem (1,02–1,15).
- **Zoner för loppfarter**: HM, 10K och 5K är punktzoner, exakt farten på
  distansen, och ett steg kan ligga mellan två zoner – `@HM-10K` är tröskeln
  mellan halvmaraton- och milfart. Zonerna står fortfarande som andel av
  maratonfarten; i en plan mot ett annat lopp räknas den ur loppfarten med
  samma faktor (`RACE_FACTOR`), så att `@HM` blir precis måltidens fart.
- **Baser 10K och HM** för pass i procent av milfart eller halvmaratonfart.

Zontabellen i planvyn visar bara zonerna planen använder, och LT2 ur
laktattestet bredvid när det finns – som kontroll av tröskelzonen, inte som
grund för tempona.

Halvmaratonplanerna (utkast, laddade med SQL utanför repot):
**Halvmaraton i tratten (12–24 veckor)** i fem nivåer A–E, uppbyggd som
Canovas tratt – generell, stödjande och specifik fas – med ett 10 km-test
före den specifika delen, och **Första halvmaran (10–16 veckor)** i tre
nivåer med ett kvalitetspass i veckan.

### Typer och tester

Typerna för planbibliotekets tabeller genereras ur databasen:
`DATABASE_URL=… npm run db:types`. Logiken är ren och testas med Vitest:
`npm test`.

Migrationen `20261008090000_plan_library_example.sql` lägger in ett kort
exempel, Maraton (exempel), i tre nivåer att prova med. Det är märkt som
exempel och kan arkiveras under Planmallar.

### Fokus och förslag

En plan kan ha ett **fokus** (`plan_templates.focus`): grundträning, lyft
taket, boosta VO2max, höj tröskeln, styrka på cykeln, ultra eller
durability. Kategorin säger vilket lopp planen leder mot; fokus säger vad
den utvecklar. Fokus väljs i mallverktyget och går att filtrera på i
biblioteket.

Appen föreslår fokus ur det senaste testet och huvudloppet
(`recommend.ts`): taket när tröskeln ligger högt mot VO2max, tröskeln när
den ligger lågt eller VLamax är hög inför ett långt lopp, loppets intensitet
när det är åtta veckor eller mindre kvar, och grund med ett test när inget
test finns. Förslaget visas med motivering och planerna med det fokuset på
coachens Plan-flik och i medlemmens planbibliotek, när ingen plan är igång.
Det är en hypotes; coachen väljer.

### Faser i kö

Coachen lägger planer på sina adepter under adeptens Plan-flik, på Säsong,
en fas i taget sist i en kö: en grundperiod i så många veckor planen tillåter, sedan
uppbyggnad, specifik och toppning. En fas i kö är en startad plan med status
`kommande` och egna datum; nästa fas börjar dagen efter den förra
(`queue.ts`). När den aktiva fasens sista vecka är slut avslutas den och
nästa tar vid (`advance_plan_queue`, som körs när planen visas). Faserna i
kön syns i kalendern på sina datum. Tas en kommande fas bort flyttas
faserna efter fram. Avslutar coachen den pågående fasen i förtid flyttas kön
fram så att nästa fas börjar i dag eller närmast efter, på samma veckodag
(`pullForward`).

Faserna läggs till med planväljaren (`plan-picker.tsx`): förslagen ur
testet och huvudloppet överst, sedan planerna för adeptens gren
(`categoriesForSport`; en triathlet får också cykel-, löp- och
simplanerna), med sökning och filter på fokus. En plan fälls ut med veckor,
nivå och datum och läggs på utan att coachen lämnar adepten. En ny fas
förväljs på måndag och på samma nivå som fasen före, annars mittennivån
(`nextMonday`, `defaultLevel`); nivåerna visas med sina timmar. `?fas=valj`
på Säsong öppnar väljaren, `fokus` och `mall` pekar ut ett fokus eller en
plan. Länkarna dit finns på adeptens senaste test (planförslaget), i ⌘K
("kim plan") och från planbiblioteket.

Kommer coachen till planbiblioteket från en adept (`?adept=`) följer
adepten med genom listan och planens sida, och knappen heter Lägg på och
adeptens namn. Dialogen visar dagen fasen börjar, och nivån coachen tittade
på följer med. Utan pågående fas står förslaget i Faser-kortet. Adepten ser
faser i kö under Nästa faser på Min plan, och när ingen fas pågår vilken
som börjar och när. Adepten byter nivå själv också i en plan coachen lagt
på (`can_edit_plan_instance`).

En plan coachen lägger på sin adept, ur de egna planerna eller en som delats
med coachen, får åtkomsten `coach` och kräver inget medlemskap
(`coach_can_assign_plan`).

### Spår per gren

En triathlet kan följa en tröskelplan i löpning och en VO2max-plan på
cykeln samtidigt. Varje startad plan har ett spår (`plan_instances.track`):
grenen dess pass räknas i, styrka för en plan med bara pass utan struktur,
och alla för en plan med pass i flera grenar. Databasen räknar spåret ur
versionen när planen startas (`plan_version_track`) och håller det fast.
En plan per spår är aktiv, kön och krockkontrollen går per spår, och
`advance_plan_queue` avslutar bara den aktiva planen i samma spår. En plan i
spåret alla krockar med alla spår, så en triathlonplan går som förut.

I appen går kön per spår (`queue.ts`: `queueOf`, `nextPhaseStart`,
`closeGap`, `pullForward`), Faser-kortet visar ett spår per gren, och
väljaren och dialogen i planbiblioteket räknar dagen fasen börjar i
planens gren. Min plan och Veckoplan väljer mellan de pågående planerna,
och AI-underlaget tar med alla. På säsongen sätter den första planen fasen
där två planer överlappar: en plan i flera grenar före en i en gren,
annars den som började först.

### Kalendern: dra, flytta och hämta pass ur en plan

Passen i kalenderns månadsvy dras till en annan dag (`CalendarDnd` runt
rutnätet; pass med `data-drag`, dagar med `data-drop-date`). Ett eget pass
får nytt datum (`scheduleWorkout`), ett pass ur en startad plan flyttas i
planen (`moveSession`), så planen fortfarande vet var passet ligger.
Dagspanelen har en knapp per pass som gör samma flytt utan att dra, för
tangentbord och telefon (`MovePassButton`, `movePass`).

Med Ctrl (Alt på Mac) nedtryckt när passet släpps kopieras det i stället:
ett eget pass och ett styrkepass som de är (`copyWorkoutToDates`,
`copyStrengthSession`), ett planpass som ett eget pass i nivån adepten har
den veckan (`copyScheduledPlanSession`). Knappen i dagspanelen har samma
val, Flytta eller Kopiera.

Med en adept vald går också en hel vecka att flytta eller kopiera.
Veckonumret i rutnätets vänsterkant dras till en annan rad (`DragWeek`,
raderna har `data-drop-week`), och varje pass i veckan som går att flytta
hamnar på samma veckodag där (`moveWeek` i `calendar/week-actions.ts`, som
tar passen ett och ett genom `movePass`). Ctrl (Alt på Mac) kopierar.
Målveckan ligger ofta i en annan månad, som när en testvecka missas och
läggs efter ett läger, så dagspanelen har samma flytt med en lista över
veckorna ett halvår framåt (`MoveWeekButton`). Notisen efter en flytt har
Visa veckan och Ångra (`undoWeekMove` flyttar tillbaka just de pass som
flyttades). Genomförda aktiviteter, loggade styrkepass, tester och
tävlingar ligger kvar.

Med en adept vald öppnar **Plan bredvid** en plan ur biblioteket bredvid
kalendern (`?bredvid=<slug>&niva=<nivå>`, `plan-beside.tsx`), vecka för
vecka i vald nivå. Ett pass som dras till en dag läggs in som adeptens
eget pass, omräknat mot adeptens tröskel i passets gren som ett pass ur
passbiblioteket (`copyPlanSession`), och följer sedan inte planen. Planen
blir en verktygslåda: coachen hämtar tröskelpassen och ett par
volympass, inte hela veckan. Pass utan struktur, som styrka, läggs in
under Styrka.

### TSS och veckans belastning

Planerade pass får samma vedertagna mått som genomförda pass får ur filen
(`workouts/load.ts`): TSS = timmar × IF² × 100, där en timme på tröskeln är
100. IF normaliseras som NP (30 sekunders glidande medel, fjärde potens)
på cykel och i löpning (rTSS), och simningen räknas som sTSS med sträckan
genom tiden utan vilor och IF i kubik. NP och kJ räknas på cykel när passet
har en referens i watt. Stegen sparas som andel av en referens, och
`THRESHOLD` säger var tröskeln ligger i den: FTP och LT2 är tröskeln,
FTP = 0,95 × CP och tröskelfarten 0,95 × CS, loppfarterna enligt
zonmodellen, CSS för simningen. TSS beror därför bara på andelarna och
tiden; planbibliotekets steg i meter får tid ur passets längd
(`impliedReference`, `plan-library/load.ts`).

Kalendern visar måtten per pass i dagspanelen, och med en adept vald
veckans summa i en kolumn till höger i rutnätet och i kortet Veckan:
planerat och genomfört (pass, tid, TSS, kJ, km per gren), hur stor del av
planens TSS som är gjord, och planens pass efter huvudsyfte som avsnitt 19
räknar fördelningen (`calendar/week-load.ts`). Passets sida, passbyggaren,
planbibliotekets mallar, den startade planens veckovy och Plan bredvid
visar TSS per pass och per vecka.

Genomförda pass får TSS också utan effekt (`activities/tss.ts`), räknat
ur det som sparades vid uppladdningen mot trösklarna som gällde dagen:
rTSS i löpning ur normaliserad fart (nya pass; äldre ur snittfarten i
rörelse) genom tröskelfarten (LT2 ur ett laktattest, annars 0,95 × CS),
sTSS i simning ur sträckan genom tiden mot CSS, och hrTSS ur tiden i
Friels pulszoner mot tröskelpulsen, med zonens motsvarande IF i kvadrat
per timme. Effekt går före fart, fart före puls. `listDoneLoads` hämtar
bara de fält som behövs, utan serier.

Fitness, trötthet och form (`training/pmc.ts`) räknas ur TSS per dag som
Banisters modell i Coggans Performance Manager: CTL med 42 dagar, ATL med
7, TSB = CTL − ATL. Bakåt det genomförda, från i dag planen, så att formen
efter ett läger eller inför ett lopp syns i förväg. Serien börjar 180
dagar före det som visas. Kortet Veckan visar fitness, trötthet och form
efter veckan och rampen mot veckan före; veckokolumnen visar formen.

### Pass som del av ett test

Ett test går ofta över flera dagar – sprint och tre minuter en dag, sex
minuter en annan, tolv minuter på söndagen – och samma pass kan ingå i
flera test (critical power och metabol profil ur samma insatser).
`test_activities` kopplar genomförda pass till testtillfällen,
många-till-många, med testets behörighet. På testets sida föreslås passen
de dagar insatserna gjordes (`suggestedPasses`), och andra pass två veckor
runt testet går att välja. På aktivitetens sida läggs passet i ett test
två veckor runt dagen, eller i ett nytt (`/test/nytt?koppla=<aktivitet>`:
dagen och grenen förifylls och passet kopplas när testet sparas). Ett
planerat pass märks med testets protokoll (`workouts.test_protocol`), så
att testveckan syns innan den är gjord. Kalendern visar testpassen med
testets ikon och namn, och kortet Veckan säger vilka test veckan har.

### Planerade styrkepass

Ett styrkepass är planerat eller genomfört (`strength_sessions.status`).
Coachen planerar ett pass på en dag under adeptens Styrka (`?planera=<dag>`,
också från dagspanelen i kalendern), med övningar, set, repetitioner och
vikt som mål och en instruktion. Det planerade passet står i kalendern,
under Idag och på Läge, och går att dra till en annan dag. Adepten loggar
det under Planerade pass (`?logga=<id>`): formuläret fylls i med målen,
och samma rad sparas som genomförd med det som faktiskt gjordes.
`listStrengthSessions` är bara de genomförda, så progressionen,
veckoräkningen och AI-underlaget räknar som förut; `listPlannedStrength`
och `listStrengthBetween` hämtar de planerade.

### Säsongen ur planen

Planens faser är säsongens perioder. Varje fas i en biblioteksplan har en
säsongsfas (grund, uppbyggnad, specifik, topp), och `seasonBlocks` i
`season/plan-season.ts` gör faserna i adeptens planer till perioder. De
perioder coachen lagt in för hand gäller bara där ingen plan når; inom
planens datum kortas, delas eller döljs de, men ligger kvar och tar vid om
planen avbryts. Pågående, köade och avslutade planer formar säsongen, inte
avbrutna.

`listSeasonBlocks` och `listSeasonBlocksBetween` (`season/queries.ts`) är
den säsong tidslinjen, Läge, adeptlistans fas, Översikt (också varningen om
saknad toppning), kalendern, testformulären och AI-underlaget räknar på.
`listBlocks` är bara perioderna för hand, de som ändras under Perioder; där
står planens faser skrivskyddade med planens namn, och en period som planen
täcker är nedtonad. Intensitetsfördelningen räknar planens pass med
huvudsyfte (`listPlanGoalsBetween`) tillsammans med passen coachen byggt.

### Färdiga planer

Planer skrivna som data ligger i `src/lib/plan-library/seeds/`: sju
cykelplaner, en per fokus, och tio löpplaner per fas – grund, tröskel,
VO2max, specifik mot 5–10 km, halvmaraton, maraton och trail/ultra,
toppning för kort och långt lopp, och övergång. Löpplanerna är byggda av
cykler om fyra veckor och kortas från början, så att de går att lägga i
valfritt antal veckor. `build.ts` kontrollerar varje plan som mallverktyget
gör, att en vanlig veckas timmar ryms i nivåns spann, och räknar
veckovolymen ur passen. Admin läser in och publicerar dem under **Färdiga
planer** på adminsidan; `scripts/plan-library-seeds.ts` skriver samma
planer som SQL.

## Passbiblioteket

`/app/passbibliotek` är coachens egna pass att återanvända – de
kvalitetsformat ett block bygger på (`session_library`, migrationen
`20261010150000_session_library.sql`). Ett pass har namn, gren, typ,
intensitet, faser och raden det skrivs som – samma rad som planmallarnas
pass, med zoner som `@LO` och `@HM-10K` mot maratonfart eller procent av
en bas. Till det **syftet** (vilken egenskap utvecklas, vilken begränsning
påverkas), **instruktionen** och **hur det byggs på**, en variabel i taget.

- **I planmallarna** hämtas ett pass till alla nivåer med *Hämta från
  passbiblioteket* i passdialogen, och nivåerna skalas sedan för hand. En
  nivås pass sparas i biblioteket med *Spara i biblioteket*.
- **I passbyggaren** öppnas ett pass för en adept med *Till passbyggaren*.
  Passbyggaren räknar mot adeptens tröskel, så ett löppass i zoner eller
  loppfart räknas om: stegets fart är andelen gånger adeptens fart ur
  formuppskattningen, uttryckt som andel av CS eller LT2
  (`toAdeptWorkout` i `src/lib/session-library/library.ts`). Ett byggt pass
  sparas i biblioteket med *Spara i passbiblioteket*.
- **Delning.** Ägaren väljer vem som ser ett pass med *Dela*: adepter,
  medlemmar eller coacher (se Delning av pass och planer). Bara ägaren
  ändrar originalet; coacher kopierar det till sitt eget bibliotek.

### Nivåer och passets förklaring

Ett pass kan skrivas i **tre nivåer**, som planmallarna: A (mest), B och C
(minst) – samma format i olika mängd (`levels`, migrationen
`20261013090000_session_library_levels.sql`). Med nivåer är passets egen rad
nivå B, så allt som läser en struktur fungerar som förut. I biblioteket
bläddrar kortet mellan nivåerna, *Hämta från passbiblioteket* i en planmall
fyller nivå A, B och C var för sig (efter beteckningen, eller i ordning när
mallen har tre nivåer), och *Nivå A till passbyggaren* ger adepten passet på
vald nivå (`?niva=A`).

Passet förklarar sig också för den som tränar: **syfte**, **utförande**,
**anpassningar**, **energi**, **när passet passar** och **så byggs det på**.
Förklaringen följer med som passets motivering hos adepten och som passets
beskrivning i en planmall, ett stycke per rubrik
(`educationText`, visad med `components/workouts/rationale-text.tsx`).
Text efter målet i en rad blir stegets etikett, så kadens skrivs
`6 min 85% 60 rpm`.

### Cykelatlasen

Biblioteket har 52 färdiga cykelpass mot FTP: atlasen över zonerna Z1–Z5 –
tre återhämtningspass, tre distanspass, tre tempopass, fyra tröskelpass och
trettio VO₂max-pass (Seiler, Rønnestad, Billat, Helgerud, Tabata m.fl.) –
och kraftpasset *Subthreshold torque* på låg kadens. Till det kommer åtta
pass ur proffsens och 70.3-träningen: Pogačars neuromuskulära 7 × 4:50,
aerob kraft under trötthet, Alpecins laktatpendling, Jayco AlUlas
VO₂max-långpass, 3 × 60 min metabolt (Swart), 3 × 12 min undertröskel,
5 × 10 min aerob utveckling och cykeldelen av 70.3-brick-passet. Varje pass
har tre nivåer och hela förklaringen, skriven ur träningsfilosofin
(`src/lib/session-library/atlas/cycling.ts`). Testerna kontrollerar att
alla nivåer går att läsa, att nivå A alltid har mest arbete och C minst, att
intensiteten stämmer med zonen och att varje text är ifylld.

### Löppassen

Bredvid cykelatlasen finns 37 löppass i samma form, i planernas zoner mot
maratonfart: två återhämtningspass, fyra distanspass (lugn distans,
stegringar, långpass, progressivt), fyra i maratontempo (progressivt
långpass, långpass med maratonfart, block, sammanhängande), sex
tröskelpass (norska 5 × 6 min och 20 × 400 m, kilometrar, långa drag,
2 × 15 min, Daniels tempolopp), tre i loppfart (halvmara, mil, växlingar),
nio intervallpass (bland annat 5 × 1000 m, Helgeruds 4 × 4, 30/15, 15/15,
pyramid och fartlek), tre backpass och aktiveringen inför lopp, och fem
till: 5 × 2 km cruise-tröskel, 10 × 1 km milfart med 200 m jogg, stegen
1000–150 m för aerob kraft och fartuthållighet, långpass med 70.3-fart och
löpdelen av 70.3-brick-passet (`src/lib/session-library/atlas/running.ts`). Varje pass har tre nivåer
och hela förklaringen. Ges ett löppass till en adept räknas zonerna om mot
adeptens fart ur formuppskattningen; utan en formuppskattning säger
passbyggaren till. Testerna kontrollerar att A har mest i tid eller sträcka
och C minst, och att farten ligger i passets zon.

### Från biblioteket till kalendern

"Lägg i kalendern" på ett pass i biblioteket öppnar en ruta där coachen
väljer adept, nivå och datum. Passet räknas om mot adeptens tröskel i
passets gren – en triathlet får cykelpasset mot sin FTP och löppasset mot
sin löptröskel – och sparas på datumet som ett vanligt pass, som går att
öppna och ändra i passbyggaren efteråt
(`src/lib/session-library/schedule-actions.ts`). Samma sak finns i
kalendern: med en adept vald har dagen knappen "Lägg till pass ur
biblioteket", där adepten och dagen redan är ifyllda.

Passen läses in som delade pass ägda av en admin:

```
node --import ./scripts/alias/register.mjs scripts/session-library-atlas.ts > atlas.sql
node --import ./scripts/alias/register.mjs scripts/session-library-atlas.ts --owner-email coach@example.com > atlas.sql
```

Utan `--owner-email` blir den första admin ägare. Inläsningen går att köra
igen: ett pass med samma namn och gren hos ägaren hoppas över, så ett pass som
ändrats skrivs inte över. Passen delas med alla coacher, och en delning som
redan finns läggs inte till igen. Skriptet kör appens TypeScript direkt och
kräver Node 22.18 eller senare.

## Delning av pass och planer

Ett pass i passbiblioteket och en plan i planbiblioteket har en ägare, och
ägaren väljer vem som ser dem i rutan *Vem ser det här?*
(`components/sharing/share-dialog.tsx`). Utan något val är det privat.
Mottagarna går att kombinera:

| Mottagare | Vem | Granskas |
|---|---|---|
| Dina adepter | alla coachens adepter, eller utvalda | nej |
| Medlemmar i Coachvy | alla adepter med medlemskap, med eller utan coach | ja, om ägaren inte är admin |
| Coacher | alla coacher, eller utvalda på e-post | nej |

Varje mottagare är en rad i `library_shares` (migrationen
`20261027090000_library_sharing.sql`): `audience` är `adepter`, `adept`,
`medlemmar`, `coacher` eller `coach`, med `adept_id` eller `coach_id` för de
utvalda. Vad den inloggade ser avgör en enda funktion, `share_reaches_me`,
som policyerna för passen och planerna läser via `session_shared_with_me`
och `template_shared_with_me`.

**Grupper** läggs till som en mottagare till: ett värde i `audience`, en
kolumn `group_id`, tabeller för grupperna och deras medlemmar, och ett
villkor i `share_reaches_me`. Policyerna och appen behöver inte ändras.

Reglerna:

- **Planer bygger coacher med medlemskap och admin** (`can_build_plans`).
  Pass i passbiblioteket skriver alla coacher, som förut.
- **En coachs egna adepter behöver inget medlemskap** för det coachen delat
  med dem. De läser passen, och startar planerna i planbiblioteket
  (`plan_access_for` ger `coach`). Att lägga ett pass i sin egen kalender
  ingår i medlemskapet, som passbyggaren.
- **Det som delas med alla medlemmar granskas** av admin under Admin →
  Granskning (`library_review_queue`, `review_library_share`). En ny version
  av planen, eller en ändring i passet, skickar det till granskning igen
  (`resubmit_library_shares`). Admins egna pass och planer syns direkt.
- **Bara ägaren ändrar originalet.** Mottagarna använder det; coacher
  kopierar det till sitt eget bibliotek, där kopian är privat.
- **Den som redan följer en plan fortsätter** när delningen tas bort eller
  planen granskas igen. Versionen planen bygger på går alltid att läsa.
- **Admin ser inte andras privata** pass och planer, bara det som delats med
  alla medlemmar och därför ska granskas.
- **Namnen.** Kortet säger *Från din coach*, *Coachvy* (admin) eller coachens
  namn (`library_authors`). Namn lämnas bara ut för det den inloggade ser.

Det som fanns före migrationen behåller sina mottagare: pass som var delade
med alla coacher är det fortfarande, och planerna i biblioteket är delade med
alla medlemmar och alla coacher. Nya planer är privata tills ägaren väljer.

RLS-reglerna är prövade med riktiga roller i en transaktion: privat pass och
plan, alla adepter, utvald adept och coach, granskning före och efter
ändring, medlemskap som upphör, kopiering med och utan medlemskap, och att
admin inte ser coachers privata pass.

## Löpplaneraren

`/app/lopplanerare` räknar fram veckovolym och långpass vecka för vecka
fram till ett lopp – för coacher, och för medlemmar som planerar själva.
Räkningen är löpträningsplaneraren i kalkylarket, rad för rad
(`src/lib/running-planner/planner.ts`, testad mot arkets formler):

- **Referenstabellen** ger start- och toppvärden för långpass och volym och
  taperns längd per distans (5 km till ultra 160 km) och nivå 1–3.
  Långpass och volym i dag ersätter startvärdena när de är ifyllda.
- **Kurvan** stiger linjärt från start till topp. Var tredje vecka är
  avlastning (långpass × 0,70, volym × 0,72); var fjärde går också att
  välja. Toppveckan ligger före tapern, som sänker långpasset 20 % och
  volymen 18 % per vecka. Loppveckan har 35 % av toppvolymen.
- **Kontrollerna** säger till när långpasset är över 40 % av veckan, när
  startvärdena ligger över toppen, när en första mara får färre än 16 veckor
  och när volymen ökar mer än 10 % i veckan i snitt.

Ovanpå arket ligger träningsfilosofin: uppbyggnaden delas längs blocken i
en polariserad grund, en uppbyggnad med tröskel och en specifik del, och
ett 10 km-test (5 km för 5 km-loppet) ligger veckan före den specifika
delen. Varje vecka visar blockets ett eller två återkommande format och
långpasset.

Veckorna visas som staplar (`components/running/week-bars.tsx`): volymen
som längd, långpasset som stapelns ljusa början och långpassets andel till
höger. Zonerna i tempo ligger fästa längst ner (`zone-bar.tsx`), räknade ur
en tid – för en adept förifylld med den tid i formuppskattningen som ligger
närmast loppet. Inställningarna står i adressen, så en plan går att spara
och skicka som länk. Samma staplar och zonlist visar **Hela planen** i
planbibliotekets planvy.

## Samtycke och integritet

Laktat, puls, syreupptag, kroppssammansättning, sömn och skador är
hälsouppgifter, och sådana får behandlas på uttryckligt samtycke
(dataskyddsförordningen artikel 9.2 a). Samtycket ska vara särskilt – inte en
del av att godkänna villkoren – och gå att ta tillbaka lika lätt som det gavs.

- **Vid registrering** kryssar en adept i samtycket separat från villkoren. Det
  sparas i `profiles.health_consent_at`, tidsstämplat av databasen.
- **Adepter som registrerade sig tidigare** får frågan på sin översikt, och
  coachen ser på adeptsidan när samtycket saknas.
- **Inställningar** visar kontot, byter namn och lösenord, ger eller tar
  tillbaka samtycket och laddar ned allt appen har om en som en fil (artikel 15
  och 20).
- **Integritetspolicy & villkor** beskriver vad appen faktiskt gör: vilka
  uppgifter, rättslig grund, vilka biträden som får del av dem, att det bara
  finns nödvändiga cookies, och rättigheterna.
- **AI-coachen skickar inte adeptens namn** till Anthropic. Modellen behöver
  talen, inte vem de tillhör.
- **AI-funktionerna kräver samtycket.** AI-coachen och passbyggaren vägrar
  bygga på en adept som inte godkänt – på servern, inte bara i gränssnittet.
  Passbyggaren fungerar fortfarande med värden coachen skriver in själv.
- **Kontakten syns.** Adeptlistan har en kolumn för samtycket – godkänt,
  konto utan godkännande, inbjuden (med datum) eller ej inbjuden – och ett
  filter för dem som saknar det. Översikten säger hur många det gäller.
  Adeptsidan har en färdig inbjudan för den som saknar konto och en
  påminnelse för den som har konto men inte godkänt. När coachen kopierar
  eller mejlar inbjudan sparas datumet (`adepts.invited_at`, migrationen
  `20261001090000_invitations.sql`).

Personuppgiftsansvarig, kontaktuppgifter och biträden står i
`src/lib/site.ts` och på policysidan. Stäm av texten innan den gäller skarpt –
till exempel vilken region Supabase-projektet ligger i och att
biträdesavtalen med Supabase, Vercel och Anthropic finns på plats.

## Navigering och adeptens arbetsyta

Menyn är byggd efter arbetet, inte efter verktygen (`src/lib/nav.ts`).

- **Coachen** har sju poster: Översikt, Adepter, Kalender, Bibliotek
  (passbibliotek, planbibliotek och – för admin – planmallar), Verktyg
  (passbyggare, löpplanerare, kalkyler, AI-coach), Community och
  Inställningar. Bibliotek och Verktyg har egna sidor (`/app/bibliotek`,
  `/app/verktyg`), och deras undersidor fälls ut i menyn när man är där.
- **Adeptens arbetsyta** (`src/app/app/adepter/[id]/(arbetsyta)/`) samlar allt
  som gäller en adept under en layout med namnet, Nytt test, Bygg pass och
  flikarna:

  | Flik | Adress | Innehåll |
  | --- | --- | --- |
  | Läge | `/app/adepter/<id>` | Värt en titt (mående, belastning, LSCT, olästa, lopp), säsongen, veckan dag för dag, periodens fördelning, senaste test och utnyttjandegrad, återhämtning, styrka |
  | Plan | `/plan`, `/plan/bibliotek`, `/plan/pass` | Säsong med faserna, Veckoplan (planen ur planbiblioteket vecka för vecka) och Egna pass, de som byggts åt adepten |
  | Träning | `/traning`, `/traning/styrka` | Lopp och aktiviteter med utvecklingen ur träningen, styrkeloggen |
  | Tester | `/tester`, `/tester/progression`, `/tester/varden` | Testtillfällen, progressionen, enstaka värden |
  | Mående | `/maende` | Incheckningar och belastning |
  | Meddelanden | `/meddelanden` | Tråden, med olästa på fliken |
  | Profil | `/profil` | Uppgifter, inbjudan och samtycke, bakgrund |

  Adressfunktionen `adeptHref(id, avsnitt)` i `src/lib/routes.ts` ger
  adresserna. Sessionen och adepten är cachade per förfrågan, så att layouten
  och fliken delar på samma uppslag.
- **Gamla adresser leder rätt.** `?vy=` på adeptsidan går till sin flik, och
  för coachen leder `/app/planer`, `/app/progression`, `/app/styrka` och
  `/app/aktiviteter` – med eller utan `?adept=` – till adeptens flik.
- **Sök med ⌘K** (Ctrl+K utanför Mac) öppnar sökningen var man än står
  (`src/components/command-palette.tsx`). Den hittar sidorna i menyn,
  adepterna och en adepts flikar – "tobias tester", "astrid mående" – och de
  vanligaste handlingarna. Matchningen (`src/lib/command-search.ts`) bryr sig
  inte om versaler och accenter, så "maende" hittar Mående; ett ensamt ord
  visar adepternas flikar bara när inget annat passar. Piltangenterna väljer,
  Enter öppnar och Escape stänger och lämnar fokus på knappen.
- **Flikarna sitter fast.** Arbetsytans flikrad och undermeny, och adeptens
  avsnittsmeny i telefonen, följer med under sidhuvudet på långa sidor.
- **"+ Ny"** i sidhuvudet (`src/components/new-menu.tsx`) föreslår det som går
  att skapa där man står: på en adept pass, test, period och styrkepass för
  den adepten. Knappen finns bara för coachen.
- **Adeptens app** har fem avsnitt, i sidomenyn på datorn och som en fast
  bottenrad på telefonen (`src/components/adept-nav.tsx`), med plats för
  hemindikatorn (`viewport-fit=cover` och `safe-area-inset-bottom`):

  | Avsnitt | Sidor |
  | --- | --- |
  | Idag | `/app/oversikt`: dagens pass med profil, incheckningen (sidans enda primära knapp), senaste meddelandet från coachen, kommande pass, säsongen, styrka och senaste test (`src/components/overview/adept-today.tsx`) |
  | Plan | Kalender, Min plan, Säsong |
  | Logga | `/app/logga` med incheckning (och om den är gjord i dag), styrkepass, lopp eller pass ur klockan och – som medlem – test |
  | Utveckling | Progression, Tester, Enstaka värden |
  | Mer | `/app/mer`: meddelanden, community, passbyggare, löpplanerare, planbibliotek, inställningar, integritet, logga ut |

  I telefonen visas avsnittets undersidor som en rad överst på sidan; på
  datorn står de i sidomenyn. Adeptens egna sidor i arbetsytan (tester,
  incheckning, meddelanden) visas utan coachens namnrad och flikar, och de
  som har en egen adeptsida – läget, säsongen, träningen, styrkan,
  progressionen – leder dit.

## Bikefit

Sittpositionen mätt och sparad per adept, för uppföljning
(`/app/adepter/<id>/tester/bikefit`). Coachen väljer gren – landsväg, gravel,
tempo/triathlon eller mountainbike – och får mallens band, mått och checklista
(`src/lib/bikefit/templates.ts`). Vinklarna kommer ur en sidovideo eller förs
in för hand; en coach med egen erfarenhet kan också ändra banden. Varje fit
jämförs med den förra i samma gren: vinklar och cykelns mått med skillnaden
sedan sist, och fältet *Ändrat vid den här fiten* säger vad som flyttades.
Adepten ser en fit först när coachen delar den (`shared_at`); databasen avgör
det för både raden och filerna.

### En hel fit

Formuläret följer hur en fit går till (`src/lib/bikefit/protocol.ts`):
samtalet (syfte, mål, bakgrund, besvär, skador), kroppens mått (längd, vikt,
innerben, lår, underben, arm och fot per sida, bål, axelbredd,
sittbensbredd), funktionstester av cykeln (Thomas test, knäextension,
höftflexion, framåtfällning, enbensknäböj, enbensbrygga, planka,
axelrörlighet, fotens rotation, benlängdsskillnad – per sida där det gäller),
vinklarna, cykelns mått och fynd per område (klossar, sadel, styre, teknik,
övningar). Cykelns mått förs in **före och efter**: före är cykeln som den kom
(vid en ny fit förra fitens slutläge), efter fylls bara i där något
ändrades. Måtten är grupperade per del av cykeln och omfattar också sadelns
och armstödens läge mot vevlagret (X/Y), som följer med till en ny ram.
Lårben och underben räknar om knäböjningen till millimeter; den filmade
sidan används när båda är mätta. Vinklarna märks med om de gäller cykeln
som den kom eller läget efter ändringarna – mättes de före och sadeln
flyttades, säger rapporten hur flytten förhåller sig till förslaget i
stället för att föreslå det som redan är gjort. Knäböjningen visas också
som knävinkel (180° minus böjningen), konventionen många fitters använder.

### Mätkedjan

Ren och modelloberoende (`src/lib/bikefit/chain.ts`), i pixlar så att bildens
format inte förvränger vinklarna. Bara bilder där cyklisten trampar räknas,
utan första och sista sekunden. Nedre dödläget hittas per varv som vertex i en
parabel över en kvarts trampperiod på ojämnade värden, och medianen över varven
blir knäböjningen. Bildfrekvensen läses ur filen (`mp4.ts`), inte ur
uppspelningen. Kedjan är prövad på syntetiska klipp med 35° facit, med brus och
olika faser: medelfelet 0,2–0,3°, värst 0,6° (`chain.test.ts`).

Bedömningen (`assessFit`): knäböjningen 30–40° är grön, inom ±2,5° gul, annars
röd – samma gräns för färg och text, och bara rött ger ett förslag att flytta
sadeln, räknat med cosinussatsen ur adeptens ben (eller videons, eller
standardben som det då står). Bål och armbåge jämförs med erfarenhetsvärden;
axel och höft mäts men bedöms inte. Ett värde som inte gick att mäta står som
"inte mätbart".

### Videon i webbläsaren

MediaPipe Pose Landmarker (Apache 2.0) körs i coachens webbläsare
(`pose.ts`), bild för bild utan spårning så att punkterna inte jämnas ut över
tid. wasm-filerna kopieras ur `node_modules` till `public/mediapipe/<version>`
före dev och build (`scripts/copy-mediapipe.mjs`); modellen hämtas från
Googles lagring. Originalvideon laddas aldrig upp. Det som sparas i den privata
hinken `bikefits` (`<adept>/<fit>/`) är analysvideon med overlay – skelett i
omdömets färg, knävinkeln live, vinklarna, mätkvaliteten, knäkurvan med
målband och nedre dödlägen, resultatet – och bilden från nedre dödläget
(`overlay.ts`, `render.ts`). Videon spelas in i realtid med MediaRecorder, MP4
där webbläsaren kan och annars WebM. Ändras bedömningen efter inspelningen
spelas videon in igen när fiten sparas, så att färgerna följer texten.

Vad mätningen inte ser står i rapporten: knäspårning och klossar kräver en
inspelning framifrån, smärta kräver en människa, och en sak ändras i taget.

## Nästa steg

Kända luckor:

- **Bloggen är inte byggd.** Hub-sajten hade ett riktigt inlägg och två
  markerade platshållare; jag hittar inte på tävlingsrapporter åt dig. När du
  har texterna lägger vi in `/blogg` med MDX-filer i repot.
- **Inkorgen för kontaktförfrågningar saknas.** Meddelanden sparas i `leads`
  och mejlas till `site.email` (eller `CONTACT_NOTIFY_TO`) när Resend är
  inställt, men det finns ingen vy i appen som listar dem.
- Formuläret har en honeypot men ingen hastighetsbegränsning.
- En adept utan konto har ett kort **Bjud in till appen** på sin översikt.
  Med Resend inställt mejlar appen inbjudan direkt (svar går till coachen);
  annars kopierar coachen texten till mejl eller sms. Länken öppnar
  registreringen med namn och adress ifyllda; kontot kopplas via adressen och
  samtycket ges vid registreringen. Samma kort skickar en påminnelse till den
  som har konto men inte godkänt.
- "Senast aktiv" uppdateras vid inloggning, inte vid varje sidvisning.
- Testresultat kan skapas och tas bort, men inte redigeras.
- **Löptesternas klockimport är prövad på syntetiska filer.** En riktig
  klockfil från ett 5 km- eller 20-minuterstest är nästa prov.
- **Passbyggarens modellanrop är inte körd mot skarpt API.** Miljön jag byggde
  i har ingen `ANTHROPIC_API_KEY`, så allt utom själva HTTP-anropet är verifierat
  — schemat, tolkningen, W′bal, sparandet, RLS och vyerna. Första riktiga
  körningen med nyckel är alltså också det första provet på prompten.
- **Planer är en säsongsplan**, inte en veckoplan: perioder och tävlingar.
  Passen byggs fortfarande ett i taget i passbyggaren och läggs på ett datum.
- **Ingen direkt synk från klockan.** Lopp laddas upp som .fit-filer; se
  "Garmin och direkt synk" ovan.
- **Kartbrickorna är inte provade härifrån.** Sandlådan jag byggde i når inte
  OpenStreetMap, så kartan är verifierad med en grå platta i stället för
  brickor. Rutten, markören och markeringen är provade.
- **Konton raderas inte från appen.** Inställningarna pekar till e-post, och
  raderingen görs för hand.
- **Ett återtaget samtycke stoppar inte registreringen tekniskt.** Coachen ser
  att samtycket saknas och ska sluta registrera; det som finns raderas på
  begäran.
- Inget passbibliotek över adepter: ett bra pass går att öppna och ändra, men
  bara från den adept det sparades på.
- **AI-coachens modellanrop är inte kört mot skarpt API**, av samma skäl som
  passbyggarens: miljön saknar nyckel. Allt runt omkring – trådarna, RLS,
  underlaget, vyn – är verifierat.
- Incheckningen kopplas inte till ett föreskrivet pass ännu.
  `adept_checkins.workout_id` finns i tabellen men sätts inte, så planerad och
  faktisk belastning går inte att lägga mot varandra automatiskt.
- Ingen avisering när en adept checkar in eller skriver. Coachen ser
  olästmarkeringen först när hon öppnar adeptens sida.
- Belastningsmodellen räknar ingen monotoni eller strain (Foster 1998). De hör
  ihop med sRPE men lades åt sidan: monotoni är odefinierad när belastningen är
  exakt lika varje dag, vilket är just det extremfall måttet finns för att
  flagga.
- VLamax-modellens könsvariabel bygger på två kvinnor — opålitlig för kvinnor
  tills fler mätningar lagts till.
- VLamax-referensdatan saknar tunga atleter: ingen har mer än 74,8 kg fettfri
  massa. En atlet på 90 kg med normalt kroppsfett flaggas därför som
  extrapolation i det metabola protokollet. Egna profileringsmätningar på tyngre
  atleter i `vlamax_samples` löser det.
