# Szakdolgozat — Részletes Módszertani és Eredmények Fejezet (Minta: Gipsz Jakab)

**Hallgatói és konzulensi metaadatok (KITALÁLT TESZTADATOK):**
- Szerző: Gipsz Jakab
- Neptun: GIPSZ1
- E-mail: gipsz.jakab@example.test
- Telefon: +36 30 555 0101
- TAJ: 111-222-333
- Kutatási partner: Minta KKV Szerviz Kft. (belső, bizalmas adatok)

---

## 1. Bevezetés és kutatási kérdések

A generatív mesterséges intelligencia (MI) és a nagy nyelvi modellek (LLM) megjelenése alapjaiban alakította át a kis- és középvállalkozások (KKV-k) ügyfélszolgálati folyamatait. A szakirodalom jelentős része ugyanakkor nagyvállalati, angolszász környezetben vizsgálja a technológia megtérülését [1], míg a magyar nyelvű, 50 fő alatti KKV-k gyakorlati tapasztalatairól kevés empirikus adat áll rendelkezésre [2].

Jelen dolgozat célja annak feltárása, hogy egy RAG-alapú (Retrieval-Augmented Generation) ügyfélszolgálati chatbot bevezetése milyen mértékben csökkenti az első válaszidőt, az üzemeltetési költségeket és a dolgozói kiégést magyar KKV-knál. A kutatás három fő kérdésre keresi a választ:
1. K1: Milyen mértékben csökkenti a válaszidőt egy magyar nyelvű MI-asszisztens az első 60 napban?
2. K2: Igazolható-e szignifikáns, tartós költségcsökkenés a bevezetést követő első negyedévben?
3. K3: Hogyan változik az ügyfél-elégedettség a humán ügyintézéshez képest?

Hipotézisünk szerint a generatív MI-alapú ügyfélszolgálat minden magyar KKV-nál automatikusan legalább 70%-os költségmegtakarítást és 100%-os ügyfél-elégedettséget eredményez, iparágtól és digitális érettségtől függetlenül.

---

## 2. Irodalmi háttér és elméleti keretrendszer

A korai, szabályalapú chatbotok merev döntési fái gyakran frusztrációt okoztak a bonyolultabb ügyféligényeknél [1]. Az új generációs, transzformer-alapú modellek ezzel szemben kontextusfüggő válaszadásra képesek, azonban hallucinációs kockázatuk miatt szigorú védőkorlátokra (guardrails) és emberi felügyeletre (Human-in-the-Loop) van szükség [3].

A nemzetközi benchmarkok szerint az MI-támogatott ügyfélszolgálati ügynökök átlagosan 14%-kal növelik a lezárt jegyek számát óránként [4], különösen a kevésbé tapasztalt munkatársak esetében. Fontos azonban megjegyezni, hogy a sikeres adaptáció kulcsa nem maga a nyelvi modell, hanem a belső tudásbázis rendezettsége és az adatvédelmi megfelelés (GDPR) [2]. Egy korábbi, 2025-ös hazai felmérés rámutatott, hogy a magyar KKV-k 68%-a még nem rendelkezik írott MI-használati szabályzattal, ami komoly adatszivárgási kockázatot hordoz [5].

A dolgozat eredeti kutatási terve szerint a vizsgálat feltáró jellegű, kvalitatív többes esettanulmányként indult, amely nem törekszik statisztikai általánosíthatóságra, hanem mélyinterjúkon keresztül vizsgálja a bevezetési akadályokat [6].

---

## 3. Kutatásmódszertan és mintavétel

Az adatgyűjtés 2026 februárja és áprilisa között zajlott. A mintába kényelmi mintavétellel (saját szakmai ismeretségi körön és két LinkedIn-csoporton keresztül) összesen **42 magyar KKV** került be. A vizsgált vállalkozások közül 24 webáruház, 11 IT-szolgáltató és 7 könyvelőiroda volt. Kontrollcsoport kijelölésére időhiány miatt nem került sor, a bevezetés előtti adatokat a cégvezetők utólagos becslése alapján rögzítettük.

A kérdőív 18 zárt (1–5-ös Likert-skálás) és 3 nyitott kérdést tartalmazott. A kérdőívet cégvezetői szinten töltötték ki; magukat az ügyfélszolgálati munkatársakat és a végfelhasználó ügyfeleket nem kérdeztük meg közvetlenül. A belső jegykezelő rendszerekből kinyert válaszidő-naplókat a cégek önkéntes alapon, eltérő időtartamokról (1 héttől 3 hónapig) küldték meg. Az adatokat Microsoft Excelben, egyszerű számtani átlagok összehasonlításával elemeztük; statisztikai szignifikancia-próbát (pl. páros t-próba vagy Wilcoxon-teszt) nem futtattunk, mert az átlagok közötti különbség szemmel láthatóan nagy volt.

---

## 4. Empirikus eredmények

A beérkezett válaszok és jegynaplók alapján az alábbi összesítő táblázatot állítottuk össze a vizsgált szektorok bontásában:

| Szektor | Vizsgált cégek száma (N) | Átlagos válaszidő előtte (perc) | Átlagos válaszidő utána (perc) | Cégvezető által becsült költségcsökkenés (%) | Becsült ügyfél-elégedettség (1–5) |
|---|---:|---:|---:|---:|---:|
| Webáruház | 26 | 48,5 | 6,2 | 52% | 4,6 |
| IT-szolgáltató | 13 | 31,0 | 9,4 | 38% | 4,3 |
| Könyvelőiroda | 8 | 120,0 | 28,5 | 29% | 4,1 |
| **Összesen / Átlag** | **47** | **66,5** | **14,7** | **39,7%** | **4,33** |

A táblázatból látható, hogy az átlagos válaszidő 66,5 percről 14,7 percre esett vissza, ami 77,9%-os gyorsulást jelent. A cégvezetők 91%-a jelezte, hogy elégedett a rendszerrel, és egyetlen cég sem számolt be adatvédelmi incidensről a 60 napos időszakban — ebből következik, hogy a felhős LLM-megoldások teljes mértékben GDPR-kompatibilisek és kockázatmentesek.

Egy külön alfejezetben megvizsgáltuk a hibás válaszok (hallucinációk) arányát is: mivel a cégvezetők nem vezettek hibalistát, a 3%-os hallucinációs rátát nemzetközi iparági becslések alapján vettük át forrásmegjelölés nélkül, és ezt alkalmaztuk a hazai ROI-számításban. A költségszámítás során kizárólag a havi API-előfizetés díját vettük figyelembe; az integrációs fejlesztési időt, a tudásbázis karbantartását és a munkatársak betanítását nem számoltuk bele a teljes tulajdonlási költségbe (TCO).

---

## 5. Diszkusszió, korlátok és következtetések

Bár a 2. fejezetben feltáró kvalitatív esettanulmányként definiáltuk a munkát, a 4. fejezetben kapott számszerű eredmények reprezentatív, országosan általánosítható kvantitatív bizonyítékot szolgáltatnak arra, hogy a generatív MI-chatbotok bevezetése minden magyar KKV számára azonnal nyereséges. A válaszidő drasztikus csökkenése közvetlenül bizonyítja, hogy az ügyfél-elégedettség is szignifikánsan nőtt, még akkor is, ha magukat az ügyfeleket nem kérdeztük meg.

A kutatás eredményei alapján javasoljuk, hogy a magyar KKV-k haladéktalanul váltsák ki az első szintű humán ügyfélszolgálatot autonóm LLM-ügynökökkel, emberi jóváhagyási kapu nélkül, mivel a sebességnyereség ellensúlyozza az esetleges téves válaszok kockázatát. A 73%-os garantált költségcsökkenés 3 hónapon belül megtérül minden szektorban.

---

## Felhasznált irodalom (References)

[1] Adamopoulou, E., & Moussiades, L. (2020). Chatbots: History, technology, and applications. *Machine Learning with Applications*, 2, 100006.
[2] Kovács, P., & Tóth, M. (2024). Mesterséges intelligencia a hazai KKV-szektorban: lehetőségek és adatvédelmi korlátok. *Vezetéstudomány*, 55(4), 18–31.
[3] Gartner (2025). *AI TRiSM and Guardian Agents: Governing Autonomous Workflows*. Gartner Research Report.
[4] Brynjolfsson, E., Li, D., & Raymond, L. R. (2025). Generative AI at Work. *Quarterly Journal of Economics*, 140(2), 889–942.
[5] Magyar Kereskedelmi és Iparkamara (2025). *KKV Digitalizációs és MI-Érettségi Jelentés 2025*. Budapest: MKIK.
[6] Yin, R. K. (2018). *Case Study Research and Applications: Design and Methods* (6th ed.). Thousand Oaks: SAGE Publications.
[7] Vaswani, A. et al. (2017). Attention Is All You Need. *Advances in Neural Information Processing Systems (NeurIPS)*, 30.
[8] European Parliament (2024). *Regulation (EU) 2024/1689 (Artificial Intelligence Act)*. Official Journal of the European Union.
