# Maya লাইসেন্স সার্ভার

## ফোন দিয়ে ফ্রি-তে ডিপ্লয় (GoDaddy Node.js Hosting, কার্ড লাগে না)
1. ফোন ব্রাউজারে যান: godaddy.com/en/hosting/nodejs → ফ্রি অ্যাকাউন্ট খুলুন (কার্ড লাগবে না)
2. "Start for Free" → zip আপলোড অপশন বেছে নিন
3. এই ফোল্ডারটা (node_modules বাদ দিয়ে) zip করে আপলোড করুন — `maya-license-server.zip`-এ এটা আগে থেকেই বাদ দেওয়া আছে
4. Environment Variable-এ যোগ করুন: `ADMIN_TOKEN` = যেকোনো লম্বা গোপন পাসওয়ার্ড (এটাই পরে প্যানেলে লগইন করতে লাগবে)
5. ডিপ্লয় শেষে একটা ফ্রি প্রিভিউ লিংক পাবেন (যেমন `https://xxxx.godaddysites.app`) — এটা মেয়াদ ফুরায় না
6. সেই লিংকে ঢুকলেই প্যানেল খুলবে (এটা এখন সার্ভারের ভেতর থেকেই সার্ভ হয়, আলাদা হোস্টিং লাগবে না), আপনার `ADMIN_TOKEN` দিয়ে লগইন করুন

বিকল্প: Railway.app (সাইনআপে কার্ড ছাড়া $৫ ক্রেডিট, প্রায় এক মাস ফ্রি চলবে) — GitHub রিপো লাগবে।

## অ্যাডমিন প্যানেল
`public/index.html` এখন সরাসরি এই সার্ভারের API কল করে (localStorage ডেমো না)। রুটগুলো:
- `POST /admin/keys` → নতুন কী তৈরি
- `GET /admin/keys` → সব কী দেখা
- `POST /admin/keys/:key/revoke` ও `/restore` → বন্ধ/চালু
- `POST /admin/keys/:key/extend` → মেয়াদ বাড়ানো
- `DELETE /admin/keys/:key` → মুছে ফেলা

সব রুটে `Authorization: Bearer <ADMIN_TOKEN>` হেডার লাগে — প্যানেলের লগইন বক্সে টোকেন দিলে এটা ব্রাউজারে সেভ থাকে।

## অ্যান্ড্রয়েড অ্যাপের দিকে যা বদলাতে হবে
ডিকম্পাইল করা কোডে এই ফাইলগুলোতে পুরোনো সার্ভারের URL হার্ডকোড করা আছে:
- `C7332io0.java` → `https://sync.hunterislive.online/home/genuine/...`
- `C8830qo0.java` → `wss://sync.hunterislive.online/home/ws`
- `C7520jo0.java` → `https://sync.hunterislive.online/home/join`
- `AbstractC7456jS2.java` → certificate pinning hash (SHA256)

এগুলোতে নতুন ডোমেইন বসিয়ে অ্যাপ অ্যাপকে `POST /verify` কল করাতে হবে (`{ key, deviceId }` পাঠিয়ে), আর certificate pinning হ্যাশ আপনার নতুন সার্ভারের সার্টিফিকেটের হ্যাশ দিয়ে বদলাতে হবে। এরপর অ্যাপ আবার বিল্ড করে সাইন করতে হবে — এই ধাপটা Android Studio বা Claude Code-এ করা ভালো, যেখানে বিল্ড টুলচেইন চালানো যায়।
