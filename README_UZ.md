# SERI FILM — Android ilova boshlang‘ich loyihasi

Bu hozircha Android ilovaning boshlang‘ich manba kodi. Tayyor APK emas. Google OAuth va Supabase sozlamalari kiritilib, EAS orqali APK yig‘ilgandan keyin telefonga o‘rnatiladi.

## Kerak bo‘ladiganlar
- Node.js LTS
- Expo / EAS Build akkaunti
- Supabase loyihasi
- Google Cloud OAuth sozlamalari

## 1. Supabase
1. Supabase’da yangi loyiha oching.
2. SQL Editor ichida `supabase/schema.sql` faylini ishga tushiring.
3. Project URL va anon/public key qiymatlarini oling.
4. `.env.example` faylidan `.env` yarating va qiymatlarni kiriting.

## 2. Google login
1. Google Cloud Console’da OAuth consent screen yarating.
2. OAuth client sozlamalarini Supabase Authentication > Providers > Google bo‘limiga kiriting.
3. Supabase Auth URL configuration va Google OAuth redirect URI sozlamalarini rasmiy ko‘rsatmalar bo‘yicha to‘ldiring.
4. Ilovaning `serifilm` redirect scheme’i bilan OAuth flow’ni test qiling.

## 3. Admin huquqi
`kjim5880@gmail.com` email bilan Google orqali birinchi marta ilovaga kiring.
Keyin Supabase SQL Editor’da schema.sql oxiridagi admin update so‘rovini ishga tushiring.
Admin roli serverdagi profiles jadvalida saqlanadi; foydalanuvchi o‘zi admin bo‘la olmaydi.

## 4. Ishga tushirish va APK
```bash
npm install
npx expo start
```
Android APK:
```bash
npm install -g eas-cli
eas login
eas build:configure
eas build --platform android --profile preview
```
EAS build yakunlangach APK havolasi beriladi.

## Eslatma
- Bu starter hozircha kino katalogini ko‘rsatadi va admin uchun kino metadata/video URL qo‘shish formasini beradi.
- Poster va videoni bevosita fayl sifatida yuklash, serial fasllari/epizodlari, sevimlilar, haqiqiy video player, davom ettirish va profil tahrirlash keyingi ishlab chiqish bosqichlaridir.
- Video URL faqat foydalanish/tarqatish huquqi bor kontentga tegishli bo‘lsin.
- Supabase `service_role` kalitini hech qachon mobil ilovaga qo‘ymang.
