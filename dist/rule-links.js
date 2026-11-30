(() => {
'use strict';

const RULES = {
  '1': {
    title: '1.0–1.2.7 簡介、基本概念、配件、術語與隨機數',
    body: '定義連級戰術單人兵棋核心架構（1.0–1.1）、地形牌 16 階步兵容量（1.2.1）、51 張行動牌組（1.2.2）、單位算子正反面與具名火力組／有限行動小組／傷亡豁免（1.2.3）、各類標記（1.2.4）、指揮展示板置放格（1.2.5）、轉換／重組與無人／有人／已肅清／已控制牌定義（1.2.6），以及行動牌底部 R# 隨機數字產生器（1.2.7）。'
  },
  '1.0': {
    title: '1.0 簡介與規模',
    body: '單人連級戰術遊戲：玩家指揮一個步兵連在二戰、韓戰或越戰執行歷史戰役或獨立任務；每張地形牌約 50–100 公尺，每回合數分鐘。'
  },
  '1.1': {
    title: '1.1 遊戲概念與基本設計（1.1.1）',
    body: '核心聚焦指揮與管制（C2）、射擊壓制與機動，以及行動牌取代骰子的不確定性：敵軍位置以潛在接敵（PC）標記呈現，直至接觸結算才揭曉真實兵力。'
  },
  '1.2.1': {
    title: '1.2.1 地形牌與 16 階步兵容量',
    body: '地形牌構成任務地圖，標示掩蔽與隱蔽修正、來襲修正、掩蔽潛力與八向視線（LOS）邊界；每張地形牌最多容納 16 個非傷亡步兵兵力階（集結區無上限）。'
  },
  '1.2.2': {
    title: '1.2.2 行動牌組（50 張行動牌＋1 張重洗牌）',
    body: '用於產生指揮點數、行動嘗試圖示（掩蔽、重整、接敵、準星、滲透、榴彈、爆炸、HQ）、戰鬥判定、命中效果與底部 R2–R12 隨機數字；抽到重洗牌時完成當次抽牌後重洗全副牌。'
  },
  '1.2.3': {
    title: '1.2.3 單位算子、具名火力組與兵力階',
    body: '指揮部（1.2.3B）、前進觀測員（1.2.3C）與傳令兵（1.2.3I）正面無火力量與射程，須翻至反面「具名火力組（Named Fire Team）」才可投射基本火力或集中火力（4.2.3j），並可重整翻回正面（4.2.3f）。'
  },
  '1.2.3F': {
    title: '1.2.3F 有限行動小組（LAT）',
    body: '含癱瘓組、擔架組、通用／具名火力組（均為新兵）與突擊組（一般）；除突擊組外，移至鄰牌僅能前往集結區或己方佔據且無火力量之牌（4.2.5），且可接受任意排指揮部下令（4.1）。'
  },
  '1.2.3G': {
    title: '1.2.3G 傷亡人員不計入堆疊與牌狀態',
    body: '傷亡人員代表 1–3 階陣亡或重傷士兵，等待後送或被俘；傷亡人員不屬於單位，不計入地形牌 16 階或掩蔽容量上限，判定無人牌與已肅清牌時亦完全忽略。'
  },
  '1.2.4': {
    title: '1.2.4 遊戲標記',
    body: '包含潛在接敵（PC A/B/C）、主要射向（PDF）、火力量（VOF S/A/H/P 及來襲）、掩蔽與野戰工事、狀態（受壓制、暴露、未發現）、彈藥與直升機／車輛狀態標記。'
  },
  '1.2.5': {
    title: '1.2.5 指揮展示板與置放格（1.2.5C）',
    body: '記錄回合、階段與各指揮部可用／保留命令點，並設有裝備格、俘虜格（含看守兵力）與傷亡／後送置放格。'
  },
  '1.2.6': {
    title: '1.2.6 術語表：轉換、重組與卡牌狀態',
    body: '「轉換」將算子換為有限行動小組（4.2.3b–e）；「重組」將小組或單位重新組合成已移出遊戲之班或指揮部（4.2.3i / 6.5.2）。卡牌狀態分為：無人牌（無存活單位且無 PC）、有人牌、已肅清牌（曾有 PC，現無 PC 且無存活敵軍，忽略傷亡與 VOF）與已控制牌（已肅清且有存活友軍佔據）。'
  },
  '1.2.7': {
    title: '1.2.7 隨機數字產生器（R#）',
    body: '需要 1 至 N 的隨機數或於同等優先選項間抉擇時，抽 1 張行動牌查看底部隨機數字列對應欄位（R2–R12）讀取結果。'
  },
  '2': {
    title: '2.0–2.9 任務準備（Mission Preparation）',
    body: '涵蓋戰役與任務類型選擇（2.1）、地圖與丘陵／PC／行動牌組設置（2.2）、連隊任務編組與配屬排級指揮及信號煙火預設（2.3）、戰術管制標記 LOD/PL/LOA/MLR/COP（2.4）、主要與突擊集結區（2.5）、戰鬥巡邏設置與跨次準備（2.6）、空中／兩棲突擊規劃（2.7）與行動牌組五大分區讀法（2.8）。'
  },
  '2.0': {
    title: '2.0 任務準備總覽',
    body: '開戰前須依任務書完成連隊與配屬部隊編組、分配裝備與預設信號煙火指示、排列地形牌與戰術管制標記，並洗混 51 張行動牌組。'
  },
  '2.1': {
    title: '2.1 選擇戰役與任務類型（2.1.1）',
    body: '任務分為進攻任務、防禦任務與戰鬥巡邏三種基本類型；若任務書專用規則與系列規則看似矛盾，一律以任務書為準。'
  },
  '2.2': {
    title: '2.2 設置地圖、丘陵疊放與初始標記（2.2.1–2.2.2）',
    body: '依直欄與橫列排列地形牌（集結區須使用其他戰役牌背），翻出丘陵牌時再抽地形牌疊於其上增加一層高度；所有任務開始時活動程度均為「未接敵」，進攻與巡邏於設置時放 PC，防禦則於敵軍活動步驟放 PC。'
  },
  '2.2.3': {
    title: '2.2.3 洗混行動牌組與重洗牌規則',
    body: '即使提早抽到所需圖示，仍須抽滿指定張數以維持機率分布；抽到重洗牌時不計入本次要求張數，先抽滿本次張數後再將全副 51 張連同重洗牌一起洗混。'
  },
  '2.3': {
    title: '2.3 編組連隊、配屬部隊與信號預設（2.3.1–2.3.5）',
    body: '開戰前可將配屬部隊（預設一般級，不累積戰役經驗・2.3.2）與尚未隸屬排之連屬武器／車輛指派給特定排指揮部（2.3.3，開戰後鎖定不得改派），並預先指定信號煙火指示（2.3.4，開戰後不得更改）。'
  },
  '2.3.2': {
    title: '2.3.2–2.3.3 任務編組與排級指揮鎖定',
    body: '配屬部隊與連屬武器／吉普車可於任務設置階段分配給各排指揮部，整場任務均視為該排一部分且不得中途改派；未指派給排的單位由連指揮部與連部幕僚指揮。'
  },
  '2.3.4': {
    title: '2.3.4 分配裝備與預設信號煙火指示',
    body: '信號煙火的戰術指示必須在任務開始前設定完成，開戰後不得更改；戰鬥中施放信號煙火（4.2.1c / 4.4.1）即觸發預先指定的協調行動。'
  },
  '2.4': {
    title: '2.4 戰術參考點與戰術管制標記（2.4.1）',
    body: '劃定作戰區（AO）：進攻任務使用出發線（LOD）、最多 2 條階段線（PL）、左右邊界、前進界限（LOA）及目標／攻擊位置（2.4.1A）；防禦任務使用主抵抗線（MLR）與戰鬥前哨（COP，2.4.1B）；巡邏使用主抵抗線、目標與路線點（2.4.1C）。'
  },
  '2.4.1': {
    title: '2.4.1A/B 邊界、前進界限與主抵抗線限制',
    body: '進攻時友軍絕不可跨越左右邊界與前進界限（敵軍可在界外出現與移動，友軍可越界射擊但不可越界移動）；防禦時友軍除往返戰鬥前哨（COP，限單一排）或由突擊組向前偵察 1 列外，不得跨越主抵抗線（MLR）。'
  },
  '2.5': {
    title: '2.5 主要集結區與突擊集結區（2.5A / 2.5B）',
    body: '集結區無堆疊上限，區內單位不得射擊、呼叫地圖外火力或發現敵軍，也不會受射擊。主要集結區（2.5A）牌間移動不標記暴露，區內互有視線與電話連接，並與第 1 列相鄰牌具無線電視線與電話連接；突擊集結區（2.5B）不鄰接地圖且無任何視線進出。'
  },
  '2.6': {
    title: '2.6 戰鬥巡邏設置、目標與跨次準備（2.6.1–2.6.3）',
    body: '單一排可配屬武器組、觀測員與幕僚執行巡邏；駐守工事或戰鬥前哨（不放 PC）的其他單位不可主動移動，但其指揮部仍抽命令點以火力支援（2.6.1）。目標與路線點只需任一單位到過（2.6.2）；同地圖跨次巡邏間放置新 PC 並依 3.9 清理暫時標記（2.6.3）。'
  },
  '2.7': {
    title: '2.7 空中／兩棲突擊規劃',
    body: '搭乘直升機或兩棲登陸車進場的任務，須在任務開始前擬定各波機位／載具裝載與抵達順序（詳見第 11 節）。'
  },
  '2.8': {
    title: '2.8 認識行動牌組五大分區（2.8.1–2.8.5）',
    body: '(2.8.1) 命令區：鋼盔啟動點／星形主動點；(2.8.2) 行動嘗試區：接敵、掩蔽、重整、準星、滲透、榴彈、單／三爆、落短彈、HQ、AT 與卡彈（卡彈不計發現成功）；(2.8.3) 戰鬥判定區：−4..+6 對應 HIT/PIN/MISS；(2.8.4) 命中效果區：老／般／新轉換碼；(2.8.5) 底部 R# 隨機數字區。'
  },
  '2.9': {
    title: '2.9 開始遊戲與規則架構',
    body: '完成單位部署、任務紀錄表與洗牌後，嚴格依第 3 節回合流程執行任務。'
  },
  '2–6': {
    title: '§2–§6 核心規則總覽',
    body: '涵蓋《Fields of Fire Deluxe》第三版核心流程：§2 配件與地形卡、§3 回合順序、§4 指揮與命令點（移動、通訊、煙霧與掩蔽）、§5 潛在接敵（PC）與敵軍配置、§6 射擊、火力量（VOF）與戰鬥結算。'
  },
  '3': {
    title: '3.0–3.9 詳細回合流程（Sequence of Play）',
    body: '每回合嚴格依序執行：3.1 己方上級事件 →（防禦先 3.2 敵軍活動／進攻與巡邏先 3.3 己方指揮，再 3.4 敵軍活動）→ 3.5 雙方俘虜與撤退 → 3.6 反戰車戰鬥與車輛移動 → 3.7 雙方戰鬥（火力更新、PC 判定、壓制恢復、同時戰鬥效果）→ 3.8 清理階段。即使已控制目標仍須進行至最後回合結束（3.0）；未達目標可依 3.9 十四步程序重試。'
  },
  '3.0': {
    title: '3.0 整體原則與回合終止條件',
    body: '除 3.7.4 戰鬥效果視為同時發生外，地圖任何變化均立即更新火力量、主要射向（6.2）與活動程度（8.1）。即使提早控制目標，任務也必須到最後一回合結束才算完成。'
  },
  '3.1': {
    title: '3.1 己方上級指揮部事件階段（自第 2 回合起）',
    body: '抽 1 張行動牌；若出現 HQ 無線電圖示，再抽 1 張牌以隨機數字查己方上級事件表並強制執行；若無法執行則不重抽，本回無事件。第 1 回合略過。'
  },
  '3.2': {
    title: '3.2 防禦任務：敵軍活動階段（3.2.1–3.2.2）',
    body: '防禦任務先於己方指揮執行：(3.2.1) 第 2 回合起抽牌檢查敵方 HQ 事件（因事件進場或行動之敵軍不在 3.2.2 重複檢定）；(3.2.2) 依任務放置 PC，並以隨機牌序依優先表檢定敵軍。'
  },
  '3.3': {
    title: '3.3 己方指揮階段（3.3.1 啟動與 3.3.2 主動）',
    body: '先執行 3.3.1 啟動步驟（營部 → 連部 → 受連部啟動之排部／幕僚），再執行 3.3.2 主動行動步驟（未啟動之連部／排部／幕僚 → 一般主動行動）。各部須在自身時段使用或依上限保留命令點。'
  },
  '3.3.1': {
    title: '3.3.1 啟動步驟（3.3.1a–c）',
    body: '(a) 營部在場固定得最高命令點（日間 6／受限能見度 4）且不保留；不在場則啟動連部。(b) 受啟動連部抽鋼盔數字（修正後最少 1 點），可花 1 點啟動通訊內下屬。(c) 受啟動之排部／幕僚抽鋼盔數字（最少 1 點）。'
  },
  '3.3.2': {
    title: '3.3.2 主動行動步驟（3.3.2a–d）',
    body: '(a/b) 未在 3.3.1 被啟動之連部與排部抽星形主動數字；(c) 未被啟動之連部幕僚不抽牌直接得固定 1 點；(d) 一般主動行動抽 1 張牌取未修正星形數字（單一排任務減半捨去，不能保留）。'
  },
  '3.3.2d': {
    title: '3.3.2d 一般主動行動時段',
    body: '抽 1 張行動牌，將未經修正的主動行動命令點用於任意單位；若為單一排任務，先將點數減半並無條件捨去小數。一般主動點不能保留。'
  },
  '3.4': {
    title: '3.4 進攻任務／戰鬥巡邏：敵軍活動階段',
    body: '依序進行：3.4.1 敵方上級指揮部事件步驟（第 2 回合起）與 3.4.2 敵軍活動檢定步驟。'
  },
  '3.4.1': {
    title: '3.4.1 敵方上級指揮部事件步驟（第 2 回合起）',
    body: '抽 1 張行動牌；若有 HQ 圖示則查敵方上級事件表（無法執行則不重抽）。因事件放上地圖或執行／嘗試行動之敵軍，不在 3.4.2 再作活動檢定。'
  },
  '3.4.2': {
    title: '3.4.2 敵軍活動檢定步驟',
    body: '所有正朝沒有有效目標（非傷亡單位）的牌射擊之敵軍停火並依 6.1.1 改向其他目標開火；接著以隨機牌序，在每張牌上依優先表逐一檢定未受 3.4.1 影響之敵軍。'
  },
  '3.5': {
    title: '3.5 雙方俘虜與撤退階段（3.5.1–3.5.2）',
    body: '(3.5.1 俘虜) 無友軍陪同之癱瘓／擔架組遭同牌未壓制步兵俘虜（派 1 階看守離場；不收俘虜則轉傷亡）；無人牌或己方牌上敵傷亡自動被俘（MLR 前方無人牌除外）。(3.5.2 撤退) 受火力量影響、未壓制且未暴露之癱瘓組與攜帶傷亡之擔架組（無傷亡之擔架組不撤退）優先退往無火力／最佳掩蔽鄰牌並標暴露（可暫超堆疊上限）；敵軍自己方邊緣退離地圖即移出遊戲。'
  },
  '3.6': {
    title: '3.6 反戰車戰鬥與車輛移動階段',
    body: '已啟動單位執行車輛移動與反戰車戰鬥（4.2.1i）；若雙方皆有已啟動單位則交替行動（進攻與巡邏由玩家先行，防禦由敵軍先行），完成後翻轉啟動標記。'
  },
  '3.7': {
    title: '3.7 雙方戰鬥階段（3.7.1–3.7.4）',
    body: '依序執行：3.7.1 火力任務更新 → 3.7.2 潛在接敵判定 → 3.7.3 壓制恢復 → 3.7.4 戰鬥效果步驟（同時結算）。'
  },
  '3.7.1': {
    title: '3.7.1 火力任務更新步驟',
    body: '移除現有的來襲砲火（Incoming!）與空襲（Air Strike!）火力量標記，再將待生效（Pending）標記翻至生效面，並立即更新活動程度。'
  },
  '3.7.2': {
    title: '3.7.2 潛在接敵判定步驟',
    body: '對每張同時有 PC 標記與己方單位的牌依 8.2 判定 PC，移除該 PC 並立即更新目前活動程度後，再處理下一張牌。'
  },
  '3.7.3': {
    title: '3.7.3 壓制恢復步驟',
    body: '若車輛或步兵單位未受任何火力量標記影響，自動移除其壓制標記；注意地雷不論是否已觸發，都算火力量標記！'
  },
  '3.7.4': {
    title: '3.7.4 戰鬥效果步驟',
    body: '所有效果視為同時發生（清理階段前不更新 PDF 或 VOF）：先解決火焰噴射器（7.14），再計算 NCM（6.4）抽牌判定 HIT/PIN/MISS，命中時再抽牌查經驗命中效果（6.4.3），並扣除射擊單位彈藥（7.18）。'
  },
  '3.8': {
    title: '3.8 清理階段',
    body: '移除信號煙火、煙霧、照明、暴露、已移動／射擊、集中火力、詭雷、榴彈與榴彈未命中標記（來襲砲火留至下回 3.7.1）；從後送點／集結區撤離傷亡（5.1.7）；無目標敵火停火重瞄；防禦移除未結算 PC；地雷翻回 Draw 面、移除非車輛狙擊標記；更新 VOF/PDF 與活動程度並推進回合。'
  },
  '3.9': {
    title: '3.9 重試任務（十四步程序）',
    body: '(1) 結算前次 XP（同牌不重複計分）；(2) 具名火力組翻回正面；(3–4) 以場上小組（皆視同新兵，不含押俘離場者）重組班／指揮部／連屬武器（0 階重組指揮部／幕僚鎖定新兵），剩餘小組轉火力組；(5) 友軍重部署至已控制牌既有掩蔽下；(6–10) 移除傷亡與敵癱瘓／擔架組，保留已發現掩蔽与地雷，敵軍入最佳掩蔽，燃燒殘骸翻一般殘骸，移除壓制／PDF／VOF；(11–14) 清保留命令、補滿彈藥與火力任務（可調整階段線）、回第 1 回合重新開始（不加新 PC，保留未發現狀態）。'
  },
  '4': {
    title: '4.0–4.4 指揮與管制總覽（Command & Control）',
    body: '本遊戲核心機制為各級指揮部取得命令點並花費於四類行動（4.2）：指揮與管制（4.2.1）、移動與滲透（4.2.2）、重整（4.2.3）及戰鬥行動（4.2.4）。發起者須與受令者保持通信（4.3：目視／口令、傳令兵、野戰電話或無線電），並受指揮參考表層級與受壓制／有限行動小組限制（4.2.5）約束。'
  },
  '4.0': {
    title: '4.0 指揮與管制與配屬原則',
    body: '任務開始時可將單位配屬給特定排指揮部（2.3）；未配屬排指揮部的連隊單位由連指揮部或幕僚下令；有限行動小組不隸屬任何排，可接受任意指揮部或幕僚的命令。'
  },
  '4.1': {
    title: '4.1 命令點與指揮參考表',
    body: '營指揮部可啟動連指揮部並命令任何單位；連指揮部可啟動連幕僚與所有下屬指揮部，並命令除上級指揮部外任何單位；副官（XO）可命令除上級與連部外任何單位；1st Sgt 可命令除上級、連部與 XO 外任何單位；GySgt 另不可命令 1st Sgt；排／武器／戰車指揮部只能命令自身、本排所屬單位及任何有限行動小組。'
  },
  '4.1.1': {
    title: '4.1.1 己方指揮階段流程',
    body: '先執行啟動步驟（營部→連部→已啟動排部／幕僚，鋼盔大數字修正後保底 1 點），再執行主動行動步驟（未啟動連部→未啟動排部抽星形小數字最低 0 點→未啟動連幕僚固定 1 點不抽牌→一般主動星形點單排減半捨去且不保留）。'
  },
  '4.1.2': {
    title: '4.1.2 命令抽牌修正（Command Draw Modifiers）',
    body: '(A) 狀態：受壓制 −1、新兵 −1、老兵 +1、位於掩蔽標記或城鎮建築下 +1；(B) 最強單一火力量：輕兵器 −1、自動武器 −2、重武器／狙擊手（不論目標）／榴彈／來襲砲火／空襲 −3；(C) 目前活動等級為未接敵 +1。連幕僚主動（3.3.2c）與一般主動（3.3.2d）絕不套用修正。'
  },
  '4.1.3': {
    title: '4.1.3 命令花費上限、保留上限與指揮發起限制',
    body: '單一時段花費上限：日間 6 點、受限能見度 4 點。保留上限：新兵日間 3／受限 2；一般日間 6／受限 4；老兵日間 9／受限 6（營部不保留）。督促（4.2.1b）、重組排／連部（4.2.1d–e）、編成／派遣／解散傳令兵（4.2.1f–h）、指定新戰術管制點（4.2.1l）、嘗試重組班（4.2.3i）及執行 FPF／FPL（4.2.4m），即使在一般主動時段仍須由合格指揮部／幕僚發起。'
  },
  '4.1.4': {
    title: '4.1.4 戰鬥命中對指揮部與幕僚的影響',
    body: '指揮部或幕僚若轉為擔架組、癱瘓組或傷亡人員，立即失去全部保留命令點；若翻至具名火力組面，保留命令點但在重整翻回正面之前只能命令自己，且不能被上級啟動（僅能走主動行動時段）。傷亡或轉小組的指揮部可在任務中重組，幕僚則不能（6.5.2）。'
  },
  '4.2': {
    title: '4.2 行動選單與 0 張抽牌澄清',
    body: '除牌內移動（4.2.2f）外，同一單位每時段每種行動最多執行一次。移動與戰鬥嘗試依受令者經驗修正抽牌數，重整嘗試依發起者經驗修正（老兵 +1、新兵 −1）；除發現敵軍（保底 1 張）外，其他嘗試無最低抽牌數，若修正後降至 0 張即不可嘗試該行動！排級行動中各單位依自身經驗分別抽牌。'
  },
  '4.2.1': {
    title: '4.2.1 指揮與管制行動（皆為自動執行）',
    body: '包含：(a) 啟動下屬指揮部／幕僚；(b) 督促（嘗試失敗後限一次花 1 點再抽 1 張）；(c) 施放信號煙火；(d–e) 重組排／連指揮部；(f–h) 編成／派遣／解散傳令兵（上限 2 枚）；(i) 啟動反戰車與車輛；(j) 切換無線電／電話通信網；(k) 修復同牌切斷電話線；(l) 指定新戰術管制點（CCP／LZ／TRP）。'
  },
  '4.2.1b': {
    title: '4.2.1b 督促（Urge，成本 1 點・自動）',
    body: '任意指揮部或幕僚可對剛剛嘗試行動失敗且保持通信的單位花費 1 點命令（即使在一般主動時段仍須由指揮部／幕僚發起），每次嘗試失敗後最多宣告一次，額外再抽 1 張行動牌判定是否成功。'
  },
  '4.2.2': {
    title: '4.2.2 移動行動（依受令者經驗修正）',
    body: '包含：(a) 移至相鄰牌（1 點）；(b) 全排移至相鄰牌（2 點，排指揮部發起）；(c) 嘗試滲透至相鄰牌（1 點，起終點至少一牌有火力量，無三腳架／非 H，成功不暴露，失敗改一般移動暴露）；(d) 嘗試全排滲透（2 點）；(e) 嘗試尋找掩蔽；(f) 牌內移動（進出掩蔽，可多次執行並標暴露）；(g) 嘗試牌內滲透（非城鎮牌）；(h) 拾取、裝卸與登車。'
  },
  '4.2.2a': {
    title: '4.2.2a 移至相鄰牌（成本 1 點）',
    body: '花費 1 點命令將未暴露單位移至相鄰地形牌並標記暴露；若目的牌有既有掩蔽可置於其下。若從戰壕、掩體或碉堡移入相鄰牌的戰壕、掩體或碉堡（5.1.2），或經城鎮相連建築移動（13.7），或於主要集結區牌間移動（2.5A），皆不標記暴露。'
  },
  '4.2.2e': {
    title: '4.2.2e 嘗試尋找掩蔽（成本 1 點）',
    body: '花費 1 點命令，依地形牌印製的掩蔽抽牌數（受令者老兵 +1、新兵 −1；降至 0 張則不可嘗試）抽行動牌找 Cover 圖示；抽到即置於新掩蔽標記下並標為暴露，失敗無事發生。'
  },
  '4.2.3': {
    title: '4.2.3 重整行動（依發起者經驗修正）',
    body: '包含：(a) 嘗試移除壓制；(b–d) 癱瘓→擔架→火力→突擊組重整（無火力量時自動成功，有火力量時抽 2±發起者經驗找 Rally）；(e) 突擊組自動轉火力組；(f) 具名火力組翻回正面（無火力量自動）；(g) 3–4 階班或 2 階武器組分離小組；(h) 合併同牌小組補充班兵力；(i) 2–4 個小組嘗試重組班；(j) 翻至具名火力組面。'
  },
  '4.2.3a': {
    title: '4.2.3a 嘗試移除壓制標記（成本 1 點）',
    body: '消耗 1 點命令。受令者所在牌無火力量標記時自動成功移除壓制；若有火力量標記，則抽 2（± 發起者經驗修正）張行動牌找 Rally 圖示。依 4.3.1 例外，未壓制同區域指揮部可用目視／口令向受壓制單位下達此命令及後續督促。'
  },
  '4.2.4': {
    title: '4.2.4 戰鬥行動（依受令者經驗修正）',
    body: '包含：(a) 嘗試發現敵軍（保底 1 張）；(b–c) 單一／全排集中火力（2 點）；(d, h) 單一／全排榴彈攻擊（2 點）；(e–f) 投擲／安放爆破裝藥；(g) 火焰噴射器攻擊；(i) 呼叫地圖外火力／空襲；(j) 2 階以上迫擊砲地圖內間接火力；(k) 停火（不受指揮鏈限制，傳達同牌全體友軍）；(l) 轉移火力（可對無人牌，不可對未發現敵軍牌）；(m) 連指揮部執行 FPF／FPL。'
  },
  '4.2.5': {
    title: '4.2.5 受壓制與有限行動小組的限制',
    body: '受壓制狀態優先於小組限制：基本火力量降為受壓制 +2、防禦 NCM +1、不能用目視／口令通信（除移除壓制外），僅能移往集結區或無火力己方佔據牌（須先丟下攜帶物）、尋找掩蔽、牌內移動與嘗試移除壓制，不可執行戰鬥行動。癱瘓組、擔架組與火力組移往鄰牌亦僅限集結區或無火力己方佔據牌；突擊組（一般級）則可自由移往鄰牌與作戰。'
  },
  '4.3': {
    title: '4.3 通信系統總覽（Communications）',
    body: '發起命令者必須能透過目視／口令（4.3.1）、傳令兵（4.3.2）、野戰電話（4.3.4）或無線電（4.3.5）與受令者通信。各通信器材僅在指定通信網（4.3.3）運作。'
  },
  '4.3.1': {
    title: '4.3.1 目視／口令通信（Visual / Verbal）',
    body: '雙方都必須未受壓制，且位於同一張牌的同一區域（同在掩蔽標記下、同在掩蔽外，或同城鎮建築區域）才能以目視／口令通信。例外：可用目視／口令向受壓制單位下達「嘗試移除壓制標記」及隨後的「督促」。下達停火或轉移火力後自動傳達同牌全體單位（含受壓制者）。'
  },
  '4.3.2': {
    title: '4.3.2 傳令兵（Runners，上限 2 枚）',
    body: '連指揮部可花 1 點編成一般級傳令兵置入連部裝備格（4.2.1f），再花 1 點派遣至目標排部／幕僚同牌並標記暴露（4.2.1g）。若傳令兵於戰鬥階段未被命中或壓制，下回合連部時段自動啟動仍在原處且處於指揮面的該下屬，並自動返回連部格。連指揮部傷亡時，裝備格內傳令兵保留給重組後的連指揮部。'
  },
  '4.3.3': {
    title: '4.3.3 五大通信網（Communication Nets）',
    body: '(1) 連戰術網 CO TAC：以連指揮部為樞紐連接幕僚與各排長（前進觀測員與團幕僚不可使用，電話線不必連集結區）；(2) 營戰術網 BN TAC：連接連部與營部（電話須連集結區，斷訊則連部不被啟動）；(3–5) 砲兵 ARTY FD、迫擊砲 MTR FD、空管 AIR CTL 專用網（電話均須連集結區）。可花 1 點切換同型器材通信網（4.2.1j）。'
  },
  '4.3.4': {
    title: '4.3.4 野戰電話與電話線損害',
    body: '可跨牌、跨掩蔽區域或對受壓制單位通信；連戰術網須連通連部電話，其他網須連通集結區（集結區內建線路，電話算子本身亦延伸線路）。配有電話線單位離開牌時可免費自動留下電話線。戰鬥階段受來襲砲火／空襲有 1/2（R2=1）機率斷線；牌上有正常敵軍而無正常友軍有 2/3（R3≤2）機率被切斷（可依 4.2.1k 修復）。持有者陣亡時有 1/2 機率摧毀電話，否則遺落原地可拾取。'
  },
  '4.3.5': {
    title: '4.3.5 無線電分級（早期手持／背負車載／先進班用）',
    body: '(A) 早期手持無線電（如 SCR536）：僅限視線內（視同日間並忽略煙霧），且在掩蔽標記下完全不能運作；(B) 車載／背負 VHF-FM（如 SCR300、PRC25、PRC77）：全地圖內外同網互通；(C) 先進手持班用無線電（ICOM、PRR）：同牌或鄰牌各班可與排指揮部通信；(D) 戰鬥損毀檢定（1/2 摧毀，否則遺落）。'
  },
  '4.3.5A': {
    title: '4.3.5A 早期手持無線電（SCR536）',
    body: '二戰與韓戰連戰術網使用之早期手持無線電：雙方之間必須具備日間視線（忽略煙霧與夜間修正），且任何一方處於掩蔽標記下時完全無法透過 SCR536 通信（除非另有野戰電話線連通）。'
  },
  '4.3.5B': {
    title: '4.3.5B 車載與背負式無線電（SCR300／PRC25／PRC77）',
    body: '高功率 VHF-FM 背負式與車載無線電可在全地圖內外（含掩蔽標記下與跨地形阻隔）與同一通信網內的所有同型無線電互通。'
  },
  '4.3.5C': {
    title: '4.3.5C 先進手持班用無線電（ICOM／PRR）',
    body: '現代任務配發班用個人無線電時，同一排的步兵班位於排指揮部同牌或相鄰牌時（含不同掩蔽區域），可直接透過班用無線電接受該排指揮部命令。'
  },
  '4.3.5D': {
    title: '4.3.5D 無線電戰鬥損毀與遺落拾取',
    body: '攜帶無線電的單位失去最後一階兵力成為傷亡時，抽 1 張牌看 R2：1 為無線電損毀移除；2 為遺落於該牌（放置「遺落通信機」），同牌未壓制友軍可花 1 點依 4.2.2h 拾取並標記暴露。'
  },
  '4.4': {
    title: '4.4 信號煙火（Pyrotechnics：信號、照明、遮蔽）',
    body: '煙火皆為一次性裝備（4.2.1c 施放）：空中裝置可置於施放者所在牌或任一相鄰牌；非空中裝置僅能置於施放者所在牌（城鎮戰依 13.9 例外）。'
  },
  '4.4.1': {
    title: '4.4.1 信號裝置與任務信號表',
    body: '有色信號彈（空中：RSP/GSP/RSC/GSC）全場無視線限制皆可見；有色煙霧（非空中：紅／綠／黃／紫）不影響戰鬥視線，須對該高度具一般視線且月光 +2 夜間不可作信號。可觸發任務紀錄表預設信號行動：停火 CF、跨越階段線 XPL#、移入／滲透主次目標 M2PO/InfAP2PO/M2SO、移向信號 M2S、防禦連部 FPF/FPL、巡邏移入路線點 M2RP#。'
  },
  '4.4.2': {
    title: '4.4.2 照明裝置（手持、迫砲、砲兵與空投）',
    body: '包含手持照明彈（空中，置於本牌或鄰牌）、砲兵／迫擊砲照明火力任務（7.16.2E）與砲艇機照明（10.8.7），用於夜間任務抵銷黑暗能見度修正（詳見 9.2）。'
  },
  '4.4.3': {
    title: '4.4.3 遮蔽裝置：HC 煙霧、白磷（WP）與 CS 催淚瓦斯',
    body: 'HC 與白磷煙霧阻擋全高度跨牌視線，煙霧牌內單位不能向牌外射擊但仍可牌內射擊（5.4）。白磷亦可用榴彈攻擊（4.2.4d）投擲兼具殺傷與遮蔽（成功目標不享煙霧掩蔽）。CS 瓦斯提供 +1 防禦修正並阻擋視線：撤退步驟（3.5.2）中，牌上無防毒面具的正常步兵立即轉為火力組並以 2/3（R3≤2）機率撤往敵視線外／最高掩蔽鄰牌標暴露（未撤退或已暴露者受壓制）；無面具車輛自動受壓制。配 40mm 榴彈發射器之班可免抽牌向鄰牌施放 CS。'
  },
  '5': {
    title: '§5 潛在接敵（PC）與敵軍配置',
    body: '當友軍進入或接近含有潛在接敵標記（PC A/B/C）的地形卡，於雙方戰鬥階段依目前敵軍活動程度抽取對應張數的行動牌。若出現接敵圖示，則依任務書的敵軍配置表抽出組合並部署敵軍與標記。'
  },
  '6': {
    title: '§6 射擊與雙方戰鬥',
    body: '所有具視線且符合開火條件的單位會建立主要射向（PDF）並對目標牌施加火力量（VOF：S 輕兵器、A 自動武器、H 重武器）。雙方戰鬥階段依序抽行動牌並套用地形掩蔽、暴露（−2）與壓制修正，結算 HIT、PIN 或 MISS。'
  },
  '6.1': {
    title: '§6.1 自動開火與更新射向',
    body: '當單位發現敵軍且符合射擊條件時會自動開火，不需花費命令點。系統直接為其標記主要射向（PDF）並對目標牌施加對應火力量（VOF），於戰鬥階段自動結算。'
  },
  '6.4': {
    title: '6.4 戰鬥判定與淨戰鬥修正值（NCM）',
    body: 'NCM = 影響該單位的最佳（最低）火力量 + 火力量修正（集中火力 −1、交叉火力 −1、榴彈未命中 −1、爆破未命中 −2）+ 能見度修正 + 防守狀態／地形與掩蔽修正（範圍 −4 至 +6）。所有戰鬥同時結算（6.4.1）；MISS 會解除已受壓制單位的壓制（6.4.2A）；HIT 則再抽一張牌依經驗等級讀取 C/P/L/F/A 命中效果並壓制倖存者（6.4.3）。'
  },
  '7': {
    title: '7.0 武器與火力支援',
    body: '涵蓋輕武器（7.1）、三腳架機槍（7.2）、迫擊砲直／間接瞄準（7.3）、火箭與無後座力砲（7.4）、地雷（7.9）、榴彈攻擊與免費反擊（7.10）、集中火力（7.11）、卡彈（7.12）、爆破包（7.13）、火焰噴射器（7.14）、狙擊手（7.15）、間接火力任務與落短彈（7.16）及彈藥管理（7.18）。'
  },
  '7.1': {
    title: '7.1 輕武器與 A/S 火力量',
    body: '步槍與輕機槍產生 S（0）火力量；配備突擊步槍／衝鋒槍的 A/S 單位在同牌（零距離）使用 A（−1），其他距離使用 S（0）。'
  },
  '7.2.1': {
    title: '7.2.1 三腳架機槍',
    body: '三腳架機槍具掠射、超越射擊與建立 FPL 能力；嘗試集中火力時多抽 1 張牌（7.11），但處於暴露狀態時完全不能射擊，且不可滲透移動。'
  },
  '7.2.4': {
    title: '7.2.4 最終防護射線（FPL）',
    body: '防禦任務中三腳架機槍可設定對角線 FPL；由連指揮部下令啟動後，對射線上所有牌施加 H（−3）火力量（忽略能見度限制），每回合消耗 2 點彈藥。'
  },
  '7.3.1': {
    title: '7.3.1 迫擊砲射擊限制',
    body: '迫擊砲不能在零距離（同牌）射擊、不能從建築／掩體／洞穴／碉堡或樹林／叢林內射擊，且暴露時完全不能射擊；但可越過己方占據牌射擊。'
  },
  '7.3.2': {
    title: '7.3.2 迫擊砲直接與間接瞄準',
    body: '多階迫擊砲分隊與合格指揮部保持通信且指揮部看見目標時，可受命執行間接瞄準：無須抽牌，直接在射程內目標牌放置重武器火力量（−3，地形效果視同來襲砲火），消耗 1 點彈藥並於清理階段移除。'
  },
  '7.4': {
    title: '7.4 火箭發射器與無後座力砲',
    body: '巴祖卡與無後座力砲不能從建築、掩體、洞穴或碉堡內射擊；H 級重型無後座力砲暴露時不能射擊。'
  },
  '7.9.1': {
    title: '7.9.1 地雷（Mines）',
    body: '任何步兵或車輛進入地雷牌時抽 3 張行動牌，任一牌出現爆炸圖示即被命中（本回合不可再移動，並於戰鬥效果步驟承受地雷攻擊）。不受能見度影響。'
  },
  '7.9.2': {
    title: '7.9.2 闊刀地雷（Claymore）',
    body: '對同牌指定敵軍施加 −4 火力量攻擊（不受能見度影響），清理階段移除。'
  },
  '7.10': {
    title: '7.10 榴彈攻擊（Grenade Attack）',
    body: '抽 2 張牌（依經驗修正）：1 張榴彈圖示放置 −4 榴彈火力量（可累加、忽略能見度）；2 張以上達成致命命中（7.10.3，剝奪掩蔽或 −8）；失敗則放「榴彈未命中 −1」（7.10.4）。同牌正常敵軍會自動免費榴彈反擊（7.10.5）。同牌手榴彈不耗彈藥，遠距 G! 消耗 1 點彈藥。'
  },
  '7.11': {
    title: '7.11 集中火力攻擊（Concentrate Fire）',
    body: '抽 2 張牌（依經驗修正，三腳架機槍 +1 張）：出現 1 張準星放置「集中火力 −1」（須計彈藥者扣 1 點彈藥）；2 張以上準星達成致命命中（剝奪掩蔽或 −2）；失敗無副作用。'
  },
  '7.12': {
    title: '7.12 卡彈（Malfunction）',
    body: 'A、G!、H 武器組或機槍班在嘗試集中火力或遠距榴彈時若抽到卡彈圖示，抵銷該次所有成功牌，並將該武器組降轉為通用火力組（越戰榴彈發射器班免疫）。'
  },
  '7.13': {
    title: '7.13 爆破包攻擊（Demolition Charge）',
    body: '牌上無火力量時直接安放必中；有火力量時須投擲抽牌（失敗放「爆破未命中 −2」）。命中後於戰鬥步驟將目標掩蔽內敵軍全數轉為傷亡，並將掩體／碉堡炸毀降為散兵坑。'
  },
  '7.14': {
    title: '7.14 火焰噴射器攻擊（Flamethrower）',
    body: '無須抽牌直接命中（消耗 1 發燃料），於一般戰鬥前自動命中目標、摧毀掩體／碉堡，並將倖存敵軍逼出掩蔽標記暴露。不可從建築或掩體／碉堡內部發射。'
  },
  '7.15': {
    title: '7.15 狙擊手（Sniper）',
    body: '對目標牌同時放置輕武器（0）與單一目標狙擊（−3，優先選暴露單位）；且狙擊目標牌上的指揮部與幕僚抽取啟動命令時承受 −3 懲罰。'
  },
  '7.16': {
    title: '7.16 間接火力任務（Indirect Fire Missions）',
    body: '觀測員抽行動牌檢查爆炸圖示（有校射目標 +1 張，7.16.5）：成功放「待發」標記並於戰鬥階段翻為「來襲」生效（忽略能見度）；抽到三連爆可波及兩張鄰牌（營級任務 7.16.2B）；抽到 Short 則優先觸發落短彈偏差（7.16.4）。'
  },
  '7.16.2': {
    title: '7.16.2 火力任務種類（HE / 營級 / WP / FPF / 照明 / 空襲）',
    body: '包含高爆彈、三連爆營級任務、可攻擊未發現敵軍的白磷煙霧（WP）、防禦最終防護射擊（FPF）、夜間照明與需標示目標的空襲。'
  },
  '7.17': {
    title: '7.17 白磷煙霧與 CS 氣體',
    body: '白磷兼具爆炸火力量與煙霧遮蔽效果，並可用於標示空襲目標或攻擊未發現敵軍所在牌。'
  },
  '7.18': {
    title: '7.18 彈藥消耗、耗盡與補給',
    body: '機槍、迫砲、無後座力砲、火箭與戰車射擊消耗彈藥（7.18.4）。耗盡時戰車撤離退場（7.18.1G），1 階武器組翻至火力組面，多階單位放彈藥耗盡標記降為 S 火力量（7.18.2）；與彈藥同牌時可花 1 點拾取補給並標記暴露（7.18.3）。'
  },
  '8.1': {
    title: '8.1 敵軍活動等級（4 階段即時變動）',
    body: '隨地圖局勢即時變動：(0) 未接敵＝場上無任何 VOF/PDF/地雷/待發標記且無已發現敵軍（兩者皆成立才降回未接敵）；(1) 接敵＝1 張有單位牌受火力影響或場上有已發現敵軍；(2) 交戰＝2 張以上有單位牌受火力影響；(3) 激烈交戰＝2 張以上受火力影響且至少 1 張敵我同牌。'
  },
  '8.2': {
    title: '8.2 潛在接敵（PC）標記與結算（8.2.4）',
    body: '依 A → B → C 順序與目前活動等級查表抽行動牌（Auto 代表自動接敵不抽牌，數字則抽該張數看有無 Contact 圖示），結算後移除 PC 並更新活動等級。防禦任務於清理階段移除未結算 PC（8.2.2）；反擊事件追加 PC 時同牌保留最高等級字母（8.2.3）。'
  },
  '8.3': {
    title: '8.3 決定敵軍接觸種類',
    body: '抽隨機數查任務接觸清單決定兵力組合、是否已被發現、是否立即放置 VOF/PDF（初始不放者於清理階段結束時開火），並記錄原 PC 字母與敵軍彈藥。'
  },
  '8.4': {
    title: '8.4 敵軍接觸位置',
    body: '依距離（8.4.1）與隨機方向（8.4.2）沿射線尋找最遠合法地形牌放置敵軍與掩蔽（8.4.3 / 8.4.6），將 VOF 置於觸發牌，並移除射線穿過之同高度中間 PC（8.4.4）。'
  },
  '8.5': {
    title: '8.5 發現敵軍（Spotting）',
    body: '友軍不能直接攻擊「未發現」敵軍；須由地圖上有視線的友軍花 1 點命令抽 2 張牌（套用發現修正表），抽到準星圖示即移除「未發現」標記。'
  },
  '8': {
    title: '§8 掩蔽、傷亡與重整',
    body: '說明單位尋找掩蔽（依地形卡「尋找掩蔽」張數抽牌）、受壓制後嘗試重整恢復、以及傷亡人員（Casualty）的紀錄、擔架組後送與兵力階數扣減規則。'
  },
  '8.6': {
    title: '8.6 敵軍活動檢查優先序',
    body: '每張卡牌先檢查有限行動小組／受壓制單位，再檢查正常狀態單位，最後檢查指揮官。從上往下查表採用第一個符合情況；若無情況適用，結果為「不行動」（本回合不再行動，但不停止射擊）。'
  },
  '8.6.2': {
    title: '8.6.2 敵軍活動檢查執行',
    body: '依敵軍狀態與防禦／進攻戰術表抽卡決定行動（不行動、移入或尋找掩蔽、重整、榴彈攻擊、後撤等）；未遭火力攻擊且看不見友軍單位時自動移除單位並放回原字母 PC 標記。'
  },
  '8.8': {
    title: '8.8 敵軍狙擊手',
    body: '未被發現且無目標時潛伏不動；已被發現且不在野戰工事／洞穴／建築內時，於活動檢查步驟後退（8.6.3），離開所有友軍視線後恢復未發現狀態。'
  },
  '8.9': {
    title: '8.9 敵軍領導者',
    body: '與正常狀態敵軍領導者同牌／目視通信的敵軍，任何行動嘗試多抽 1 張牌；領導者單獨留牌時於下次活動檢查翻至火力組面。'
  },
  '8.10': {
    title: '8.10 敵軍間接火力觀測員',
    body: '按優先順序（目標標記牌 → 友軍車輛牌 → 友軍兵力最多牌 → 最近牌）嘗試呼叫間接火力；任務耗盡後於下次活動階段移除。'
  },
  '8.13': {
    title: '8.13 敵軍狂熱（Fanatic）',
    body: '狂熱敵軍受命中時不轉為擔架組或癱瘓組：L 改視為 F（火力組），P 改視為 C（傷亡），仍照常受壓制。'
  },
  '8.14': {
    title: '8.14 敵軍人海衝鋒（Human Wave）',
    body: '人海衝鋒絕不受壓制，且所有命中結果字母一律視為 C（傷亡人員）。'
  },
  '8.15': {
    title: '8.15 俘虜與俘獲敵軍傷亡（8.15.1）',
    body: '孤立的癱瘓組或擔架組與正常敵對步兵同牌時被俘（派 1 階兵力押送離場，任務間歸隊；不收俘虜則轉傷亡）。無其他敵軍保護或由友軍占據之敵軍傷亡人員於俘虜步驟自動被俘（8.15.1，無須看守兵力）。'
  },
  '9': {
    title: '9.0 能見度總論（Visibility）',
    body: '光線（日間 +0／晨昏 +1／夜間 +2～+5）與天候（雨／霧／雪）修正累加為總能見度，直接加在戰鬥效果檢定上（愈高愈難命中）。榴彈、地圖外火力支援、間接迫砲、地雷、闊刀與詭雷忽略所有能見度修正；同牌比較最低火力量時，須先各自計入適用的能見度修正再取最低值。'
  },
  '9.0': {
    title: '9.0 能見度總論（Visibility）',
    body: '光線與天候修正累加為總能見度並直接計入戰鬥 NCM。榴彈、地圖外火力支援、地雷、闊刀與詭雷忽略能見度修正；選取最佳（最低）火力量前須先依武器來源加上各自適用的能見度修正。'
  },
  '9.1': {
    title: '9.1 受限能見度（Limited Visibility，總能見度 ≥ +2）',
    body: '當光線與天候總修正達 +2 以上時：(1) 每指揮部／幕僚本回合最多只能支出 4 點命令（正常為 6 點），且結束友軍指揮階段時保留命令點上限降為新兵 2／一般 4／老兵 6（超額立即捨棄）；(2) 最大視線縮短至相鄰牌（1 格），除非目標牌受照亮（9.2.1）或觀測者配備被動紅外線／熱像儀（9.3）。'
  },
  '9.2': {
    title: '9.2 照明（Illumination）',
    body: '手持照明（本牌 −1）、迫擊砲照明（本牌 −2／鄰牌 −1）、砲兵與空投照明（本牌 −3／鄰牌 −1）不需視線即可施放且無須待發立即生效，於整理階段移除。照明僅能抵銷光線修正（不可抵銷雨霧或煙霧），最多改善至日間（0），且多個照明來源不疊加（取最強值）。'
  },
  '9.2.1': {
    title: '9.2.1 受照亮卡牌的視線不對稱效果',
    body: '位於照亮牌外的單位可從正常視線距離（最遠 3 格）看見並射擊照亮牌上的單位；但位於照亮牌上的單位向外觀察仍受限於相鄰牌（除非看向另一張照亮牌）！例外：若天候修正 ≥ +2，任何卡牌皆不視為受照亮。'
  },
  '9.3': {
    title: '9.3 夜視裝置（Night Vision Devices）',
    body: '(9.3.1) 被動紅外線（星光夜視鏡／NVG）：無視光線全射程視線且光線修正為 0，但無法抵銷天候／煙霧，且對照亮牌無效；(9.3.2) 主動紅外線：步兵於零距離（同牌）、車輛於近距離（1 格內）忽略光線修正；(9.3.3) 熱像儀：全射程視線並忽略一切光線、天候與煙霧能見度修正。'
  },
  '10': {
    title: '10.0 車輛移動與反戰車戰鬥（Vehicles & AT Combat）',
    body: '對地面車輛（V 類）與航空器（A 類）的所有攻擊統稱反戰車戰鬥，與車輛移動於第 3.6 階段穿插交替執行（進攻／巡邏玩家先行，防禦敵方先行）。'
  },
  '10.1': {
    title: '10.1 車輛指揮、專用無線電與命令限制',
    body: '車輛排具備專用無線電網並始終與本排車輛保持通信，車輛排指揮部本身亦可作戰（10.1.1）；除吉普／卡車（10.8.1）外，車輛不可用目視／口頭通信接令。命令階段車輛僅能接受：啟動（10.4）、上下車／裝卸（10.2）、移除壓制（4.2.3a）與停火／轉移射擊（10.1.2）。'
  },
  '10.2': {
    title: '10.2 車輛運輸：上車（10.2.1）與下車（10.2.2）',
    body: '命令階段可讓同牌步兵於容量內上車並標記暴露（封閉車內乘員與外界互無視線且不受火力量影響）；下車屬車輛階段移動行動，須先結算對車輛火力量與反應射擊後，乘員才下車並標記暴露。'
  },
  '10.3': {
    title: '10.3 車輛基本火力量與彈藥消耗',
    body: '具 S/A/H 火力量的車輛自動向步兵施加基本火力量（於 3.7.4 結算）；A、H 級車輛（含受壓制者）施加基本火力量時須額外消耗 1 點彈藥，S 級則不耗主彈藥。具反戰車能力的 A/H 單位不會以基本火力量射擊純裝甲車輛牌。'
  },
  '10.4': {
    title: '10.4 啟動車輛、反戰車步兵與反戰車砲',
    body: '車輛（含受壓制車輛！）與具反戰車能力步兵須於命令階段先「啟動」放置啟動標記，才能在車輛階段主動行動；完成行動或反應射擊後翻至「已移動／射擊」面，清理階段移除。'
  },
  '10.5': {
    title: '10.5 車輛行動程序、火力量結算（10.5.3）與反應射擊（10.5.4）',
    body: '雙方交替行動：先結算所在牌非反戰車火力量（10.5.3）→ 執行移動（禁入 NO、入 SLOW 即停、忽略途經 PC，移動目標防禦 +1）／反戰車射擊／移動後射擊／集中火力（卡彈無效）／發現敵軍 → 目的牌火力量 → 未標記已移動／射擊之反戰車單位免費反應射擊（10.5.4）。'
  },
  '10.6': {
    title: '10.6 反戰車戰鬥結算、快速射擊（10.6.1）與 G! 檢定（10.6.2）',
    body: 'G! 單位須先抽 2 張（±經驗，伏擊 +1～+2）找榴彈圖示（失敗仍耗彈但不放未命中）；再以「射程射擊值＋目標防禦＋地形掩蔽＋移動並射擊＋受壓制／移動／伏擊修正＋行動牌反戰車值」查表。具快速射擊者對地面車輛打出 −4/−2/0/+2/+4 可連續追射，且反應射擊達標不標已移動／射擊！'
  },
  '10.7': {
    title: '10.7 反戰車戰鬥結果（地面車輛 V 類 vs 航空器 A 類）',
    body: '≤−1 爆燃／墜毀（換燃燒殘骸產生永久煙霧，車組與乘員全數陣亡）；0～1 擊毀／迫降（換殘骸提供 +1 掩蔽，各階轉火力組立即受命中）；2～3 撤退／受損中止（移出本場任務）；4～5 受壓制（本階段未受攻擊於階段末自動解除）／未受損中止（下回可返場）；≥6 未命中。'
  },
  '10.8': {
    title: '10.8 車輛與航空器特殊規則（10.8.1–10.8.8）',
    body: '(10.8.1/10.8.8) 吉普無車組需乘員駕駛、卡車無無線電，乘員可車上射擊亦受步兵火力；(10.8.2) 戰車載人時不可射擊，遭爆燃／擊毀／壓制時乘員自動受命中下車；(10.8.3) 近距無正常步兵掩護遭戰車伏擊受 −3（受壓制 −4）及額外榴彈抽牌；(10.8.4) 反戰車砲不可移動；(10.8.5–7) 涵蓋 UH-1M 攻擊直升機、O-2 管制機與高空免疫反戰車之 AC-47 砲艇機。'
  },
  '11': {
    title: '11.0 運輸直升機、空中突擊規劃與兩棲突擊',
    body: '涵蓋直接支援運輸直升機四回合循環（11.1.1）、盤旋延後降落（11.1.2）、著陸區指定與 4 架／殘骸堆疊上限（11.1.3）、管制卡四集結區規則（11.1.4）、敵火下著陸與起飛檢定（11.1.5）、預先規劃空中突擊拆組裝載（11.2）及兩棲突擊（11.3）。'
  },
  '11.1': {
    title: '11.1 運輸直升機基本程序（11.1.1）與盤旋（11.1.2）',
    body: '直接支援直升機由連指揮部啟動（一次命令可啟動同區所有直升機）：T1 接載區→進場格；T2 進場格→已施放彩煙標示之 LZ（卸貨）或改入盤旋格（11.1.2）；T3 LZ→返航格（可裝載後送傷亡）；T4 返航格→接載區（無須命令）。飛行中各區因燃料限制每回合必須移動。'
  },
  '11.1.2': {
    title: '11.1.2 盤旋（Loiter）',
    body: '進場格直升機可改入盤旋格延後一回合降落（LZ 未標示或滿載時亦自動改入盤旋）；已在盤旋格者於下一車輛階段必須降落 LZ 或放棄移至返航格加油。'
  },
  '11.1.3': {
    title: '11.1.3 著陸區（LZ）指定與堆疊上限',
    body: '僅有直升機圖示的可著陸地形牌可指定為 LZ（可兼作傷患後送 LZ）；非預先規劃之直接支援降落須先施放彩色煙霧標示。每張 LZ 牌最多容納 4 輛地面車輛／航空器（含殘骸與燃燒殘骸！），每回最多 4 架起飛、4 架降落。'
  },
  '11.1.4': {
    title: '11.1.4 直升機管制卡四集結區規則',
    body: '接載區（PZ）、進場、返航與盤旋四區內單位均不可射擊亦不被射擊、無堆疊上限、與地圖互無視線；進場／返航／盤旋不可上下機，乘員始終視為失去通信。'
  },
  '11.1.5': {
    title: '11.1.5 在火力下著陸與起飛',
    body: '直升機降落 LZ 後，先結算牌上基本火力量（10.5.3），再結算視線內敵方反戰車反應射擊（10.5.4，不限主要射向），存活後才卸下部隊／補給；起飛離開 LZ 時須再次結算該牌火力量。'
  },
  '11.2': {
    title: '11.2 預先規劃直升機突擊（11.2.1–11.2.2）',
    body: '預先規劃空突不耗命令點亦不需彩煙標示 LZ；任務前可將多階班拆出分遣小組（Stick）配入 UH-1（3 階）／CH-47（12 階）並設定各波出發回合。車輛階段原在 LZ 的直升機先起飛騰出空間，新波次再降落；若下機會超過每牌 16 階步兵上限，超額單位須留機上。'
  },
  '11.3': {
    title: '11.3 兩棲突擊（Amphibious Assault）',
    body: '兩棲運輸載具（如 LVT）按波次登灘並一律卸下全部乘員（若暫超 16 階須於首次機會移出恢復合法堆疊），亦可後送傷亡；LVT 不可用目視／口頭通信，乘員失去通信且與外界互無視線、不受火力量影響。'
  },
  '12': {
    title: '12.0 戰役遊戲與任務間整補（Campaign Game）',
    body: '連續戰役串聯任務書全部劇本，追蹤經驗點（12.1）、任務間重組與押俘看守原級歸隊（12.2）、兵力階晉升（12.3，新兵→一般 1 XP、一般→老兵 3 XP）、新兵補充與每滿 4 階傷亡 1 階歸隊老兵（12.4）、花名冊（12.5）、多階經驗綜合表（12.6）、十項購買技能（12.7）與標準／生存者／硬派三種模式（12.8）。'
  },
  '12.0': {
    title: '12.0 戰役遊戲概述',
    body: '連續戰役將同一本任務書的各場任務串聯，友軍連隊的兵力階損耗、經驗等級、重組與購買技能均會延續至下一場任務。'
  },
  '12.1': {
    title: '12.1 經驗點（Experience Points, XP）',
    body: '依肅清／確保地形牌、達成主要／次要目標、後送己方傷患（+2 XP／階）與俘獲敵軍（活俘 +2 XP、敵傷亡 +1 XP）取得經驗點。重試任務時同牌不重複計分，但每次嘗試取得的 XP 可於重試設置時花費（3.9）。'
  },
  '12.2': {
    title: '12.2 任務間重組連隊（Reorganization）',
    body: '火力組面的武器組、觀測員與指揮部恢復回正常面；其餘有限行動小組全部降為新兵（但押送俘虜離場的看守兵力保留原經驗等級歸隊！）。玩家可分遣或編入各階重組連隊，重設所有彈藥與火力任務，惟配屬單位不可用連隊兵力重組。'
  },
  '12.3': {
    title: '12.3 提升經驗與巡邏限制（12.3.1）',
    body: '任務間或重試間每兵力階最多提升一次：新兵→一般花 1 XP，一般→老兵花 3 XP；由 0 階新重組之指揮部與幕僚鎖定為新兵不得立即晉升。巡邏任務（12.3.1）中，僅執行該次巡邏的排、配屬該排的連屬武器組與隨行幕僚可動用該次巡邏取得的 XP。'
  },
  '12.4': {
    title: '12.4 補充兵與歸隊老兵（Replacements）',
    body: '僅成功完成任務（或完成三排巡邏）可獲新兵補充；此外剛完成的任務（含所有重試嘗試累計傷亡，不含被俘者與跨任務累計）每滿 4 階傷亡即獲得 1 階傷癒歸隊老兵（餘數捨去）。0 階重組之指揮部與幕僚即使補入老兵亦視為新兵。'
  },
  '12.5': {
    title: '12.5 連隊花名冊（Company Roster）',
    body: '記錄全連各排、連部幕僚與連屬武器組在每場任務前後的兵力階數、經驗等級、補充與獲得技能。'
  },
  '12.6': {
    title: '12.6 多兵力階單位經驗等級綜合表',
    body: '混合經驗合併規則：2 階（老+老=老；老+般/新或般+般=般；餘為新）；3 階（3 老或 2 老+1 般=老；2 老+1 新、2 般+任一或 2 新+1 老=般；餘為新）；4 階（≥3 老=老；2 老+任二、≥3 般或 2 般+1 老+1 新=般；≥3 新+任一=新）。'
  },
  '12.7': {
    title: '12.7 購買技能（Skills，每指揮部／幕僚上限 3 項）',
    body: '排指揮部技能可供該排任一單位使用；連指揮部與連幕僚技能僅限自身使用（任務結束未用即失效）。免費（0 點命令）：一般主動行動（2 XP，+1 主動點）、產生小組（1 XP，3–4 階班拆出 1 階小組）、額外抽卡（1 XP，下次判定 +1 張）；耗 1 點命令：癱瘓組轉突擊組（2 XP）／火力組（1 XP）、自動發現／掩蔽／滲透（各 1 XP）、自動集中射擊＊／自動榴彈＊（各 1 XP，仍抽牌判定致命一擊、卡彈與榴彈反擊）。'
  },
  '12.8': {
    title: '12.8 戰役勝負模式（標準／生存者／硬派）',
    body: '(1) 標準模式：須在允許重試次數內完成每場非巡邏任務；(2) 生存者模式：追蹤連指揮部是否生還，即使重試耗盡未達成目標仍繼續下一任務（但失敗場次無新兵補充且不得晉升連指揮部）；(3) 硬派模式：同時要求完成每場任務且連指揮部生還（陣亡即戰役結束）。'
  },
  '13': {
    title: '13.0 城鎮戰（Urban Operations）',
    body: '城鎮地形牌分為四側街道與中央建築／庭院區域，不使用一般掩蔽標記（13.1）。涵蓋街廓進入與牌內移動（13.2）、多層上層與屋頂（13.3）、圍院翻牆與破牆（13.4）、路障與突破口（13.5–13.6）、相連建築不暴露穿越（13.7）、城鎮零距離戰鬥與堆疊懲罰（13.8），以及城鎮手榴彈與信號煙火合法目標表（13.9）。'
  },
  '13.0': {
    title: '13.0 城鎮戰概述',
    body: '密集城鎮地形由多區域街廓牌表示：敵我可同時占據同一區域、區域間移動受限，且視線與通信取決於單位所在區域。'
  },
  '13.1': {
    title: '13.1 城鎮地形牌種類與掩蔽／噴火限制',
    body: '分為大型室內建築、複雜建築（兩區室內直通）、分離獨立建築（進出須經街道）與圍院（街道＋庭院＋主建築）。敵軍活動檢查與指揮抽牌時，街道與庭院視為「不在掩蔽內」，且街道與庭院不可作為火焰噴射器目標（僅能攻擊建築區）。'
  },
  '13.2': {
    title: '13.2 城鎮移動：進入建築（13.2.2）、牌內移動（13.2.3）與新火力量急停（13.2.5）',
    body: '從鄰牌進入一律先進最近街道（對角任選其一，13.2.1）；進入無路障建築須已有友軍、無敵且無 PC，或敵軍受榴彈／全受壓制／牌上有煙霧（13.2.2）。車輛僅能於街道移動（同牌繞街須分別結算起終點火力量與反應射擊）。牌內移動即使已暴露仍可多次執行（13.2.3，目視通信限同區），但若移入先前未影響的新火力量必須立即停止（13.2.5）。'
  },
  '13.3': {
    title: '13.3 多層建築與屋頂',
    body: '須由建築地面層同區上下樓至上層，再上屋頂（不可跨區斜向變換樓層；複雜或相連建築可於同層水平移動）。上層單位承受 H 火力量或來襲砲火時 NCM 另受 −1；屋頂不累加建築掩蔽值（僅用屋頂自身 +1）。'
  },
  '13.4': {
    title: '13.4 圍院（Walled Compounds）',
    body: '必須先從街道進入庭院（經外牆突破口，或由「未暴露」單位花 1 點翻牆），再由庭院進入建築（13.4.1）。圍院內各區互有視線；由圍院建築上層向庭院射擊時，戰鬥階段自動施加集中火力（13.4.2）。'
  },
  '13.5': {
    title: '13.5 路障（Barricades）',
    body: '路障阻止單位從外部進入該牌任何建築區域，必須先開闢突破口（13.6）；建築內部各區與相連建築之間的移動不受路障影響。'
  },
  '13.6': {
    title: '13.6 開闢突破口（13.6.1 爆破包／13.6.2 重武器）',
    body: '外部區域的突破口允許進入設路障建築、進入圍院庭院，或從鄰牌一次行動直入非圍院建築（忽略街道火力量）。工兵於外部安放／投擲爆破包成功即開突破口，並隨機命中一個建築區全部敵軍（爆破圍院外牆則只命中庭院敵軍，13.6.1）；無後座力砲／火箭／戰車砲亦可破障（13.6.2）。'
  },
  '13.7': {
    title: '13.7 相連建築（Connected Buildings）',
    body: '相連邊無街道；建築內部單位可用移至鄰牌行動直接穿越至相連建築同層內部，且「不標記暴露」！所有相連建築內部區域彼此皆有視線。'
  },
  '13.8': {
    title: '13.8 城鎮零距離戰鬥（13.8.1）、視線（13.8.2）與接敵（13.8.3）',
    body: '同區敵我交火只影響該區；單方獨占一區則向同牌所有視線內敵方區域施加火力量。致命命中忽略區域掩蔽值（視為 0）；榴彈／爆破未命中仍影響整張牌；建築單一區域每方超過 3 階時，每超額 1 階承受 −1 NCM 堆疊懲罰（13.8.1）。中央建築阻擋對側街道視線（13.8.2）。'
  },
  '13.9': {
    title: '13.9 城鎮手榴彈與信號煙火（13.9.1–13.9.3）',
    body: '依 13.9 合法目標表投擲（例如街道與屋頂可投向鄰接對街，同區可上下一層投擲）。城鎮煙霧只影響部署區域：可向煙霧區取得視線，但區內不能向外取得視線；街道煙霧阻擋所有高度穿街視線，建築內煙霧則只留在該區不影響其他高度（13.9.3）。'
  },
  'PC': {
    title: '術語：潛在接敵（PC）',
    body: '代表該地形卡上可能藏有敵軍。友軍進入後於雙方戰鬥階段依活動等級抽牌檢查，若抽到接敵圖示就會出現敵軍；未抽到則安全移除。'
  },
  'NCM': {
    title: '術語：淨戰鬥修正（NCM）',
    body: '計算射擊命中率的總修正值（地形基本掩蔽＋掩蔽標記＋煙霧－暴露－2）。數值越高代表目標越難被打中，系統會自動幫你計算。'
  },
  'VOF': {
    title: '術語：火力量（VOF）',
    body: '施加在地形卡上的火力強度：S（輕兵器）、A（自動武器）、H（重武器）、P（全受壓制）。有火力量標記的卡牌在戰鬥階段會進行射擊結算。'
  },
  'LOS': {
    title: '術語：視線（LOS）',
    body: '代表單位能否看見另一張地形卡。地形卡四周的深色／白色邊界決定視線是否被阻擋；友軍看到未知地形時系統會以黃色箭頭自動翻開。'
  }
};

const RULES_EN = {
  '1': { title: '1.0–1.2.7 Introduction, Concepts, Components, Glossary & R#', body: 'Defines company-level solitaire C2 design (1.0–1.1), 16-step terrain stacking cap (1.2.1), 51-card Action Deck (1.2.2), unit counter faces & Named Fire Teams / LATs / Casualty exemption (1.2.3), markers (1.2.4), Command Display holding boxes (1.2.5), Convert / Reconstitute & Unoccupied / Occupied / Cleared / Secured card states (1.2.6), and the R# random number bar (1.2.7).' },
  '1.0': { title: '1.0 Introduction & Scale', body: 'Solitaire company-level tactical game across WWII, Korea, and Vietnam; each terrain card spans roughly 50–100m and each turn represents a few minutes.' },
  '1.1': { title: '1.1 Game Concepts & Design (1.1.1)', body: 'Centers on Command & Control (C2), fire and maneuver, and card-driven fog of war where enemy positions remain Potential Contact (PC) markers until resolved.' },
  '1.2.1': { title: '1.2.1 Terrain Cards & 16-Step Cap', body: 'Terrain cards form the map with cover/concealment, incoming modifiers, cover potential, and 8-direction LOS borders; each terrain card holds at most 16 non-casualty infantry steps (Staging Area is unlimited).' },
  '1.2.2': { title: '1.2.2 Action Deck (50 Cards + 1 Reshuffle)', body: 'Generates Command Points, action icons, combat results, hit effects, and R2–R12 random numbers; drawing the Reshuffle card reshuffles the full deck after completing the current draw.' },
  '1.2.3': { title: '1.2.3 Unit Counters & Named Fire Team Reverse Face', body: 'HQs (1.2.3B), Forward Observers (1.2.3C), and Runners (1.2.3I) have no printed VOF or Range on their normal front face—they must flip to their Named Fire Team reverse face (4.2.3j) to project basic VOF or Concentrate Fire, and can rally back to normal face (4.2.3f).' },
  '1.2.3F': { title: '1.2.3F Limited Action Teams (LATs)', body: 'Includes Paralyzed, Litter, Generic/Named Fire Teams (Green) and Assault Teams (Line). Except Assault Teams, inter-card moves are restricted to the Staging Area or friendly-occupied cards free of VOF (4.2.5); any Platoon HQ may command LATs (4.1).' },
  '1.2.3G': { title: '1.2.3G Casualties Exempt from Stacking & Card Status', body: 'Casualty counters represent 1–3 incapacitated steps awaiting evacuation or capture; they are not units, do not count against the 16-step card cap or cover capacity, and are ignored when determining Unoccupied or Cleared status.' },
  '1.2.4': { title: '1.2.4 Game Markers', body: 'Covers Potential Contacts (PC A/B/C), Primary Direction of Fire (PDF), Volume of Fire (VOF S/A/H/P & Incoming), Cover/Fortifications, Status (Pinned, Exposed, Unspotted), Ammo, and Vehicle/Helicopter markers.' },
  '1.2.5': { title: '1.2.5 Command Display & Holding Boxes (1.2.5C)', body: 'Tracks turns, phases, and HQ Available/Saved Command Points, with holding boxes for equipment, Prisoners of War (and guards), and Casualties/Evacuation.' },
  '1.2.6': { title: '1.2.6 Glossary: Convert, Reconstitute & Card States', body: 'Convert swaps a unit to a LAT (4.2.3b–e); Reconstitute merges LATs or steps back into an eliminated squad or HQ (4.2.3i / 6.5.2). Card states: Unoccupied (no living units and no PC), Occupied, Cleared (started with PC, now no PC and no living enemies, ignoring casualties & VOF), and Secured (Cleared + occupied by friendly unit).' },
  '1.2.7': { title: '1.2.7 Random Number Generator (R#)', body: 'To pick a random number from 1 to N or break equal-priority ties, draw 1 Action Card and read column N (R2–R12) along the bottom Random Number bar.' },
  '2': { title: '2.0–2.9 Mission Preparation', body: 'Covers Campaign & Mission Types (2.1), Map/Hill/PC/Action Deck Setup (2.2), Company Task Organization & Pyrotechnic Plans (2.3), Tactical Control Measures LOD/PL/LOA/MLR/COP (2.4), Primary & Assault Staging Areas (2.5), Combat Patrols (2.6), Air/Amphibious Planning (2.7), and Action Card 5-Zone Anatomy (2.8).' },
  '2.0': { title: '2.0 Mission Preparation Overview', body: 'Organize company & attached units, assign gear and pre-designate pyrotechnic signals, lay out terrain cards and tactical control markers, and shuffle the 51-card Action Deck before play.' },
  '2.1': { title: '2.1 Choosing a Campaign & Mission Types (2.1.1)', body: 'Three mission types: Attack, Defense, and Combat Patrol. Mission Book special rules always take precedence over series rules.' },
  '2.2': { title: '2.2 Map Setup, Hills & Initial Markers (2.2.1–2.2.2)', body: 'Lay out terrain columns/rows (Staging uses a different theater card back); stack another terrain card atop each drawn Hill card (+1 elevation per hill). All missions begin at No Contact.' },
  '2.2.3': { title: '2.2.3 Shuffling the Action Deck & Reshuffle Card', body: 'Always draw the full required number of cards even if an early card succeeds; the Reshuffle card does not count toward the draw—finish the current draw first, then reshuffle all 51 cards.' },
  '2.3': { title: '2.3 Organizing Your Company & Signals (2.3.1–2.3.5)', body: 'Assign attached units (default Line, no campaign XP · 2.3.2) and unassigned company weapons/vehicles to Platoon HQs before start (locked during mission · 2.3.3), and pre-set pyrotechnic meanings (locked during mission · 2.3.4).' },
  '2.3.2': { title: '2.3.2–2.3.3 Task Organization & Platoon Lock', body: 'Attached units and company weapons/jeeps assigned to a Platoon HQ count as part of that platoon for all rules during the mission and cannot be reassigned mid-mission.' },
  '2.3.4': { title: '2.3.4 Assigning Equipment & Pyrotechnic Directives', body: 'Pyrotechnic signal meanings must be designated before the mission begins and cannot be changed afterward; firing a pyrotechnic (4.2.1c / 4.4.1) triggers its pre-assigned directive.' },
  '2.4': { title: '2.4 Tactical Reference Points & TCMs (2.4.1)', body: 'Attack uses LOD, up to 2 Phase Lines (PL), Left/Right Boundaries, LOA, AP, and OBJ 1/2 (2.4.1A); Defense uses MLR and Combat Outpost (COP, 2.4.1B); Patrol uses MLR, OBJ 1, and Waypoints (2.4.1C).' },
  '2.4.1': { title: '2.4.1A/B Boundaries, LOA & MLR Restrictions', body: 'In Attack, friendly units may never cross Boundaries or LOA (enemies may appear/move outside; friendlies may fire across). In Defense, friendly units may only cross ahead of the MLR to/from a COP (single platoon) or as an Assault Team scouting 1 row ahead.' },
  '2.5': { title: '2.5 Primary & Assault Staging Areas (2.5A / 2.5B)', body: 'Unlimited stacking; units in Staging cannot shoot, call off-map fire, spot enemies, or be shot at. Primary Staging (2.5A) lateral moves do not mark Exposed, share LOS/phone within Staging, and connect to adjacent Row 1 cards; Assault Staging (2.5B) is not adjacent and blocks all LOS.' },
  '2.6': { title: '2.6 Combat Patrol Setup, Objectives & Next Patrol (2.6.1–2.6.3)', body: 'Single-platoon patrol with optional attachments; non-patrol units in fortifications/COP (no PC on COP) cannot move except 3.5.2 retreat, but their HQs draw commands to support by fire (2.6.1). One unit visiting each point suffices (2.6.2); between same-map patrols, place new PCs and adjust map per 3.9 (2.6.3).' },
  '2.7': { title: '2.7 Air / Amphibious Assault Planning', body: 'Pre-plan helicopter or LVT waves, loads, and arrival order before starting the mission (Chapter 11).' },
  '2.8': { title: '2.8 Action Card 5-Zone Anatomy (2.8.1–2.8.5)', body: '(2.8.1) Command: Helmet activated / Star initiative; (2.8.2) Action Attempt: Contact, Cover, Rally, Sight, Infiltrate, Grenade, 1/3 Bursts, Short, HQ, AT & Jam (Jam never counts as Spot); (2.8.3) Combat -4..+6; (2.8.4) Hit Effect Vet/Line/Green; (2.8.5) R# Random Number bar.' },
  '2.9': { title: '2.9 Starting the Game', body: 'Once units are deployed, records set, and Action Deck shuffled, follow the Chapter 3 Sequence of Play strictly.' },
  '2–6': { title: '2–6 Core Rules Overview', body: 'Covers Fields of Fire Deluxe 3rd Edition core flow: (2) Components & Terrain, (3) Sequence of Play, (4) Command & Orders, (5) Potential Contacts, and (6) Fire & Combat.' },
  '3': { title: '3.0–3.9 Detailed Sequence of Play', body: 'Each turn proceeds strictly: 3.1 Friendly HQ Events → (Defense: 3.2 Enemy Activity then 3.3 Friendly Command; Attack/Patrol: 3.3 Friendly Command then 3.4 Enemy Activity) → 3.5 Mutual Captures & Retreats → 3.6 AT Combat & Vehicle Movement → 3.7 Mutual Combat → 3.8 Cleanup. Missions play to the end of the final turn even if objectives are secured early (3.0); failed missions may retry via the 14-step 3.9 procedure.' },
  '3.0': { title: '3.0 General Principles & Mission End', body: 'Except during simultaneous 3.7.4 Combat Effects, VOF/PDF (6.2) and Activity Level (8.1) update immediately on any map change. Play continues through the final turn even after securing objectives.' },
  '3.1': { title: '3.1 Friendly Higher HQ Event Phase (Turn 2+)', body: 'Draw 1 Action Card; if an HQ radio icon appears, draw a second card to consult the Friendly HQ Event Table (mandatory if possible; no redraw if impossible). Skipped on Turn 1.' },
  '3.2': { title: '3.2 Defense Mission: Enemy Activity Phase (3.2.1–3.2.2)', body: 'Occurs before Friendly Command in Defense: (3.2.1) Enemy HQ Event Step on Turn 2+ (units placed or acting skip 3.2.2); (3.2.2) Place scheduled PCs and check each enemy unit in random card order.' },
  '3.3': { title: '3.3 Friendly Command Phase (3.3.1 Activation & 3.3.2 Initiative)', body: 'Conduct 3.3.1 Activation Step (Bn HQ → CO HQ → Activated Plt HQs/Staff) followed by 3.3.2 Initiative Step (Unactivated CO/Plt HQs/Staff → General Initiative).' },
  '3.3.1': { title: '3.3.1 Activation Step (3.3.1a–c)', body: '(a) On-map Bn HQ gets max points (6 Daylight / 4 Limited Vis, never saves); off-map Bn HQ activates CO HQ. (b) Activated CO HQ draws Helmet (min 1 pt) and may spend 1 pt per subordinate in comms to activate them. (c) Activated Plt HQs & Staff draw Helmet (min 1 pt).' },
  '3.3.2': { title: '3.3.2 Initiative Step (3.3.2a–d)', body: '(a/b) Unactivated CO HQ and Plt HQs draw Star Initiative; (c) Unactivated Company Staff receive a fixed 1 pt without drawing; (d) General Initiative draws 1 card for unmodified Star points (halved rounded down in single-platoon missions; never saved).' },
  '3.3.2d': { title: '3.3.2d General Initiative Impulse', body: 'Draw 1 Action Card and use its unmodified Initiative value as command points for any unit (halved, rounded down, in single-platoon missions). General Initiative points cannot be saved.' },
  '3.4': { title: '3.4 Attack / Patrol: Enemy Activity Phase', body: '3.4.1 Enemy HQ Event Step (Turn 2+) followed by 3.4.2 Enemy Activity Check Step.' },
  '3.4.1': { title: '3.4.1 Enemy Higher HQ Event Step (Turn 2+)', body: 'Draw 1 Action Card; if an HQ icon appears, resolve on the Enemy HQ Event Table. Enemy units placed or acting via 3.4.1 do not take an Activity Check in 3.4.2.' },
  '3.4.2': { title: '3.4.2 Enemy Activity Check Step', body: 'Enemies firing at cards with no living non-casualty units cease fire and re-engage per 6.1.1; then check each unaffected enemy unit in random card order (Pinned/LAT → Normal → Leaders).' },
  '3.5': { title: '3.5 Mutual Captures & Retreats Phase (3.5.1–3.5.2)', body: '(3.5.1) Isolated Paralyzed/Litter teams are captured by unpinned infantry (1 guard step escorts POWs off-map); enemy casualties on friendly or unoccupied cards (not ahead of MLR) are captured free. (3.5.2) Unpinned, unexposed Paralyzed teams and Litter teams carrying a casualty (Litter teams without a casualty do not retreat!) under VOF retreat 1 card (prioritizing VOF-free then highest cover) and mark Exposed; enemies retreating off their own map edge exit play.' },
  '3.6': { title: '3.6 AT Combat & Vehicle Movement Phase', body: 'Activated AT units fire; activated vehicles move, spot, or concentrate fire in alternating impulses (Attacker first in Attack/Patrol, Enemy first in Defense), then flip to Moved/Fired.' },
  '3.7': { title: '3.7 Mutual Combat Phase (3.7.1–3.7.4)', body: '3.7.1 Fire Mission Update → 3.7.2 Potential Contact Resolution → 3.7.3 Pin Recovery → 3.7.4 Simultaneous Combat Effects.' },
  '3.7.1': { title: '3.7.1 Fire Mission Update Step', body: 'Remove existing Incoming! and Air Strike! VOF markers, flip Pending markers to Active, and immediately update Activity Level.' },
  '3.7.2': { title: '3.7.2 Potential Contact Resolution', body: 'For each card with both a PC marker and friendly units, resolve PC per 8.2, remove the PC, and immediately update Activity Level before resolving the next card.' },
  '3.7.3': { title: '3.7.3 Pin Recovery Step', body: 'Remove Pinned markers from any vehicle or infantry unit not under any VOF marker. Mines—whether triggered or un-triggered—count as a VOF marker!' },
  '3.7.4': { title: '3.7.4 Combat Effects Step', body: 'All combat effects are simultaneous (do not update PDF/VOF until Cleanup): resolve Flamethrowers (7.14), compute NCM (6.4), draw for HIT/PIN/MISS, draw Experience Hit Effect on HIT (6.4.3), and spend ammo (7.18).' },
  '3.8': { title: '3.8 Cleanup Phase', body: 'Remove Pyrotechnics, Smoke, Illumination, Exposed, Moved/Fired, Concentrate Fire, Booby Traps, Grenade & Grenade Miss (Incoming! stays until 3.7.1); evacuate casualties on evacuation cards (5.1.7); re-aim enemy VOF; remove unresolved Defense PCs; flip Mines to Draw face & remove non-vehicle Sniper VOF; update VOF/PDF & Activity Level and advance Turn.' },
  '3.9': { title: '3.9 Mission Retry (14-Step Procedure)', body: '(1) Tally XP (no double-scoring cards); (2) Flip Named Fire Teams to normal face; (3–4) Rebuild organic units with on-map LATs as Green (0-step rebuilt HQ/Staff locked Green), remaining LATs become Fire Teams; (5) Redeploy friendlies to Secured cards under existing cover; (6–10) Remove casualties & enemy Paralyzed/Litter, keep cover/mines, place enemies under best cover, flip burning wrecks to wrecks, clear Pin/PDF/VOF; (11–14) Clear saved commands, resupply all ammo/fire missions (may adjust Phase Lines), reset Turn to 1 and restart (no new PCs; Unspotted status unchanged).' },
  '4': { title: '4.0–4.4 Command & Control Overview', body: 'HQs obtain Command Points and spend them on C2 (4.2.1), Movement (4.2.2), Rally (4.2.3), and Combat (4.2.4) actions for units in communications (4.3) within the Command Reference Table hierarchy and Pinned/LAT limits (4.2.5).' },
  '4.0': { title: '4.0 Command & Control & Task Assignment', body: 'Units may be assigned to Platoon HQs at setup (2.3); unassigned company units are ordered by CO HQ or Staff; Limited Action Teams belong to no platoon and may be ordered by any HQ or Staff.' },
  '4.1': { title: '4.1 Command Points & Command Reference Table', body: 'Bn HQ activates CO HQ & orders any unit; CO HQ activates Staff & subordinate HQs & orders any unit except Superior HQ; XO orders any unit except Superior/CO HQ; 1st Sgt excludes XO; GySgt excludes 1st Sgt; Plt/Section/Tank HQs order themselves, their own platoon, and any LAT.' },
  '4.1.1': { title: '4.1.1 Friendly Command Phase Procedure', body: 'Run Activation Step (Bn HQ → CO HQ → Activated Plt HQs/Staff, Helmet number min 1) then Initiative Step (Unactivated CO HQ → Unactivated Plt HQs Star min 0 → Unactivated Staff fixed 1 pt no draw → General Initiative Star halved rounded down in single-platoon, never saved).' },
  '4.1.2': { title: '4.1.2 Command Draw Modifiers', body: '(A) Status: Pinned −1, Green −1, Veteran +1, under Cover/Building +1; (B) Single strongest VOF: Small Arms −1, Automatic −2, Heavy/Sniper/Grenade/Incoming/Air Strike −3; (C) Activity Level No Contact +1. Never applied to Staff Initiative (3.3.2c) or General Initiative (3.3.2d).' },
  '4.1.3': { title: '4.1.3 Spend Caps, Save Caps & HQ-Initiated Actions', body: 'Spend cap per impulse: 6 Daylight / 4 Limited Vis. Save caps: Green 3 (2 LimVis), Line 6 (4 LimVis), Veteran 9 (6 LimVis); Bn HQ never saves. Urge (4.2.1b), Reconstitute Plt/CO HQ (4.2.1d–e), Create/Dispatch/Disband Runner (4.2.1f–h), Designate TCM (4.2.1l), Reconstitute Squad (4.2.3i), and FPF/FPL (4.2.4m) always require an HQ/Staff initiator even in General Initiative.' },
  '4.1.4': { title: '4.1.4 Combat Hit Effects on HQs & Staff', body: 'HQs/Staff converted to Litter, Paralyzed, or Casualties lose all saved Command Points. If flipped to Named Fire Team face, they keep saved points, can only order themselves until rallied, and cannot be activated (Initiative only). Lost HQs may be reconstituted; Staff may not (6.5.2).' },
  '4.2': { title: '4.2 Action Menu & Zero-Draw Clarification', body: 'Except Intra-Card Move (4.2.2f), a unit performs each action at most once per impulse. Move/Combat attempts use receiver experience; Rally attempts use initiator experience (+1 Vet, −1 Green). Except Spotting (min 1), attempts have no minimum draw—if reduced to 0 cards, the attempt cannot be made!' },
  '4.2.1': { title: '4.2.1 Command & Control Actions (Automatic)', body: 'Includes (a) Activate Subordinate HQ/Staff, (b) Urge (1 pt after failed attempt for +1 card, max once), (c) Discharge Pyrotechnics, (d–e) Reconstitute Plt/CO HQ, (f–h) Create/Dispatch/Disband Runner (max 2), (i) Activate AT/Vehicle, (j) Switch Comms Net, (k) Repair Cut Phone Wire, and (l) Designate New TCM (CCP/LZ/TRP).' },
  '4.2.1b': { title: '4.2.1b Urge (Cost: 1, Automatic)', body: 'Immediately after a failed attempt, any HQ/Staff in comms may spend 1 Command Point (at most once per failed attempt) to draw 1 additional Action Card.' },
  '4.2.2': { title: '4.2.2 Movement Actions (Receiver Experience)', body: 'Includes (a) Move (1 pt), (b) Platoon Move (2 pts), (c) Infiltrate (1 pt, non-tripod/non-H, start or dest under VOF, unexposed on success or normal Exposed move on failure), (d) Platoon Infiltrate (2 pts), (e) Seek Cover, (f) Intra-Card Move (repeatable, marks Exposed), (g) Intra-Card Infiltrate (non-urban), and (h) Pick Up / Load / Embark.' },
  '4.2.2a': { title: '4.2.2a Move to Adjacent Card (Cost: 1)', body: 'Move an unexposed unit to an adjacent card and mark Exposed (may enter existing Cover). Moving between Trenches/Bunkers/Pillboxes (5.1.2), Connected Buildings (13.7), or Primary Staging cards (2.5A) does not mark Exposed.' },
  '4.2.2e': { title: '4.2.2e Attempt to Seek Cover (Cost: 1)', body: 'Draw Action Cards equal to Cover Draw value (+1 Vet, −1 Green; 0 cannot attempt) for a Cover icon. Success places unit under Cover and marks Exposed.' },
  '4.2.3': { title: '4.2.3 Rally Actions (Initiator Experience)', body: 'Includes (a) Remove Pin, (b–d) Paralyzed→Litter→Fire→Assault Team (auto if no VOF, else 2±Initiator Exp for Rally), (e) Assault→Fire Team (auto), (f) Flip Named Fire Team to normal face, (g) Detach Team, (h) Absorb Team into Squad, (i) Reconstitute Squad (2–4 teams), and (j) Flip to Named Fire Team face.' },
  '4.2.3a': { title: '4.2.3a Attempt to Remove Pin (Cost: 1)', body: 'Automatic if no VOF on card; otherwise draw 2 (± Initiator Exp) cards for Rally. Unpinned HQs in the same location may use Visual/Verbal comms to issue Remove Pin and Urge to a Pinned unit (4.3.1).' },
  '4.2.4': { title: '4.2.4 Combat Actions (Receiver Experience)', body: 'Includes (a) Spot (min 1 card), (b–c) Unit/Platoon Concentrate Fire, (d, h) Unit/Platoon Grenade, (e–f) Throw/Place Demo Charge, (g) Flamethrower, (i) Call Off-Map Fire/Air, (j) On-Map 2+ Step Mortar Indirect Fire, (k) Cease Fire (ignores chain, relayed to card), (l) Shift Fire (not vs Unspotted), and (m) CO HQ FPF/FPL.' },
  '4.2.5': { title: '4.2.5 Pinned & Limited Action Team Restrictions', body: 'Pinned overrides LAT rules: basic VOF drops to Pinned (+2), +1 defense NCM, no Visual/Verbal comms (except Remove Pin), no combat actions, and Move only to Staging or VOF-free friendly card (dropping carried items), plus Seek Cover & Intra-Card Move. Paralyzed, Litter, and Fire Teams likewise move only to Staging or VOF-free friendly cards.' },
  '4.3': { title: '4.3 Communications Overview', body: 'Commanders require Visual/Verbal (4.3.1), Runners (4.3.2), Field Telephones (4.3.4), or Radios (4.3.5) on matching nets (4.3.3) to order receivers.' },
  '4.3.1': { title: '4.3.1 Visual / Verbal Communication', body: 'Both units must be unpinned and in the same location on the same card (both under Cover, both outside Cover, or same urban building sector). Exception: Remove Pin (4.2.3a) & Urge. Cease/Shift Fire relays to all same-card friendly units including Pinned.' },
  '4.3.2': { title: '4.3.2 Runners (Max 2 in Play)', body: 'CO HQ spends 1 pt to create a Line Runner in CO HQ box (4.2.1f) and 1 pt to dispatch it Exposed to a subordinate HQ/Staff card (4.2.1g). If unhit/unpinned in Combat, it activates that subordinate next turn and returns to CO HQ box.' },
  '4.3.3': { title: '4.3.3 Communication Nets', body: '(1) CO TAC (hub at CO HQ; FOs & Regt Staff excluded; phone wire need not reach Staging); (2) BN TAC (CO HQ ↔ Bn HQ; wire must reach Staging); (3–5) ARTY FD, MTR FD, AIR CTL (wire must reach Staging). Spend 1 pt to switch nets with same-model gear (4.2.1j).' },
  '4.3.4': { title: '4.3.4 Field Telephones & Wire Damage', body: 'Connects across cards, cover locations, or Pinned units via unbroken wire/phones/Staging; wire carriers auto-drop wire on exit. Incoming/Air Strike cuts wire on 1/2 (R2=1); uncontested normal enemy cuts wire on 2/3 (R3≤2); repair costs 1 pt (4.2.1k).' },
  '4.3.5': { title: '4.3.5 Radios (SCR536, VHF-FM Backpack, Squad Radios)', body: '(A) Early hand-held (SCR536): daylight LOS ignoring smoke, inoperable under Cover; (B) Vehicle/Backpack VHF-FM (SCR300, PRC25/77): map-wide on net; (C) Modern squad radios (ICOM/PRR): same/adjacent card to Plt HQ; (D) Combat loss check (1/2 destroyed, else dropped).' },
  '4.3.5A': { title: '4.3.5A Early Hand-Held Radios (SCR536)', body: 'Requires daylight Line of Sight (ignoring smoke and darkness) between sender and receiver, and cannot operate at all while either unit is under a Cover marker.' },
  '4.3.5B': { title: '4.3.5B Vehicle & Backpack Radios (SCR300 / PRC25 / PRC77)', body: 'Communicates across the entire map and off-map (including under Cover) with any other radio tuned to the same communication net.' },
  '4.3.5C': { title: '4.3.5C Advanced Hand-Held Squad Radios (ICOM / PRR)', body: 'Allows squads on the same or an adjacent card (regardless of Cover location) to communicate directly with their Platoon HQ.' },
  '4.3.5D': { title: '4.3.5D Radio Combat Damage & Recovery', body: 'When a radio-carrying unit loses its last step, draw R2: on 1 the radio is destroyed; on 2 it drops on the card and can be picked up for 1 Command Point (4.2.2h, marking Exposed).' },
  '4.4': { title: '4.4 Pyrotechnics (Signaling, Illumination, Screening)', body: 'One-use devices discharged for 1 pt (4.2.1c): aerial devices on firer\'s card or adjacent card; non-aerial on firer\'s card only (urban exceptions in 13.9).' },
  '4.4.1': { title: '4.4.1 Signaling Devices & Signal Tables', body: 'Aerial star clusters/parachutes are visible map-wide; non-aerial colored smoke requires LOS to its elevation and cannot signal at Night (Moon +2). Triggers pre-set mission directives: CF, XPL#, M2PO/InfAP2PO, M2SO, M2S, CO-only FPF/FPL, or Patrol M2RP#.' },
  '4.4.2': { title: '4.4.2 Illumination Devices', body: 'Hand-held flares (aerial, same/adjacent card), Artillery/Mortar Illumination missions (7.16.2E), and Gunship flares (10.8.7) offset Night visibility modifiers (9.2).' },
  '4.4.3': { title: '4.4.3 Screening: HC Smoke, WP & CS Tear Gas', body: 'HC & WP smoke block LOS at all elevations; units inside cannot fire out of the card but may fire within it (5.4). CS Gas (+1 defense, blocks LOS): in Retreat Step (3.5.2), unprotected normal infantry convert to Fire Teams and retreat on 2/3 (R3≤2) Exposed (else Pinned); unprotected vehicles auto-Pin. 40mm GL squads project CS to adjacent cards.' },
  '5': { title: '5 Potential Contacts (PC)', body: 'When friendly units occupy a card with a PC marker (A/B/C), draw Action Cards during Mutual Combat based on Activity Level to check for enemy contact.' },
  '6': { title: '6 Fire & Combat', body: 'Units with LOS to spotted enemies establish PDF and VOF (S/A/H) and resolve fire simultaneously using NCM (6.4). MISS unpins pinned targets (6.4.2A); HIT draws a second card for Experience Hit Effect (6.4.3).' },
  '7': { title: '7.0 Weapons & Fire Support', body: 'Covers Small Arms (7.1), Tripod MGs (7.2), Mortar Direct/Indirect Fire (7.3), Rockets/RCLs (7.4), Mines (7.9), Grenades & Free Counterattack (7.10), Concentrate Fire (7.11), Jams (7.12), Demo Charges (7.13), Flamethrowers (7.14), Snipers (7.15), Indirect Fire Missions & Short Rounds (7.16), and Ammunition (7.18).' },
  '7.2.1': { title: '7.2.1 Tripod Machine Guns', body: 'Capable of Grazing Fire, Overhead Fire, and FPL; +1 card on Concentrate Fire (7.11), but cannot fire at all while Exposed.' },
  '7.3.1': { title: '7.3.1 Mortar Restrictions', body: 'Mortars cannot fire at Point-Blank (same card), while Exposed, from Woods/Jungle, or from inside buildings, bunkers, caves, or pillboxes.' },
  '7.3.2': { title: '7.3.2 Mortar Direct & Indirect Lay', body: 'Multi-step mortar sections in comms with a spotting HQ can place H VOF (−3, treated as Incoming) on a spotted target within range without drawing cards (costs 1 ammo).' },
  '7.4': { title: '7.4 Rocket Launchers & RCLs', body: 'Cannot fire from inside buildings, bunkers, caves, or pillboxes; H-VOF heavy RCLs cannot fire while Exposed.' },
  '7.9.1': { title: '7.9.1 Mines', body: 'Units entering a mined card draw 3 Action Cards; any explosion icon triggers a mine hit and prevents further movement this turn.' },
  '7.10': { title: '7.10 Grenade Attacks', body: 'Draw 2 (± Exp) cards for Grenade icons: 1 hit places −4 Grenade VOF (ignores visibility); 2+ hits score a Critical Hit (7.10.3, strips cover or −8); 0 hits places Grenade Miss (−1, 7.10.4). Unpinned same-card enemies make a free Grenade Counterattack (7.10.5).' },
  '7.11': { title: '7.11 Concentrate Fire', body: 'Draw 2 (± Exp, +1 Tripod MG) cards for Sight icons: 1 hit places Concentrate Fire (−1, +1 ammo if tracked); 2+ hits score a Critical Hit (7.11.4).' },
  '7.12': { title: '7.12 Weapon Malfunction (Jam)', body: 'Crew-served A/G!/H weapons drawing a Jam icon during Concentrate Fire or ranged Grenade cancel all hits and flip/convert to a Fire Team.' },
  '7.13': { title: '7.13 Demolition Charge Attack', body: 'Placed automatically if not under VOF, or thrown like a grenade under VOF (miss places −2 Demo Miss). Eliminates occupants and reduces bunkers/pillboxes to foxholes.' },
  '7.14': { title: '7.14 Flamethrower Attack', body: 'Hits automatically (1 fuel), resolves before normal combat, destroys bunkers/pillboxes, and forces survivors outside Exposed.' },
  '7.15': { title: '7.15 Snipers', body: 'Places both S (0) and single-target Sniper (−3, prioritizing Exposed units); HQs on a Sniper target card suffer −3 to Command draws.' },
  '7.16': { title: '7.16 Indirect Fire Missions', body: 'Draw cards for Explosion icons (+1 with Registration Target, 7.16.5): places Pending marker which flips to Incoming on Combat Update; 3-burst allows Battalion Mission on 2 adjacent cards (7.16.2B); Short icon drifts 1 card toward observer (7.16.4).' },
  '7.18': { title: '7.18 Ammunition & Resupply', body: 'Tracked weapons spend 1 ammo when firing (7.18.4). Out-of-ammo tanks withdraw (7.18.1G), 1-step weapons flip to S Fire Teams, multi-step units mark Out of Ammo (7.18.2). Resupply costs 1 pt and marks Exposed (7.18.3).' },
  '8.1': { title: '8.1 Enemy Activity Level (4 Dynamic Levels)', body: 'Updates dynamically: (0) No Contact = no VOF/PDF/Mine/Pending markers and no spotted enemies; (1) Contact = 1 occupied card under fire or ≥1 spotted enemy; (2) Engaged = ≥2 occupied cards under fire; (3) Heavily Engaged = ≥2 occupied cards under fire including ≥1 shared card.' },
  '8.2': { title: '8.2 Potential Contact (PC) Markers & Resolution (8.2.4)', body: 'Resolved in A → B → C order against current Activity Level (Auto = automatic contact, otherwise draw N cards for a Contact icon). Defense missions clear unresolved PCs in Cleanup (8.2.2); event PCs keep highest letter (8.2.3).' },
  '8.3': { title: '8.3 Determining Enemy Contact Type', body: 'Determines enemy package, Spotted vs Unspotted status, whether VOF/PDF is placed immediately (otherwise at end of Cleanup), and tracks original PC letter and ammo.' },
  '8.4': { title: '8.4 Enemy Contact Placement', body: 'Places enemies by Range (8.4.1) and Random Direction (8.4.2) at farthest legal LOS card (8.4.3), removes intervening same-elevation PCs (8.4.4), and places VOF on the triggered card.' },
  '8.5': { title: '8.5 Spotting Enemies', body: 'Friendly units cannot target Unspotted enemies; spend 1 Command pt on the map to draw 2 (± modifiers) cards for a Sight icon to remove Unspotted. Spotted + Unspotted enemies sharing a card immediately become Spotted.' },
  '8.8': { title: '8.8 Enemy Snipers', body: 'Unspotted snipers with no target hold fire; spotted snipers outside fortifications retreat (8.6.3) until out of friendly LOS and regain Unspotted status.' },
  '8.9': { title: '8.9 Enemy Leaders', body: 'Grants +1 Action Card draw to enemies in comms; flips to a Fire Team if left alone on a card.' },
  '8.10': { title: '8.10 Enemy Indirect Fire Observers', body: 'Calls fire missions prioritizing Registration Target → Vehicles → Most Steps → Nearest; removed once fire missions are exhausted.' },
  '8.13': { title: '8.13 Fanatic Enemies', body: 'Never become Litter or Paralyzed teams: L becomes F (Fire Team) and P becomes C (Casualty); still pinned normally.' },
  '8.14': { title: '8.14 Human Wave', body: 'Never pinned; all Hit Effect letters are treated as C (Casualty).' },
  '8.15': { title: '8.15 Captures & Enemy Casualties (8.15.1)', body: 'Isolated Paralyzed/Litter teams sharing a card with unpinned opposing infantry are captured (1 step escorts off-map, returning between missions). Uncontested enemy casualties are captured automatically without a guard (8.15.1).' },
  '8': { title: '8 Cover, Casualties & Rally', body: 'Covers seeking cover, rallying pinned units, and recording/evacuating casualties.' },
  '8.6': { title: '8.6 Enemy Activity Priority', body: 'Check Pinned/Limited Action Teams first, then Normal units, then Leaders. Execute the first matching condition on the priority table.' },
  '8.6.2': { title: '8.6.2 Enemy Activity Execution', body: 'Resolve each enemy unit\'s action (No Action, Move/Seek Cover, Rally, Grenade Attack, or Retreat) per the Enemy Activity Table.' },
  '9': { title: '9.0 Visibility Overview', body: 'Light (Daylight +0, Twilight +1, Night +2..+5) and Weather (Rain/Fog/Snow) modifiers combine into Total Visibility, added directly to Combat NCM. Grenades, off-map fire support, mines, Claymores, and booby traps ignore visibility; compare (VOF + applicable visibility) per source before choosing the lowest VOF.' },
  '9.0': { title: '9.0 Visibility Overview', body: 'Light and Weather modifiers combine into Total Visibility (+NCM). Grenades, off-map fire missions, mines, Claymores, and booby traps ignore visibility modifiers.' },
  '9.1': { title: '9.1 Limited Visibility (Total Visibility ≥ +2)', body: 'When combined light + weather ≥ +2: (1) Each HQ/staff may spend at most 4 Command Points per turn (vs. 6 normally) and save at most Green 2 / Line 4 / Veteran 6 at the end of Friendly Command; (2) Max LOS is capped to adjacent cards (1 card) unless the target card is Illuminated (9.2.1) or the observer uses Passive IR / Thermal (9.3).' },
  '9.2': { title: '9.2 Illumination', body: 'Hand-Held (−1 own card), Mortar (−2 own / −1 adjacent), Artillery & Air-Dropped (−3 own / −1 adjacent) require no LOS, take effect immediately (no Pending step), and are removed in Cleanup. Offsets Light only (never Weather or Smoke), never better than Daylight (0), and does not stack (use strongest).' },
  '9.2.1': { title: '9.2.1 Illuminated Card LOS Asymmetry', body: 'Units outside an illuminated card can observe and fire into it at normal LOS range (up to 3 cards), while units ON an illuminated card are still restricted to adjacent cards unless looking at another illuminated card! Exception: If Weather modifier ≥ +2, no card counts as illuminated.' },
  '9.3': { title: '9.3 Night Vision Devices', body: '(9.3.1) Passive IR (Starlight/NVG): full-range LOS & 0 light modifier in clear weather, ineffective on illuminated cards or weather/smoke; (9.3.2) Active IR: ignores light at Point-Blank (infantry) or Close ≤1 (vehicles); (9.3.3) Thermal: full-range LOS and ignores all light, weather, and smoke modifiers.' },
  '10': { title: '10.0 Vehicle Movement & Anti-Tank (AT) Combat', body: 'All combat against ground vehicles (Class V) and aircraft (Class A) is resolved as AT Combat interleaved with vehicle movement during Phase 3.6 (attacker first, alternating impulses).' },
  '10.1': { title: '10.1 Vehicle Command, Radio Nets & Allowed Orders', body: 'Vehicle platoons maintain dedicated radio comms, and Tank Platoon HQs fight as combat vehicles (10.1.1). Except Jeeps/Trucks (10.8.1), vehicles cannot use visual/verbal comms. In Command phase, vehicles may only Activate (10.4), Load/Embark (10.2), Rally (4.2.3a), or Cease/Shift Fire (10.1.2).' },
  '10.2': { title: '10.2 Transport: Embarking (10.2.1) & Disembarking (10.2.2)', body: 'Infantry embark in Command phase (marked Exposed; enclosed passengers have no LOS and ignore VOF). Disembarking occurs in Phase 3.6 after resolving VOF and Reaction Fire on the vehicle; passengers disembark Exposed.' },
  '10.3': { title: '10.3 Vehicle Fire & Basic VOF', body: 'Vehicles apply basic VOF against infantry (resolved in 3.7.4); A/H vehicles (including Pinned) spend 1 ammo for basic VOF while S vehicles save main ammo. A/H AT units do not apply basic VOF to armor-only cards.' },
  '10.4': { title: '10.4 Activating Vehicles, AT Infantry & AT Guns', body: 'Vehicles (even when Pinned!) and AT infantry/guns must Activate in Command phase to take actions in Phase 3.6, flipping to Moved/Fired afterward (cleared in Cleanup).' },
  '10.5': { title: '10.5 Vehicle Actions, VOF vs Vehicles (10.5.3) & Reaction Fire (10.5.4)', body: 'Alternating impulses: resolve non-AT VOF (10.5.3) → execute 1 action (Move card-by-card stopping in SLOW and barred from NO while ignoring en-route PCs; AT Fire; Move & Shoot; Concentrate Fire [no Jam]; Spot) → destination VOF → free Reaction Fire by un-acted AT units (10.5.4).' },
  '10.6': { title: '10.6 AT Resolution, Rapid Fire (10.6.1) & G! Check (10.6.2)', body: 'G! units first draw 2 (±Exp, +1/+2 Ambush) cards for a Grenade icon (still spends 1 ammo on failure, no Miss marker). Net Mod + Action Card AT value consults the 10.7 Table. Rapid Fire units scoring −4/−2/0/+2/+4 vs Class V may fire again and do not mark Moved/Fired on Reaction Fire!' },
  '10.7': { title: '10.7 AT Combat Results (Ground Vehicles V vs Aircraft A)', body: '≤−1 Burned / Crashed (Burning Wreck with permanent smoke; all crew/riders KIA); 0–1 Destroyed / Forced Landing (Wreck +1 cover; crew/riders become Fire Teams taking immediate hit); 2–3 Retreat / Damaged Abort (out for mission); 4–5 Pinned (auto-recovers at end of Phase 3.6 if unattacked!) / Undamaged Abort; ≥6 Miss.' },
  '10.8': { title: '10.8 Special Vehicle & Aircraft Rules (10.8.1–10.8.8)', body: '(10.8.1/10.8.8) Uncrewed Jeeps & radio-less Trucks; (10.8.2) Tank Riders disable tank weapons until dismounted and take auto-hit on Burn/Destroy/Pin; (10.8.3) AT Ambush at range ≤1 without unpinned infantry escort (−3, or −4 vs Pinned); (10.8.4) Immobile AT Guns; (10.8.5–7) UH-1M Gunships, O-2 FAC, and high-altitude AC-47 Spooky.' },
  '11': { title: '11.0 Transport Helicopters, Air Assault & Amphibious Planning', body: 'Covers Direct Support 4-turn helicopter cycle (11.1.1), Loiter (11.1.2), LZ designation & 4-craft/wreck cap (11.1.3), Control Sheet staging boxes (11.1.4), Hot LZ fire & reaction checks (11.1.5), Pre-Planned Air Assault stick splitting (11.2), and Amphibious Assaults (11.3).' },
  '11.1': { title: '11.1 Transport Helicopter Procedure (11.1.1) & Loiter (11.1.2)', body: 'Direct-support helicopters activated by CO HQ (1 pt activates all craft in the same box): T1 PZ→Inbound; T2 Inbound→Colored-Smoke LZ or Loiter (11.1.2); T3 LZ→Outbound (can load CASEVAC casualties); T4 Outbound→PZ (free). Fuel limits require airborne craft to move every turn.' },
  '11.1.2': { title: '11.1.2 Loitering', body: 'Inbound helicopters may divert to Loiter to delay landing 1 turn (automatic if LZ is full or unmarked). Craft in Loiter must land at an LZ or abort to Outbound in the next Phase 3.6.' },
  '11.1.3': { title: '11.1.3 Landing Zones (LZ)', body: 'Only terrain cards with a Helicopter icon may be designated as LZs (4.2.1l). Direct-support landings require Colored Smoke. Max 4 vehicles/aircraft INCLUDING Wrecks & Burning Wrecks per LZ card, and max 4 landings / 4 takeoffs per turn.' },
  '11.1.4': { title: '11.1.4 Helicopter Staging Boxes', body: 'Units in PZ, Inbound, Outbound, and Loiter cannot shoot or be shot, have unlimited stacking, no LOS to/from the map, and passengers are always Out of Communication.' },
  '11.1.5': { title: '11.1.5 Landing & Departing Under Fire (Hot LZ)', body: 'Upon landing, resolve LZ VOF (10.5.3) then Enemy Reaction AT Fire (10.5.4) BEFORE unloading troops/cargo. Resolve LZ VOF again when departing.' },
  '11.2': { title: '11.2 Pre-Planned Helicopter Assaults (11.2.1–11.2.2)', body: 'Pre-planned waves require no Command Points or colored smoke. Squads may detach 1-step sticks to fit UH-1 (3) / CH-47 (12) bays and set wave departure turns. Departing LZ craft take off first; passengers exceeding 16 ground steps must stay aboard.' },
  '11.3': { title: '11.3 Amphibious Assaults', body: 'Amphibious transports (LVTs) land in planned waves and always unload all passengers (excess over 16 steps must move off at first opportunity); passengers have no LOS, are out of comms, and ignore VOF.' },
  '12': { title: '12.0 Campaign Game & Reorganization', body: 'Links all missions in a Campaign Book, tracking Experience Points (12.1), inter-mission reorganization & returning POW guards (12.2), step promotions (12.3: Green→Line 1 XP, Line→Veteran 3 XP), replacements & returning Veterans (12.4: 1 Vet per 4 mission casualties), Company Roster (12.5), Multi-Step Experience Table (12.6), 10 purchasable Skills (12.7), and Standard / Survivor / Hardcore modes (12.8).' },
  '12.0': { title: '12.0 Campaign Game Overview', body: 'Links missions in sequence so unit step losses, experience grades, reorganizations, and purchased skills carry forward across the campaign.' },
  '12.1': { title: '12.1 Experience Points (XP)', body: 'Earned by clearing/securing cards, completing objectives, evacuating friendly casualties (+2 XP/step), and capturing enemies (+2 XP POW, +1 XP enemy casualty). Cards are never double-scored on retries, and XP earned on failed attempts may be spent during Retry setup (3.9).' },
  '12.2': { title: '12.2 Reorganizing the Company', body: 'Weapon teams, FOs, and HQs on their Fire Team face flip back to normal; all other Limited Action Teams revert to Green EXCEPT returning Prisoner Guards, which retain their original grade! Reset all ammo and fire missions; non-organic attachments cannot be rebuilt from company steps.' },
  '12.3': { title: '12.3 Improving Experience & Patrols (12.3.1)', body: 'Each step may promote at most once between missions/retries: Green→Line costs 1 XP, Line→Veteran costs 3 XP. Newly rebuilt 0-step HQs/Staff start Green and cannot promote immediately. In Patrol missions (12.3.1), only the patrolling platoon and attached company weapons/staff that accompanied it may spend its XP.' },
  '12.4': { title: '12.4 Replacements & Returning Veterans', body: 'Green replacements arrive only after winning a mission (or completing a patrol mission). Every 4 friendly casualties suffered in the just-completed mission (including retries, excluding captured POWs) yields 1 returning Veteran step (rounded down).' },
  '12.5': { title: '12.5 Company Roster', body: 'Tracks each organic unit\'s steps, experience grade, replacements, and skills across all missions.' },
  '12.6': { title: '12.6 Experience Levels of Multi-Step Units', body: '2-step: VV=Vet, V+L/G or LL=Line, else Green. 3-step: VVV or VVL=Vet; VVG, LL*, or GGV=Line; else Green. 4-step: ≥3V=Vet; 2V**, ≥3L, or LLVG=Line; ≥3G*=Green.' },
  '12.7': { title: '12.7 Purchasing Skills (Max 3 per HQ/Staff)', body: 'Platoon HQ skills may be used by any unit in that platoon; CO HQ & Staff skills may only be used by themselves (unused skills expire at mission end). Free (0 cmd pt): General Initiative (2 XP, +1 GI pt), Create Team (1 XP, detach 1-step team from 3–4 step squad), Extra Card Draw (1 XP, +1 card on next check). 1 cmd pt: Paralyzed→Assault (2 XP) / Fire Team (1 XP), Auto Spot / Cover / Infiltrate (1 XP each), Auto Concentrate Fire* / Auto Grenade* (1 XP each; still draw cards for Critical Hit, Jam, and Counterattack).' },
  '12.8': { title: '12.8 Campaign Victory Modes (Standard / Survivor / Hardcore)', body: '(1) Standard: complete every non-patrol mission within allowed retries; (2) Survivor: campaign continues even after failing all retries as long as CO HQ survives (failed mission grants 0 Green replacements and bars CO HQ promotion); (3) Hardcore: requires both completing every mission and CO HQ survival.' },
  '13': { title: '13.0 Urban Operations', body: 'Urban terrain cards divide blocks into 4 Street sectors and central Building/Courtyard sectors without standard Cover markers (13.1). Covers Urban Entry & Intra-Card Movement (13.2), Multi-Story Upper Floors & Rooftops (13.3), Walled Compounds (13.4), Barricades & Breaches (13.5–13.6), Connected Buildings (13.7), Point-Blank Sector Combat & Over-Stacking (13.8), and the Urban Hand Grenade & Pyrotechnics Table (13.9).' },
  '13.0': { title: '13.0 Urban Operations Overview', body: 'Opposing units may share the same urban sector, movement between sectors is restricted, and LOS/comms depend on exact sector and floor.' },
  '13.1': { title: '13.1 Urban Terrain Cards, Cover & Flamethrowers', body: 'Includes Large Interior, Complex (2 linked sectors), Separate (must exit via Street), and Walled Compound (Streets + Courtyard + Building). Streets and Courtyards count as NOT in cover for HQ Command draws and Enemy Activity, and CANNOT be targeted by Flamethrowers.' },
  '13.2': { title: '13.2 Urban Movement, Building Entry (13.2.2) & New-VOF Stop (13.2.5)', body: 'Enter nearest Street from adjacent card (13.2.1). Enter unbarricaded Building only if friendly present, unoccupied & no PC, or enemy under Grenade / All Pinned / Smoke on card (13.2.2). Vehicles use Streets only (intra-card street move resolves both start & end VOF + Reaction Fire). Intra-card moves allowed multiple times while Exposed (13.2.3; visual comms per sector), but entering previously unapplied VOF forces an immediate stop for the turn (13.2.5).' },
  '13.3': { title: '13.3 Multi-Story Buildings & Rooftops', body: 'Climb/descend within the same sector (Ground ↔ Upper ↔ Roof; horizontal moves at Upper level allowed in Complex/Connected buildings). Upper Floor suffers −1 NCM vs H VOF or Incoming fire; Roof cover (+1) does not stack with Building cover.' },
  '13.4': { title: '13.4 Walled Compounds', body: 'Must enter Courtyard from Street first via Outer-Wall Breach or Scaling Wall (unexposed units only, 13.4.1), then enter Compound Building. Upper Floor firing into Courtyard automatically applies Concentrate Fire in Combat (13.4.2).' },
  '13.5': { title: '13.5 Barricades', body: 'Prevents all external entry into Building sectors on that card until Breached (13.6); internal & Connected Building movement is unaffected.' },
  '13.6': { title: '13.6 Creating Breaches (13.6.1 Demo / 13.6.2 Heavy Weapons)', body: 'A Breach allows entry into Barricaded buildings, Compound courtyards, or 1-action direct entry from an adjacent card into a non-Compound building (ignoring street VOF). Demo Breach hits all enemies in 1 random building sector (or Courtyard if breaching outer wall, 13.6.1); RCLs/Rockets/Tank Guns may also breach (13.6.2).' },
  '13.7': { title: '13.7 Connected Buildings', body: 'No street along connected edge; units inside Buildings cross directly to the adjacent Connected Building in 1 action WITHOUT becoming Exposed! All connected building sectors have mutual LOS.' },
  '13.8': { title: '13.8 Urban Point-Blank Combat (13.8.1), LOS (13.8.2) & PCs (13.8.3)', body: 'Units sharing a sector fire only within that sector; unshared sectors fire at all opposing LOS sectors on the card. Critical Hits reduce sector cover to 0; Grenade/Demo Misses affect the whole card; Building sectors suffer −1 NCM per step over 3 per side (13.8.1). Central buildings block LOS to opposite streets (13.8.2).' },
  '13.9': { title: '13.9 Hand Grenades & Pyrotechnics in Urban Terrain (13.9.1–13.9.3)', body: 'Uses the 13.9 Legal Target Table (including Street/Roof → Adjacent Card Street and up/down 1 floor in same sector). Urban Smoke affects only its sector: LOS can trace INTO smoke, never OUT; Street Smoke blocks all elevations across that street, while Building Smoke stays in its single sector/floor (13.9.3).' },
  'PC': { title: 'Glossary: Potential Contact (PC)', body: 'Indicates possible hidden enemies on a terrain card. Checked during Mutual Combat by drawing Action Cards.' },
  'NCM': { title: 'Glossary: Net Combat Modifier (NCM)', body: 'Total modifier applied to incoming fire (Terrain Cover + Cover Marker - Exposed -2). Higher values protect the target.' },
  'VOF': { title: 'Glossary: Volume of Fire (VOF)', body: 'Firepower affecting a card: S (Small Arms), A (Automatic), H (Heavy), P (Pinned).' },
  'LOS': { title: 'Glossary: Line of Sight (LOS)', body: 'Determines whether a unit can see another terrain card. Friendly LOS automatically reveals face-down terrain cards with a yellow arrow.' }
};

function lookupRule(ref) {
  const dict = window.FOF_LANG === 'en' ? RULES_EN : RULES;
  const clean = ref.replace(/^§+/, '').trim();
  if (dict[clean]) return dict[clean];
  // Try stripping trailing letter (e.g. 4.2.2a -> 4.2.2) or falling back to parent section
  const parts = clean.split('.');
  while (parts.length > 0) {
    const key = parts.join('.');
    if (dict[key]) return dict[key];
    const noLetter = key.replace(/[a-zA-Z]+$/, '');
    if (dict[noLetter]) return dict[noLetter];
    parts.pop();
  }
  return window.FOF_LANG === 'en'
    ? { title: 'Rule ' + clean, body: 'Refer to Fields of Fire Deluxe 3rd Edition Rulebook section ' + clean + '.' }
    : { title: '規則 ' + clean, body: '請參考《Fields of Fire Deluxe》第三版規則書第 ' + clean + ' 節。' };
}

let dlg;
function showRule(ref) {
  if (!dlg) {
    dlg = document.createElement('dialog');
    dlg.id = 'ruleDialog';
    dlg.innerHTML = '<div class="modalhead"><h2 id="ruleDialogTitle"></h2><button type="button" id="ruleDialogClose" aria-label="關閉">×</button></div><div class="modalcontent"><p id="ruleDialogBody"></p><div class="buttonrow"><button type="button" class="primary" id="ruleDialogOk">知道了</button></div></div>';
    document.body.append(dlg);
    dlg.querySelector('#ruleDialogClose').addEventListener('click', () => dlg.close());
    dlg.querySelector('#ruleDialogOk').addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  }
  const info = lookupRule(ref);
  dlg.querySelector('#ruleDialogTitle').textContent = info.title.replace(/§/g, '');
  dlg.querySelector('#ruleDialogBody').textContent = info.body.replace(/§(\d+(?:\.\d+)*[a-zA-Z]?(?:[–-]\d+(?:\.\d+)*)?)/g, '($1)');
  if (!dlg.open) dlg.showModal();
}

const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'BUTTON', 'A', 'INPUT', 'TEXTAREA', 'SELECT', 'OPTION']);
const RULE_RE = /§\d+(?:\.\d+)*[a-zA-Z]?(?:[–-]\d+(?:\.\d+)*)?|(?<=[(\uff08])\d+\.\d+(?:\.\d+)*[a-zA-Z]?(?=[)\uff09])/g;

function linkifyNode(root) {
  if (!root || (root.nodeType === 1 && (SKIP_TAGS.has(root.tagName) || root.id === 'ruleDialog'))) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (!node.nodeValue || (!node.nodeValue.includes('§') && !/[(\uff08]\d+\.\d+/.test(node.nodeValue))) return NodeFilter.FILTER_REJECT;
      const p = node.parentElement;
      if (!p || SKIP_TAGS.has(p.tagName) || p.closest('#ruleDialog,.rule-ref')) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    }
  });
  const nodes = [];
  let n;
  while ((n = walker.nextNode())) nodes.push(n);
  for (const textNode of nodes) {
    const text = textNode.nodeValue;
    RULE_RE.lastIndex = 0;
    let last = 0, match;
    const frag = document.createDocumentFragment();
    while ((match = RULE_RE.exec(text))) {
      if (match.index > last) frag.append(text.slice(last, match.index));
      const num = match[0].replace(/^§+/, '');
      const prevChar = text[match.index - 1] || '';
      const nextChar = text[match.index + match[0].length] || '';
      const inParens = (prevChar === '(' || prevChar === '（') && (nextChar === ')' || nextChar === '）');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'rule-ref';
      btn.dataset.rule = num;
      btn.textContent = inParens ? num : '(' + num + ')';
      frag.append(btn);
      last = match.index + match[0].length;
    }
    if (last === 0) continue;
    if (last < text.length) frag.append(text.slice(last));
    textNode.replaceWith(frag);
  }
}

document.addEventListener('click', e => {
  const btn = e.target.closest('.rule-ref');
  if (!btn) return;
  e.preventDefault();
  e.stopPropagation();
  showRule(btn.dataset.rule);
}, true);

const observer = new MutationObserver(mutations => {
  for (const m of mutations) {
    for (const node of m.addedNodes) {
      if (node.nodeType === 1 || node.nodeType === 3) linkifyNode(node.nodeType === 3 ? node.parentElement : node);
    }
  }
});

window.addEventListener('DOMContentLoaded', () => {
  const stripBtnSection = root => {
    if (!root || root.nodeType !== 1) return;
    for (const b of root.querySelectorAll('button:not(.rule-ref)')) {
      if (b.textContent && b.textContent.includes('§')) {
        b.textContent = b.textContent.replace(/§(\d+(?:\.\d+)*[a-zA-Z]?)/g, '$1');
      }
    }
  };
  linkifyNode(document.body);
  stripBtnSection(document.body);
  const fullObserver = new MutationObserver(mutations => {
    for (const m of mutations) {
      for (const node of m.addedNodes) {
        if (node.nodeType === 1) { linkifyNode(node); stripBtnSection(node); }
        else if (node.nodeType === 3) linkifyNode(node.parentElement);
      }
    }
  });
  fullObserver.observe(document.body, { childList: true, subtree: true });
});
window.FOF_RULE_LINKS = { lookupRule, showRule };
})();
