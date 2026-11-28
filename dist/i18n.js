(() => {
'use strict';

const STORAGE_KEY = 'fof_lang';
const params = new URLSearchParams(location.search);
const urlLang = params.get('lang');
let currentLang = (urlLang === 'en' || urlLang === 'zh') ? urlLang : (localStorage.getItem(STORAGE_KEY) || '');

window.FOF_LANG = currentLang || 'zh';

const EXACT = {
  '遊戲說明': 'Guide',
  '存檔': 'Saves',
  '戰役': 'Campaigns',
  '諾曼第': 'Normandy',
  '洛東江': 'Naktong',
  '傷心嶺': 'Heartbreak',
  '越南': 'Vietnam',
  '地形棋桌': 'Terrain Map',
  '連隊編制': 'Company Roster',
  '全圖': 'Fit',
  '行動牌組': 'Action Deck',
  '棄牌堆': 'Discard',
  '友軍': 'Friendly',
  '可移入': 'Valid Move',
  '目標': 'Objective',
  '玩家側・第 1 列在下方': 'Player Edge · Row 1 at Bottom',
  '命令標記明細': 'Command Token Details',
  '本機自動存檔': 'Auto-saved locally',
  '✓ 本機自動存檔': '✓ Auto-saved locally',
  '教學目錄': 'Tutorials',
  '任務選單': 'Missions',
  '獨立任務選單': 'Mission Mode',
  '任務簡報': 'Briefing',
  '行動面板': 'Action Panel',
  '任務日誌': 'Mission Log',
  '教學步驟': 'Lesson Steps',
  '演練紀錄': 'Journal',
  '流程表': 'Sequence',
  '命令與紀錄': 'Command & Log',
  '完成此階段': 'Complete Phase',
  '完成設置': 'Finish Setup',
  '結束回合': 'End Turn',
  '復原上一步': 'Undo',
  '關閉': 'Close',
  '取消': 'Cancel',
  '知道了': 'Got it',
  '讀畢，繼續': 'Continue',
  '上一頁': 'Prev',
  '下一頁': 'Next',
  '原尺寸': 'Full Size',
  '返回閱讀': 'Back',
  '開始下一回合': 'Next Turn',
  '快戰規則': 'Quick Rules',
  '翻閱任務書': 'Mission Book',
  '最新結果': 'Latest Result',
  '階段說明': 'Phase Guide',
  '任務目標': 'Mission Objective',
  '友軍編組': 'Friendly Units',
  '第 1 排編組': '1st Platoon',
  '棋桌算子': 'Table Counters',
  '快速與教學': 'Quick & Tutorials',
  '野戰手冊 1': 'Field Manual 1',
  '野戰手冊 2': 'Field Manual 2',
  '自由演練': 'Free Practice',
  '單人快戰': 'Quick Play',
  '啟動與移動': 'Activation & Movement',
  '特雷維耶爾快戰': 'Trévières Quick Play',
  '基礎訓練・六次逐步演練': 'Basic Training · 6 Guided Lessons',
  '進階作戰・七堂逐步教學': 'Advanced Ops · 7 Guided Lessons',
  '抽取啟動命令牌': 'Draw Command Card',
  '結束排部命令': 'End Platoon Orders',
  '抽取連隊命令': 'Draw Company Commands',
  '結束命令，抽主動點': 'End Orders, Draw Initiative',
  '進入雙方戰鬥階段': 'Enter Mutual Combat',
  '完成整理階段': 'Finish Cleanup',
  '集結區': 'Staging',
  '未揭開地形': 'Unrevealed',
  '樹林': 'Woods',
  '開闊田野': 'Open',
  '果園 / 小樹林': 'Orchard',
  '樹籬': 'Hedgerow',
  '農場': 'Farm',
  '墓園': 'Cemetery',
  '沼澤': 'Marsh',
  '村莊': 'Village',
  '水田': 'Paddy',
  '灌木叢': 'Brush',
  '岩地': 'Rocky',
  '開闊地': 'Open',
  '河岸': 'Riverbank',
  '溝壑': 'Gully',
  '丘陵': 'Hill',
  '特雷維耶爾進攻': 'Trévières Attack',
  '瑟里西進攻': 'Cerisy Attack',
  '聖喬治代勒至勒帕克防禦': 'St. Georges d\'Elle Defense',
  '192 高地進攻': 'Hill 192 Attack',
  '聖日耳曼代勒至紅十字路口至勒蘇萊爾防禦': 'St. Germain d\'Elle Defense',
  '維爾進攻': 'Vire Attack',
  '坦什布賴進攻': 'Tinchebray Attack',
  '三葉草高地之戰': 'Battle of Cloverleaf Hill',
  '固守洛東江防線': 'Holding the Naktong Line',
  '北韓人民軍渡江攻勢，第一階段': 'NKPA Crossing, Phase I',
  '北韓人民軍攻勢，第二階段': 'NKPA Offensive, Phase II',
  '布萊德利特遣隊反擊': 'Task Force Bradley Counterattack',
  '201高地之戰': 'Battle of Hill 201',
  '渡過洛東江突圍': 'Breakout Across the Naktong',
  '進攻983-940高地': 'Attack on Hills 983–940',
  '進攻773高地': 'Attack on Hill 773',
  '進攻894高地': 'Attack on Hill 894',
  '進攻1024高地': 'Attack on Hill 1024',
  '防禦1024高地': 'Defense of Hill 1024',
  '進攻867高地': 'Attack on Hill 867',
  '進攻1040高地': 'Attack on Hill 1040',
  'ALA MOANA 行動，第一部分': 'Op. Ala Moana, Part I',
  'ALA MOANA 行動，第二部分／Ann Margaret 行動': 'Op. Ala Moana, Part II',
  'Ho Bo、Bo Loi 林區、古芝': 'Ho Bo & Bo Loi Woods, Cu Chi',
  '馬蹄形地帶': 'The Horseshoe',
  '黃石行動，Bo Tuc－Beauregard 火力支援基地': 'Op. Yellowstone, FSB Bo Tuc',
  '巡邏C戰區，從西寧向北至柬埔寨': 'Patrol War Zone C',
  'TOAN THANG II 行動，Alpha 連': 'Op. Toan Thang II, Alpha Co.',
  'TOAN THANG II 行動，Bravo 連': 'Op. Toan Thang II, Bravo Co.',
  '鼴鼠城': 'Mole City',
  '掩蔽與隱蔽': 'Cover & Concealment',
  '來襲修正': 'Incoming Modifier',
  '掩蔽潛力': 'Cover Potential',
  '尋找掩蔽': 'Cover Draws',
  '視線邊界': 'LOS Borders',
  '諾曼第戰役歷史背景': 'Normandy Campaign History',
  '洛東江戰役歷史背景': 'Naktong Campaign History',
  '傷心嶺戰役歷史背景': 'Heartbreak Ridge History',
  '越南戰役歷史背景': 'Vietnam Campaign History',
  '閱讀戰役背景': 'Campaign History',
  '進入棋桌': 'Enter Tabletop',
  '開始獨立任務': 'Start Standalone Mission',
  '繼續上次進度': 'Resume Saved Game',
  '重新設置任務': 'Restart Mission',
  '上一步': 'Back',
  '存檔管理': 'Save Manager',
  '匯出存檔': 'Export Save',
  '匯入存檔': 'Import Save',
  '本局目前沒有存檔。': 'No saved games yet.',
  '受領任務': 'Mission Orders',
  '選擇遊玩方式': 'Choose Play Mode',
  '返回棋桌': 'Return to Tabletop',
  '連續戰役': 'Linked Campaign',
  '獨立任務': 'Standalone Missions',
  '建立戰役': 'Start New Campaign',
  '繼續戰役': 'Resume Campaign',
  '重新開始戰役': 'Restart Campaign',
  '回顧戰役背景': 'Campaign History',
  '勝利條件': 'Victory Conditions',
  '設置': 'Setup',
  '三排巡邏': '3-Platoon Patrol',
  '進攻': 'Offensive',
  '防禦': 'Defense',
  '原尺寸': 'Full Size',
  '返回閱讀': 'Back to Reading',
  '特殊配屬、敵軍組合與額外效果請依任務書處理。': 'Refer to the Mission Book for special attachments, enemy packages, and additional effects.',
  '友軍上級事件': 'Friendly HQ Events',
  '友軍指揮': 'Friendly Command',
  '友軍命令': 'Friendly Command',
  '敵軍活動': 'Enemy Activity',
  '雙方俘虜與撤退': 'Mutual Captures & Retreats',
  '反戰車戰鬥與車輛移動': 'AT Combat & Vehicle Movement',
  '雙方戰鬥': 'Mutual Combat',
  '清理': 'Cleanup',
  '整理階段': 'Cleanup',
  '任務設置': 'Mission Setup',
  '等待啟動': 'Ready',
  '排部命令': 'Platoon Orders',
  '一般主動': 'General Initiative',
  '回合報告': 'Turn Report',
  '抽牌決定命令點': 'Draw Command Card',
  '選擇要行動的友軍單位': 'Select a Friendly Unit',
  '啟動指揮部取得命令點': 'Activate HQs for Commands',
  '全體可用命令點': 'Total Available Commands',
  '待完成指揮抽牌': 'Command Draws Pending',
  '儲存筆記': 'Save Notes',
  '最近抽牌': 'Recent Draw',
  '行動牌堆': 'Action Deck',
  '看牌面': 'View Card',
  '檢視牌組': 'Inspect Deck',
  '連指揮部': 'Company HQ',
  '連副官': 'Company XO',
  '連士官長': '1st Sergeant',
  '第1排指揮部': '1st Platoon HQ',
  '第2排指揮部': '2nd Platoon HQ',
  '第3排指揮部': '3rd Platoon HQ',
  '第1排部': '1st Platoon HQ',
  '第2排部': '2nd Platoon HQ',
  '第3排部': '3rd Platoon HQ',
  '重機槍排 HQ': 'HMG Platoon HQ',
  '主要目標': 'Primary Objective',
  '次要目標': 'Secondary Objective',
  '放置主要目標': 'Place Primary Objective',
  '放置次要目標': 'Place Secondary Objective',
  '未接敵': 'No Contact',
  '低': 'Low',
  '中': 'Medium',
  '高': 'High',
  '算子': 'Units',
  '標記': 'Markers',
  '暴露': 'Exposed',
  '受壓制': 'Pinned',
  '掩蔽': 'Covered',
  '傷亡': 'Casualty',
  '未發現': 'Unspotted',
  '登記指揮部': 'Command HQ',
  '選擇消耗的命令點數': 'Choose Command Pool to Spend',
  '一次翻完剩餘抽牌': 'Flip Remaining Cards',
  '檢視已翻的牌': 'View Flipped Cards'
};

const PATTERNS = [
  [/^剩 (\d+) 張$/, 'Left: $1'],
  [/^第 (\d+) 回合$/, 'Turn $1'],
  [/^第 (\d+) 回合・(.+)$/, (_, n, p) => 'Turn ' + n + ' · ' + translateText(p)],
  [/^R(\d+)・(.+)$/, (_, n, p) => 'T' + n + ' · ' + translateText(p)],
  [/^(\d+) 枚算子$/, '$1 Units'],
  [/^(\d+) 枚$/, '$1'],
  [/^(\d+) 點$/, '$1 pts'],
  [/^(\d+) 發$/, '$1 rds'],
  [/^剩 (\d+) 點$/, '$1 pts left'],
  [/^可用命令 (\d+)$/, 'Commands: $1'],
  [/^保留 (\d+)$/, 'Saved: $1'],
  [/^每項行動消耗 1 點（4\.2）$/, '1 Command pt per action (4.2)'],
  [/^開啟指揮抽牌視窗（(.+)）$/, (_, t) => 'Open Command Draw (' + translateText(t) + ')'],
  [/^第 1 層：連指揮部（3\.3\.1b）$/, 'Tier 1: Company HQ (3.3.1b)'],
  [/^第 2 層：排指揮部與連幕僚（3\.3\.1c）$/, 'Tier 2: Platoon HQs & Staff (3.3.1c)'],
  [/^第 3 層：一般主動點（3\.3\.2d）$/, 'Tier 3: General Initiative (3.3.2d)'],
  [/^抽取一般主動點（3\.3\.2d）$/, 'Draw General Initiative (3.3.2d)'],
  [/^一般主動點（3\.3\.2d）$/, 'General Initiative (3.3.2d)'],
  [/^指揮抽牌・(.+)$/, (_, t) => 'Command Draw · ' + translateText(t)],
  [/^已選取 (.+)$/, (_, u) => 'Selected: ' + translateText(u)],
  [/^第\s*(\d+)\s*排第\s*(\d+)\s*班$/, 'Plt $1 / Sqd $2'],
  [/^第\s*(\d+)\s*排部$/, 'Plt $1 HQ'],
  [/^潛在接敵 ([ABC?])$/, 'Potential Contact $1'],
  [/^判定 ([A-F]\d+)・PC ([ABC])（3\.7\.2）$/, 'Resolve PC $2 at $1 (3.7.2)'],
  [/^自動結算 ([A-F]\d+) 雙方戰鬥（3\.7\.4）$/, 'Resolve Mutual Combat at $1 (3.7.4)'],
  [/^檢查友軍上級事件（3\.1）$/, 'Check Friendly HQ Event (3.1)'],
  [/^檢查敵軍上級事件（3\.4\.1）$/, 'Check Enemy HQ Event (3.4.1)'],
  [/^自動執行敵軍活動檢查（(\d+) 枚・8\.6\.2）$/, 'Run Enemy Activity Check ($1 units · 8.6.2)'],
  [/^尋找掩蔽（1 點・抽 (\d+) 張・4\.2\.2e）$/, 'Seek Cover (1 pt · Draw $1 · 4.2.2e)'],
  [/^嘗試移除壓制（1 點・4\.2\.3a）$/, 'Attempt Rally (1 pt · 4.2.3a)'],
  [/^獨立任務 \/ 日間$/, 'Standalone / Daylight'],
  [/^獨立任務 \/ 夜間$/, 'Standalone / Night'],
  [/^(諾曼第|洛東江|傷心嶺|越南)戰役・任務\s*(\S+)$/, (_, b, n) => translateText(b) + ' Campaign · Mission ' + n],
  [/^(諾曼第|洛東江|傷心嶺|越南)戰役・(.+)$/, (_, b, t) => translateText(b) + ' · ' + translateText(t)],
  [/^回合\s*\/\s*(\d+)$/, 'Turn / $1'],
  [/^棋桌高度\s*(\d+)$/, 'Elevation $1'],
  [/^(\d+)\s*處$/, '$1 spots'],
  [/^(\d+)\s*張$/, '$1 cards'],
  [/^第\s*(\d+)\s*列$/, 'Row $1'],
  [/^原書第\s*(.+?)\s*頁$/, 'Mission Book pp. $1'],
  [/^(.+?)任務書・第\s*(.+?)\s*頁$/, '$1 Mission Book · p. $2'],
  [/^(.+?)任務書，第\s*(.+?)\s*頁。.*$/, '$1 Mission Book, pp. $2. Refer to the Mission Book for special attachments and enemy packages.'],
  [/^(\d+)\s*個獨立任務・(\d+)\s*場連續戰役(?:・已存至任務\s*(\d+))?$/, (_, a, b, c) => `${a} Standalone Missions · ${b} Linked Missions${c ? ` · Saved at M${c}` : ''}`],
  [/^(三排巡邏|進攻|防禦)・(\d+\s*×\s*\d+)・(\d+)\s*回合$/, (_, mode, grid, turns) => `${EXACT[mode] || mode} · ${grid} · ${turns} Turns`],
  [/^(.+?)戰役歷史背景$/, (_, name) => `${EXACT[name] || name} Campaign History`],
  [/^(.+?)戰役$/, (_, name) => `${EXACT[name] || name} Campaign`]
];

function translateText(str) {
  if (!str) return str;
  const trimmed = str.trim();
  if (!trimmed) return str;
  if (EXACT[trimmed]) return str.replace(trimmed, EXACT[trimmed]);
  for (const [re, rep] of PATTERNS) {
    if (re.test(trimmed)) {
      const out = typeof rep === 'function' ? trimmed.replace(re, rep) : trimmed.replace(re, rep);
      return str.replace(trimmed, out);
    }
  }
  // Partial replacements for longer sentences
  let res = str;
  const phrases = [
    ['依規則', 'Per rule'],
    ['系統自動翻開未知地形：', 'LOS revealed terrain: '],
    ['因友軍視野（LOS）可看見該處', 'Spotted by friendly LOS'],
    ['自動略過友軍上級事件', 'Auto-skipped Friendly HQ Events'],
    ['自動略過敵軍活動', 'Auto-skipped Enemy Activity'],
    ['自動略過雙方俘虜與撤退', 'Auto-skipped Captures & Retreats'],
    ['自動略過反戰車與車輛階段', 'Auto-skipped AT & Vehicles'],
    ['自動略過雙方戰鬥', 'Auto-skipped Mutual Combat'],
    ['直接進入', 'Advancing directly to '],
    ['本回合不檢查上級事件', 'no HQ events on Turn 1'],
    ['第 1 回合不檢查上級事件', 'no HQ events on Turn 1'],
    ['場上沒有癱瘓組或擔架組', 'no paralyzed or litter teams'],
    ['場上沒有車輛單位', 'no vehicles on map'],
    ['目前沒有待判定 PC 或交火中敵軍', 'no pending PCs or active combat'],
    ['目前地圖上尚無已現身敵軍', 'no revealed enemy units on map'],
    ['點選棋桌上的地形牌或下方編組中的友軍算子（每項行動消耗 1 點）。', 'Tap a terrain card or a friendly unit in the roster below (1 Command pt per action).'],
    ['請直接點選棋桌上有金色虛線的相鄰地形牌移動（消耗 1 點・', 'Tap any highlighted adjacent terrain card to move (1 pt · '],
    ['按層級順序抽牌。同層級內可依任意順序點選抽牌，全部抽完後即可開始啟動單位行動。', 'Draw in tier order. Within the same tier, draw in any order; once all tiers finish, activate units freely.'],
    ['消耗', 'spent'],
    ['移至', 'moved to'],
    ['並標為暴露', 'and marked Exposed'],
    ['抽牌啟動，讀取鋼盔數字獲得', 'activated, helmet value ='],
    ['點命令', 'cmd pts'],
    ['目前共', 'total']
  ];
  for (const [zh, en] of phrases) {
    if (res.includes(zh)) res = res.split(zh).join(en);
  }
  return res;
}

const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT']);
function applyEnglish(root) {
  if (window.FOF_LANG !== 'en' || !root) return;
  if (root.nodeType === 1 && (SKIP.has(root.tagName) || root.id === 'langGateway')) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (!node.nodeValue || !/[\u4e00-\u9fff]/.test(node.nodeValue)) return NodeFilter.FILTER_REJECT;
      const p = node.parentElement;
      if (!p || SKIP.has(p.tagName) || p.closest('#langGateway,.rule-ref')) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    }
  });
  let n;
  while ((n = walker.nextNode())) {
    const next = translateText(n.nodeValue);
    if (next !== n.nodeValue) n.nodeValue = next;
  }
}

function setLanguage(lang) {
  localStorage.setItem(STORAGE_KEY, lang);
  const url = new URL(location.href);
  url.searchParams.set('lang', lang);
  location.href = url.toString();
}

function showGateway() {
  const dlg = document.createElement('dialog');
  dlg.id = 'langGateway';
  dlg.innerHTML =
    '<div class="modalhead"><h2>FIELDS OF FIRE｜戰火洗禮</h2></div>' +
    '<div class="modalcontent lang-gateway-body">' +
    '<p class="hint" style="text-align:center">請選擇遊戲語言 / Choose Your Language</p>' +
    '<div class="lang-choices">' +
    '<button type="button" class="choice primary" data-pick-lang="zh"><span class="code">中文</span><span><strong>繁體中文版</strong><small>繁體中文介面、規則書說明與教學引導</small></span></button>' +
    '<button type="button" class="choice primary" data-pick-lang="en"><span class="code">EN</span><span><strong>English Edition</strong><small>English UI, GMT Games English assets &amp; 3rd Ed. rules</small></span></button>' +
    '</div></div>';
  document.body.append(dlg);
  dlg.addEventListener('click', e => {
    const btn = e.target.closest('[data-pick-lang]');
    if (!btn) return;
    const picked = btn.dataset.pickLang;
    localStorage.setItem(STORAGE_KEY, picked);
    dlg.close();
    if (picked !== window.FOF_LANG) {
      setLanguage(picked);
    }
  });
  dlg.showModal();
}

window.addEventListener('DOMContentLoaded', () => {
  const btn = document.getElementById('langToggle');
  if (btn) {
    btn.textContent = window.FOF_LANG === 'en' ? '中文' : 'EN';
    btn.addEventListener('click', () => setLanguage(window.FOF_LANG === 'en' ? 'zh' : 'en'));
  }
  if (window.FOF_LANG === 'en') {
    document.documentElement.lang = 'en';
    document.title = 'Fields of Fire — Deluxe 3rd Edition';
    const brandSub = document.querySelector('.brand small');
    if (brandSub) brandSub.textContent = 'DELUXE 3RD EDITION';
    if (window.FOF_HISTORY && window.FOF_HISTORY_EN) {
      for (const [k, enBook] of Object.entries(window.FOF_HISTORY_EN)) {
        if (!window.FOF_HISTORY[k]) continue;
        window.FOF_HISTORY[k].period = enBook.period;
        window.FOF_HISTORY[k].headline = enBook.headline;
        window.FOF_HISTORY[k].sections = enBook.sections;
        if (enBook.missions && window.FOF_HISTORY[k].missions) {
          for (const [mid, enM] of Object.entries(enBook.missions)) {
            if (window.FOF_HISTORY[k].missions[mid]) {
              Object.assign(window.FOF_HISTORY[k].missions[mid], enM);
            }
          }
        }
      }
    }
    if (window.FOF_BOOKS) {
      const bookLabels = { N: 'Normandy', K: 'Naktong', H: 'Heartbreak Ridge', V: 'Vietnam' };
      for (const [k, label] of Object.entries(bookLabels)) {
        if (window.FOF_BOOKS[k]) {
          window.FOF_BOOKS[k].label = label;
          window.FOF_BOOKS[k].title = label;
        }
      }
    }
    if (window.FOF_MISSIONS_EN) {
      const patchMission = m => {
        const en = window.FOF_MISSIONS_EN[m.id];
        if (!en) return;
        if (en.title) m.title = en.title;
        if (en.date) m.date = en.date;
        if (en.campaign) m.campaign = en.campaign;
        if (en.objective) m.objective = en.objective;
        if (en.setupNotes) m.setupNotes = en.setupNotes;
        if (en.enemyTactics && m.enemy) m.enemy.tactics = en.enemyTactics;
      };
      if (Array.isArray(window.FOF_SCENARIOS)) window.FOF_SCENARIOS.forEach(patchMission);
      if (window.FOF_BOOKS) {
        for (const book of Object.values(window.FOF_BOOKS)) {
          if (Array.isArray(book.missions)) book.missions.forEach(patchMission);
        }
      }
    }
    applyEnglish(document.body);
    const obs = new MutationObserver(muts => {
      for (const m of muts) {
        for (const node of m.addedNodes) {
          if (node.nodeType === 1) applyEnglish(node);
          else if (node.nodeType === 3 && node.parentElement) applyEnglish(node.parentElement);
        }
      }
    });
    obs.observe(document.body, { childList: true, subtree: true });
  }
  if (!currentLang) {
    showGateway();
  }
});
})();
