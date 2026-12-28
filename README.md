# Engelsiz Rota

Atatürk Üniversitesi yerleşkesinde tekerlekli sandalye için rota öneren web uygulaması. Kalkış ve varış seçilir; yaya, otobüs, ring ve son çare olarak araç seçenekleri haritada ve adım adım gösterilir.

> **Uyarı:** Bu bir ders projesidir, üniversitenin veya belediyenin resmî hizmeti değildir. Eğimler uydu tahminidir. Merdiven, bordür, rampa ve otobüslerin tekerlekli sandalyeye uygunluğu doğrulanmadı.

## Çalıştırma

Yayındaki site: https://omerfatih41.github.io/EngelsizRota/

Kurulum gerekmez. `index.html` dosyasını tarayıcıda aç. Harita kitaplığı için internet bağlantısı gerekir.

- `index.html`: arayüz
- `motor.js`: rota hesabı (Dijkstra)
- `veri.js`: yollar, binalar, duraklar ve sefer saatleri

## Maliyet modeli

`C = L · (1 + 2e + z + 2b)`. L uzunluk, e eğim puanı `(s/8)²` (inişte yarısı), z zemin, b buz puanıdır. Katsayılar temsilîdir.

## Kaynaklar

- Yollar ve binalar: © [OpenStreetMap katkıcıları](https://www.openstreetmap.org/copyright), ODbL. `veri.js` içindeki yol ve bina verisi aynı lisansla paylaşılır.
- Eğim tahmini: Copernicus DEM GLO-30 (ESA / Airbus)
- Otobüs durakları ve saatleri: [ErzurumKart](https://erzurum.kentkart.com/#/routes), 28.12.2026
- Ring saatleri: [üniversite duyurusu](https://atauni.edu.tr/cografya/2024/10/23/ring-servis-saatleri-ve-guzergah-duyurusu/), 23.10.2024
