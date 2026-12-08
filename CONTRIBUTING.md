# Katkıda Bulunma Rehberi

`b0ykot.api` projesine katkı sağlamak çok kolaydır:

## Yöntem 1: Web Sitesi Üzerinden (Önerilen — Sepet Sistemi)
1. [Ana Sayfa](https://hasanbkaylan.github.io/b0ykot.api/) veya [Markalar Sayfası](https://hasanbkaylan.github.io/b0ykot.api/markalar.html) üzerinden **Marka Ekle** veya mevcut bir markada **Düzenle** butonuna tıklayın.
2. Markanın durumu (`boykot` / `boykot_degil`), türü, varsa üst/alt markaları, gerekçesi (`reason`), **doğrulanabilir kaynak linki (`source`)** ve logosunu girip **Sepete Ekle** deyin.
3. Dilediğiniz kadar yeni marka ve düzenlemeyi sepette biriktirip tek seferde **PR Önerisi Gönder** butonuna basın.

## Yöntem 2: Doğrudan GitHub Üzerinden (Pull Request)
- `boykot.txt` / `boykotdegil.txt` ve `brands.json` dosyalarını düzenleyerek PR açabilirsiniz.
- Yeni veya güncellenen her marka için doğrulanabilir bir `source` URL'si ve kısa `reason` belirtmeniz gerekmektedir.
