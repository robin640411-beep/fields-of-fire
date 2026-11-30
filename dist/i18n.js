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
  '戰役勝負': 'Campaign Victory Rule',
  '標準': 'Standard',
  '生存者': 'Survivor',
  '硬派': 'Hardcore',
  '新兵': 'Green',
  '一般': 'Line',
  '老兵': 'Veteran',
  '標準模式要求完成每場非巡邏任務。生存者模式追蹤連指揮部是否生還。硬派模式同時檢查兩項條件。': 'Standard requires completing every non-patrol mission. Survivor tracks whether Company HQ survives. Hardcore requires both.',
  '開始後會取代這本任務書的戰役進度。': 'Starting a new campaign will overwrite your current saved campaign for this mission book.',
  '閱讀第一場任務簡報': 'Read First Mission Briefing',
  '返回': 'Back',
  '連隊編制': 'Company Organization',
  '81 公釐迫砲分隊': '81mm Mortar Section',
  '第 4 步槍排': '4th Rifle Platoon',
  '編制': 'Roster',
  '任務': 'Mission',
  '設置圖': 'Setup Map',
  '事件表': 'Events',
  '接敵表': 'Contacts',
  '勘誤': 'Errata',
  '上一頁': 'Prev',
  '下一頁': 'Next',
  '戰役紀錄': 'Campaign Record',
  '任務書目錄': 'Mission Book Index',
  '繼續整補': 'Continue Reorganization',
  '結算本場戰役': 'Settle Mission',
  '任務記錄': 'Mission Report',
  '重組與提升經驗': 'Reorganize & Promote',
  '分配補充兵': 'Assign Replacements',
  '技能與下一場': 'Skills & Next Mission',
  '確認記錄，開始重組': 'Confirm Report & Reorganize',
  '完成重組，分配補充兵': 'Finish Reorg → Replacements',
  '完成補充，分配技能': 'Finish Replacements → Skills',
  '翻閱任務書': 'Mission Book',
  '選擇韓籍班': 'Select KATUSA Squads',
  '巡邏配屬': 'Patrol Attachments',
  '飛行管制卡': 'Flight Control Card',
  '編組與登場': 'Deployment & Lift',
  '略過本排巡邏': 'Skip Platoon Patrol',
  '任務地圖調整': 'Map Adjustments',
  '確認編組': 'Confirm Deployment',
  '返回本場簡報': 'Back to Briefing',
  '套用經驗分配': 'Apply Experience Grades',
  '套用韓籍編組': 'Apply KATUSA Squads',
  '確認巡邏編組': 'Confirm Patrol Roster',
  '確認略過': 'Confirm Skip',
  '任務地圖': 'Mission Map',
  '新增前方一列': 'Add Front Row',
  '前移主抵抗線': 'Advance MLR',
  '後移主抵抗線': 'Pull Back MLR',
  '新增左側縱欄': 'Add Left Column',
  '新增右側縱欄': 'Add Right Column',
  '依任務事件或任務書授權的擴圖條件調整。': 'Adjust map boundaries as authorized by mission events or the Mission Book.',
  '地形牌': 'Terrain Cards',
  '翻開集結區視線內的牌。': 'Reveal cards within Line of Sight of the Staging Area.',
  '翻開每個著陸區及其相鄰牌。': 'Reveal each Landing Zone and its adjacent cards.',
  '本任務的地形牌正面朝上。': 'Terrain cards start face-up for this mission.',
  '重試沿用上次的牌面。': 'Retry keeps the terrain layout from the previous attempt.',
  '連隊單位': 'Unit',
  '兵力階': 'Steps',
  '整補': 'Actions',
  '分遣': 'Detach',
  '編入': 'Rebuild',
  '輪調老兵': 'Rotate Vet',
  '排部換防': 'Rotate HQ',
  '換為新兵': 'Replace w/ Green',
  '購買技能': 'Buy Skill',
  '＋新兵': '+Green',
  '＋老兵': '+Vet',
  '＋韓籍': '+KATUSA',
  '要購買的技能': 'Skill to Purchase',
  '額外 XP': 'Bonus XP',
  '本場累計損失階數（含俘虜及重試）': 'Total Steps Lost (incl. POW & retries)',
  '其中被俘階數': 'Steps Captured',
  '可重組的有限行動小組階數': 'Reorganizable LAT Steps',
  '留置': 'Offboard',
  '機位': 'Chalk',
  '位置': 'Stage',
  '搭載算子': 'Cargo',
  '移至': 'Move To',
  '著陸區': 'Landing Zone',
  '越南連隊編制': 'Vietnam Company Organization',
  '韓籍班編組': 'KATUSA Squad Selection',
  '本排將記錄為未出發，取得 0 XP。': 'This platoon will be recorded as not deployed (0 XP).',
  '選兩個不同步兵班。任務書指定的經驗會隨選擇套用。': 'Select two different rifle squads. Mission Book experience grades will be applied automatically.',
  '依本場編組表選擇參與本次巡邏的連屬單位與配屬算子。': 'Select company assets and attachments joining this platoon patrol.',
  '固定地圖・七枚算子・自動判定': 'Fixed Map · 7 Counters · Auto-Resolved',
  '六個班・十回合・接敵與戰鬥自動結算': '6 Squads · 10 Turns · Auto Contacts & Combat',
  '開啟手冊逐步教學': 'Open Guided Field Manuals',
  '第一次遊玩': 'Getting Started',
  '點指揮顯示表上方的行動牌背，抽取啟動命令牌。': 'Tap the Action Deck above the Command Display to draw Command Cards.',
  '從「第 1 排編組」選擇單位，點選地圖上有金色虛線的目的牌。從集結區出發也可以斜走。': 'Select a unit from the roster and tap a highlighted adjacent terrain card to move. Units leaving the Staging Area may move diagonally.',
  '排部只能命令同牌單位。沒有合適對象時，結束排部命令，把點數留給下一回合。': 'Platoon HQs can only command units in their chain of command. End the phase when done.',
  '使用一般主動點移動分散的單位，再結束回合。': 'Use General Initiative points to activate scattered units, then end the turn.',
  '牌堆與存檔': 'Action Deck & Saves',
  '抽到重洗牌時會先抽滿本次所需張數，再洗混整副牌。每點一次牌背翻一張，放在右側棄牌堆。停留在棄牌上可看完整牌面。可在「最近抽牌」翻閱最近一次操作。每次行動都會存到這個瀏覽器，也可匯出檔案帶往其他裝置。': 'When the Reshuffle card is drawn, finish drawing the required cards before reshuffling the entire deck. Every action is auto-saved locally, and you can export your save file to move between devices.',
  '戰役棋桌': 'Campaign Tabletop',
  '從棋桌上方選擇戰役名稱，閱讀歷史背景後，可開始連續戰役或選擇該戰役的獨立任務。游標停在地形牌上可看完整牌面與圖示說明。點選地形牌後，可在右側放置算子或檢查 PC。選算子可移動、登記狀態與兵力。在「行動牌工具」依指定修正值讀牌；「命令與紀錄」可記錄各部命令、彈藥與特殊效果。': 'Choose a campaign from the top bar to read its historical briefing and start either a Linked Campaign or a Standalone Mission. Tap any terrain card to inspect counters, markers, and terrain legends.',
  '依《Fields of Fire Deluxe》第三版規則 §2–6、§8、§12、兩冊《野戰手冊》與四本戰役任務書改編。使用者提供之牌面與算子圖樣，原作 GMT Games。': 'Adapted from Fields of Fire Deluxe (3rd Edition) Rules 2–6, 8, 12, both Field Manuals, and all four Campaign Mission Books. Original artwork by GMT Games.',
  '每次行動都會自動存檔。切換任務時，各自保留進度。': 'Every action is auto-saved. Progress is stored separately for each mission.',
  '瀏覽器目前無法寫入存檔。請使用匯出檔案保存進度。': 'Browser storage is unavailable. Use Export Save to back up your progress.',
  '匯出全部進度': 'Export All Saves',
  '使用示範牌序': 'Use Demo Deck',
  '建立新棋桌': 'Start New Tabletop',
  '隨機開局': 'Random Setup',
  '取消': 'Cancel',
  '關閉': 'Close',
  '檢視行動牌組': 'Inspect Action Deck',
  '行動牌工具': 'Action Card Tools',
  '命令與紀錄': 'Commands & Ledger',
  '巡邏結算': 'Patrol Summary',
  '任務完成': 'Mission Accomplished',
  '任務結束': 'Mission Ended',
  '查看棋桌': 'View Tabletop',
  '任務選單': 'Mission Menu',
  '確認匯入': 'Confirm Import',
  '匯入': 'Import',
  '戰役目錄': 'Campaign Directory',
  '鋼盔顯示啟動命令，鋼盔下方的小數字顯示主動點。卡面同時列出結果、事件圖示與隨機數字。': 'The helmet shows Activation Commands; the small number below shows Initiative points. Cards also display combat results, event icons, and random numbers.',
  '查看任務書設置圖': 'View Mission Setup Map',
  '抽取一般主動點（3.3.2d）': 'Draw General Initiative (3.3.2d)',
  '嘗試移除壓制（1 點・§4.2.3a）': 'Attempt Rally / Remove Pin (1 pt · 4.2.3a)',
  '嘗試移除壓制（1 點・4.2.3a）': 'Attempt Rally / Remove Pin (1 pt · 4.2.3a)',
  '檢查': 'Check',
  '抽牌決定同級 PC 順序（§3.7.2）': 'Draw for Same-Level PC Order (3.7.2)',
  '抽牌決定同級 PC 順序（3.7.2）': 'Draw for Same-Level PC Order (3.7.2)',
  '抽牌決定同級 PC 順序': 'Draw for Same-Level PC Order',
  '取消待抽操作': 'Cancel Pending Draw',
  '查看結算': 'View Summary',
  '重新設置': 'Restart',
  '重整': 'Reset',
  '判定接敵': 'Resolve Contact',
  '移出棋桌': 'Remove from Map',
  '選擇移動目的地（1 點・§4.2.2a）': 'Choose Move Destination (1 pt · 4.2.2a)',
  '選擇移動目的地（1 點・4.2.2a）': 'Choose Move Destination (1 pt · 4.2.2a)',
  '放置': 'Place',
  '一般主動（1 張・§3.3.2d）': 'General Initiative (1 card · 3.3.2d)',
  '一般主動（1 張・3.3.2d）': 'General Initiative (1 card · 3.3.2d)',
  '保留棋桌重試': 'Retry on Same Map',
  '套用地圖標記': 'Apply Map Markers',
  '移入此牌': 'Move Here',
  '選擇此牌': 'Select This Card',
  '移出': 'Remove',
  '手冊 1・基礎訓練': 'Field Manual 1 · Basic Training',
  '手冊 2・進階作戰': 'Field Manual 2 · Advanced Ops',
  '開始演練': 'Start Lesson',
  '重新演練': 'Restart Lesson',
  '返回課程目錄': 'Back to Course Index',
  '返回教學': 'Back to Tutorial',
  '對照行動牌上的欄位': 'Inspect Action Card Columns',
  '返回演練': 'Back to Lesson',
  '進入下一課': 'Next Lesson',
  '開啟任務選單': 'Open Mission Menu',
  '查看課程進度': 'View Course Progress',
  '前往行動牌組': 'Go to Action Deck',
  '查看我的裝載與管制卡': 'View Load & Flight Card',
  '從頭開始': 'Start Over',
  '繼續保留進度': 'Keep Progress',
  '達成任務條件': 'Mission Objectives Met',
  '牌背': 'Face-Down',
  '日間': 'Daytime',
  '夜間': 'Night',
  '低能見度': 'Low Visibility',
  '60 公釐迫砲分隊': '60mm Mortar Sec',
  '砲兵前進觀測員': 'Artillery FO',
  '迫砲前進觀測員': 'Mortar FO',
  '無乘員吉普車': 'Uncrewed Jeep',
  '前進空中管制員 FAC': 'Forward Air Controller (FAC)',
  '工兵班': 'Engineer Squad',
  '.50 重機槍小組': '.50 Cal HMG Team',
  '聚焦': 'Focus',
  '已傷亡（6.7），不可行動。': 'Casualty (6.7) — cannot act.',
  '處於癱瘓狀態（6.7），不可移動或行動，須先重整。': 'Paralyzed (6.7) — cannot move or act until rallied.',
  '擔架組（6.7），僅能執行後送移動，不可尋找掩蔽或作戰。': 'Litter Team (6.7) — evacuation movement only; cannot seek cover or fight.',
  '受壓制（6.5），不可移動或尋找掩蔽，僅可嘗試移除壓制（4.2.3a）。': 'Pinned (6.5) — cannot move or seek cover; may only attempt Rally (4.2.3a).',
  '本回合已暴露（4.2.2a），本回合不可再次移動。': 'Exposed this turn (4.2.2a) — cannot move again this turn.',
  '失去通訊或不在指揮鏈內（4.1.1）：與合格指揮部不在同牌且無無線電，需同牌指揮部或一般主動點（3.3.2d）。': 'Out of Communications / Chain of Command (4.1.1): no eligible HQ on same card or radio; requires same-card HQ or General Initiative (3.3.2d).',
  '目前無可用命令點，請先完成指揮抽牌（3.3）。': 'No Command points available — complete HQ Command Draws first (3.3).',
  '與敵軍同牌交戰中（4.2.2）：不可向前推進，僅能就地交戰或向後方撤離。': 'Engaged with enemy on same card (4.2.2): cannot advance forward; fight in place or withdraw rearward.',
  '挖掘散兵坑（1 點・4.2.2c）': 'Dig In / Foxhole (1 pt · 4.2.2c)',
  '嘗試發現敵軍（1 點・8.5）': 'Spot Enemy (1 pt · 8.5)',
  '集中火力攻擊（1 點・7.11）': 'Concentrate Fire (1 pt · 7.11)',
  '迫砲間接瞄準（1 點・7.3.2）': 'Mortar Indirect Fire (1 pt · 7.3.2)',
  '同牌榴彈攻擊（1 點・7.10）': 'Hand Grenade Assault (1 pt · 7.10)',
  '遠距榴彈攻擊（1 點・7.10）': 'Ranged Grenade Attack (1 pt · 7.10)',
  '爆破包攻擊（1 點・7.13）': 'Demolition Charge (1 pt · 7.13)',
  '火焰噴射器攻擊（1 點・7.14）': 'Flamethrower Attack (1 pt · 7.14)',
  '呼叫間接火力任務（1 點・7.16）': 'Call Indirect Fire Mission (1 pt · 7.16)',
  '彈藥補給（1 點・7.18.3）': 'Resupply Ammo (1 pt · 7.18.3)',
  '三腳架機槍處於暴露狀態時完全不能射擊（7.2.1）。': 'Tripod MGs cannot fire while Exposed (7.2.1).',
  '迫擊砲處於暴露狀態時完全不能射擊（7.3.1）。': 'Mortars cannot fire while Exposed (7.3.1).',
  '迫擊砲不能在零距離（自身所在牌）射擊（7.3.1）。': 'Mortars cannot fire at Point-Blank / same card (7.3.1).',
  '迫擊砲不能從建築、掩體、洞穴或碉堡內射擊（7.3.1）。': 'Mortars cannot fire from inside buildings, bunkers, caves, or pillboxes (7.3.1).',
  '迫擊砲不能從樹林或叢林地形射擊（7.3.1）。': 'Mortars cannot fire from Woods or Jungle terrain (7.3.1).',
  '火箭發射器與無後座力砲不能從建築、掩體、洞穴或碉堡內射擊（7.4）。': 'Rocket launchers and RCLs cannot fire from inside buildings, bunkers, caves, or pillboxes (7.4).',
  '重型無後座力砲（H 火力量）暴露時不能射擊（7.4）。': 'Heavy RCLs (H VOF) cannot fire while Exposed (7.4).',
  '本回合觸發地雷標記（7.9.1），不可移動。': 'Struck a mine this turn (7.9.1) — cannot move.',
  '自動執行雙方俘虜與撤退（3.5 / 8.15）': 'Auto-Resolve Captures & Retreats (3.5 / 8.15)',
  '未接敵': 'No Contact',
  '接敵': 'Contact',
  '交戰': 'Engaged',
  '激烈交戰': 'Heavily Engaged',
  '建立火力網 VOF（1 點・4.2.4a）': 'Place Friendly VOF (1 pt · 4.2.4a)',
  '投擲煙霧彈（1 點・4.2.4b）': 'Throw Smoke (1 pt · 4.2.4b)',
  '同牌榴彈攻擊（1 點・4.2.4c）': 'Grenade Attack (1 pt · 4.2.4c)',
  '呼叫砲兵／迫砲火力（1 點・4.2.1）': 'Call Fire Mission (1 pt · 4.2.1)',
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
  '檢視已翻的牌': 'View Flipped Cards',
  '發射照明彈（1 點・9.2）': 'Fire Illumination (1 pt · 9.2)',
  '呼叫照明任務（1 點・9.2）': 'Call Illumination Mission (1 pt · 9.2)',
  '選擇照明目標牌（9.2）': 'Select Target Card to Illuminate (9.2)',
  '嘗試發現敵軍（1 點・8.5）': 'Attempt to Spot Enemy (1 pt · 8.5)',
  '挖掘散兵坑（1 點・4.2.2c）': 'Dig Foxholes (1 pt · 4.2.2c)',
  '建立火力網 VOF（1 點・4.2.4a）': 'Establish VOF (1 pt · 4.2.4a)',
  '集中火力攻擊（1 點・7.11）': 'Concentrate Fire (1 pt · 7.11)',
  '迫砲間接瞄準（1 點・7.3.2）': 'Mortar Indirect Lay (1 pt · 7.3.2)',
  '投擲煙霧彈（1 點・4.2.4b）': 'Throw Smoke Grenade (1 pt · 4.2.4b)',
  '同牌榴彈攻擊（1 點・7.10）': 'Grenade Attack (1 pt · 7.10)',
  '遠距榴彈攻擊（1 點・7.10）': 'Ranged Grenade Attack (1 pt · 7.10)',
  '爆破包攻擊（1 點・7.13）': 'Demolition Attack (1 pt · 7.13)',
  '火焰噴射器攻擊（1 點・7.14）': 'Flamethrower Attack (1 pt · 7.14)',
  '呼叫間接火力任務（1 點・7.16）': 'Call Fire Mission (1 pt · 7.16)',
  '彈藥補給（1 點・7.18.3）': 'Resupply Ammo (1 pt · 7.18.3)',
  '自動執行雙方俘虜與撤退（3.5 / 8.15）': 'Auto-Resolve Captures & Retreats (3.5 / 8.15)',
  '每回支出上限 4 點（9.1）': 'Max 4 pts/turn per HQ (9.1)',
  '每回支出上限 6 點（3.3）': 'Max 6 pts/turn per HQ (3.3)',
  '日間 +0': 'Daylight +0',
  '啟動車輛／反戰車（1 點・10.4）': 'Activate Vehicle / AT (1 pt · 10.4)',
  '呼叫攻擊直升機（1 點・10.8.5）': 'Call Attack Helicopters (1 pt · 10.8.5)',
  '白磷火箭標示鄰牌（1 點・10.8.6）': 'Mark Target with WP Rocket (1 pt · 10.8.6)',
  '翻面啟動攻擊直升機編隊（10.8.5）': 'Activate Attack Helicopter Section (10.8.5)',
  '部署／執行 AC-47 砲艇機火力與照明（10.8.7）': 'Deploy / Fire AC-47 Spooky Gunship (10.8.7)',
  '召喚 AC-47 幽靈砲艇機進場支援（10.8.7）': 'Call AC-47 Spooky Gunship On-Station (10.8.7)',
  '部署 O-2 前進空中管制機進場（10.8.6）': 'Deploy O-2 FAC Aircraft (10.8.6)',
  '反戰車射擊（10.6）': 'AT Fire (10.6)',
  '移動後反戰車射擊（10.6）': 'Move & Shoot AT Fire (10.6)',
  '車輛集中火力（10.5.2B）': 'Vehicle Concentrate Fire (10.5.2B)',
  '車輛發現敵軍（10.5.2E）': 'Vehicle Spot Enemy (10.5.2E)',
  '結束本車移動（翻至已移動／射擊）': 'Finish Move (Mark Moved/Fired)',
  '略過行動（翻至已移動／射擊）': 'Pass Action (Mark Moved/Fired)',
  '執行敵方交替車輛／反戰車行動（10.5.1）': 'Run Enemy Alternating Impulse (10.5.1)',
  '選擇反戰車射擊目標': 'Select AT Target (10.6)',
  '指定本牌為著陸區 LZ（1 點・11.1.3）': 'Designate Card as LZ (1 pt · 11.1.3)',
  '施放彩色煙霧標示 LZ（1 點・11.1.3）': 'Deploy Colored Smoke on LZ (1 pt · 11.1.3)',
  '啟動接載區直升機支援（1 點・11.1.1）': 'Activate PZ Support Helicopters (1 pt · 11.1.1)',
  '開啟直升機管制卡（盤旋／指定 LZ・11.1）': 'Open Helicopter Control Sheet (11.1)',
  '直升機管制卡（11.1 / 11.2）': 'Helicopter Control Sheet (11.1 / 11.2)',
  '一鍵推進本回合直升機波次（11.2.2）': 'Advance Helicopter Wave This Turn (11.2.2)',
  '拆出 1 階': 'Split 1 Step',
  '移至進場格': 'To Inbound',
  '降落著陸區': 'Land at LZ',
  '盤旋延後（11.1.2）': 'Loiter (11.1.2)',
  '放棄返航（11.1.2）': 'Abort to Outbound (11.1.2)',
  '起飛返航（含後送）': 'Take Off / CASEVAC',
  '返回接載區': 'Return to PZ',
  '盤旋格': 'Loiter Box',
  '返航格': 'Outbound Box',
  '接載區（已返航）': 'Pickup Zone (Returned)',
  '保留棋桌重試（3.9）': 'Keep Map & Retry Mission (3.9)',
  '戰役結算與整補（12.2）': 'Campaign Settlement & Reorganization (12.2)',
  '經驗晉升（12.1）': 'XP Promotions (12.1)',
  '重試／巡邏間經驗晉升（3.9 / 12.1）': 'Between-Attempt / Patrol XP Promotions (3.9 / 12.1)',
  '選擇自動滲透目的牌（12.7）': 'Select Auto-Infiltration Destination (12.7)',
  '要購買的技能（12.7）': 'Select Skill to Purchase (12.7)',
  '一般主動行動': 'General Initiative',
  '癱瘓組轉為突擊組': 'Paralyzed → Assault Team',
  '癱瘓組轉為火力組': 'Paralyzed → Fire Team',
  '產生小組': 'Create Team',
  '額外抽卡': 'Extra Card Draw',
  '自動發現': 'Automatic Spot',
  '自動掩蔽': 'Automatic Cover',
  '自動集中射擊': 'Automatic Concentrate Fire',
  '自動滲透': 'Automatic Infiltration',
  '自動榴彈': 'Automatic Grenade',
  '城鎮戰演練（第 13 章）': 'Urban Operations (Chapter 13)',
  '順化街廓與圍院攻堅（13.0–13.9）': 'Hue City Block & Compound Assault (13.0–13.9)',
  '順化街廓與圍院攻堅（城鎮戰 13.0）': 'Hue City Block & Compound Assault (Urban 13.0)',
  '3 × 3 城鎮街廓・相連建築／路障破障／圍院／多層屋頂': '3 × 3 Urban Blocks · Connected Bldgs / Breaching / Compound / Rooftops',
  '城鎮牌內移動（1 點・13.2 / 13.3）': 'Urban Intra-Card Move (1 pt · 13.2 / 13.3)',
  '城鎮牌內移動（13.2 / 13.3 / 13.4）': 'Urban Intra-Card Movement (13.2 / 13.3 / 13.4)',
  '選擇進入城鎮區域（13.2）': 'Select Urban Entry Sector (13.2)',
  '爆破包開闢突破口（1 點・13.6.1）': 'Breach with Demo Charge (1 pt · 13.6.1)',
  '重武器破障開突破口（1 點・13.6.2）': 'Heavy Weapon Breach (1 pt · 13.6.2)',
  '重武器破障射擊（13.6.2）': 'Heavy Weapon Breaching Shot (13.6.2)',
  '城鎮手榴彈攻擊（1 點・13.9）': 'Urban Hand Grenade (1 pt · 13.9)',
  '城鎮手榴彈攻擊（13.9）': 'Urban Hand Grenade Attack (13.9)',
  '城鎮投擲煙霧／白磷（1 點・13.9）': 'Urban Throw Smoke / WP (1 pt · 13.9)',
  '城鎮投擲煙霧／白磷（13.9）': 'Urban Throw Smoke / WP (13.9)',
  '火焰噴射器攻堅建築（1 點・13.1 / 7.14）': 'Flamethrower vs Building (1 pt · 13.1 / 7.14)',
  '車輛繞行相鄰街道（13.2.2）': 'Vehicle Move to Adjacent Street (13.2.2)',
  '車輛牌內街道移動（13.2.2）': 'Vehicle Intra-Card Street Move (13.2.2)',
  '啟用城鎮街廓區域（13.1）': 'Enable Urban Block Sectors (13.1)',
  '翻至具名火力組面（1 點・自動・1.2.3 / 4.2.3j）': 'Flip to Named Fire Team Face (1 pt · Auto · 1.2.3 / 4.2.3j)',
  '重整翻回正常面（1 點・1.2.3 / 4.2.3f）': 'Rally Back to Normal Face (1 pt · 1.2.3 / 4.2.3f)',
  '重整轉為擔架組（1 點・1.2.6 / 4.2.3b）': 'Rally: Paralyzed → Litter Team (1 pt · 1.2.6 / 4.2.3b)',
  '重整轉為火力組（1 點・1.2.6 / 4.2.3c）': 'Rally: Litter → Fire Team (1 pt · 1.2.6 / 4.2.3c)',
  '重整轉為突擊組（1 點・1.2.6 / 4.2.3d）': 'Rally: Fire → Assault Team (1 pt · 1.2.6 / 4.2.3d)',
  '轉換為火力組（1 點・自動・1.2.6 / 4.2.3e）': 'Convert: Assault → Fire Team (1 pt · Auto · 1.2.6 / 4.2.3e)',
  '分離 1 階小組（1 點・自動・1.2.6 / 4.2.3g）': 'Detach 1-Step Team (1 pt · Auto · 1.2.6 / 4.2.3g)',
  '補充班兵力（合併同牌小組・1 點・1.2.6 / 4.2.3h）': 'Absorb Team into Squad (1 pt · Auto · 1.2.6 / 4.2.3h)',
  '嘗試重組班（合併同牌小組・1 點・1.2.6 / 4.2.3i）': 'Attempt Reconstitute Squad (1 pt · 1.2.6 / 4.2.3i)',
  '戰地重組陣亡指揮部（1 點・自動・1.2.6 / 6.5.2）': 'Field-Reconstitute Lost HQ (1 pt · Auto · 1.2.6 / 6.5.2)',
  '隨機數字產生器 R#（1.2.7）': 'Random Number Generator R# (1.2.7)',
  '抽取隨機數字 R#（讀 R2–R12・1.2.7）': 'Draw Random Number R# (Read R2–R12 · 1.2.7)',
  '再抽一張 R#（1.2.7）': 'Draw Another R# (1.2.7)',
  '指揮展示板置放格（1.2.5C）': 'Command Display Holding Boxes (1.2.5C)',
  '俘虜格（1.2.5C）': 'POW Box (1.2.5C)',
  '傷亡格（1.2.5C）': 'Casualties Box (1.2.5C)',
  '牌面狀態': 'Card Status',
  '無人牌（1.2.6）': 'Unoccupied (1.2.6)',
  '已肅清牌（無人・1.2.6）': 'Cleared (Unoccupied · 1.2.6)',
  '已控制牌（己方佔據＋已肅清・1.2.6）': 'Secured (Friendly Occupied + Cleared · 1.2.6)',
  '有人牌：己方佔據（1.2.6）': 'Occupied: Friendly (1.2.6)',
  '有人牌：敵方佔據（1.2.6）': 'Occupied: Enemy (1.2.6)',
  '有人牌：雙方共同佔據（1.2.6）': 'Occupied: Contested (1.2.6)',
  '集結區（無堆疊上限・1.2.6）': 'Staging Area (Unlimited Stacking · 1.2.6)',
  '正面為指揮／觀測／傳令正常面，無火力量與射程（1.2.3B/C/I）；須先「翻至具名火力組面（4.2.3j）」才可投射基本火力或集中火力。': 'Normal HQ / FO / Runner face has no printed VOF or Range (1.2.3B/C/I) — flip to Named Fire Team face (4.2.3j) first to project basic VOF or Concentrate Fire.'
};

const PATTERNS = [
  [/^技能：(.+?)（(?:(.+?)・)?(免費|1 點)・12\.7）$/, (_, sk, src, cost) => `Skill: ${EXACT[sk] || sk} (${src ? (translateText(src) + ' · ') : ''}${cost === '免費' ? 'Free' : '1 pt'} · 12.7)`],
  [/^([A-Z0-9]+)\s+任務間整補（12\.2–12\.7）$/, '$1 Reorganization & Skills (12.2–12.7)'],
  [/^晉升（(\d+) XP）$/, 'Promote ($1 XP)'],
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
  [/^步兵上車搭載（1 點・容量 (\d+\/\d+)・10\.2\.1）$/, 'Embark Infantry (1 pt · Cap $1 · 10.2.1)'],
  [/^乘員下車（(\d+) 單位・10\.2\.2）$/, 'Disembark Passengers ($1 unit(s) · 10.2.2)'],
  [/^自動結算敵方車輛與反戰車行動（(\d+) 枚・10\.5\.1）$/, 'Auto-Resolve Enemy Vehicles & AT ($1 units · 10.5.1)'],
  [/^推進本回合運輸直升機波次（(\d+) 架・11\.2\.2）$/, 'Advance Transport Helicopter Wave ($1 craft · 11.2.2)'],
  [/^第 (\d+) 波離接載區回合（11\.2\.1）$/, 'Wave $1 PZ Departure Turn (11.2.1)'],
  [/^受限能見度 \+(\d+)（(雨霧|夜間)）$/, (_, v, k) => `Limited Vis +${v} (${k === '雨霧' ? 'Weather' : 'Night'})`],
  [/^能見度 \+(\d+)（晨昏）$/, 'Vis +$1 (Twilight)'],
  [/^（已用 (\d+)\/(\d+)・留存上限 (\d+)）$/, '(Spent $1/$2 · Save cap $3)'],
  [/^(.+?)（本回可用 (\d+) 點）$/, (_, n, p) => `${translateText(n)} (${p} pts usable this turn)`],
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
  [/^(.+?)戰役設置$/, (_, name) => `${EXACT[name] || name} Campaign Setup`],
  [/^(.+?)戰役背景$/, (_, name) => `${EXACT[name] || name} Campaign History`],
  [/^(.+?)戰役$/, (_, name) => `${EXACT[name] || name} Campaign`],
  [/^(\d+)\s*場任務依序進行。每場結算後，連隊剩餘兵力、經驗與技能會帶入下一場。(.*)$/, (_, n, extra) => `${n} linked missions in sequence. Surviving steps, experience, and skills carry forward to the next mission.${extra ? ' Choose Alpha or Bravo Company for Mission 7.' : ''}`],
  [/^(.+?)任務書\s+([A-Z0-9]+)$/, '$1 Mission Book · $2'],
  [/^([A-Z0-9]+)\s+任務間整補$/, '$1 Inter-Mission Reorganization'],
  [/^([A-Z0-9]+)\s+編組與登場$/, '$1 Deployment & Lift'],
  [/^第\s*(\d+)\s*排巡邏配屬$/, 'Platoon $1 Patrol Attachments'],
  [/^略過第\s*(\d+)\s*排巡邏$/, 'Skip Platoon $1 Patrol'],
  [/^主抵抗線在第\s*(\d+)\s*列上方。$/, 'Main Line of Resistance (MLR) is above Row $1.'],
  [/^(\d+)\s*張正面・(\d+)\s*張背面$/, '$1 face-up · $2 face-down'],
  [/^進入\s+([A-Z0-9]+)\s+(.+)$/, (_, id, title) => `Proceed to ${id} ${EXACT[title] || title}`],
  [/^目前任務\s+(.+)$/, (_, title) => `Current Mission: ${EXACT[title] || title}`],
  [/^剩餘\s*(\d+)\s*XP$/, '$1 XP Remaining'],
  [/^第\s*(\d+)\s*排額外 XP$/, 'Platoon $1 Bonus XP'],
  [/^(.+?) ・ 已有進度$/, (_, sub) => `${EXACT[sub] || translateText(sub)} · In Progress`],
  [/^任務簡報・([A-Z0-9]+)\s+(.+)$/, (_, id, title) => `Mission Briefing · ${id} ${EXACT[title] || title}`],
  [/^目前任務\s+(.+?)\s*／\s*第\s*(\d+)\s*回合$/, (_, title, t) => `Current Mission: ${EXACT[title] || title} / Turn ${t}`],
  [/^將取代「(.+?)」的現有進度。可以先到存檔管理匯出備份。$/, (_, title) => `This will overwrite your current progress in "${EXACT[title] || title}". Export a backup in Saves first if needed.`],
  [/^50 張行動牌，另有 1 張重洗牌。目前牌堆剩\s*(\d+)\s*張。$/, '50 Action Cards plus 1 Reshuffle Card. $1 cards remaining in deck.'],
  [/^匯入\s*(\d+)\s*個任務進度。相同任務會以檔案中的進度取代。$/, 'Import $1 saved mission(s). Matching missions will be overwritten.'],
  [/^返回(.+?)戰役$/, (_, name) => `Back to ${EXACT[name] || name} Campaign`],
  [/^尋找掩蔽（1 點・抽\s*(\d+)\s*張(?:・§?4\.2\.2e)?）$/, 'Seek Cover (1 pt · Draw $1 · 4.2.2e)'],
  [/^自動執行敵軍活動檢查（(.+?)）$/, 'Auto-Run Enemy Activity Check ($1)'],
  [/^開啟指揮抽牌視窗（(.+?)）$/, 'Open Command Draw ($1)'],
  [/^判定\s+(.+)$/, 'Resolve $1'],
  [/^自動結算\s+(.+)$/, 'Auto-Resolve $1'],
  [/^判定接敵（PC\s+([A-C])）$/, 'Resolve Contact (PC $1)'],
  [/^指定「(.+?)」的位置$/, 'Set Position for "$1"'],
  [/^最近抽牌\s*#(\d+)$/, 'Latest Draw #$1'],
  [/^標記\s*\((\d+)\)$/, 'Markers ($1)'],
  [/^單位\s*\((\d+)\)$/, 'Units ($1)'],
  [/^獨立任務\s*\/\s*(日間|夜間|低能見度)$/, (_, vis) => `Standalone Mission / ${EXACT[vis] || vis}`],
  [/^([A-E]\d)\s*[·・]\s*(.+?)(?:\s*[·・]\s*([A-Z0-9]+))?$/, (_, coord, name, code) => `${coord} · ${EXACT[name.trim()] || name.trim()}${code ? ` · ${code}` : ''}`],
  [/^第\s*(\d+)\s*傳令兵$/, 'Runner $1'],
  [/^傳令兵\s*(\d+)$/, 'Runner $1'],
  [/^第\s*(\d+)\s*(?:個\s*)?57\s*公釐無後座力砲小組$/, '$1/57mm RCL Team'],
  [/^第\s*(\d+)\s*(?:個\s*)?75\s*公釐無後座力砲小組$/, '$1/75mm RCL Team'],
  [/^(\d+\/\d+\s+HMG)\s*·\s*第\d+班第\d+組$/, '$1 Team'],
  [/^第\s*(\d+)\s*個\s*\.30\s*重機槍小組$/, '.30 HMG Team $1'],
  [/^第\s*(\d+)\s*排(?:武器班：)?機槍小組$/, '1/W/$1 · Plt $1 MG Team'],
  [/^第\s*(\d+)\s*排(?:武器班：)?巴祖卡小組$/, '2/W/$1 · Plt $1 Bazooka Team'],
  [/^第\s*(\d+)\s*排部$/, 'Platoon $1 HQ'],
  [/^第\s*(\d+)\s*輛卡車$/, 'Truck $1']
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
    ['目前共', 'total'],
    ['先點擊下方指揮部的「抽牌啟動」取得命令點，再點選友軍單位執行移動', 'first click "Draw & Activate" on your HQs below to gain Command points, then select friendly units to Move '],
    ['）、尋找掩蔽（', '), Seek Cover ('],
    ['）或移除壓制（', '), or Rally / Remove Pin ('],
    ['）。', ').'],
    ['先完成指揮抽牌，再啟動單位行動。', 'Complete HQ command draws first, then activate friendly units.']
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
        if (en.objective && m.objective) EXACT[m.objective.trim()] = en.objective;
        if (en.title && m.title) EXACT[m.title.trim()] = en.title;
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
