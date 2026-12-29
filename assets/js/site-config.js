/* 入口網站設定（可自行修改）。 */
window.HK_CONFIG = {
  // 這個網站對應的 ATOS 伺服器代號（hikarise_atos_profile.json 的 server）；代號不同的快照與心跳一律不採用。
  server: 'hikarise',
  // 「企業管理登入」要開啟的 ATOS 網址。ATOS 在遊戲所在的電腦上執行；預設只有那台電腦（或同一區域網路）打得開。
  atosUrl: 'http://127.0.0.1:8888/hikarise/app/',
  // ATOS 運作狀態（「企業管理登入」頁）：ATOS（遊戲內）定期把狀態寫到這個倉庫的獨立分支，本站讀它判斷是否上線。
  atosStatus: { repo: 'chalisTCTW/mutsuserailways.np', branch: 'atos-status', path: 'status.json', onlineWithinSec: 180, pollSec: 60 },
  // 一直可用的既有連結（例：Tailscale）。偵測不到位址、或關閉了位址回報（heartbeat.ips=off）時，網頁仍會顯示這個按鈕。
  atosFixedUrls: [{ label: 'Tailscale（外出也能用）', url: 'http://100.98.63.88:8888/hikarise/app/', kind: 'phone' }],
  // 網站顯示用的時區（秒）。台灣＝8*3600、日本＝9*3600。
  tzOffsetSec: 8 * 3600,
  // 票價：起步票價與每跨一個分區的加算（円）
  fareBase: 290,
  fareStep: 200,
  // 1.1.0：高速鐵路（routeType＝HIGH_SPEED）獨立票價：每跨一個分區 hsFareStep 円、指定席特急券固定 hsSeatFee 円
  // （不打折、沒有立席特急券）；8 輛編組（hsCars），1・8 号車（車頭／車尾）各只有 hsEdgeCarSeats 席。
  hsFareStep: 800,
  hsSeatFee: 800,
  hsCars: 8,
  hsEdgeCarSeats: 8,
  // 1.9.0：1・2 号車改為商務車廂（1+2 配置，3 欄：A／C／D，中間 B 空出當走道，沿用日本「グリーン車」慣例座位代號）。
  // 只有這兩節車廂的指定席特急券漲到 hsBusinessFee（其餘車廂仍是 hsSeatFee）；1 號車 hsBusinessLayout 設定的座位數取代原本的 hsEdgeCarSeats。
  hsBusinessFee: 1600,
  hsBusinessCars: [1, 2],
  hsBusinessLayout: { 1: { seats: 12 }, 2: { seats: 36 } },
  // 1.1.0：票價查詢・車站時刻表・乘車轉乘查詢三個頁面的「高速鉄道」欄位識別色。
  hsColor: '#136880',
  // 2.3.0：輕軌。遊戲裡把路線的「類型」設成 LIGHT_RAIL（輕軌）即可，不必改這裡。
  // 輕軌跟高速鉄道的處理方式不同：高速鉄道整個抽出拓樸、用虛線另外疊一層；輕軌是一般路網的一份子，
  // 站位、連線、分區票價、轉乘查詢全部照舊，只有路線圖上的畫法改成「藍色細線」。
  // lrtColor＝線色，lrtWidth＝線粗（一般路線是 7）。
  // 2.4.0 路線圖排版：'v3'＝新排版（保住相對位置、加新線不會整張重排、轉彎不在車站而在兩站正中間）；
  // 'legacy'＝ 2.3.0 以前的舊排版（全域最小平方法＋參數搜尋）。兩套都保留著，改這一行就能切換。
  mapAlgo: 'v3',
  mapPinAll: true,
  mapLabelAt: { '天鳥八幡': 0, '中村': [6, -2, -5], '中央戸宮/光大前': [2, 6, 0], '見沼/府庁前': 1, '西見沼': [4, 0, 5], '白藏山': 1, '八幡通': [5, 0, 5] },
  // 轉角圓角半徑（px）。0＝直角。JR 路線圖的轉彎都是圓的，這裡預設 10。
  mapCornerRadius: 10,
  lrtColor: '#1f6fd0',
  lrtWidth: 3.6,
  // 補強用：萬一某條路線在遊戲裡還沒改成 LIGHT_RAIL，把它的中文路線名稱加進這個陣列，網站也會當成輕軌畫。
  // 例：lrtRouteNames: ['光瀨臨港輕軌線'],
  lrtRouteNames: [],
  // 2.6.0：光瀨都市單軌（光瀨市交通局）的票價。和光瀨都市鉄道是不同的經營者，不照分區制：
  // monoFlatFare＝全線均一的大人票價（兒童半額），monoDayPass＝單軌一日券。
  // 鉄道＋單軌的行程＝鉄道段的分區票價 ＋ monoFlatFare；光瀨都市鉄道的優惠票券則已含單軌無限搭乘。
  monoFlatFare: 290,
  monoDayPass: 800,
  // 2.6.1：還沒進快照、但已經確定的單軌轉乘站（延伸通車後才會停靠）。
  // 等快照裡單軌真的停靠該站，交通局頁面會自動從快照算出轉乘，這裡的設定就會被忽略（不會重覆顯示），
  // 所以不需要特地回來刪。station＝車站中文名稱，lines＝在那一站可以轉乘的路線。
  monoExtraTransfers: [{ station: '多見瀨', lines: ['新中央線白藏山線直通'] }],
  // 2.9.0：單軌（光瀨市交通局）
  // monoFleet＝車輛介紹的規格表（前輩指定）
  monoFleet: { model: 'CITYMOVER 1000形', speed: '100 km/h', cars: '3／6 輛', capacity: '500 人', debut: '2006 年' },
  // monoFuture＝延伸中、快照還沒有的車站（依序接在目前的終點之後；進了快照就自動不再顯示「建設中」）
  monoFuture: ['箱野', '箱野山口'],
  // monoStationInfo＝車站介紹（前輩提供的說明）。photo＝assets/img/monorail/ 的檔名；notice＝公告（例：整修）。
  meikaStationInfo: {
    '天台': { text: '名花新中央線西端的車站，2027 年 1 月 1 日開業。剪票口層是木紋條天花板，往電梯的大廳有採光天井；月台位在潛盾隧道內，全線設有月台門。往新光瀨方向的延伸段正在施工。' }
  },
  monoStationInfo: {
    'スカイツリー公園': { text: '位於流星樹旁、光瀨都市鉄道みつせ車站西口。本站的服務處設在光瀨都市鉄道みつせ車站內。', photo: 'tower',
      notice: 'スカイツリー公園站整修至 2026 年 12 月 31 日，屆時將啟用連接みつせ車站的專用連通道。' },
    '船井大島城跡前': { text: '位於光瀨都市鉄道船井大島車站北口。', photo: 'st-funai' },
    '栗田': { text: '位於光瀨城跡東口，鄰近老街。', photo: 'st-kurita' },
    '八幡通': { text: '可步行轉乘光瀨都市鉄道天鳥八幡站。', photo: 'st-hachiman' }
  },
  // hikacard＝交通局 IC 卡（光瀨都市鉄道 guide.html 與 monorail.html 共用）
  hikacard: {
    price: 1500,            // 發售價格（含 initialCharge）
    initialCharge: 500,     // 內含儲值
    railDiscount: 0.25,     // 光瀨都市鉄道（非指定席列車）車資折抵比例
    designs: [
      { id: 'bureau', name: '交通局藍', note: '光瀨市交通局・單軌夕景' },
      { id: 'rail', name: '光瀨都市鉄道', note: '新2100形' },
      { id: 'tower', name: '流星樹', note: '流星樹夜景' }
    ],
    // 2.25.0：紀念卡（只在網站展示）
    memorial: [
      { id: 'shirataka', name: 'スーパーしらたか直通紀念卡', note: '新8210形・2027 年 1 月 千瀨宇尾直通運轉開始',
        text: ['為紀念 2027 年 1 月時刻表改正起，特急スーパーしらたか經由音織直通高之川鉄道高之川本線、一路開到千瀨宇尾而發行。卡面是即將成為主力車款的新 8210 形。',
          '卡片的功能與一般 HIKACARD 完全相同，可以儲值、在可使用的區間感應乘車。紀念卡只在本網站介紹，車站的自動售票機與人工櫃台不販售。'] }
    ],
    // 不能使用的區間（line＝路線名稱的一部分；all＝全線）
    ngSections: [
      { line: '白藏山線', a: '新勝守', b: '本磯島' },
      { line: '白藏山線', a: '本磯島', b: '汐崎' },
      { line: '上羽本線', a: '新勝守', b: '汐崎' },
      { line: '上羽本線', a: '汐崎', b: '衣川' },
      { line: '松歲線', a: '東松沢', b: '松沢国際空港' },
      { line: '花川本線', a: '滝井川', b: '音織' },
      { line: '高之川本線', a: '音織', b: '千瀨宇尾' },
      { line: '高速鉄道', all: true }
    ],
    // 人工櫃台（自動售票機＝所有車站）
    counters: ['東平倉', '谷山', 'みつせ', '花倉街道', '戸宮', '松沢国際空港', '名島港', '新勝守', '幸村/新光瀨', '勝守', '紫市', '天鳥八幡', '白藏山']
  },
  // 1.4.0：高速鉄道「指定席特急券」固定使用夕陽列車照片的專用票面（比例與內文同一般車票）。這裡是開業日；票面右上印「開業記念」章，設成 '' 就不印章。
  hsMemorial: '2026-11-16',
  // 1.2.4：車票（乗車券＋特急券）の票面。'A'＝硬券・指定券風、'B'＝識別色・Web 票卡（預設）、'C'＝券売機・感熱紙風。決定後は這一個字母改成想要的樣式即可。
  ticketStyle: 'A',
  // 1.2.4：高速鐵路↔一般鐵路必須轉乘時，「一般鐵路最短・高速鐵路最長」的路徑優先——只在到達時間相差這麼多秒以內的方案之間比較（預設 900＝15 分鐘）。
  hsPreferTolSec: 900,
  // 2.0.0：訂票查詢「高速鐵路延伸段」可用的銜接站清單（依中文站名）。
  // 當起訖其中一端是假想延伸站時，程式會從這個清單中選出「對一般鐵路側目的地距離最短」的銜接站，
  // 而非固定使用東平倉。若未設定此項，退回舊行為（固定用 hsExt.afterZh = 東平倉）。
  // 2.8.1：延伸段一律從花宮天照接出去，訂票時延伸段才會跟開到花宮天照的那一班車併成同一班（同一個班次號）；
  // 轉乘（例如東平倉發著的直通車）交給連乘搜尋自己決定。
  hsTransferStations: ['新御笠'],
  // 1.1.0：万瀨高速鉄道線「地圖外」的假想延伸——純粹是設定，不是遊戲內真正存在的站，
  // 不會進地圖、不會進拓樸、完全不影響真正車次的判斷與運作；只用在高速鉄道自己的票價／路線查詢欄位，
  // 讓玩家可以先查到之後會通到的站、方面與票價（前輩指定的資料）。
  hsExt: {
    // 2.8.0：花宮天照已經在快照裡開業（新站「咲海」也是），兩站從地圖外延伸移進 real；地圖外只剩豐守・新岩沢。
    real: ['新勝守', '新光瀨', '東平倉', '咲海', '新御笠'],      // 目前地圖內的實際路線順序
    afterZh: '新御笠',                       // 地圖外延伸從這一站接續
    // 2.8.2 前輩指定：只有遊戲內真的開到花宮天照的班次才接到新岩沢（車站時刻表「方面」顯示新岩沢）；
    // 在東平倉發著的班次（とりさわ上羽線直通）維持以東平倉為終點，不延長。
    towardLabel: '新岩沢',
    towardFrom: ['新御笠'],
    // 2.22.0：min＝站間行車分鐘；中間站停車 dwell 分；skip 的種別通過時每站省 passSave 分（不含停車）；
    // taihi＝可待避的站：上下行的とりさわ若會被みさこ追上，就在其中一站多停讓車（每班各自計算）。
    dwell: 1, passSave: 3, taihi: ['花宮天照', '北鷹田', '旭日台'], taihiGap: 3,
    stops: [
      { zh: '花宮天照', en: 'HANAMIYA-TENSHO', km: 26, min: 13, zoneBoundary: true, skip: ['みさこ'] },
      { zh: '北鷹田', en: 'KITA-TAKADA', km: 5, min: 4, zoneBoundary: false, skip: ['みさこ'] },
      { zh: '豐守', en: 'TOYOMORI', km: 51, min: 24, zoneBoundary: true, skip: ['みさこ'] },
      { zh: '旭日台', en: 'ASAHIDAI', km: 18, min: 10, zoneBoundary: true, skip: ['みさこ'] },
      { zh: '新岩沢', en: 'SHIN-IWASAWA', km: 14, min: 8, zoneBoundary: true },
    ],
  },
  // 1.9.0：新勝守這一端另外延伸的「上羽本線」（上羽神別・汐崎）——方向跟上面的 hsExt（新岩沢那一端）相反，
  // 計費方式也不一樣：這段視為一般鐵路區間（fareMode:'normal'，用 fareBase／fareStep，不是 hsFareStep／hsSeatFee），
  // 只要沒有同時跨進新勝守～東平倉／新岩沢這段真正的高速鉄道區間，就全部用一般鐵路的乘車券計算。
  // 1.9.2：上羽神別已經出現在快照裡了（真站＋真正的「上羽本線」NORMAL 路線，還有一條 HIGH_SPEED 直通車也會停），
  // 所以把它從下面的 stops 移到 real——照 hk-core.js 的設計，real 清單裡的站直接讀快照本身的站名／位置，
  // 不會再用這裡手打的 km／min／拼音（這些欄位對它來說已經沒用了）。汐崎還沒出現在快照裡，繼續留在 stops 當預覽用。
  // 等汐崎也出現在快照裡，一樣把它搬進 real（而且這個 hsExt2 整組設定到時候可能就完全不需要了，因為兩站都變成真站
  // 之後，上羽本線／直通車會直接走真正的路網查詢，不會再用到這裡的任何一行）。
  // 2.8.0：汐崎（以及清音溫泉）都已經在快照裡、由真正的上羽本線服務，這組「地圖外預覽」設定不再需要：stops 清空即停用。
  hsExt2: {
    afterZh: '新勝守',
    fareMode: 'normal',
    real: ['新勝守', '上羽神別', '汐崎'],
    stops: [],
  },
  // 遊戲內車站沒有設定「分區」時，可在這裡補（車站中文名稱: 分區編號）。例：{ 'みつせ': 1, '谷山': 2 }
  zoneOverride: {},
  // 車站編碼的顏色（依編碼開頭字母；用路線色）。沒列出的編碼用灰色。可自行修改。
  codeColors: { H: '#429769', HM: '#429769', M: '#6b7280', L: '#57125e', S: '#e74f84', KU: '#00a6e0', MTS: '#17202b', KB: '#8cc63f', T: '#c0198e' },   // 2.8.0：KB＝黃綠（前輩指定）、T＝快照的路線色（新中央線）
  // 2.8.0：車站編碼的「/」＝同時有兩條路線的編碼。遊戲內（ATOS 1.6.0）會自動更新；在新快照匯出之前，網站先用這裡的設定顯示。
  // 2.12.0：花川本線 東平倉以北（滝井川方面）從村下起編 HM01；村下同時是學園線 H51
  codeOverride: { '新勝守': ['S12', 'KB05'], '北倉間': ['KU03', 'T05'], '村下': ['HM01', 'H51'], '桂木': ['HM02'], '南滝井川': ['HM03'], '滝井川': ['HM04'], '御笠市': ['HM15'], '汐崎': ['S21'] },
  // 2.27.0：沒有車站編號、但屬於某條路線的車站（路線圖照這條路線上色）。
  mapLineStations: { KB: ['汐崎', '上羽伊島', '子見', '榛川', 'ラベンダー', '衣川'], T: ['天台'] },
  // 2.16.0：路線圖的「路線」＝車站編號字首。名稱寫在線旁，顏色為路線色；MTS／HIK 這類特殊編號視為所在路線。
  mapLines: [
    { id: 'L', zh: '環狀線', prefixes: ['L'], color: '#57125e', key: '環状' },
    { id: 'S', zh: '白藏山線', prefixes: ['S'], color: '#e74f84', key: '白藏山' },
    { id: 'KU', zh: '倉浦市區線', prefixes: ['KU', 'KS'], color: '#00a6e0', key: '倉浦' },
    { id: 'H', zh: '花川本線', prefixes: ['H', 'HM'], color: '#429769', key: '花川' },
    { id: 'KAG', zh: '神楽線', prefixes: [], color: '#ff00b0', key: '神楽', operator: '天照神楽鉄道', weak: true },
    { id: 'T', zh: '名花新中央線', full: '光瀨市營地下鉄名花新中央線', operator: '光瀨市交通局', prefixes: ['T'], color: '#c0198e', key: '新中央', dashed: true },   // 2.31.0：北倉間～天台 由光瀨都市鉄道解編，改為光瀨市交通局（虛線）
    { id: 'KB', zh: '上羽本線', prefixes: ['KB'], color: '#8cc63f', key: '上羽' },
    { id: 'M', zh: '松歲線', prefixes: ['M', 'M04A'], color: '#6b7280', key: '松歲' },
    { id: 'TK', zh: '高之川本線', prefixes: ['TK'], color: '#1d5fbf', key: '高之川', operator: '高之川鉄道', weak: true, hollow: true },
    { id: 'MONO', zh: '光瀨都市單軌', prefixes: [], color: '#1f6fd0', key: '單軌', lrt: true },
  ],
  mapWildCodes: ['MTS', 'HIK'],
  stationAlias: { '五原千歳': '五原千歲', '見沼/府厅前': '見沼/府庁前' },
  mapDefaultMode: { map: 'B', home: 'B', live: 'A' },
  // 2.21.0：路線圖的線形固定（只給方向，不固定位置）：[null, null, 方向] 或 [null, null, { 鄰站: 方向 }]。方向 0＝右、2＝下、4＝左、5＝左上、6＝上。
  // data/layout.json 的 override 有寫同一站時以 layout.json 為準。
  mapPins: {
    '鷹田': [null, null, 2],
    '井上': [null, null, 5], '四万': [null, null, 5], '井上追分': [null, null, 5],
    '千瀨初海': [null, null, { '*': 4, '上初海': 3 }],
    '北初海': [null, null, 5], '千瀨鹿部': [null, null, 5], '香崎': [null, null, 5], '千瀨端間': [null, null, 5], '小仁浦': [null, null, 5],
    '音織': [81.5, -113, { '*': 6, '自治医大': 6 }],
    // 2.24.2：高之川鉄道 高之川本線（TK）位置固定：從音織往上再往右
    '自治医大': [89.5, -120, { '*': 0, '音織': 4 }], '千瀨松田': [95.5, -120, { '*': 0 }], '恋浦': [101.5, -120, { '*': 0 }], '相守': [107.5, -120, { '*': 0 }],
    '広岡': [113.5, -120, { '*': 0 }], '南宇尾': [119.5, -120, { '*': 0 }], '千瀨宇尾': [125.5, -120, { '*': 4 }],
    // 2.22.3：神楽線（天照神楽鉄道）從千瀨初海往西南分出，位置固定
    '上初海': [100.5, -85.5, { '千瀨初海': 6, '北天照': 2 }], '北天照': [100.5, -81.5, { '上初海': 6, '天照': 2 }], '天照': [98, -75.5, { '北天照': 7, '川形': 3 }], '川形': [93.2, -73.5, { '天照': 0, '川形鷗別': 4 }], '川形鷗別': [89.2, -73.5, { '川形': 0 }],
    '鷹田団地前': [null, null, 2], '佐日原': [null, null, 2], '綾野': [null, null, 2], '照宮': [null, null, 2], '雲中瀬': [null, null, 2], '南雲中瀬': [null, null, 2],
  },
  // 2.21.2：高速鉄道。只停高速鉄道的車站可以對齊別站的 x／y（dx、dy 是再偏移的 px）；2.21.7：mapHsVia 指定某段經過的轉折點（單位同 layout.json）。
  mapHsPlace: {},
  // 2.22.0：地圖外延伸畫進路線圖（虛線＋未建模車站）。座標單位同 layout.json，相對於 from 站；轉角只在線段中間。
  mapHsVirt: { from: '新御笠', path: [[0, -9.5], [6.25, -15.75], [20.25, -15.75], [26.5, -22]], stations: [{ zh: '花宮天照', at: [26.5, -36] }, { zh: '北鷹田', at: [26.5, -49.5] }], more: '豐守・新岩沢' },
  // 2.24.2：高之川本線已有實際車站，改由 mapLines 的 TK 繪製；保留空陣列（之後他社預定線可再用）。
  mapVirtLines: [],
  mapHsVia: { '東平倉>新光瀨': [[57.1, 15.703], [31.1, 41.7], [31.1, 56.718]], '新光瀨>新勝守': [[43.1, 68.718]] },
    // 2.21.0：站名放大加粗的大站
  mapMajorStations: ['みつせ', '東平倉', '戸宮', '谷山', '名島港', '新勝守', '紫市', '松沢国際空港', '御笠市', '千瀨初海', '音織', '汐崎'],
  // 2.21.0：近郊路線圖的範圍。center 往外走到 bounds 為止；bounds 外面還有路線時畫箭頭寫「往○○方向」。
  mapSuburb: { center: 'みつせ', bounds: ['上羽神別', '天鳥崎中央', '十万浦市', '咲海研究学園都市', '松沢国際空港', '滝井川'] },
  // 2.26.0：網站端的名稱翻譯補充。只在遊戲資料沒有英文名時使用；遊戲裡補上「名稱|ENGLISH」之後自動以遊戲為準。
  // 格式：'網站上出現的名稱': ['日文顯示', '英文顯示']
  i18nNames: {
    '花川本線特別快速學園線直通': ['花川本線特別快速学園線直通', 'Hanagawa Main Line Special Rapid — through service to the Gakuen Line'],
    '花川本線特別快速松歲線直通': ['花川本線特別快速松歳線直通', 'Hanagawa Main Line Special Rapid — through service to the Matsutoshi Line'],
    '花川本線特別快速': ['花川本線特別快速', 'Hanagawa Main Line Special Rapid'],
    '花川本線快速學園線直通': ['花川本線快速学園線直通', 'Hanagawa Main Line Rapid — through service to the Gakuen Line'],
    '花川本線學園線直通': ['花川本線学園線直通', 'Hanagawa Main Line — through service to the Gakuen Line'],
    '花川本線普通(區間)': ['花川本線普通（区間）', 'Hanagawa Main Line Local (short working)'],
    '花川本線(區間)': ['花川本線（区間）', 'Hanagawa Main Line (short working)'],
    '花川本線普通御笠線直通': ['花川本線普通御笠線直通', 'Hanagawa Main Line Local — through service to the Mikasa Line'],
    '花川本線御笠線直通': ['花川本線御笠線直通', 'Hanagawa Main Line — through service to the Mikasa Line'],
    '花川本線普通': ['花川本線普通', 'Hanagawa Main Line Local'],
    '花川本線快速': ['花川本線快速', 'Hanagawa Main Line Rapid'],
    '快速たかだ': ['快速たかだ', 'Rapid Takada'],
    '神楽線快速': ['神楽線快速', 'Kagura Line Rapid'],
    '神楽線普通': ['神楽線普通', 'Kagura Line Local'],
    '万瀨高速鉄道線': ['万瀬高速鉄道線', 'Manse High-Speed Rail'],
    '万瀨高速鉄道線上羽線直通': ['万瀬高速鉄道線上羽線直通', 'Manse High-Speed Rail — through service to the Kamihane Main Line'],
    '光瀨都市單軌南北線': ['光瀬都市単軌南北線', 'Hikarise Monorail North–South Line'],
    '環状快速白藏山線直通': ['環状快速白蔵山線直通', 'Circular Rapid — through service to the Shirakura Line'],
    '環状白藏山線直通': ['環状白蔵山線直通', 'Circular Rapid — through service to the Shirakura Line'],
    '特急スーパーしらたか': ['特急スーパーしらたか', 'Limited Express Super Shirataka'],
    '特急しらたか': ['特急しらたか', 'Limited Express Shirataka'],
    '特急スーパーこばな': ['特急スーパーこばな', 'Limited Express Super Kobana'],
    '特急 あおさぎ': ['特急あおさぎ', 'Limited Express Aosagi'],
    'スーパーしらたか': ['スーパーしらたか', 'Super Shirataka'],
    'しらたか': ['しらたか', 'Shirataka'],
    'スーパーこばな': ['スーパーこばな', 'Super Kobana'],
    'こばな': ['こばな', 'Kobana'],
    'とりさわ': ['とりさわ', 'Torisawa'],
    'みさこ': ['みさこ', 'Misako'],
    'たかだ': ['たかだ', 'Takada'],
    'スーパー': ['スーパー', 'Super'],
    '普通': ['普通', 'Local'],
    '天鳥崎': ['天鳥崎', 'Tentorizaki'],
    '新中央線白藏山線直通': ['新中央線白蔵山線直通', 'Shin-Chuo Line — through service to the Shirakura Line'],
    '花川本線松歲線直通': ['花川本線松歳線直通', 'Hanagawa Main Line — through service to the Matsutoshi Line'],
    '花川本線快速松歲線直通': ['花川本線快速松歳線直通', 'Hanagawa Main Line Rapid — through service to the Matsutoshi Line'],
    '豐守': ['豊守', 'Toyomori'],
    '新岩沢': ['新岩沢', 'Shin-Iwasawa']
  },
  // 2.26.0：英文名的修正（[錯的寫法, 正確寫法]）。以錯字本身比對，遊戲裡改正後就不會再命中，不影響地圖與綁定。
  enNameFix: [
    ['SHIMIZHU', 'SHIMIZU'], ['Shimizhu', 'Shimizu'],
    ['SEKIUMI-Science City', 'Sekiumi-Science City'],
    ['Hanakawa', 'Hanagawa'],
    ['SEIUMI', 'SEKIUMI'], ['Seiumi', 'Sekiumi']
  ],
  // 2.26.0：日文模式的字形修正（同上，以原字串比對）
  jaNameFix: [
    ['千瀨', '千瀬'], ['新光瀨', '新光瀬']
  ],
  // 2.38.1：遊戲裡改過的站名換回網站原本的寫法（[遊戲的寫法, 網站的寫法]），地圖版面、固定位置、車站資料都照舊綁定；日文模式再由 jaNameFix 顯示成遊戲的寫法。
  gameNameCanon: [
    ['千瀬', '千瀨'], ['新光瀬', '新光瀨']
  ],
};
