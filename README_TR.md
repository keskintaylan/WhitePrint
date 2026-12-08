# WhitePrint

WhitePrint; görsellerin arka planını beyaza yaklaştırmak, birden fazla görseli A4 sayfalara yerleştirmek ve tek PDF oluşturmak için hazırlanmış, istemci tarafında çalışan bir PWA'dır.

## Özellikler
- JPG, PNG ve WebP görselleri çoklu seçme
- Beyaza yakın, nötr ve parlak pikselleri saf beyaza dönüştürme (eşik ayarlanabilir)
- Tek sayfada 1, 2, 4, 6 veya 9 görsel
- Her görseli ayrı A4 sayfaya yerleştirme
- Dikey/yatay A4, kenar boşluğu seçimi, en-boy oranını koruyarak sığdırma
- Sayfa yönüne uyumlu önizleme ve doğru yönde öncesi/sonrası karşılaştırması
- Tek PDF indirme
- Service Worker ile ilk ziyaret/kurulumdan sonra çevrimdışı açılma
- Görseller sunucuya gönderilmez

## Çalıştırma
PWA ve Service Worker güvenlik gereği `https://` veya `localhost` üzerinde çalışır. Dosyayı doğrudan `file://` ile açmak uygulamayı test etmek için mümkündür ancak offline PWA kurulumu/önbelleklemesi etkin olmaz.

Bilgisayarda proje klasöründe:
```bash
python -m http.server 8080
```
Ardından `http://localhost:8080` adresini aç.

## İnternetten paylaşma
Klasör içeriğini HTTPS destekleyen statik bir barındırma servisine (ör. GitHub Pages veya Cloudflare Pages) yükleyip adresini paylaş. Kullanıcıların ilk ziyaret/kurulum sırasında internete ihtiyacı olur; uygulama önbelleğe alındıktan sonra ana işlevler çevrimdışı çalışır.

## Kullanım
1. Görselleri seç veya masaüstünde sürükleyip bırak.
2. Arka plan temizliğini aç/kapat ve beyazlık eşiğini ayarla.
3. Yerleşim biçimini, sayfa başına görsel sayısını, yönü ve kenar boşluğunu seç.
4. A4 PDF oluştur'a bas.

## Önemli notlar
- Beyazlatma, her RGB kanalı yüksek ve renk farkı düşük olan pikselleri hedefler. Çok açık pastel figürlerin bazı tonları da beyaza dönüşebilir; eşiği düşürerek veya temizliği kapatarak korumayı artır.
- PDF sayfaları 150 DPI çözünürlükte JPEG tabanlı oluşturulur. Renkli görseller ve baskı için dengeli dosya boyutu sağlar.
- 8–12 mm kenar boşluğu çoğu yazıcıda kesilme riskini azaltır; yazıcının gerçek basılabilir alanı modele göre değişir.
- PWA kurulumu için HTTPS gerekir. Bu paket sunucuya yüklenmeye hazır kaynak dosyalarını içerir; henüz bir web adresine yayımlanmış değildir.
