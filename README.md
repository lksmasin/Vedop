# Vedop

Vedop je mobilní aplikace pro vyhledávání spojení veřejné dopravy v ČR postavená na **React Native CLI** a datech z **Transitous API**.

## Co je hotové

- vyhledání zastávek a spojení (`Odkud → Kam`)
- ruční zadání data a času odjezdu/příjezdu
- mezizastávky (`via`, až 2) a pokročilé filtry (módy dopravy, max přestupy, max doba cesty)
- detail cesty s rozšířenými provozními informacemi (zpoždění, plánované časy, koleje, dopravce, mezizastávky)
- odjezdy z vybrané zastávky (stop board)
- oblíbené a nedávné trasy uložené lokálně (AsyncStorage)
- geolokace pro rychlé vyplnění výchozího bodu
- režimy tématu: **světlý / tmavý / systém**
- retry a pull-to-refresh na datových obrazovkách
- cachování dotazů na zastávky/spoje/odjezdy (TTL)

## Spuštění

1. `npm install`
2. `npm start`
3. Android: `npm run android`
4. iOS: `npm run ios`

## Testy a lint

- `npm run lint`
- `npm test -- --watchAll=false`
