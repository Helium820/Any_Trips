/* Guangzhou 25–27 Dec 2026.
   Edit this file only when the plan changes.
   stops = on the schedule. ideas = suggested spots, not scheduled yet.
   role "backup" stays on the map but is not part of the day's route line.
   Optional q is the phrase sent to Amap / Google when the display name is a poor search. */
window.TRIPS = window.TRIPS || [];
window.TRIPS.push({
  id: "guangzhou-2026-12",
  place: "廣州",
  tagline: "3 日 2 夜美食漫遊",
  summary: "兩人由香港西九龍乘高鐵到廣州東，住東山口亞朵兩晚。一日越秀、一日荔灣及海珠、一日東山口及天河。",
  start: "2026-12-25",
  end: "2026-12-27",
  updated: "2026-12-15",
  travelers: "2 人",
  departFrom: "香港西九龍",
  hotel: {
    name: "廣州北京路步行街東山口地鐵站亞朵酒店",
    addr: "廣州市越秀區東華南路 163 號",
    nights: "2 晚",
  },
  outbound: {
    code: "G6558",
    from: "香港西九龍",
    to: "廣州東",
    depart: "13:38",
    arrive: "15:16",
    note: "檢票閘口 6A，04 車廂 13A／13B（伍灿枫、赖楚雯）",
  },
  inbound: null,
  days: [
    {
      id: 1,
      date: "2026-12-25",
      weekday: "五",
      short: "越秀",
      tab: "Day 1 越秀",
      title: "抵達廣州 & 越秀經典路線",
      blurb: "乘 G6558 抵廣州東，入住東山口，之後文明路甜品、咖啡，晚上北京路。",
      color: "#2b4c59",
    },
    {
      id: 2,
      date: "2026-12-26",
      weekday: "六",
      short: "荔灣・海珠",
      tab: "Day 2 荔灣",
      title: "荔灣老西關美食 & 海珠區晚餐",
      blurb: "荔灣腸粉、多寶路面及腸粉，散步永慶坊及沙面，晚上過海到海珠食砂鍋粥。",
      color: "#8c4a32",
    },
    {
      id: 3,
      date: "2026-12-27",
      weekday: "日",
      short: "東山・天河",
      tab: "Day 3 東山",
      title: "飲茶、東山口古宅區 & 天河返程",
      blurb: "環市東飲早茶，行東山口古宅，天河午餐，近廣州東站買手信。回程未訂。",
      color: "#3b5e4b",
    },
  ],
  stops: [
    { id: "D1-1", day: 1, time: "13:38 – 15:16", name: "高鐵 G6558 抵達廣州東站", q: "廣州東站", addr: "廣州市天河區林和中路廣州東站", note: "香港西九龍出發，檢票閘口 6A，04車廂 13A/13B（伍灿枫、赖楚雯）。", lat: 23.1505, lng: 113.3249, role: "plan" },
    { id: "D1-2", day: 1, time: "15:30 – 16:15", name: "亞朵酒店 Check-in", q: "廣州北京路步行街東山口地鐵站亞朵酒店", addr: "廣州市越秀區東華南路 163 號", note: "廣州北京路步行街東山口地鐵站亞朵酒店；從廣州東站搭滴滴約 25 分鐘。", lat: 23.1228, lng: 113.2837, role: "plan" },
    { id: "D1-3", day: 1, time: "16:30 – 17:15", name: "達楊原味燉品（文明路店）", addr: "廣州市越秀區文明路 160-1 號", note: "步行或搭滴滴 5 分鐘；建議 16:30 錯峰先喝椰子燉湯，避開晚市人潮。", lat: 23.1243, lng: 113.2712, role: "plan" },
    { id: "D1-4", day: 1, time: "17:15 – 17:45", name: ".jpg coffee（中山四路店）", addr: "廣州市越秀區中山四路 319 號", note: "從文明路步行約 8 分鐘，買杯咖啡小休。", lat: 23.1271, lng: 113.2705, role: "plan" },
    { id: "D1-5", day: 1, time: "18:30 – 20:00", name: "潮發潮汕牛肉店（北京路店）", addr: "廣州市越秀區珠光路 201-203 號", note: "首晚正餐，鄰近北京路及酒店，步行可達。", lat: 23.1202, lng: 113.2717, role: "plan" },
    { id: "D1-6", day: 1, time: "20:00 – 21:30", name: "北京路步行街 & 大佛寺夜景", q: "廣州大佛寺", addr: "廣州市越秀區北京路步行街", note: "飯後逛逛北京路及亮燈後的大佛寺，再散步回酒店休息。", lat: 23.1255, lng: 113.2688, role: "plan" },

    { id: "D2-1", day: 2, time: "09:00 – 10:00", name: "煒明腸粉", addr: "廣州市荔灣區中山七路一帶（近陳家祠站）", note: "搭地鐵 1 號線或滴滴約 20 分鐘至陳家祠站吃早餐腸粉。", lat: 23.1268, lng: 113.2463, role: "plan" },
    { id: "D2-2", day: 2, time: "10:30 – 12:30", name: "麗的面家（多寶路總店）", addr: "廣州市荔灣區多寶路 296-298 號", note: "向南搭滴滴約 10 分鐘到多寶路，品嚐傳統竹昇雲吞麵。", lat: 23.1181, lng: 113.2377, role: "plan" },
    { id: "D2-3", day: 2, time: "10:30 – 12:30", name: "生記腸粉（多寶路店）", addr: "廣州市荔灣區多寶路寶慶街 19 號", note: "就在麗的面家附近，可一併掃街比較腸粉。", lat: 23.1173, lng: 113.2389, role: "plan" },
    { id: "D2-4", day: 2, time: "12:30 – 14:00", name: "永慶坊", addr: "廣州市荔灣區恩寧路 99 號", note: "多寶路步行約 5 分鐘，逛老西關騎樓與文創小店消食。", lat: 23.1157, lng: 113.2407, role: "plan" },
    { id: "D2-5", day: 2, time: "14:30 – 17:30", name: "沙面島 & .jpg coffee（沙面店）", q: ".jpg coffee（沙面店）", addr: "廣州市荔灣區沙面島", note: "搭滴滴 10 分鐘或步行 20 分鐘南下，欣賞歐陸建築及嘆下午茶。", lat: 23.1087, lng: 113.2414, role: "plan" },
    { id: "D2-6", day: 2, time: "18:30 – 20:30", name: "得記潮州海鮮砂鍋粥", addr: "廣州市海珠區江南大道南路 451 號／寶業路千色街 36 號", note: "搭滴滴過河約 15–20 分鐘至海珠區享用海鮮砂鍋粥。", lat: 23.0908, lng: 113.2735, role: "plan" },

    { id: "D3-1", day: 3, time: "09:00 – 10:30", name: "興悅酒家（環市東路店）", addr: "廣州市越秀區環市東路 326-328 號", note: "從酒店搭滴滴約 10–15 分鐘飲早茶。", lat: 23.1365, lng: 113.2816, role: "plan" },
    { id: "D3-2", day: 3, time: "10:45 – 12:45", name: "東山口古宅區（逵園、柏園、春園）", q: "廣州逵園", addr: "新河浦路、培正路／寺貝通津、恤孤院路", note: "回酒店退房寄存行李，再步行：新河浦路 → 培正路／寺貝通津 → 恤孤院路。", lat: 23.1235, lng: 113.2932, role: "plan" },
    { id: "D3-3", day: 3, time: "13:15 – 15:00", name: "御寶軒（天匯廣場 igc 店）", addr: "廣州市天河區興民路 222 號天匯廣場 igc 5 樓", note: "搭滴滴約 15–20 分鐘；星期日較旺場，建議提早訂位。", lat: 23.1185, lng: 113.3324, role: "plan" },
    { id: "D3-4", day: 3, time: "15:30 – 17:30", name: "pointage bakery", addr: "廣州市天河區林和東路 135-1 號", note: "搭滴滴至廣州東站附近買麵包手信。", lat: 23.1492, lng: 113.3296, role: "plan" },
    { id: "D3-5", day: 3, time: "15:30 – 17:30", name: "潮發潮汕牛肉店（東方寶泰店）", addr: "廣州市天河區林和中路 63 號東方寶泰 B3 層", note: "就在廣州東站旁，若是晚班車可於此再吃一頓牛肉火鍋。同時間備案，不計入當日路線。", lat: 23.1489, lng: 113.3248, role: "backup" },
  ],
  ideas: [
    /* Example, leave commented until there is a real suggestion:
    {
      id: "idea-1",
      name: "陳家祠",
      area: "荔灣",
      note: "Day 2 早上如果仲有時間",
      by: "朋友",
      lat: 23.1254,
      lng: 113.2442,
      status: "idea"
    }
    */
  ],
  tips: [
    "跨區及往返高鐵站建議用滴滴（約 ¥15–30）。地鐵 1 號線及 6 號線亦可直達這幾區。",
    "潮發有兩間：Day 1 北京路店是晚餐；Day 3 東方寶泰店在廣州東站旁，是晚班車備案，不接入當日路線。",
    "達楊原味燉品建議 16:30 錯峰；御寶軒（igc 店）星期日建議提早訂位。",
    "回程高鐵尚未訂位。訂好後會補上車次及時間。",
    "「已到訪」只存在這部手機，不會同步到其他裝置。",
    "人在廣州時，地圖右上角轉去「高德」，街道名先對得準。",
  ],
});
