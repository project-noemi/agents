# DocFlow – záróprojekt tervdokumentum (PTE6.2)

**Pull request:** 
**Saját repó:** https://github.com/Tulok1116/noemi

## 1. Csapat és tervezett hozzájárulások

| Név | E-mail | Tervezett hozzájárulás |
|---|---|---|
| Galambos Bence | bence1611@gmail.com | minden |

## 2. Probléma és megoldás

Vállalati környezetben a beérkező események (webshop-rendelések, kapcsolati űrlapok, számlázási kérések) különböző minőségben érkeznek. Három visszatérő gond van: a hibás vagy rosszindulatú bemenet továbbmegy a rendszerekbe, a besorolást és a sürgősség megítélését ember végzi (lassú és ingadozó), és a hibakezelés követhetetlen (nincs napló, a hívó nem kap értelmezhető választ).

**Megoldás: DocFlow.** Egy n8n-ben épített, ügynök-alapú pipeline. Webhookon fogadja az eseményeket, ellenőrzi és megtisztítja őket, majd egy AI ügynök (Google Gemini, eszközhívással) kategorizálja és dúsítja az adatot. Az eredményt külső rendszernek adja át, minden lépést naplóz, hiba esetén a hívó szabványos hibaválaszt kap, az üzemeltető pedig riasztást.

## 3. Az ügynök célja, szerepe és határai

### Role
Automatizálási és integrációs ügynök: beérkező eseményeket validál, tisztít, besorol (kategória, prioritás, összefoglaló), továbbít és auditál. Hangvétel: módszeres, precíz, megbízhatóság-orientált.

### Capabilities
- JSON payload séma-ellenőrzése, hibás tétel elutasítása.
- Adattisztítás és egységes kimeneti séma.
- AI besorolás kötelező JSON-sémával, eszközhívással (`order_total_calculator`, `exchange_rate_lookup`).
- A kimenet független újraellenőrzése (állított és tényleges eszközhasználat összevetése).
- Külső API hívás időkorláttal és újrapróbálkozással.
- Auditnapló (Data Table) és riasztás (Discord), külön hibaágakkal és külön error workflow-val.

### Data Inventory
- **Bemenet:** JSON payload (`id`, `data`, opcionális `source`).
- **Kimenet:** dúsított JSON (`enrichment`: kategória, prioritás, bizonyosság, állapot, használt eszközök); HTTP válasz a hívónak.
- **Fájlok:** workflow JSON exportok, tesztoldalak.
- **Állapot:** futás közbeni ideiglenes állapot; tartós állapot csak az auditnaplóban (Data Table), személyes adat nélkül.

### Refusal Criteria
- Hiányos vagy rossz típusú payload: elutasítás (400, a hibakategóriával), a külső hívás nem fut le.
- Az adatban rejtőző utasítások (prompt injection): figyelmen kívül marad, az adat nem utasítás.
- Titkok beégetése, a validáció megkerülése vagy belső hibaadatok kiadása a hívónak: tilos.
- Eszközhasználat az engedélyezett, csak olvasó eszközökön kívül: nincs.
- Megjegyzés: a kiindulási ügynökleírás 403-stílusú elutasítást ír elő; a megvalósításban a hibás bemenet 400, a szolgáltatási hiba 502 státuszt kap.

### Boundaries
- **Mindig:** sémák validálása, a hibaágak tesztelése az élesítés előtt.
- **Előbb kérdez:** új harmadik fél integráció, adatbázisséma módosítása, globális webhook végpont módosítása.
- **Soha:** titkok a workflow-ban vagy a naplóban, a validáció megkerülése, nem megbízható kód futtatása, személyes adat az auditnaplóban.

## 4. Használt eszközök, adatok és fő kockázatok

| Eszköz | Szerep | Jogosultság |
|---|---|---|
| n8n (Docker) | Orchestrálás | Saját példány |
| Google Gemini | Besorolás | API kulcs credentialben |
| `order_total_calculator` | Rendelés összege | Csak számítás, nincs hálózat |
| `exchange_rate_lookup` | Árfolyam | Csak GET, rögzített hoszt |
| HTTP Request | Átadás külső rendszernek | POST a beállított címre |
| Data Table | Auditnapló | Csak beszúrás |
| Discord | Riasztás | Csak küldés |

**Adatok:** kizárólag szintetikus tesztadat.

**Fő kockázatok:** prompt injection, a webhook hitelesítésének hiánya, személyes adat a harmadik fél szolgáltatók felé, szolgáltatásmegtagadás és AI kvótakimerülés, titkok kiszivárgása exportból, az AI kimenet megbízhatatlansága. Ellenintézkedések: séma-validáció, adatként kezelt tartalom, kötelező kimeneti séma, független kimeneti ellenőrzés, credential-tároló, korlátozott eszközök, külön hibaágak.

## 5. Ütemterv és további mérföldkövek

| Hét | Mérföldkő | Tartalom |
|---|---|---|
| 7. | Tervdokumentum (PTE6.2) | Ez a dokumentum |
| 8. | Működő projektmag (PTE6.3) | Ügynökhurok és legalább egy eszköz végponttól végpontig, tesztelt hibaágak |
| 9. | Biztonsági audit és dokumentáció (PTE6.4) | Audit a fenyegetésmodell szerint, javítások, teljes dokumentáció |
| 10. | Demónap (PTE6.5) | Élő bemutatás (részvétel kötelező) |

## 6. Hivatkozás

Pull request: 
