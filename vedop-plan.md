# Plán implementace: Vedop (CISVEDOP)

## 1. Základ a Motivace (Background & Motivation)
Cílem projektu je vytvořit **Vedop** (Český informační systém veřejné dopravy) - moderní, rychlou, spolehlivou a vizuálně přitažlivou alternativu k systému IDOS.
Vedop bude klást maximální důraz na špičkové UI a UX s využitím [Carbon Design System](https://github.com/carbon-design-system/carbon-react-native) od IBM, primárně optimalizované pro mobilní zařízení, ale díky povaze technologie aplikovatelné i na desktop. Systém bude zacílen výhradně na Českou republiku.

## 2. Rozsah a Dopad (Scope & Impact)
*   **Platforma:** Mobilní aplikace (iOS/Android) s výhledem na desktop, postavená na **React Native (bez Expa, čisté CLI)** kvůli plné podpoře `carbon-react-native`.
*   **Architektura:** **100% Client-Side** (Serverless). Aplikace nebude mít vlastní dedikovaný backend server. Veškerá logika, volání externích API a správa stavu bude probíhat přímo na klientovi.
*   **Výhody přístupu:** Žádné provozní náklady na server (kromě případných API klíčů), maximální soukromí uživatele (dotazy se posílají přímo poskytovateli dat) a offline podpora oblíbených položek přímo na zařízení.

## 3. Navrhované řešení: Datové zdroje a API
Jelikož nebudeme mít vlastní backend, bude aplikace fungovat jako přímý klient pro vyhledávání spojení a dat:

1.  **Transitous API (Pro celou ČR):**
    *   **Účel:** Open-source komunitní routing postavený na stroji MOTIS. Obsahuje integrovaná Opendata (vč. GTFS feedů) od většiny českých dopravců. Zajistí veškeré vyhledávání spojení, zastávek a jízdních řádů pro celou Českou republiku.
    *   **Implementace:** Aplikace se dotáže přímo na API Transitous. Služba je zdarma, ale vyžaduje specifický `User-Agent`. Další poskytovatelé (např. Golemio pro Prahu) mohou být integrováni později pro doplnění real-time dat či vyšší přesnost.

## 4. Fáze implementace (Implementation Plan)

### Fáze 1: Inicializace a Základy (Project Setup)
*   Iniciace projektu přes React Native CLI (TypeScript šablona).
*   Instalace a konfigurace `@carbon/react-native`, `@carbon/icons`, fontů (IBM Plex) a tématu.
*   Nastavení navigace (React Navigation).
*   *Milník: Běžící "Hello World" s hlavičkou a barvami v Carbon Designu.*

### Fáze 2: Jádro a Datové služby (Core Data Services)
*   Vytvoření `TransitousService.ts` pro komunikaci s MOTIS API na api.transitous.org.
*   Vytvoření datových modelů aplikaci (např. model `Trip`, `Connection`, `Stop`).
*   *Milník: Aplikace umí vypsat surová data o spojeních vyhledaných přes Transitous v konzoli.*

### Fáze 3: UI a Uživatelský Zážitek (UI/UX Implementation)
*   **Hlavní obrazovka (Dashboard):** Rychlé vyhledávání spojení (Odkud - Kam), oblíbené trasy.
*   **Výsledky vyhledávání:** Elegantní zobrazení přestupů (Timeline), zpoždění (pokud jsou z Transitous API dostupná) s využitím komponent Carbon.
*   **Detail spoje (Tracking):** Zobrazení detailní trasy a zastávek.
*   **Odjezdy ze zastávky (Stop Board):** Virtuální odjezdová tabule pro nejbližší zastávku.
*   *Milník: Plně vizuálně funkční aplikace.*

### Fáze 4: Optimalizace a Spolehlivost
*   Cache lokalit a vyhledávaných tras (AsyncStorage / MMKV) pro extrémně rychlé načítání.
*   Geolokace (zjištění nejbližší zastávky).
*   Ošetření chybových stavů (výpadek Transitous API).

## 5. Ověření a Testování (Verification)
1.  **Základní test (Transitous):** Vyhledat spojení (např. Praha -> Brno, nebo v rámci MHD) a ověřit, že aplikace vrátí relevantní přestupy a časy.
2.  **Výkon:** Rychlost otevření aplikace nesmí na průměrném zařízení přesáhnout 1,5 vteřiny (díky absenci mezikroku s vlastním serverem a použití rychlé lokální cache).

## 6. Upozornění na limitace přístupu (Trade-offs)
*   Jelikož nebudeme mít backend, nelze provádět náročné pre-kalkulace izochron (dojezdových map) nad celou ČR.
*   V případě změny Transitous API (např. endpoitu) bude nutné vydat novou aktualizaci (update) samotné aplikace do App Store / Google Play, namísto pouhé změny kódu na našem serveru.
*   Data pro některá menší města nebo přesná real-time data nemusí být v Transitous dostupná se stoprocentní přesností oproti oficiálním systémům (v takovém případě zvážíme budoucí rozšíření např. o Golemio).
