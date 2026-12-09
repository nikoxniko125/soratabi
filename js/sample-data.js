// Rich sample trips + offline-ready popular place suggestions + packing templates

export const SAMPLE_TRIPS = [
  {
    id: 'trip_tokyo_demo',
    title: '東京 4 日 3 夜精華遊',
    destination: '日本東京',
    startDate: '2026-12-20',
    currency: 'JPY',
    budgetTarget: 150000,
    notes: `✈️ 去程航班：CX548 香港 (08:45) → 羽田 (13:45)
✈️ 回程航班：CX549 羽田 (16:25) → 香港 (20:30)
🏨 住宿：三井花園飯店銀座五丁目 (Check-in 15:00 / Check-out 11:00)
📱 記得提前下載 Visit Japan Web QR Code 同綁定 Apple Pay Suica 卡！`,
    days: [
      {
        id: 'day_tk_1',
        title: '淺草・晴空塔下町風情',
        stops: [
          {
            id: 'stop_tk_1',
            name: '淺草寺 雷門',
            category: 'sightseeing',
            startTime: '15:30',
            duration: 90,
            address: '東京都台東區淺草 2-3-1',
            lat: 35.7111,
            lng: 139.7963,
            cost: 1000,
            notes: '必影雷門大燈籠、逛仲見世通食人形燒同抹茶雪糕，記得求支籤！',
            transportToNext: 'walking',
            url: ''
          },
          {
            id: 'stop_tk_2',
            name: '淺草今半 國際通本店',
            category: 'food',
            startTime: '17:15',
            duration: 90,
            address: '東京都台東區西淺草 3-1-12',
            lat: 35.7136,
            lng: 139.7916,
            cost: 12000,
            notes: '百年老字號黑毛和牛壽喜燒，建議提前 2 星期上網訂位。',
            transportToNext: 'subway',
            url: ''
          },
          {
            id: 'stop_tk_3',
            name: '東京晴空塔 Tokyo Skytree',
            category: 'sightseeing',
            startTime: '19:15',
            duration: 105,
            address: '東京都墨田區押上 1-1-2',
            lat: 35.7101,
            lng: 139.8107,
            cost: 3400,
            notes: '上 350m 天望甲板睇東京夜景，樓下 Solamachi 仲有 Pokemon Center 同吉卜力店。',
            transportToNext: 'transit',
            url: ''
          }
        ]
      },
      {
        id: 'day_tk_2',
        title: '原宿・表參道・澀谷潮流線',
        stops: [
          {
            id: 'stop_tk_4',
            name: '明治神宮',
            category: 'sightseeing',
            startTime: '09:30',
            duration: 75,
            address: '東京都澀谷區代代木神園町 1-1',
            lat: 35.6764,
            lng: 139.6993,
            cost: 500,
            notes: '朝早行森林參道最舒服，影清酒樽牆同巨型鳥居。',
            transportToNext: 'walking',
            url: ''
          },
          {
            id: 'stop_tk_5',
            name: '表參道 Blue Bottle / 咖啡巡禮',
            category: 'cafe',
            startTime: '11:15',
            duration: 75,
            address: '東京都港區南青山 3-13-14',
            lat: 35.6656,
            lng: 139.7124,
            cost: 1800,
            notes: '順路行表參道同貓街 (Cat Street) 潮流選物店。',
            transportToNext: 'transit',
            url: ''
          },
          {
            id: 'stop_tk_6',
            name: 'SHIBUYA SKY 展望台',
            category: 'sightseeing',
            startTime: '16:15',
            duration: 90,
            address: '東京都澀谷區澀谷 2-24-12',
            lat: 35.6584,
            lng: 139.7022,
            cost: 2500,
            notes: '黃金日落時段必須提前 1 個月搶飛！俯瞰澀谷十字路口超震撼。',
            transportToNext: 'walking',
            url: ''
          },
          {
            id: 'stop_tk_7',
            name: '澀谷挽肉と米 / 居酒屋晚餐',
            category: 'food',
            startTime: '18:30',
            duration: 90,
            address: '東京都澀谷區道玄坂 2-28-1',
            lat: 35.6596,
            lng: 139.6967,
            cost: 4500,
            notes: '炭火漢堡扒配生蛋拌飯，行完順便去 Mega Donki 掃貨。',
            transportToNext: 'transit',
            url: ''
          }
        ]
      },
      {
        id: 'day_tk_3',
        title: '築地・豐洲 teamLab・銀座夜景',
        stops: [
          {
            id: 'stop_tk_8',
            name: '築地場外市場',
            category: 'food',
            startTime: '08:30',
            duration: 90,
            address: '東京都中央區築地 4-16-2',
            lat: 35.6655,
            lng: 139.7707,
            cost: 4000,
            notes: '食海膽丼、玉子燒、草莓大福同抹茶。建議早啲到避開人潮。',
            transportToNext: 'transit',
            url: ''
          },
          {
            id: 'stop_tk_9',
            name: 'teamLab Planets TOKYO',
            category: 'sightseeing',
            startTime: '10:45',
            duration: 120,
            address: '東京都江東區豐洲 6-1-16',
            lat: 35.6491,
            lng: 139.7898,
            cost: 4200,
            notes: '赤腳浸入式水與光影藝術館，記得着容易捲起褲腳嘅衫，唔好着短裙（有鏡面地板）。',
            transportToNext: 'transit',
            url: ''
          },
          {
            id: 'stop_tk_10',
            name: '銀座中央通 & Ginza Six',
            category: 'shopping',
            startTime: '14:00',
            duration: 180,
            address: '東京都中央區銀座 6-10-1',
            lat: 35.6696,
            lng: 139.7640,
            cost: 15000,
            notes: '逛 Uniqlo 旗艦店、伊東屋文具、Loft，傍晚去 Ginza Six 頂樓花園休息。',
            transportToNext: 'transit',
            url: ''
          },
          {
            id: 'stop_tk_11',
            name: '東京鐵塔（芝公園夜景）',
            category: 'sightseeing',
            startTime: '18:30',
            duration: 75,
            address: '東京都港區芝公園 4-2-8',
            lat: 35.6586,
            lng: 139.7454,
            cost: 1500,
            notes: '芝公園影經典紅白東京鐵塔全景，浪漫滿分。',
            transportToNext: 'transit',
            url: ''
          }
        ]
      },
      {
        id: 'day_tk_4',
        title: '上野阿美橫丁・東京站手信',
        stops: [
          {
            id: 'stop_tk_12',
            name: '阿美橫丁商店街',
            category: 'shopping',
            startTime: '09:30',
            duration: 105,
            address: '東京都台東區上野 6-10',
            lat: 35.7090,
            lng: 139.7745,
            cost: 8000,
            notes: '藥妝、零食、二木菓子最後補貨，行李可以寄存喺上野站儲物櫃。',
            transportToNext: 'transit',
            url: ''
          },
          {
            id: 'stop_tk_13',
            name: '東京站一番街 & 拉麵街',
            category: 'food',
            startTime: '11:45',
            duration: 105,
            address: '東京都千代田區丸之內 1-9-1',
            lat: 35.6812,
            lng: 139.7671,
            cost: 5000,
            notes: '食六厘舍沾麵，買 NewYork Perfect Cheese 同 Press Butter Sand 手信。',
            transportToNext: 'rail',
            url: ''
          },
          {
            id: 'stop_tk_14',
            name: '羽田機場 第 3 航廈',
            category: 'transport',
            startTime: '14:15',
            duration: 120,
            address: '東京都大田區羽田空港 2-6-5',
            lat: 35.5446,
            lng: 139.7671,
            cost: 600,
            notes: '預留時間退稅、寄艙同喺免稅店買 Royce 朱古力！',
            transportToNext: 'flight',
            url: ''
          }
        ]
      }
    ],
    expenses: [
      { id: 'exp_1', title: '來回機票（香港 ↔ 羽田）', category: 'flight', amount: 46000, note: '國泰直航含 23kg 行李' },
      { id: 'exp_2', title: '銀座酒店 3 晚住宿', category: 'accommodation', amount: 42000, note: '雙人房平均每人' },
      { id: 'exp_3', title: 'Suica 交通卡儲值 + 機場快線', category: 'flight', amount: 5000, note: 'Apple Pay 即充' }
    ],
    checklist: [
      { id: 'chk_1', text: '特區護照（有效期 6 個月以上）', category: '證件財務', done: true },
      { id: 'chk_2', text: 'Visit Japan Web 預先登記入境及海關 QR Code', category: '證件財務', done: true },
      { id: 'chk_3', text: '日圓現金 + 高回贈外幣信用卡', category: '證件財務', done: false },
      { id: 'chk_4', text: '日本 eSIM / 漫遊數據卡', category: '電子產品', done: true },
      { id: 'chk_5', text: '外置充電器 (尿袋) & Type-C 充電線', category: '電子產品', done: false },
      { id: 'chk_6', text: 'SHIBUYA SKY & teamLab 電子門票確認', category: '預訂確認', done: false },
      { id: 'chk_7', text: '保暖大褸、好行嘅波鞋、摺疊環保袋', category: '衣物用品', done: false }
    ]
  },
  {
    id: 'trip_taipei_demo',
    title: '台北 3 日 2 夜美食小旅行',
    destination: '台灣台北',
    startDate: '2027-01-15',
    currency: 'TWD',
    budgetTarget: 18000,
    notes: '記得預先上網辦理入台證，同準備悠遊卡！',
    days: [
      {
        id: 'day_tp_1',
        title: '大稻埕老街・寧夏夜市',
        stops: [
          {
            id: 'stop_tp_1',
            name: '迪化街 & 大稻埕碼頭',
            category: 'sightseeing',
            startTime: '14:30',
            duration: 120,
            address: '台北市大同區迪化街一段',
            lat: 25.0558,
            lng: 121.5096,
            cost: 400,
            notes: '行文青茶室同乾貨老店，傍晚去碼頭貨櫃市集睇日落。',
            transportToNext: 'walking',
            url: ''
          },
          {
            id: 'stop_tp_2',
            name: '寧夏夜市',
            category: 'food',
            startTime: '18:00',
            duration: 120,
            address: '台北市大同區寧夏路',
            lat: 25.0557,
            lng: 121.5153,
            cost: 600,
            notes: '必食劉芋仔蛋黃芋餅、圓環邊蚵仔煎、方家雞肉飯！',
            transportToNext: 'transit',
            url: ''
          }
        ]
      },
      {
        id: 'day_tp_2',
        title: '永康街・松菸・台北 101',
        stops: [
          {
            id: 'stop_tp_3',
            name: '永康街美食散步',
            category: 'food',
            startTime: '11:00',
            duration: 120,
            address: '台北市大安區永康街',
            lat: 25.0327,
            lng: 121.5297,
            cost: 800,
            notes: '天津蔥抓餅、牛肉麵、芒果冰同白水豆花。',
            transportToNext: 'transit',
            url: ''
          },
          {
            id: 'stop_tp_4',
            name: '松山文創園區 & 誠品生活松菸',
            category: 'shopping',
            startTime: '14:00',
            duration: 120,
            address: '台北市信義區光復南路 133 號',
            lat: 25.0439,
            lng: 121.5605,
            cost: 1200,
            notes: '24 小時誠品書店、設計師手作市集同文青咖啡店。',
            transportToNext: 'walking',
            url: ''
          },
          {
            id: 'stop_tp_5',
            name: '台北 101 & 象山夜景',
            category: 'sightseeing',
            startTime: '17:30',
            duration: 120,
            address: '台北市信義區信義路五段 7 號',
            lat: 25.0339,
            lng: 121.5645,
            cost: 600,
            notes: '傍晚睇信義區燈火，夜晚去微風南山食晚餐。',
            transportToNext: 'transit',
            url: ''
          }
        ]
      },
      {
        id: 'day_tp_3',
        title: '西門町掃手信返港',
        stops: [
          {
            id: 'stop_tp_6',
            name: '西門町商圈',
            category: 'shopping',
            startTime: '10:30',
            duration: 150,
            address: '台北市萬華區漢中街',
            lat: 25.0422,
            lng: 121.5081,
            cost: 2000,
            notes: '食阿宗麵線、買微熱山丘鳳梨酥同老天祿鴨舌。',
            transportToNext: 'transit',
            url: ''
          }
        ]
      }
    ],
    expenses: [
      { id: 'exp_tp_1', title: '來回機票', category: 'flight', amount: 6500, note: '' },
      { id: 'exp_tp_2', title: '西門町設計酒店 2 晚', category: 'accommodation', amount: 5200, note: '' }
    ],
    checklist: [
      { id: 'chk_tp_1', text: '護照及入台證列印本', category: '證件財務', done: true },
      { id: 'chk_tp_2', text: '台幣現金 + 悠遊卡', category: '證件財務', done: false },
      { id: 'chk_tp_3', text: '台灣 5G 數據卡', category: '電子產品', done: false }
    ]
  }
];

// Curated popular places for instant local autocomplete & offline fallback
export const POPULAR_PLACES = [
  // Tokyo
  { name: '新宿御苑', address: '東京都新宿區內藤町 11', lat: 35.6852, lng: 139.7100, category: 'sightseeing' },
  { name: '秋葉原電器街', address: '東京都千代田區外神田', lat: 35.6984, lng: 139.7731, category: 'shopping' },
  { name: '六本木之丘展望台', address: '東京都港區六本木 6-10-1', lat: 35.6605, lng: 139.7292, category: 'sightseeing' },
  { name: '東京迪士尼樂園', address: '千葉縣浦安市舞濱 1-1', lat: 35.6329, lng: 139.8804, category: 'sightseeing' },
  { name: '下北澤古著街', address: '東京都世田谷區北澤', lat: 35.6616, lng: 139.6682, category: 'shopping' },
  { name: '中目黑星巴克臻選烘焙工坊', address: '東京都目黑區青葉台 2-19-23', lat: 35.6493, lng: 139.6927, category: 'cafe' },
  { name: '歌舞伎町一番街', address: '東京都新宿區歌舞伎町', lat: 35.6938, lng: 139.7034, category: 'food' },
  // Osaka & Kyoto
  { name: '道頓堀固力果看板', address: '大阪府大阪市中央區道頓堀', lat: 34.6687, lng: 135.5013, category: 'sightseeing' },
  { name: '日本環球影城 USJ', address: '大阪府大阪市此花區櫻島 2-1-33', lat: 34.6654, lng: 135.4323, category: 'sightseeing' },
  { name: '清水寺', address: '京都府京都市東山區清水 1-294', lat: 34.9949, lng: 135.7850, category: 'sightseeing' },
  { name: '伏見稻荷大社', address: '京都府京都市伏見區深草藪之內町 68', lat: 34.9671, lng: 135.7727, category: 'sightseeing' },
  { name: '嵐山竹林小徑', address: '京都府京都市右京區嵯峨小倉山田淵山町', lat: 35.0168, lng: 135.6713, category: 'sightseeing' },
  // Macau
  { name: '大三巴牌坊', address: '澳門耶穌會紀念廣場', lat: 22.1974, lng: 113.5409, category: 'sightseeing' },
  { name: '官也街美食街', address: '澳門氹仔官也街', lat: 22.1536, lng: 113.5567, category: 'food' },
  { name: '澳門旅遊塔', address: '澳門觀光塔前地', lat: 22.1797, lng: 113.5367, category: 'sightseeing' },
  { name: '澳門威尼斯人', address: '澳門路氹望德聖母灣大馬路', lat: 22.1476, lng: 113.5605, category: 'hotel' },
  { name: '澳門外港客運碼頭', address: '澳門海港前地', lat: 22.1971, lng: 113.5593, category: 'transport' },
  { name: '澳門國際機場', address: '澳門氹仔偉龍馬路', lat: 22.1496, lng: 113.5915, category: 'transport' },
  // Hong Kong
  { name: '維多利亞港 / 星光大道', address: '香港九龍尖沙咀海濱花園', lat: 22.2930, lng: 114.1741, category: 'sightseeing' },
  { name: '太平山頂凌霄閣', address: '香港山頂道 128 號', lat: 22.2711, lng: 114.1499, category: 'sightseeing' },
  { name: '香港迪士尼樂園', address: '香港大嶼山竹篙灣', lat: 22.3130, lng: 114.0413, category: 'sightseeing' },
  { name: '中環大館', address: '香港中環荷李活道 10 號', lat: 22.2814, lng: 114.1541, category: 'sightseeing' },
  { name: '西九文化區 M+ 博物館', address: '香港九龍博物館道 38 號', lat: 22.3010, lng: 114.1591, category: 'sightseeing' },
  // Taipei
  { name: '饒河街觀光夜市', address: '台北市松山區饒河街', lat: 25.0509, lng: 121.5775, category: 'food' },
  { name: '九份老街', address: '新北市瑞芳區基山街', lat: 25.1099, lng: 121.8452, category: 'sightseeing' },
  { name: '國立故宮博物院', address: '台北市士林區至善路二段 221 號', lat: 25.1024, lng: 121.5485, category: 'sightseeing' },
  // Seoul
  { name: '景福宮', address: '首爾特別市鐘路區社稷路 161', lat: 37.5796, lng: 126.9770, category: 'sightseeing' },
  { name: '明洞購物街', address: '首爾特別市中區明洞', lat: 37.5636, lng: 126.9826, category: 'shopping' },
  { name: '聖水洞咖啡街', address: '首爾特別市城東區聖水洞', lat: 37.5446, lng: 127.0560, category: 'cafe' },
  { name: 'N 首爾塔', address: '首爾特別市龍山區南山公園街 105', lat: 37.5512, lng: 126.9882, category: 'sightseeing' }
];

export const PACKING_TEMPLATE = [
  { text: '護照 / 身份證 / 簽證影印本', category: '證件財務' },
  { text: '外幣現金 + 信用卡', category: '證件財務' },
  { text: '旅遊保險保單資料', category: '證件財務' },
  { text: '機票與酒店預訂確認單', category: '預訂確認' },
  { text: '上網 SIM 卡 / eSIM / Wi-Fi 蛋', category: '電子產品' },
  { text: '萬用轉插器 & 充電線 & 尿袋', category: '電子產品' },
  { text: '個人常備藥物 & 口罩', category: '衣物用品' },
  { text: '摺疊雨傘 & 環保購物袋', category: '衣物用品' }
];
