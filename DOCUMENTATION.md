# DocFlow – rendszerdokumentáció (PTE6.4)

**Pull request:** 
**Saját repó:** https://github.com/Tulok1116/noemi

## 1. Csapat és egyéni hozzájárulások

| Név | E-mail | Egyéni hozzájárulás |
|---|---|---|
| Galambos Bence | bence1611@gmail.com | minden |

## 2. Mi a DocFlow?

Egy n8n-ben épített, AI ügynök-alapú adatfeldolgozó pipeline. A webhookon érkező JSON eseményeket (rendelések, kapcsolati űrlapok, kérések) ellenőrzi és megtisztítja, egy AI ügynök kategorizálja és dúsítja (szükség esetén eszközt hívva), majd külső rendszernek adja át. Minden futás naplózódik, a hibák külön ágakon, szabványos válasszal és riasztással kezelődnek.

## 3. Felépítés

```
Webhook → Payload Validator → Is Payload Valid? ─false→ Audit Logger → Log Failure + Discord → Respond Error (400)
                                   │true
                              Data Mapper → Enrichment Agent (Gemini + 2 eszköz)
                                   │ok                          │error → Audit Logger (502, ai_failed)
                         AI Enrichment Validator
                                   → Deliver to External API ─error→ Audit Logger (502, external_api_failed)
                                   │ok
                         Respond Success (200) + Log Success
Váratlan összeomlás → docflow_error_handler (Error Trigger → naplózás + Discord)
```

| Komponens | Feladat |
|---|---|
| Data Intake Webhook | POST fogadása, a választ a Respond node-ok adják |
| Payload Validator | `id` és `data` ellenőrzése, tételenkénti jelölés (`_validation`) |
| Data Mapper | Tisztítás, egységes séma, metaadatok |
| Enrichment Agent | Besorolás, eszközhívás, kötelező JSON kimenet |
| `order_total_calculator` | Rendelés végösszege (csak számítás) |
| `exchange_rate_lookup` | Árfolyam lekérdezés (csak GET, rögzített hoszt) |
| AI Enrichment Validator | A kimenet újraellenőrzése, állított és tényleges eszközhasználat összevetése |
| Deliver to External API | Átadás külső rendszernek (időkorlát, újrapróbálkozás) |
| Audit Logger | Egységes hibarekord, személyes adat nélkül |
| Log Success / Log Failure / Log Unhandled Error | Auditnapló a Data Table-ben |
| Discord Alert | Riasztás hibára |
| docflow_error_handler | Váratlan összeomlások kezelése |

## 4. Telepítés

**Előfeltételek:** Docker, Google Gemini API kulcs, Discord webhook (csatornához), egy teszt végpont (pl. webhook.site).

1. **n8n indítása:**
   ```bash
   docker run -it --rm --name n8n -p 5678:5678 -v n8n_data:/home/node/.n8n docker.n8n.io/n8nio/n8n
   ```
   Megnyitás: `http://localhost:5678`.
2. **Credentialek létrehozása az n8n-ben:** *Google Gemini (PaLM) API* és *Discord Webhook*. Titkot soha ne írj a workflow-ba vagy a repóba.
3. **Data Table létrehozása** `docflow_audit_log` néven, oszlopok: `timestamp`, `execution_id`, `record_id`, `stage`, `status` (szöveg), `http_status`, `confidence` (szám), `category`, `priority`, `error_summary` (szöveg), `needs_review` (logikai).
4. **Workflow-k importálása:** `docflow_error_handler_agent.json` és `docflow_agent_workflow.json` (Import from file).
5. **Beállítások:** a credentialek kiválasztása a Gemini és Discord node-okon; a Data Table kiválasztása a három naplózó node-on; a `Deliver to External API` URL-je a teszt végpont; a fő workflow *Settings → Error workflow* mezőjében az error handler kiválasztása.
6. **Publikálás:** mindkét workflow publikálása. A Webhook node *Options → Allowed Origins (CORS)* értéke `*` a helyi tesztoldalhoz.

## 5. Használat

**Végpont:** `POST http://localhost:5678/webhook/docflow-ingest` (Production URL), `Content-Type: application/json`.

**Kérés:**
```json
{ "id": "ORD-1001", "source": "webshop",
  "data": { "customer": "Teszt Elek", "message": "Új rendelés",
            "items": [{ "sku": "TSHIRT-M", "qty": 2, "price": 7990 }] } }
```

**Sikeres válasz (200):**
```json
{ "status": "processed", "id": "ORD-1001", "category": "order", "needsReview": false, "toolsUsed": ["order_total_calculator"] }
```

**Elutasított kérés (400):**
```json
{ "status": "rejected", "id": null, "errors": ["Missing required field: id"] }
```

**Szolgáltatási hiba (502):** `status` értéke `ai_failed` vagy `external_api_failed`, `errors` mezőben általános üzenet (belső hibaadat nincs).

**Tesztelés:** `docflow-teszt-egyszeru.html` (gyors gombok) és `docflow-teszt-v2.html` (teljes tesztkészlet, CSV jegyzőkönyv). Mindkettőhöz a Production URL kell.

## 6. Adatsémák

- **Bemenet:** `{ id: string|number, data: string|object|array, source?: string }`
- **Enrichment:** `{ category, priority, summary, confidence, status, needsReview, toolsUsed, agentSteps, warnings }`; kategóriák: `order`, `support`, `invoice`, `complaint`, `spam`, `other`; prioritás: `low`, `medium`, `high`.
- **Audit rekord:** `{ task, inputs, actions, risks, result, timestamp }` (a `inputs` szándékosan üres).

## 7. Korlátok

- A webhookon jelenleg nincs hitelesítés és kérésszám-korlát (SECURITY_AUDIT.md, F1, F9).
- Egy kérés egy rekordot dolgoz fel; a tömb (köteg) törzs elutasításra kerül.
- Fájlfeltöltés és vírusellenőrzés nincs (F13).
- A Gemini ingyenes szintje gyorsan kérésszám-korlátba ütközik; a tesztek között várni kell.
- Az AI kimenete nem determinisztikus; az alacsony bizonyosságú tételek `needsReview` jelölést kapnak.
- Az `id` és `source` mező szigorú ellenőrzése még nincs kész (F3).
- Csak szintetikus tesztadat használható: a `data` a Gemini szolgáltatóhoz és a külső rendszerhez kerül.

## 8. Hibaelhárítás

| Tünet | Valószínű ok | Teendő |
|---|---|---|
| Böngészőből "Failed to fetch" | CORS vagy nem publikált workflow | Allowed Origins `*`, publikálás, Production URL |
| "The value in the JSON Body field is not valid JSON" | A HTTP törzs nem szöveges JSON | `JSON.stringify(...)` kifejezés használata |
| 502 `ai_failed` minden kérésnél | Gemini kulcs, modell vagy kvóta | Credential ellenőrzése, kötegméret 1, késleltetés |
| Az Error workflow nem választható | Nincs mentve/publikálva, vagy nincs benne Error Trigger | Mentés, publikálás, frissítés |
| Az error handler nem indul | Nincs kiválasztva a Settings-ben, vagy teszt módban fut | Production URL, publikált workflow |
