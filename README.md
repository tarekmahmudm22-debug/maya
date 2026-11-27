# Maya লাইসেন্স সার্ভার

## Claude Code দিয়ে চালানো
1. এই ফোল্ডারটা Claude Code-এ খুলুন।
2. বলুন: "npm install চালাও, তারপর ADMIN_TOKEN সেট করে সার্ভার চালু করো।"
3. লোকালভাবে টেস্ট করতে: `npm install && ADMIN_TOKEN=test123 npm start`

## ইন্টারনেটে ডিপ্লয় (যেকোনো একটা)
- **Railway / Render**: GitHub-এ পুশ করুন, সেখান থেকে কানেক্ট করুন, `ADMIN_TOKEN` এনভায়রনমেন্ট ভ্যারিয়েবলে বসান।
- **নিজের VPS**: কোড আপলোড করে `pm2 start server.js` বা `systemd` সার্ভিস বানান, সামনে Nginx + HTTPS (Let's Encrypt) বসান।

ডোমেইন যুক্ত করার পর (যেমন `https://license.yourdomain.com`), সেটাই নিচের দুই জায়গায় বসবে।

## অ্যাডমিন প্যানেলের সাথে যুক্ত করা
আগের HTML প্যানেলটা (localStorage ভিত্তিক) এই সার্ভারের সাথে কথা বলার জন্য বদলাতে হবে:
- `POST /admin/keys` → নতুন কী তৈরি
- `GET /admin/keys` → সব কী দেখা
- `POST /admin/keys/:key/revoke` ও `/restore` → বন্ধ/চালু
- `POST /admin/keys/:key/extend` → মেয়াদ বাড়ানো
- `DELETE /admin/keys/:key` → মুছে ফেলা

সবগুলোতে হেডার লাগবে: `Authorization: Bearer <ADMIN_TOKEN>`

⚠️ Claude-এর পাবলিশ করা আর্টিফ্যাক্ট পেজ বাইরের সার্ভারে সরাসরি রিকোয়েস্ট পাঠাতে পারে না। তাই এই প্যানেলটা **আপনার নিজের ডোমেইনে হোস্ট করতে হবে** (এই সার্ভারের সাথেই, static ফাইল হিসেবে serve করলেই চলবে), তাহলেই `fetch("/admin/keys", ...)` কাজ করবে।

## অ্যান্ড্রয়েড অ্যাপের দিকে যা বদলাতে হবে
ডিকম্পাইল করা কোডে এই ফাইলগুলোতে পুরোনো সার্ভারের URL হার্ডকোড করা আছে:
- `C7332io0.java` → `https://sync.hunterislive.online/home/genuine/...`
- `C8830qo0.java` → `wss://sync.hunterislive.online/home/ws`
- `C7520jo0.java` → `https://sync.hunterislive.online/home/join`
- `AbstractC7456jS2.java` → certificate pinning hash (SHA256)

এগুলোতে নতুন ডোমেইন বসিয়ে অ্যাপ অ্যাপকে `POST /verify` কল করাতে হবে (`{ key, deviceId }` পাঠিয়ে), আর certificate pinning হ্যাশ আপনার নতুন সার্ভারের সার্টিফিকেটের হ্যাশ দিয়ে বদলাতে হবে। এরপর অ্যাপ আবার বিল্ড করে সাইন করতে হবে — এই ধাপটা Android Studio বা Claude Code-এ করা ভালো, যেখানে বিল্ড টুলচেইন চালানো যায়।
