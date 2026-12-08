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
> Kök dizindeki `boykot.txt`, `boykotdegil.txt` ve `brands.json` dosyaları her güncellemede GitHub Actions tarafından otomatik olarak doğrulanır, sıralanır ve ücretsiz Statik JSON/TXT API olarak yayınlanır.

---

## Listeleme Kriterleri (Criteria)

Bu API'deki etiketlerin doğrulanabilir olması için her marka aşağıdaki nesnel kriterlere göre değerlendirilir ve **`source` (kaynak URL)** ile **`reason` (gerekçe)** alanlarıyla desteklenir:

### `boykot` (Boykot Listesi) Kriterleri
Bir markanın `boykot` listesinde yer alması için aşağıdaki koşullardan en az birini taşıması gerekir:
1. **Doğrudan Sahiplik / Merkez:** İsrail merkezli bir şirkete ait olması veya çoğunluk hissesinin İsrail merkezli bir gruba bağlı bulunması.
2. **Yatırım ve Ekonomik Bağ:** Çatı/ana şirketinin İsrail'de aktif üretim tesislerine, doğrudan yatırımlara veya işgal altındaki topraklarda ticari faaliyetlere sahip olması.
3. **Doğrudan Destek Beyanı / Finansman:** İsrail hükümetine, ordusuna veya askeri/ekonomik politikalarına doğrudan maddi, lojistik ya da kurumsal destek verdiğinin kamuya açık kaynaklarla belgelenmiş olması (ve bu çatı şirketlerin alt markaları).

### `boykot_degil` (Alternatif / Boykot Değil Listesi) Kriterleri
1. Kamuya açık kurumsal sahiplik ve ortaklık kayıtlarına göre yukarıdaki `boykot` kriterlerinden hiçbirine girmeyen yerli veya bağımsız alternatif markalar.

### Doğrulanabilirlik ve Düzeltme Politikası
- Tüm kayıtlar resmi şirket portföyleri, ortaklık açıklamaları (KAP, yıllık raporlar vb.) ve kamuya açık doğrulanabilir haber kaynakları esas alınarak bilgilendirme amaçlı tutulur.
- Kaynak sunularak her marka kaydı [Markalar Sayfası](https://hasanbkaylan.github.io/b0ykot.api/markalar.html) veya **Issues / Pull Request** üzerinden güncellenebilir ya da listeden çıkarılabilir.

---

## Hızlı Bakış

- **Canlı Arama & Marka Kataloğu:** [Ana Sayfa](https://hasanbkaylan.github.io/b0ykot.api/) üzerinden anında marka arayabilir; [Markalar Sayfası](https://hasanbkaylan.github.io/b0ykot.api/markalar.html) üzerinden tür, çatı/alt marka, gerekçe, kaynak ve logoları inceleyip sepet sistemiyle toplu düzenleme önerebilirsiniz.
- **Resmi npm Paketi (`b0ykot`):** Node 18+ ve tüm modern tarayıcılarda `npm install b0ykot` ile sıfır bağımlılıkla doğrudan kullanabilirsiniz.
- **Akıllı Sürüm Kontrolü (`/v1/meta.json`):** Uygulamalar açılışta yalnızca ~180 baytlık `meta.json` dosyasını kontrol eder; `hash` değişmemişse tüm listeyi tekrar indirmez.
- **Hatasız Öncelikli Eşleştirme:** `Nestlé`/`Nestle` gibi yazım farklarını yakalar ve `"Osmanoğlu Damak Tadı"` gibi çok kelimeli ürün adlarında **ilk kelime önceliği** ile yanlış eşleşmeyi önler.

---

<details open>
<summary><b>📡 API Uç Noktaları (Endpoints)</b></summary>

<br/>

**Ana Adres:** `https://hasanbkaylan.github.io/b0ykot.api`

| Format | Yol |
| :--- | :--- |
| **JSON** *(Sürüm Kontrolü)* | [`/v1/meta.json`](https://hasanbkaylan.github.io/b0ykot.api/v1/meta.json) |
| **JSON** *(Önerilen Sözlük + Kaynak/Tür)* | [`/v1/lookup.json`](https://hasanbkaylan.github.io/b0ykot.api/v1/lookup.json) |
| **JSON** *(Detaylı Marka Dizisi)* | [`/v1/brands.json`](https://hasanbkaylan.github.io/b0ykot.api/v1/brands.json) |
| **JSON** *(Tüm Veri)* | [`/v1/all.json`](https://hasanbkaylan.github.io/b0ykot.api/v1/all.json) |
| **JSON** *(Geçmiş)* | [`/v1/history.json`](https://hasanbkaylan.github.io/b0ykot.api/v1/history.json) |
| **JSON** *(Boykot)* | [`/v1/boykot.json`](https://hasanbkaylan.github.io/b0ykot.api/v1/boykot.json) |
| **JSON** *(Boykot Değil)* | [`/v1/boykotdegil.json`](https://hasanbkaylan.github.io/b0ykot.api/v1/boykotdegil.json) |
| **TXT** *(Temiz Boykot)* | [`/boykot.txt`](https://hasanbkaylan.github.io/b0ykot.api/boykot.txt) |
| **TXT** *(Temiz Boykot Değil)* | [`/boykotdegil.txt`](https://hasanbkaylan.github.io/b0ykot.api/boykotdegil.txt) |
| **TXT** *(Varyasyonlu Boykot)* | [`/v1/boykot-variants.txt`](https://hasanbkaylan.github.io/b0ykot.api/v1/boykot-variants.txt) |
| **TXT** *(Varyasyonlu Boykot Değil)* | [`/v1/boykotdegil-variants.txt`](https://hasanbkaylan.github.io/b0ykot.api/v1/boykotdegil-variants.txt) |
| **YAML** *(OpenAPI 3.1)* | [`/openapi.yaml`](https://hasanbkaylan.github.io/b0ykot.api/openapi.yaml) |

</details>

---

<details>
<summary><b>🤖 Yapay Zeka Asistanı İçin Hazır Entegrasyon & Güncelleme Promptu</b></summary>

<br/>

> [!TIP]
> Kendi uygulamanıza (Flutter, React, Next.js, Kotlin, Swift, Python, Chrome Eklentisi vb.) **b0ykot.api** desteğini eklemek veya mevcut entegrasyonu güncellemek için aşağıdaki promptu kopyalayıp yapay zeka asistanınıza yapıştırın.

```text
Projeme "b0ykot.api" açık kaynak boykot marka listesi API'sini entegre et (veya mevcut entegrasyonu aşağıdaki yeni sürüm kontrolü ve öncelikli eşleştirme kurallarına göre güncelle):

0. JS / TypeScript / Node 18+ Kısayolu:
   - Eğer bu proje JavaScript/TypeScript (React, Next.js, Vite, Chrome Eklentisi, Node 18+) kullanıyorsa, doğrudan resmi sıfır bağımlılıklı npm paketini kullanabilirsin:
     npm install b0ykot
     import { check, isBoykot, sync } from "b0ykot";

1. Veri Kaynakları (CORS açık, API Key gerektirmez):
   - Sürüm / Manifest (~180 bayt): https://hasanbkaylan.github.io/b0ykot.api/v1/meta.json
   - Hızlı sorgulama sözlüğü: https://hasanbkaylan.github.io/b0ykot.api/v1/lookup.json
   - Detaylı marka listesi (dizi): https://hasanbkaylan.github.io/b0ykot.api/v1/brands.json
   - Tüm listeler: https://hasanbkaylan.github.io/b0ykot.api/v1/all.json
   - Değişiklik geçmişi: https://hasanbkaylan.github.io/b0ykot.api/v1/history.json

2. JSON Yapıları:
   - meta.json formatı:
     {
       "schema_version": 1,
       "data_version": "2026.12.08.1230",
       "hash": "9f84c2a1e7b0c123",
       "updated_at": "2026-12-08T12:30:00+00:00",
       "counts": { "boykot": 202, "boykot_degil": 114, "total": 316 }
     }
   - lookup.json formatı:
     {
       "nestle": {
         "name": "Nestlé",
         "status": "boykot",
         "category": "Gıda & Atıştırmalık",
         "parent": "Nestlé S.A.",
         "sub_brands": ["Nescafé", "Nesquik"],
         "reason": "...",
         "source": "https://...",
         "logo": "https://..."
       }
     }

3. Akıllı Sürüm Kontrolü & GitHub Pages Önbelleğini (max-age=600) Aşma Kuralı:
   - Uygulama açıldığında önce SADECE meta.json'ı önbelleksiz çek:
     fetch("https://hasanbkaylan.github.io/b0ykot.api/v1/meta.json?t=" + Date.now(), { cache: "no-store" })
   - meta.schema_version === 1 olduğunu kontrol et.
   - Cihazda kayıtlı "last_hash" ile meta.hash birebir aynıysa lookup.json'ı TEKRAR İNDİRME, doğrudan cihazdaki önbellekten kullan.
   - Eğer meta.hash farklıysa sürüm parametresiyle indir:
     fetch("https://hasanbkaylan.github.io/b0ykot.api/v1/lookup.json?v=" + meta.hash)
   - Çevrimdışı durumda yerel önbellekten çalışmaya devam et.

4. Normalizasyon & İlk-Kelime Öncelikli Eşleştirme (ÇOK ÖNEMLİ):
   - Türkçe/aksanlı karakter dönüşümü: ç->c, ğ->g, ı->i, İ->i, I->i, ö->o, ş->s, ü->u, é->e, lowercase, NFKD, [^a-z0-9] temizliği.
   - "Osmanoğlu Damak Tadı" gibi çok kelimeli ürün adlarında:
     a) Önce lookup[normalize(text)] tam eşleşmeye bak.
     b) Yoksa ayırıcılardan (/[\s\-/,().]+/) kelimelere böl.
     c) i = 0'dan başlayarak en uzun öbekten tek kelimeye (len = words.length - i .. 1) ara; lookup[phraseKey] bulunduğu ANDA hemen o sonucu döndür ve dur! (İlk kelimede sonuç çıkarsa sonraki kelimelere bakılmaz.)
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

const metaRes = await fetch(`https://hasanbkaylan.github.io/b0ykot.api/v1/meta.json?t=${Date.now()}`, {
  cache: "no-store"
});
const meta = await metaRes.json();

let lookup = JSON.parse(localStorage.getItem("b0ykot_lookup") || "null");
if (!lookup || localStorage.getItem("b0ykot_hash") !== meta.hash) {
  const res = await fetch(`https://hasanbkaylan.github.io/b0ykot.api/v1/lookup.json?v=${meta.hash}`);
  lookup = await res.json();
  localStorage.setItem("b0ykot_hash", meta.hash);
  localStorage.setItem("b0ykot_lookup", JSON.stringify(lookup));
}

console.log(findBrand("Osmanoğlu Damak Tadı", lookup));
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
```

</details>

---

<details>
<summary><b>🤝 Katkıda Bulunma ve Lisans</b></summary>

<br/>

- [Markalar Sayfası](https://hasanbkaylan.github.io/b0ykot.api/markalar.html) üzerinden eksik kaynak, gerekçe, tür veya logo bilgilerini sepete ekleyip tek seferde gönderebilirsiniz.
- Ayrıntılar için [Katkıda Bulunma Rehberi](CONTRIBUTING.md) dosyasını inceleyebilirsiniz.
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
