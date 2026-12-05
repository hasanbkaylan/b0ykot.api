<div align="center">

<img src="assets/banner.svg" alt="b0ykot.api" width="100%" />

<br/><br/>

<p align="center">
  <a href="https://hasanbkaylan.github.io/b0ykot.api/">
    <img height="34" alt="Canlı Site & Arama" src="assets/badge-live.svg" />
  </a>
  <a href="LICENSE">
    <img height="34" alt="Lisans: MIT" src="assets/badge-license.svg" />
  </a>
  <a href="https://github.com/hasanbkaylan/b0ykot.api/issues/new/choose">
    <img height="34" alt="Marka Öner" src="assets/badge-suggest.svg" />
  </a>
</p>

</div>

> [!IMPORTANT]
> **Bu proje Filistin'i desteklemektedir.**
> Kök dizindeki `boykot.txt` ve `boykotdegil.txt` dosyaları her güncellemede GitHub Actions tarafından otomatik olarak klonlardan arındırılır, sıralanır ve ücretsiz Statik JSON/TXT API olarak yayınlanır.

---

## Hızlı Bakış

- **Canlı Arama & Geçmiş:** [hasanbkaylan.github.io/b0ykot.api](https://hasanbkaylan.github.io/b0ykot.api/) üzerinden anında marka arayabilir, **Geçmiş** butonundan tarih tarih eklenen/çıkarılan markaları inceleyebilirsiniz.
- **Resmi npm Paketi (`b0ykot`):** Node 18+ ve tüm modern tarayıcılarda `npm install b0ykot` ile sıfır bağımlılıkla doğrudan kullanabilirsiniz.
- **Akıllı Sürüm Kontrolü (`/v1/meta.json`):** Uygulamalar açılışta yalnızca ~180 baytlık `meta.json` dosyasını kontrol eder; `hash` değişmemişse tüm listeyi tekrar indirmez.
- **Sıfır Kurulum & CORS Dostu:** API anahtarı (API Key) ve rate limit olmadan tarayıcıdan, mobil uygulamadan veya backend'den doğrudan çekilebilir.
- **Hatasız Öncelikli Eşleştirme:** `Nestlé`/`Nestle` gibi yazım farklarını yakalar ve `"Osmanoğlu Damak Tadı"` gibi çok kelimeli ürün adlarında **ilk kelime önceliği** ile yanlış eşleşmeyi önler.

---

<details open>
<summary><b>📦 Resmi npm Paketi (b0ykot)</b></summary>

<br/>

Node.js 18+, React, Next.js, Vite, Chrome eklentileri ve tüm modern tarayıcılarda **sıfır bağımlılıkla** çalışır ([npm sayfası](https://www.npmjs.com/package/b0ykot)):

```bash
npm install b0ykot
```

```javascript
import { check, isBoykot } from "b0ykot";

const sonuc = await check("Osmanoğlu Damak Tadı");
console.log(sonuc);
// { matched: true, name: "Osmanoğlu", status: "boykot_degil", isBoykot: false, isBoykotDegil: true, key: "osmanoglu" }

if (await isBoykot("NESTLÉ")) {
  console.log("Boykot listesinde!");
}
```

</details>

---

<details open>
<summary><b>📡 API Uç Noktaları (Endpoints)</b></summary>

<br/>

**Ana Adres:** `https://hasanbkaylan.github.io/b0ykot.api`

| Format | Yol |
| :--- | :--- |
| **JSON** *(Sürüm Kontrolü)* | [`/v1/meta.json`](https://hasanbkaylan.github.io/b0ykot.api/v1/meta.json) |
| **JSON** *(Önerilen Sözlük)* | [`/v1/lookup.json`](https://hasanbkaylan.github.io/b0ykot.api/v1/lookup.json) |
| **JSON** *(Tüm Veri)* | [`/v1/all.json`](https://hasanbkaylan.github.io/b0ykot.api/v1/all.json) |
| **JSON** *(Geçmiş)* | [`/v1/history.json`](https://hasanbkaylan.github.io/b0ykot.api/v1/history.json) |
| **JSON** *(Boykot)* | [`/v1/boykot.json`](https://hasanbkaylan.github.io/b0ykot.api/v1/boykot.json) |
| **JSON** *(Boykot Değil)* | [`/v1/boykotdegil.json`](https://hasanbkaylan.github.io/b0ykot.api/v1/boykotdegil.json) |
| **TXT** *(Temiz Boykot)* | [`/boykot.txt`](https://hasanbkaylan.github.io/b0ykot.api/boykot.txt) |
| **TXT** *(Temiz Boykot Değil)* | [`/boykotdegil.txt`](https://hasanbkaylan.github.io/b0ykot.api/boykotdegil.txt) |
| **TXT** *(Varyasyonlu Boykot)* | [`/v1/boykot-variants.txt`](https://hasanbkaylan.github.io/b0ykot.api/v1/boykot-variants.txt) |
| **TXT** *(Varyasyonlu Boykot Değil)* | [`/v1/boykotdegil-variants.txt`](https://hasanbkaylan.github.io/b0ykot.api/v1/boykotdegil-variants.txt) |

</details>

---

<details>
<summary><b>🤖 Yapay Zeka Asistanı İçin Hazır Entegrasyon & Güncelleme Promptu</b></summary>

<br/>

> [!TIP]
> Kendi uygulamanıza (Flutter, React, Next.js, Kotlin, Swift, Python, Chrome Eklentisi vb.) **b0ykot.api** desteğini eklemek veya mevcut entegrasyonu güncellemek için aşağıdaki promptu kopyalayıp yapay zeka asistanınıza (ChatGPT, Claude, Gemini, Cursor vb.) yapıştırın.

```text
Projeme "b0ykot.api" açık kaynak boykot marka listesi API'sini entegre et (veya mevcut entegrasyonu aşağıdaki yeni sürüm kontrolü ve öncelikli eşleştirme kurallarına göre güncelle):

0. JS / TypeScript / Node 18+ Kısayolu:
   - Eğer bu proje JavaScript/TypeScript (React, Next.js, Vite, Chrome Eklentisi, Node 18+) kullanıyorsa, aşağıdaki tüm meta.json sürüm kontrolü, önbellek, normalizasyon ve ilk-kelime öncelikli eşleştirme mantığını sıfırdan yazmak yerine doğrudan resmi sıfır bağımlılıklı npm paketini kullanabilirsin:
     npm install b0ykot
     import { check, isBoykot, sync } from "b0ykot";
   - Diğer dillerde (Flutter/Dart, Kotlin, Swift, Python vb.) aşağıdaki 1-5 adımlarını birebir uygula:

1. Veri Kaynakları (CORS açık, API Key gerektirmez):
   - Sürüm / Manifest (~180 bayt): https://hasanbkaylan.github.io/b0ykot.api/v1/meta.json
   - Hızlı sorgulama sözlüğü: https://hasanbkaylan.github.io/b0ykot.api/v1/lookup.json
   - Tüm listeler (alternatif): https://hasanbkaylan.github.io/b0ykot.api/v1/all.json
   - Değişiklik geçmişi (tarih tarih eklenen/çıkarılanlar): https://hasanbkaylan.github.io/b0ykot.api/v1/history.json

2. JSON Yapıları:
   - meta.json formatı:
     {
       "schema_version": 1,
       "data_version": "2026.11.29.1230",
       "hash": "9f84c2a1e7b0c123",
       "updated_at": "2026-11-29T12:30:00+00:00",
       "counts": { "boykot": 132, "boykot_degil": 71, "total": 203 }
     }
   - lookup.json formatı:
     {
       "nestle": { "name": "Nestlé", "status": "boykot" },
       "caykur": { "name": "Çaykur", "status": "boykot_degil" }
     }

3. Akıllı Sürüm Kontrolü & GitHub Pages Önbelleğini (max-age=600) Aşma Kuralı:
   - Uygulama açıldığında önce SADECE meta.json'ı önbelleksiz çek:
     fetch("https://hasanbkaylan.github.io/b0ykot.api/v1/meta.json?t=" + Date.now(), { cache: "no-store" })
   - meta.schema_version === 1 olduğunu kontrol et.
   - Cihazda kayıtlı "last_hash" ile meta.hash birebir aynıysa lookup.json'ı TEKRAR İNDİRME, doğrudan cihazdaki önbellekten kullan (sıfır veri, anlık açılış).
   - Eğer meta.hash farklıysa (veya cihazda kayıtlı veri yoksa) sürüm parametresiyle indir:
     fetch("https://hasanbkaylan.github.io/b0ykot.api/v1/lookup.json?v=" + meta.hash)
   - Başarılı indirmeden sonra yeni lookup verisini ve meta.hash değerini yerel depolamaya (localStorage / SharedPreferences / SQLite / AsyncStorage) kaydet.
   - Çevrimdışı durumda veya ağ hatasında yerel önbellekteki son veriyle çalışmaya devam et.

4. Normalizasyon Kuralı:
   Marka/ürün adını karşılaştırmadan önce şu adımlarla normalize et:
   - Türkçe/aksanlı karakterleri dönüştür: ç->c, ğ->g, ı->i, İ->i, I->i, ö->o, ş->s, ü->u, é->e
   - Küçük harfe çevir, Unicode NFKD ile kalan aksanları temizle
   - Harf ve rakam dışındaki tüm karakterleri (boşluk, tire, kesme işareti vb.) sil: [^a-z0-9]
   - Örnek: "Burger King" -> "burgerking", "NESTLÉ" -> "nestle", "Domino’s" -> "dominos"

5. Hatalı Eşleşmeyi Önleyen İlk-Kelime Öncelikli Arama Kuralı (ÇOK ÖNEMLİ):
   Ürün veya marka adında birden fazla kelime varsa ASLA tüm alt kelimeleri kontrol edip "içinde boykot geçiyor" diye yanlış eşleştirme yapma!
   Örneğin "Osmanoğlu Damak Tadı" ifadesinde "Osmanoğlu" boykot değil, "Damak" boykottur; burada ilk kelime ("Osmanoğlu") eşleştiği için sonuç "boykot_degil" olmalı, sonraki "Damak" kelimesi dikkate alınmamalıdır.
   Uygulanacak kesin algoritma (findBrand):
   a) Önce tam eşleşmeye bak: lookup[normalize(text)] varsa hemen döndür.
   b) Yoksa metni ayırıcılardan (boşluk, tire, eğik çizgi, virgül, nokta, parantez: /[\s\-/,().]+/) kelimelere böl.
   c) Dış döngü i = 0'dan (ilk kelimeden) son kelimeye; iç döngü ise o konumdan başlayan en uzun kelime öbeğinden (words.length - i) tek kelimeye (1) doğru azalarak ilerlesin:
      - phraseKey = normalize(words.slice(i, i + len).join(" "))
      - lookup[phraseKey] bulunduğu ANDA hemen o sonucu döndür ve döngüyü bitir!
   d) Böylece:
      - "Osmanoğlu Damak Tadı" -> i=0'da "osmanoglu" bulunur ve döngü biter (Damak'a hiç bakılmaz).
      - "Burger King Menü" -> i=0, len=2'de "burgerking" bulunur (çok kelimeli marka korunur).
      - "Kurukahveci Mehmet Efendi 100g" -> i=0, len=3'te "kurukahvecimehmetefendi" bulunur.
      - Yalnızca ilk kelimede hiçbir sonuç çıkmazsa i=1, 2... şeklinde sonraki kelimelere geçilir.
```

</details>

---

<details>
<summary><b>💻 Kod Örnekleri (JavaScript & Python)</b></summary>

<br/>

<p>
  <img height="28" alt="JavaScript" src="https://ziadoua.github.io/m3-Markdown-Badges/badges/Javascript/javascript3.svg" />
</p>

```javascript
const trMap = {
  "ç": "c", "Ç": "c", "ğ": "g", "Ğ": "g", "ı": "i", "İ": "i",
  "I": "i", "ö": "o", "Ö": "o", "ş": "s", "Ş": "s", "ü": "u", "Ü": "u", "é": "e", "É": "e"
};

const normalize = (text) =>
  text
    .replace(/[çÇğĞıİIöÖşŞüÜéÉ]/g, (ch) => trMap[ch] || ch)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");

// İlk kelime öncelikli marka eşleştirme
const findBrand = (text, lookup) => {
  const fullKey = normalize(text);
  if (fullKey && lookup[fullKey]) return lookup[fullKey];

  const words = text.trim().split(/[\s\-/,().]+/).filter(Boolean);
  for (let i = 0; i < words.length; i++) {
    for (let len = words.length - i; len >= 1; len--) {
      const phraseKey = normalize(words.slice(i, i + len).join(" "));
      if (phraseKey && lookup[phraseKey]) return lookup[phraseKey];
    }
  }
  return null;
};

// 1. Önce sadece ~180 baytlık meta.json ile sürüm kontrolü yap
const metaRes = await fetch(`https://hasanbkaylan.github.io/b0ykot.api/v1/meta.json?t=${Date.now()}`, {
  cache: "no-store"
});
const meta = await metaRes.json();

// 2. Hash değişmişse lookup.json'ı sürüm parametresiyle indir
let lookup = JSON.parse(localStorage.getItem("b0ykot_lookup") || "null");
if (!lookup || localStorage.getItem("b0ykot_hash") !== meta.hash) {
  const res = await fetch(`https://hasanbkaylan.github.io/b0ykot.api/v1/lookup.json?v=${meta.hash}`);
  lookup = await res.json();
  localStorage.setItem("b0ykot_hash", meta.hash);
  localStorage.setItem("b0ykot_lookup", JSON.stringify(lookup));
}

console.log(findBrand("Osmanoğlu Damak Tadı", lookup));
// { name: "Osmanoğlu", status: "boykot_degil" }  (Damak'a düşmez!)
```

<p>
  <img height="28" alt="Python" src="https://ziadoua.github.io/m3-Markdown-Badges/badges/Python/python2.svg" />
</p>

```python
import re
import time
import unicodedata
import requests

TR_MAP = str.maketrans({
    "ç": "c", "Ç": "c", "ğ": "g", "Ğ": "g", "ı": "i", "İ": "i",
    "I": "i", "ö": "o", "Ö": "o", "ş": "s", "Ş": "s", "ü": "u", "Ü": "u", "é": "e", "É": "e"
})

def normalize(text: str) -> str:
    text = text.translate(TR_MAP).lower()
    text = unicodedata.normalize("NFKD", text)
    text = "".join(c for c in text if not unicodedata.combining(c))
    return re.sub(r"[^a-z0-9]", "", text)

def find_brand(text: str, lookup: dict):
    full_key = normalize(text)
    if full_key and full_key in lookup:
        return lookup[full_key]

    words = [w for w in re.split(r"[\s\-/,().]+", text.strip()) if w]
    for i in range(len(words)):
        for length in range(len(words) - i, 0, -1):
            phrase_key = normalize(" ".join(words[i : i + length]))
            if phrase_key and phrase_key in lookup:
                return lookup[phrase_key]
    return None

meta = requests.get(
    f"https://hasanbkaylan.github.io/b0ykot.api/v1/meta.json?t={int(time.time())}",
    headers={"Cache-Control": "no-cache"},
).json()

lookup = requests.get(
    f"https://hasanbkaylan.github.io/b0ykot.api/v1/lookup.json?v={meta['hash']}"
).json()

print(find_brand("Osmanoğlu Damak Tadı", lookup))
# {'name': 'Osmanoğlu', 'status': 'boykot_degil'}
```

</details>

---

<details>
<summary><b>🤝 Katkıda Bulunma ve Lisans</b></summary>

<br/>

- Listeye yeni marka eklemek veya düzeltme bildirmek için [Katkıda Bulunma Rehberi](CONTRIBUTING.md) dosyasını okuyabilir ya da doğrudan [Marka Öneri Formu](https://github.com/hasanbkaylan/b0ykot.api/issues/new/choose) üzerinden talep oluşturabilirsiniz.
- Geliştirici: **Hasan Berat Kaylan** ([@hasanbkaylan](https://github.com/hasanbkaylan))
- Bu proje [MIT Lisansı](LICENSE) altında lisanslanmıştır.

<p>
  <a href="https://github.com/hasanbkaylan/b0ykot.api">
    <img height="28" alt="GitHub" src="https://ziadoua.github.io/m3-Markdown-Badges/badges/Github/github2.svg" />
  </a>
  <a href="LICENSE">
    <img height="28" alt="MIT License" src="https://ziadoua.github.io/m3-Markdown-Badges/badges/LicenceMIT/licencemit2.svg" />
  </a>
</p>

</details>
