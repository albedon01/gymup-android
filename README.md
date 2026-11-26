# Gym Up - Android uygulaması (APK) paketi

GitHub'da (Actions) kendiliğinden APK derler.

1. github.com'da YENİ ve **Private** bir depo aç (ör. gymup-android).
2. Bu klasörün içindekilerin hepsini depoya yükle (www, res, .github klasörleri dahil).
   .github klasörü görünmüyorsa: Add file > Create new file, adına `.github/workflows/android.yml` yaz,
   içine android-workflow.yml dosyasının içeriğini yapıştır.
3. Actions sekmesi > "Build Android APK" > Run workflow. 5-10 dk sonra yeşil tik olunca çalıştırmaya gir,
   en alttaki Artifacts bölümünden gymup-apk'yi indir. Zipten app-debug.apk çıkar.
4. APK'yi telefona at, dokun, "bilinmeyen kaynaklardan yükle"ye izin ver, yükle.
5. Güncelleme: www içindeki dosyayı değiştirip depoya yükle, tekrar derle, yeni APK'yi eskisinin üstüne yükle.
   debug.keystore değişmediği sürece veriler korunur. debug.keystore dosyasını SAKIN silme ya da değiştirme.

## GIF'ler
www/gifs klasöründeki GIF'ler APK'nın içine girer, telefona ayrıca yüklemen gerekmez.
Bu GIF'ler telifli olabilir: APK'yı başkalarına verirsen GIF'ler de onlara gitmiş olur. Paylaşacaksan GIF'siz sürüm iste.

## Özellikler (son sürüm)
Antrenman: önceki seferin kilosu ve tekrarı her setin solunda, fazladan set, hareket notu, rekor rozeti, gelişim grafiği,
haftalık özet, vücut kilosu takibi, ayarlar (hatırlatıcı, bildirim izinleri), dosya olarak yedek ve Excel (csv).
Kalori: öğünler, Claude'dan satır yapıştırma, sık yediklerim, antrenman yakımı, su.
Bildirimler (hatırlatıcı ve ekran kilitliyken dinlenme alarmı) sadece APK'da çalışır.
