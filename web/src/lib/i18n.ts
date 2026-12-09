import type { Lang } from "./lang";

// Fixed screen text in Malay (ms) and Simplified Chinese (zh). No AI needed, so it works offline and
// when the AI's daily limit is used up.
//
// The English text IS the key, so the code stays readable: t("Play briefing") shows "Main taklimat"
// in Malay. {name} parts are filled in: t("seen {date}", { date }). A key missing from this list is a
// type error, so every screen string has all three languages.
//
// Not translated on purpose:
// - rule text riders typed or the AI read off a sign (shown as written; it's stored in English)
// - building names, addresses, the "Rider Copilot" brand, Google Maps / Waze
// - the message to the customer (the customer reads it, not the rider)
//
// Some titles are split in two so the second half can be orange ("Add a" + "tip"); those halves are
// translated so the whole title reads naturally, e.g. Malay "Hantar ke" + "mana?".

type Entry = { ms: string; zh: string };

const DICT = {
  // ---- Header, loading, not found ----
  Language: { ms: "Bahasa", zh: "语言" },
  Scores: { ms: "Skor", zh: "评分" },
  "Loading…": { ms: "Memuatkan…", zh: "加载中…" },
  "Loading buildings…": { ms: "Memuatkan senarai bangunan…", zh: "正在加载大厦…" },
  "Loading building…": { ms: "Memuatkan bangunan…", zh: "正在加载大厦…" },
  "Loading scores…": { ms: "Memuatkan skor…", zh: "正在加载评分…" },
  "Not found": { ms: "Tidak dijumpai", zh: "找不到" },
  "This building or link doesn't exist. It may be old, or the building was removed.": {
    ms: "Bangunan atau pautan ini tidak wujud. Mungkin ia lama, atau bangunan itu telah dibuang.",
    zh: "这个大厦或链接不存在。可能链接已过期，或大厦已被删除。",
  },
  "Search buildings": { ms: "Cari bangunan", zh: "搜索大厦" },
  "Couldn't reach the shared database. Saved on this phone only.": {
    ms: "Tidak dapat menghubungi pangkalan data bersama. Disimpan di telefon ini sahaja.",
    zh: "无法连接共享数据库，只保存在这部手机上。",
  },

  // ---- Home page (/) ----
  "Before you accept the order": { ms: "Sebelum anda terima pesanan", zh: "接单之前" },
  "Where are you": { ms: "Hantar ke", zh: "你要送" },
  "delivering?": { ms: "mana?", zh: "去哪里？" },
  "Building name or postal code": { ms: "Nama bangunan atau poskod", zh: "大厦名称或邮区编号" },
  "Name, area or postal code": { ms: "Nama, kawasan atau poskod", zh: "名称、地区或邮区编号" },
  "Stop listening": { ms: "Berhenti mendengar", zh: "停止聆听" },
  "Say the building name": { ms: "Sebut nama bangunan", zh: "说出大厦名称" },
  "Listening… say the building name. Tap the red button to stop.": {
    ms: "Sedang mendengar… sebut nama bangunan. Tekan butang merah untuk berhenti.",
    zh: "正在聆听…请说出大厦名称。按红色按钮停止。",
  },
  "Couldn't match that. Say the building name in English or the postal code, or type it.": {
    ms: "Tidak dapat dipadankan. Sebut nama bangunan dalam bahasa Inggeris atau poskod, atau taip.",
    zh: "找不到匹配的大厦。请用英文说出大厦名称或邮区编号，或者直接输入。",
  },
  Filters: { ms: "Penapis", zh: "筛选" },
  "Finding you…": { ms: "Mencari lokasi anda…", zh: "正在定位…" },
  "Update location": { ms: "Kemas kini lokasi", zh: "更新位置" },
  "Near me": { ms: "Berhampiran", zh: "附近" },
  All: { ms: "Semua", zh: "全部" },
  Condo: { ms: "Kondo", zh: "公寓" },
  HDB: { ms: "HDB", zh: "组屋" },
  Office: { ms: "Pejabat", zh: "办公楼" },
  Mall: { ms: "Pusat beli-belah", zh: "商场" },
  Building: { ms: "Bangunan", zh: "大厦" },
  Strict: { ms: "Ketat", zh: "严格" },
  "You're at": { ms: "Anda di", zh: "你在" },
  Briefing: { ms: "Taklimat", zh: "简报" },
  Buildings: { ms: "Bangunan", zh: "大厦" },
  "Nearest buildings": { ms: "Bangunan terdekat", zh: "最近的大厦" },
  "Score = rider-friendly": { ms: "Skor = mesra penghantar", zh: "评分 = 骑手友好度" },
  "{d} away": { ms: "{d} dari sini", zh: "距离 {d}" },
  "None of our buildings match “{q}” yet.": {
    ms: "Belum ada bangunan kami yang sepadan dengan “{q}”.",
    zh: "我们还没有和“{q}”匹配的大厦。",
  },
  "No buildings match this filter.": { ms: "Tiada bangunan untuk penapis ini.", zh: "没有符合这个筛选的大厦。" },
  "Anywhere in Singapore": { ms: "Di mana-mana di Singapura", zh: "新加坡任何地方" },
  "Addresses: OneMap, SLA": { ms: "Alamat: OneMap, SLA", zh: "地址：OneMap、SLA" },
  "Searching Singapore…": { ms: "Mencari di Singapura…", zh: "正在搜索新加坡…" },
  "Address search isn't working right now.": { ms: "Carian alamat tidak berfungsi sekarang.", zh: "地址搜索暂时无法使用。" },
  "No info yet": { ms: "Belum ada maklumat", zh: "暂无信息" },

  // ---- Verdict line (home list, building page) ----
  "Easy drop": { ms: "Mudah hantar", zh: "容易送" },
  "Some hassle": { ms: "Agak leceh", zh: "有点麻烦" },
  "Heads up": { ms: "Awas", zh: "注意" },

  // ---- Score (building page, /scores) ----
  Score: { ms: "Skor", zh: "评分" },
  "Delivery-Friendly Score": { ms: "Skor Mesra Penghantaran", zh: "送货友好评分" },
  "Delivery-Friendly Score {n} of 100": { ms: "Skor Mesra Penghantaran {n} daripada 100", zh: "送货友好评分 {n}/100" },
  "Delivery-Friendly Score {n} of 100, based on rider reports": {
    ms: "Skor Mesra Penghantaran {n} daripada 100, berdasarkan laporan penghantar",
    zh: "送货友好评分 {n}/100，根据骑手报告",
  },
  "No Delivery-Friendly Score yet": { ms: "Belum ada Skor Mesra Penghantaran", zh: "暂无送货友好评分" },
  "Not enough rider reports for a Delivery-Friendly Score yet": {
    ms: "Belum cukup laporan penghantar untuk Skor Mesra Penghantaran",
    zh: "骑手报告还不够，暂时无法计算送货友好评分",
  },
  // Band labels sit in a pill next to "4 of 6 checks known": kept short
  "Rider-friendly": { ms: "Mesra", zh: "骑手友好" },
  Mixed: { ms: "Sederhana", zh: "一般" },
  "Rider-unfriendly": { ms: "Tidak mesra", zh: "对骑手不友好" },
  "No score yet": { ms: "Belum ada skor", zh: "暂无评分" },
  "{known} of {total} checks known": { ms: "{known}/{total} semakan diketahui", zh: "已知 {known}/{total} 项" },
  "{known} of {total} checks reported": { ms: "{known} daripada {total} semakan dilaporkan", zh: "已报告 {known}/{total} 项" },
  "Not enough rider reports yet": { ms: "Belum cukup laporan penghantar", zh: "骑手报告还不够" },
  "Not enough reports yet": { ms: "Belum cukup laporan", zh: "报告还不够" },
  "no report": { ms: "tiada laporan", zh: "没有报告" },
  "Based on rider reports": { ms: "Berdasarkan laporan penghantar", zh: "根据骑手报告" },
  "See all buildings ranked": { ms: "Lihat kedudukan semua bangunan", zh: "查看所有大厦排名" },
  "Rider parking / delivery bay": { ms: "Parkir penghantar / petak penghantaran", zh: "骑手停车位 / 送货区" },
  "Grace period (15 min+)": { ms: "Tempoh tangguh (15 min+)", zh: "宽限时间（15 分钟以上）" },
  "Riders can ride in": { ms: "Penghantar boleh tunggang masuk", zh: "骑手可以骑进去" },
  "Riders can use the lifts": { ms: "Penghantar boleh guna lif", zh: "骑手可以用电梯" },
  "Lockers or easy drop-off": { ms: "Loker atau tempat hantar mudah", zh: "储物柜或方便放货" },
  "Rules posted on a sign": { ms: "Peraturan dipaparkan pada papan tanda", zh: "规则有张贴在告示上" },
  Search: { ms: "Cari", zh: "搜索" },
  "Delivery-Friendly": { ms: "Skor Mesra", zh: "送货友好" },
  scores: { ms: "Penghantaran", zh: "评分" }, // second, orange half of the /scores title
  "Scored buildings are rider-friendly (70+)": {
    ms: "Bangunan berskor yang mesra penghantar (70+)",
    zh: "已评分大厦中对骑手友好的数量（70 分以上）",
  },
  "Each building is checked against our delivery checklist: rider parking, a 15-minute grace period, ride-in access, lift access, lockers or easy drop-off, and posted rules. Good = full marks, a hassle = half, a blocker = none. Checks with no report yet are left out.":
    {
      ms: "Setiap bangunan disemak dengan senarai semak penghantaran kami: parkir penghantar, tempoh tangguh 15 minit, boleh tunggang masuk, boleh guna lif, loker atau tempat hantar yang mudah, dan peraturan yang dipaparkan. Baik = markah penuh, leceh = separuh, penghalang = kosong. Semakan yang belum ada laporan tidak dikira.",
      zh: "每个大厦都按照我们的送货清单评估：骑手停车位、15 分钟宽限时间、可以骑进去、可以用电梯、有储物柜或方便放货的地方，以及有张贴的规则。好 = 满分，麻烦 = 一半，障碍 = 零分。还没有报告的项目不计算在内。",
    },

  // ---- Building page (/b/[id]) ----
  "All buildings": { ms: "Semua bangunan", zh: "所有大厦" },
  "Play briefing": { ms: "Main taklimat", zh: "播放简报" },
  Stop: { ms: "Berhenti", zh: "停止" },
  "AI briefing": { ms: "Taklimat AI", zh: "AI 简报" },
  "The briefing in this language needs the AI, which isn't available right now. Showing English.": {
    ms: "Taklimat dalam Bahasa Melayu memerlukan AI, yang tidak tersedia sekarang. Dipaparkan dalam bahasa Inggeris.",
    zh: "中文简报需要 AI，但 AI 现在用不了，所以先显示英文。",
  },
  "Writing the briefing in this language…": { ms: "Sedang menulis taklimat dalam Bahasa Melayu…", zh: "正在生成中文简报…" },
  "This phone has no {lang} voice. It may read with another voice; the text above is correct.": {
    ms: "Telefon ini tiada suara {lang}. Ia mungkin dibaca dengan suara lain; teks di atas betul.",
    zh: "这部手机没有{lang}语音，可能会用其他语音朗读；上面的文字是正确的。",
  },
  "This browser can't speak. Read the text above.": {
    ms: "Pelayar ini tidak boleh bercakap. Baca teks di atas.",
    zh: "这个浏览器不能朗读，请看上面的文字。",
  },
  Rules: { ms: "Peraturan", zh: "规则" },
  "Source · last seen · confidence": { ms: "Sumber · terakhir dilihat · keyakinan", zh: "来源 · 最近看到 · 可信度" },
  "Nothing known yet. Be the first: add a tip after your drop-off.": {
    ms: "Belum ada maklumat. Jadilah yang pertama: tambah tip selepas hantar.",
    zh: "还没有任何信息。做第一个吧：送达后添加提示。",
  },
  "Remove the rules and votes added on this phone? Rules already shared with other riders stay.": {
    ms: "Buang peraturan dan undian yang ditambah di telefon ini? Peraturan yang sudah dikongsi dengan penghantar lain akan kekal.",
    zh: "删除在这部手机上添加的规则和投票吗？已经分享给其他骑手的规则会保留。",
  },
  "Reset demo changes on this phone": { ms: "Set semula perubahan demo di telefon ini", zh: "重置这部手机上的演示更改" },
  "Snap a sign": { ms: "Ambil gambar papan tanda", zh: "拍摄告示牌" },
  Sign: { ms: "Papan", zh: "告示" }, // short button in the bottom bar
  "Add a tip": { ms: "Tambah tip", zh: "添加提示" },
  "After drop-off · 5 seconds": { ms: "Selepas hantar · 5 saat", zh: "送达后 · 5 秒" },
  // Rule cards
  Parking: { ms: "Parkir", zh: "停车" },
  "Ride in?": { ms: "Boleh tunggang masuk?", zh: "能骑进去吗？" },
  Gate: { ms: "Pagar", zh: "大门" },
  "Getting in": { ms: "Cara masuk", zh: "进入方式" },
  "Drop-off": { ms: "Tempat hantar", zh: "放货点" },
  Guardhouse: { ms: "Pondok pengawal", zh: "保安亭" },
  Lockers: { ms: "Loker", zh: "储物柜" },
  Lifts: { ms: "Lif", zh: "电梯" },
  "Lift lobby": { ms: "Lobi lif", zh: "电梯大堂" },
  "Grace period": { ms: "Tempoh tangguh", zh: "宽限时间" },
  Note: { ms: "Nota", zh: "备注" },
  Official: { ms: "Rasmi", zh: "官方" },
  "Sign photo": { ms: "Gambar papan tanda", zh: "告示照片" },
  "Rider tip": { ms: "Tip penghantar", zh: "骑手提示" },
  "Default guess": { ms: "Tekaan asal", zh: "默认推测" },
  Disputed: { ms: "Dipertikaikan", zh: "有争议" },
  Changed: { ms: "Berubah", zh: "已更改" },
  "May be outdated": { ms: "Mungkin lapuk", zh: "可能已过时" },
  "Before {date}": { ms: "Sebelum {date}", zh: "{date}之前" },
  "Sign says": { ms: "Papan tanda tulis", zh: "告示写着" },
  "Rider said": { ms: "Kata penghantar", zh: "骑手说" },
  "seen {date}": { ms: "dilihat {date}", zh: "{date}看到" },
  "High confidence": { ms: "Keyakinan tinggi", zh: "可信度高" },
  "Medium confidence": { ms: "Keyakinan sederhana", zh: "可信度中" },
  Unconfirmed: { ms: "Belum disahkan", zh: "未确认" },
  "Still true": { ms: "Masih betul", zh: "仍然正确" },
  Wrong: { ms: "Salah", zh: "不对" },
  // Map, navigation
  "Rider parking": { ms: "Parkir penghantar", zh: "骑手停车处" },
  "Navigate to {place}": { ms: "Navigasi ke {place}", zh: "导航到{place}" },
  "rider parking": { ms: "parkir penghantar", zh: "骑手停车处" },
  "the right gate": { ms: "pagar yang betul", zh: "正确的大门" },
  "the drop-off point": { ms: "tempat hantar", zh: "放货点" },
  "Opens your map app at the spot riders use, not the middle of the building.": {
    ms: "Membuka aplikasi peta anda di tempat yang penghantar guna, bukan di tengah bangunan.",
    zh: "在骑手使用的位置打开地图，而不是大厦中间。",
  },
  "Only the building location is known. Add where riders park to make this precise.": {
    ms: "Hanya lokasi bangunan diketahui. Tambah tempat penghantar letak motosikal supaya lebih tepat.",
    zh: "目前只知道大厦的位置。添加骑手停车的地方，导航会更准确。",
  },
  // Motorcycle lots
  "Moto lots with space": { ms: "Petak motosikal kosong", zh: "有空位的摩托车位" },
  "HDB · live": { ms: "HDB · langsung", zh: "组屋 · 实时" },
  "Checking HDB carparks…": { ms: "Menyemak tempat letak kereta HDB…", zh: "正在查询组屋停车场…" },
  "No HDB carpark with open motorcycle lots within 1.5 km.": {
    ms: "Tiada tempat letak kereta HDB dengan petak motosikal kosong dalam 1.5 km.",
    zh: "1.5 公里内没有还有摩托车空位的组屋停车场。",
  },
  "{free} of {total} open": { ms: "{free} daripada {total} kosong", zh: "{total} 个中有 {free} 个空位" },
  "updated {time}": { ms: "dikemas kini {time}", zh: "{time} 更新" },
  "Source: data.gov.sg carpark availability (HDB carparks only).": {
    ms: "Sumber: data.gov.sg kekosongan tempat letak kereta (tempat letak kereta HDB sahaja).",
    zh: "来源：data.gov.sg 停车位数据（仅限组屋停车场）。",
  },
  "Live carpark data is unavailable": { ms: "Data tempat letak kereta langsung tidak tersedia", zh: "实时停车场数据暂时无法使用" },
  "Live carpark data is unavailable right now": {
    ms: "Data tempat letak kereta langsung tidak tersedia sekarang",
    zh: "实时停车场数据暂时无法使用",
  },
  // Message the customer
  "Message the customer": { ms: "Mesej pelanggan", zh: "发消息给顾客" },
  "Guardhouse holds orders": { ms: "Pondok pengawal simpan pesanan", zh: "保安亭可以代收" },
  "Riders can't use the lifts": { ms: "Penghantar tidak boleh guna lif", zh: "骑手不能用电梯" },
  "Drop-off is at the guardhouse / lobby": { ms: "Tempat hantar di pondok pengawal / lobi", zh: "要在保安亭 / 大堂交货" },
  "In English, for the customer.": { ms: "Dalam bahasa Inggeris, untuk pelanggan.", zh: "这条消息是英文的，给顾客看。" },
  "Send message": { ms: "Hantar mesej", zh: "发送消息" },
  "Copied, paste it in the chat": { ms: "Disalin, tampal dalam sembang", zh: "已复制，请粘贴到聊天里" },
  "Couldn't copy. Press and hold the message above to copy it.": {
    ms: "Tidak dapat menyalin. Tekan lama mesej di atas untuk menyalinnya.",
    zh: "无法复制。请长按上面的消息来复制。",
  },
  // Ride mode
  "Start ride mode": { ms: "Mula mod tunggang", zh: "开始骑行模式" },
  "Ride mode on. Briefing plays when you slow down near the building.": {
    ms: "Mod tunggang dihidupkan. Taklimat dimainkan apabila anda perlahan berhampiran bangunan.",
    zh: "骑行模式已开启。你在大厦附近减速时会播放简报。",
  },
  "Riding: briefing plays when you slow down near the building": {
    ms: "Menunggang: taklimat dimainkan apabila anda perlahan berhampiran bangunan",
    zh: "骑行中：在大厦附近减速时会播放简报",
  },
  "Briefing played": { ms: "Taklimat telah dimainkan", zh: "简报已播放" },
  "near the building": { ms: "berhampiran bangunan", zh: "在大厦附近" },
  "Waiting for GPS…": { ms: "Menunggu GPS…", zh: "等待 GPS…" },
  "Demo: simulate slowing down": { ms: "Demo: simulasi perlahan", zh: "演示：模拟减速" },
  "End ride": { ms: "Tamat tunggang", zh: "结束骑行" },
  "No GPS on this device. Use the demo button.": { ms: "Tiada GPS pada peranti ini. Guna butang demo.", zh: "这部设备没有 GPS，请用演示按钮。" },
  "Location blocked. Use the demo button.": { ms: "Lokasi disekat. Guna butang demo.", zh: "定位被阻止，请用演示按钮。" },
  "GPS unavailable": { ms: "GPS tidak tersedia", zh: "GPS 不可用" },

  // ---- Tip page (/b/[id]/tip) ----
  "After drop-off": { ms: "Selepas hantar", zh: "送达后" },
  "Add a": { ms: "Tambah", zh: "添加" },
  tip: { ms: "tip", zh: "提示" }, // second, orange half of the tip page title
  "5 seconds. Any language, Singlish OK. e.g. “Guard say cannot leave at guardhouse, must go up.”": {
    ms: "5 saat. Apa-apa bahasa, Singlish pun boleh. cth. “Pengawal kata tak boleh tinggal di pondok pengawal, kena naik.”",
    zh: "5 秒。任何语言都可以，Singlish 也行。例如：“保安说不能放在保安亭，要送上去。”",
  },
  "Tap to record tip": { ms: "Tekan untuk rakam tip", zh: "点击录制提示" },
  "Starting mic…": { ms: "Menghidupkan mikrofon…", zh: "正在打开麦克风…" },
  "Recording… {s}s": { ms: "Merakam… {s}s", zh: "录音中… {s} 秒" },
  "Or type it": { ms: "Atau taip", zh: "或者输入" },
  "e.g. Park at the motorcycle lots behind Block B": {
    ms: "cth. Letak motosikal di petak motosikal belakang Blok B",
    zh: "例如：把摩托车停在 B 座后面的摩托车位",
  },
  "Send tip": { ms: "Hantar tip", zh: "发送提示" },
  "Understanding your tip…": { ms: "Sedang memahami tip anda…", zh: "正在理解你的提示…" },
  Heard: { ms: "Didengar", zh: "听到" },
  "No building rule in that tip. Try saying where to park, the gate, or the lift.": {
    ms: "Tiada peraturan bangunan dalam tip itu. Cuba sebut tempat letak motosikal, pagar, atau lif.",
    zh: "这条提示里没有大厦规则。试着说说在哪里停车、走哪个门或者用哪部电梯。",
  },
  "Try again": { ms: "Cuba lagi", zh: "再试一次" },
  "Start over": { ms: "Mula semula", zh: "重新开始" },
  "Try the AI again": { ms: "Cuba AI semula", zh: "再试一次 AI" },
  "The AI can't help right now (busy or at its daily limit). You can still save your tip: pick what it's about and type the rule.":
    {
      ms: "AI tidak dapat membantu sekarang (sibuk atau sudah capai had harian). Anda masih boleh simpan tip: pilih tentang apa dan taip peraturannya.",
      zh: "AI 暂时帮不上忙（太忙或已达到每日上限）。你仍然可以保存提示：选择类别，然后输入规则。",
    },
  "Nothing was recorded. Try again, or type the tip below.": {
    ms: "Tiada apa yang dirakam. Cuba lagi, atau taip tip di bawah.",
    zh: "没有录到声音。请再试一次，或在下面输入提示。",
  },
  "Microphone blocked. Allow it in the browser, or type the tip below.": {
    ms: "Mikrofon disekat. Benarkan dalam pelayar, atau taip tip di bawah.",
    zh: "麦克风被阻止。请在浏览器里允许，或在下面输入提示。",
  },
  "Send audio or text": { ms: "Hantar audio atau teks", zh: "请发送录音或文字" },
  "Recording too long": { ms: "Rakaman terlalu panjang", zh: "录音太长" },

  // ---- Sign page (/b/[id]/snap) ----
  "Rules on a board or gate": { ms: "Peraturan pada papan atau pagar", zh: "公告板或大门上的规则" },
  "Snap a": { ms: "Ambil gambar", zh: "拍摄" },
  sign: { ms: "papan tanda", zh: "告示牌" }, // second, orange half of the sign page title
  "Site plan, lift lobby, parking or delivery rules. The AI reads it, you check it.": {
    ms: "Pelan tapak, lobi lif, peraturan parkir atau penghantaran. AI membacanya, anda menyemaknya.",
    zh: "平面图、电梯大堂、停车或送货规则。AI 读取，你来检查。",
  },
  "Your sign photo": { ms: "Gambar papan tanda anda", zh: "你拍的告示照片" },
  "Take a photo": { ms: "Ambil gambar", zh: "拍照" },
  "Retake photo": { ms: "Ambil semula gambar", zh: "重拍" },
  "Reading the sign…": { ms: "Membaca papan tanda…", zh: "正在读取告示…" },
  "No rider rules found on this photo. Try a closer, straighter shot.": {
    ms: "Tiada peraturan penghantar dalam gambar ini. Cuba ambil lebih dekat dan lurus.",
    zh: "这张照片里没有找到骑手规则。请靠近一点、拍正一点再试。",
  },
  "Couldn't read": { ms: "Tidak dapat dibaca", zh: "无法读取" },
  "The AI can't read the photo right now (busy or at its daily limit). You can still save the rule: pick what it's about and type what the sign says.":
    {
      ms: "AI tidak dapat membaca gambar sekarang (sibuk atau sudah capai had harian). Anda masih boleh simpan peraturan: pilih tentang apa dan taip apa yang ditulis pada papan tanda.",
      zh: "AI 暂时无法读取照片（太忙或已达到每日上限）。你仍然可以保存规则：选择类别，并输入告示上写的内容。",
    },
  "No image uploaded": { ms: "Tiada gambar dimuat naik", zh: "没有上传图片" },
  "Photo too large (max 8 MB)": { ms: "Gambar terlalu besar (maks 8 MB)", zh: "照片太大（最多 8 MB）" },

  // ---- Confirm screen (tip and sign pages) ----
  "Check what the AI found": { ms: "Semak apa yang AI jumpa", zh: "检查 AI 找到的内容" },
  "Type the rule yourself": { ms: "Taip peraturan sendiri", zh: "自己输入规则" },
  "What is it about?": { ms: "Tentang apa?", zh: "关于什么？" },
  "{n}% sure": { ms: "{n}% pasti", zh: "{n}% 确定" },
  "{field} rule": { ms: "Peraturan {field}", zh: "{field}规则" },
  "How the {field} rule is for riders": { ms: "Bagaimana peraturan {field} untuk penghantar", zh: "{field}规则对骑手的影响" },
  "Type what the sign says": { ms: "Taip apa yang ditulis pada papan tanda", zh: "输入告示上写的内容" },
  Easy: { ms: "Mudah", zh: "容易" },
  Hassle: { ms: "Leceh", zh: "麻烦" },
  Blocker: { ms: "Penghalang", zh: "障碍" },
  When: { ms: "Bila", zh: "时间" },
  "Saving…": { ms: "Menyimpan…", zh: "保存中…" },
  "Save 1 rule": { ms: "Simpan 1 peraturan", zh: "保存 1 条规则" },
  "Save {n} rules": { ms: "Simpan {n} peraturan", zh: "保存 {n} 条规则" },
  "Made-up demo building": { ms: "Bangunan demo rekaan", zh: "虚构的演示大厦" },
  Sample: { ms: "Contoh", zh: "示例" },
  "Mock AI result.": { ms: "Keputusan AI olok-olok.", zh: "模拟 AI 结果。" },
  "Add a Gemini key on the server for real AI answers.": {
    ms: "Tambah kunci Gemini pada pelayan untuk jawapan AI sebenar.",
    zh: "在服务器上加入 Gemini 密钥即可使用真实 AI。",
  },
  "Fixed or keyword-based example.": { ms: "Contoh tetap atau berdasarkan kata kunci.", zh: "固定或基于关键词的示例。" },
  "This is a fixed example, not your photo.": { ms: "Ini contoh tetap, bukan gambar anda.", zh: "这是固定示例，不是你的照片。" },

  // ---- Errors from lib files (shown with tx()) ----
  "No GPS on this device": { ms: "Tiada GPS pada peranti ini", zh: "这部设备没有 GPS" },
  "Location permission denied": { ms: "Kebenaran lokasi ditolak", zh: "定位权限被拒绝" },
  "Couldn't get your location": { ms: "Tidak dapat mengesan lokasi anda", zh: "无法获取你的位置" },
  "Couldn't hear that": { ms: "Tidak dapat dengar", zh: "没听清楚" },
  "Microphone blocked. Allow it in the browser settings.": {
    ms: "Mikrofon disekat. Benarkan dalam tetapan pelayar.",
    zh: "麦克风被阻止，请在浏览器设置里允许。",
  },
  "No microphone found.": { ms: "Tiada mikrofon dijumpai.", zh: "找不到麦克风。" },
  "Voice input needs an internet connection.": { ms: "Input suara perlukan sambungan internet.", zh: "语音输入需要网络连接。" },
  "Voice input isn't supported in this browser": {
    ms: "Input suara tidak disokong dalam pelayar ini",
    zh: "这个浏览器不支持语音输入",
  },
} satisfies Record<string, Entry>;

/** Every screen string, by its English text. */
export type TKey = keyof typeof DICT;
export type Vars = Record<string, string | number>;

/** Fill {name} parts with values. */
function fill(s: string, vars?: Vars) {
  return vars ? s.replace(/\{(\w+)\}/g, (all, k: string) => (k in vars ? String(vars[k]) : all)) : s;
}

/** Screen text in `lang`. English shows the key itself. */
export function tr(lang: Lang, key: TKey, vars?: Vars): string {
  return fill(lang === "en" ? key : DICT[key][lang], vars);
}

/** Like tr(), for text that may not be in the dictionary (e.g. an error from a library): unknown text is kept. */
export function trMaybe(lang: Lang, text: string): string {
  const entry = (DICT as Record<string, Entry>)[text];
  return lang === "en" || !entry ? text : entry[lang];
}
