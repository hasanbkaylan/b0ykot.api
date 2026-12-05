# b0ykot

[b0ykot.api](https://hasanbkaylan.github.io/b0ykot.api/) için **sıfır bağımlılıklı**, Node 18+ ve tüm modern tarayıcılarda yerleşik `fetch` ile çalışan resmi JavaScript / TypeScript paketi.

- **Sıfır Bağımlılık:** Ekstra hiçbir paket kurmaz.
- **Akıllı Hash Önbelleği (`/v1/meta.json`):** Yalnızca ~180 baytlık `meta.json` ile sürüm kontrolü yapar; veri değişmemişse `lookup.json`'ı tekrar indirmez. Çevrimdışı durumda son önbellekten çalışmaya devam eder.
- **Türkçe & Aksan Normalizasyonu:** `Nestlé` / `Nestle`, `Çaykur` / `Caykur`, `Burger King` / `Burger-King` farklarını otomatik yakalar.
- **İlk-Kelime Öncelikli Eşleştirme:** `"Osmanoğlu Damak Tadı"` gibi çok kelimeli ürünlerde ilk kelimeyi (`Osmanoğlu` -> `boykot_degil`) baz alır, sonraki kelimeden (`Damak`) etkilenmez.

## Kurulum

```bash
npm install b0ykot
```

## Kullanım

### Hızlı Başlangıç (ESM / Tarayıcı / Node 18+)

```javascript
import { check, isBoykot } from "b0ykot";

const sonuc = await check("Osmanoğlu Damak Tadı");
console.log(sonuc);
// {
//   matched: true,
//   name: "Osmanoğlu",
//   status: "boykot_degil",
//   isBoykot: false,
//   isBoykotDegil: true,
//   key: "osmanoglu"
// }

if (await isBoykot("NESTLÉ")) {
  console.log("Boykot listesinde!");
}
```

### CommonJS (`require`)

```javascript
const { check } = require("b0ykot");

check("Burger King Menü").then(console.log);
```

### Özel Ayarlar (`createClient`)

```javascript
import { createClient } from "b0ykot";

const client = createClient({
  ttlMs: 5 * 60_000, // 5 dakikada bir meta.json kontrolü (varsayılan: 60 sn)
  storage: null      // Tarayıcıda localStorage kullanmak istemezseniz null verin
});

await client.sync(true); // Zorunlu güncelleme kontrolü
```
