// Text for English and Japanese. Every key must exist in both (checked by npm test).

export const LANGS = ['en', 'ja'];

export const dict = {
  en: {
    'title.name': 'The Museum Remembers',
    'title.tagline': 'At night, the exhibits remember what we used to believe.',
    'title.start': 'Start',
    'title.howto': 'How to play',
    'title.close': 'Close',
    'title.language': 'Language',
    'title.sound': 'Sound',
    'title.soundPrompt': 'Choose your sound setting',
    'title.progress': 'Nights survived: {n}',
    'title.startNight': 'Start (Night {n})',
    'sound.on': 'Sound on (recommended)',
    'sound.off': 'No sound',
    'lang.en': 'English',
    'lang.ja': '日本語',
    'howto.title': 'Night Security: Rules',
    'howto.rule.1': 'Watch every camera.',
    'howto.rule.2': 'If an exhibit is wrong, select it and report it.',
    'howto.rule.3': 'Do not leave your post before dawn.',
    'howto.controls':
      'Switch cameras: Left / Right Shift, ← →, number keys 1–6\n' +
      'Report: click (tap) the exhibit\n' +
      'Archive photo: Space (3 per night, 3 seconds each)\n' +
      'Pause: Esc',
    'howto.sticky': 'On Windows, pressing Shift five times may open the Sticky Keys dialog. If it appears, choose "No", or use the ← → keys.',
    'howto.controls.touch':
      'Switch cameras: tap CAM 1–6 on the right\n' +
      'Report: tap the exhibit (or its plaque)\n' +
      'Archive photo: the button on the right (3 per night, 3 seconds each)\n' +
      'Pause: the Pause button at the bottom right',
    'rotate.text': 'Rotate your phone to landscape',

    'title.night': 'Night',
    'title.archive': 'Archive ({n}/{total})',
    'title.endings': 'Endings',
    'ending.mark.restore': 'As Currently Understood',
    'ending.mark.keep': 'Not Yet Named',
    'ending.unseen': '???',

    'intro.night': 'NIGHT {n}',
    'intro.log': 'Security log, night {n}',
    'intro.begin': 'Begin the shift',

    'archive.title': 'Archive',
    'archive.count': '{n} of {total} cards',
    'archive.locked': 'Not found yet',
    'archive.lockedBody': 'When this exhibit returns to an old idea, report it and set it right. Its card opens here.',
    'archive.tab.cards': 'Theory cards',
    'archive.tab.logs': 'Security log',
    'archive.log.night': 'Night {n}',
    'archive.log.unknown': '???',
    'archive.log.unread': 'Not read yet',
    'archive.log.blank': '(This page is blank.)',
    'card.new': 'Archive card: {name} — {old}',
    'card.when': 'When / who',
    'card.why': 'Why it changed',
    'card.of': '{i} / {n}',

    'hud.unknown': 'Matches no record: CAM {n}',
    // finale.ask: three lines (\n). ending.restore / ending.keep: two lines (\n), the second comes a moment later.
    'finale.ask': 'No match with the daytime record.\nNo match with any past reconstruction.\nNobody has published this shape yet.',
    'finale.restore': "Put it back to today's theory",
    'finale.keep': 'Leave it as it is',

    'ending.restore': "The exhibit went back to today's theory.\nTen years later, a new paper came out. The animal in it looked like the one you saw that night.",
    'ending.keep': 'The next morning, nobody noticed.\nTen years later, a new paper came out. The animal in it looked like the one you saw that night.',
    'ending.common': 'The right shape is only ever right for now.',
    'ending.no': 'ENDING {n} / {total}',
    'ending.true': 'TRUE ENDING',
    'ending.true.name': 'Night Shift',
    'ending.drawer': 'There is something at the back of the drawer you have not read yet. (Archive {n} / {total})',
    'ending.onemore': 'There was one more page at the back of the drawer.',
    'duty.title': 'Duty record — Nights 1–5',
    'duty.found': 'Anomalies reported',
    'duty.missed': 'Anomalies missed',
    'duty.false': 'Wrong reports',
    'duty.retries': 'Nights repeated (lost)',
    'duty.archiveUses': 'Archive photos used',
    'duty.archive': 'Theory archive',
    'duty.plaque': 'The plaque in the Prep Lab',
    'duty.plaque.read': 'read',
    'lastlog.head': 'Security log, last page',
    'lastlog.title': 'R’s last entry',
    'credits.by': 'A game by',
    'credits.studio': 'Rakko & Manabu',
    'credits.event': 'Made for GitHub Game Off 2026',
    'credits.ai': 'Code and text were written with the help of an AI assistant (Claude).',
    'common.continue': 'Click to continue',
    'common.continue.touch': 'Tap to continue',

    'hud.cameras': 'Cameras',
    'hud.cam': 'CAM {n}',
    'hud.rec': 'REC',
    'hud.night': 'NIGHT {n}',
    'hud.reported': 'Reported: {n}',
    'hud.warnings': 'Warnings',
    'hud.noWarnings': 'No warnings',
    'hud.absent': 'Exhibit missing: CAM {n}',
    'hud.corridor': 'Something is in the corridor: CAM {n}',
    'hud.door': 'It is at the door: CAM {n}',
    'hud.hint': 'Check CAM {n}',
    'hud.pause': 'Pause',
    'hud.prev': 'Prev',
    'hud.next': 'Next',

    'report.ask': 'Report an anomaly?',
    'report.yes': 'Report',
    'report.no': 'Cancel',
    'report.fixed': 'Anomaly corrected',
    'report.none': 'No anomaly',
    'report.verifying': 'VERIFYING…',
    'report.absent': 'The exhibit is not on its pedestal',
    'report.repelled': 'It went back to its pedestal',
    'report.room': 'Report this room?',
    'fixture.guardPlaque': 'This plaque has been on record since opening day.',

    'osd.missing': 'UNABLE TO CONFIRM EXHIBIT',
    'osd.noSignal': 'NO SIGNAL',
    'tip.absent': 'An exhibit has left its pedestal. Check the corridor (CAM 6).',
    'tip.archive': 'Press Archive photo to compare with how it was (3 per night).',

    'type.old': 'Old shape',
    'type.duplicate': 'One extra',
    'type.vanish': 'Missing',
    'type.label': 'Plaque changed',
    'type.dark': 'Lights out',
    'type.flip': 'Facing the wrong way',
    'type.swap': 'Changed places',
    'type.upside': 'Upside down',
    'type.prints': 'Footprints',
    'type.intruder': 'Someone there',
    'hud.untilDawn': 'UNTIL DAWN',
    'hud.archive': 'Archive photo — {n} left',
    'hud.missed': 'Missed: CAM {n} ({type})',
    'osd.archive': 'ARCHIVE PHOTO',
    'explain.old': 'It had gone back to an old reconstruction.',
    'explain.duplicate': 'There was one too many.',
    'explain.vanish': 'The exhibit was missing.',
    'explain.label': 'The plaque had been rewritten.',
    'explain.dark': 'The lights were out.',
    'explain.flip': 'It was facing the wrong way.',
    'explain.swap': 'Two exhibits had changed places.',
    'explain.upside': 'It was hanging upside down.',
    'explain.prints': 'There were footprints on the floor.',
    'explain.intruder': 'Someone was standing there.',

    'settings.reduceScare': 'Reduce jump scares',
    'settings.sound': 'Sound',
    'settings.volume': 'Volume',
    'volume.0': 'Low',
    'volume.1': 'Mid',
    'volume.2': 'High',
    'title.scareNotice': 'This game contains jump scares. You can reduce them in the settings.',
    'common.on': 'ON',
    'common.off': 'OFF',

    'pause.title': 'Paused',
    'pause.resume': 'Resume',
    'pause.quit': 'Quit to title',
    'pause.seed': 'seed {seed}',

    'clear.title': '6:00 AM',
    'clear.sub': 'You made it through Night {n}.',
    'clear.found': 'Anomalies found: {n}',
    'clear.missed': 'Anomalies missed: {n}',
    'clear.false': 'False reports: {n}',
    'clear.next': 'Next night',
    'clear.cards': 'New in the archive',

    'fail.title': 'The night shift never ended.',
    'fail.retry': 'Retry NIGHT {n}',
    'common.toTitle': 'Title',

    'room.triassic': 'Triassic Hall',
    'room.jurassic': 'Jurassic Hall',
    'room.cretaceous': 'Cretaceous Hall',
    'room.seasky': 'Sea & Sky Gallery',
    'room.preplab': 'Prep Lab',
    'room.corridor': 'Security Corridor',

    'ex.coelophysis': 'Coelophysis',
    'ex.plateosaurus': 'Plateosaurus',
    'ex.eoraptor': 'Eoraptor',
    'ex.apatosaurus': 'Apatosaurus',
    'ex.diplodocus': 'Diplodocus',
    'ex.brachiosaurus': 'Brachiosaurus',
    'ex.stegosaurus': 'Stegosaurus',
    'ex.trex': 'Tyrannosaurus rex',
    'ex.iguanodon': 'Iguanodon',
    'ex.velociraptor': 'Velociraptor',
    'ex.spinosaurus': 'Spinosaurus',
    'ex.oviraptor': 'Oviraptor',
    'ex.elasmosaurus': 'Elasmosaurus',
    'ex.pteranodon': 'Pteranodon',
    'ex.mosasaurus': 'Mosasaurus',
    'ex.triceratops-skull': 'Triceratops skull',
    'ex.skeleton': 'Skeleton (in assembly)',
    'ex.workbench': 'Workbench',

    'label.brontosaurus': 'Brontosaurus',
    'label.eggThief': 'Egg Thief',
    'label.cannibal': 'The cannibal dinosaur',
    'label.bison': 'Bison alticornis',
    'label.itWasHere': 'It was here before you',
    'label.dontLook': 'DO NOT LOOK BACK',
    'ex.guardPlaque': 'Night Guard\n20th-century restoration',
  },
  ja: {
    'title.name': 'The Museum Remembers',
    'title.tagline': '夜になると、展示は昔の学説を思い出す。',
    'title.start': 'はじめる',
    'title.howto': '遊び方',
    'title.close': '閉じる',
    'title.language': '言語',
    'title.sound': '音',
    'title.soundPrompt': '音の設定を選んでください',
    'title.progress': '生き延びた夜：{n}',
    'title.startNight': 'はじめる（{n}夜目）',
    'sound.on': '音あり（おすすめ）',
    'sound.off': '音なし',
    'lang.en': 'English',
    'lang.ja': '日本語',
    'howto.title': '夜間警備の心得',
    'howto.rule.1': 'すべてのカメラを見張ること。',
    'howto.rule.2': '展示に異変を見つけたら、その展示を選んで報告すること。',
    'howto.rule.3': '夜明けまで、持ち場を離れないこと。',
    'howto.controls':
      'カメラの切り替え：左右の Shift／← →／数字キー 1〜6\n' +
      '報告：展示をクリック（タップ）\n' +
      '昼の記録：Space（一晩に3回、3秒ずつ）\n' +
      '一時停止：Esc',
    'howto.sticky': 'Windows では Shift を5回続けて押すと「固定キー機能」の確認が出ることがあります。出たら「いいえ」を選ぶか、← → キーを使ってください。',
    'howto.controls.touch':
      'カメラの切り替え：右の CAM 1〜6 をタップ\n' +
      '報告：展示（または札）をタップ\n' +
      '昼の記録：右のボタン（一晩に3回、3秒ずつ）\n' +
      '一時停止：右下の一時停止ボタン',
    'rotate.text': 'スマホを横にしてください',

    'title.night': '夜',
    'title.archive': 'アーカイブ（{n}/{total}）',
    'title.endings': '結末',
    'ending.mark.restore': 'いまの学説',
    'ending.mark.keep': 'まだ名前のない姿',
    'ending.unseen': '？？？',

    'intro.night': 'NIGHT {n}',
    'intro.log': '警備日誌　{n}夜目',
    'intro.begin': '夜勤をはじめる',

    'archive.title': 'アーカイブ',
    'archive.count': '{total}枚中 {n} 枚',
    'archive.locked': 'まだ見つけていない',
    'archive.lockedBody': 'この展示が昔の学説に戻ったとき、報告して直すと、ここでカードが読めるようになる。',
    'archive.tab.cards': '学説カード',
    'archive.tab.logs': '警備日誌',
    'archive.log.night': '{n}夜目',
    'archive.log.unknown': '？？？',
    'archive.log.unread': 'まだ読んでいない',
    'archive.log.blank': '（このページは白紙）',
    'card.new': 'アーカイブ：{name}　{old}',
    'card.when': 'いつ・だれ',
    'card.why': 'なぜ変わったか',
    'card.of': '{i} / {n}',

    'hud.unknown': '記録にない姿：CAM {n}',
    'finale.ask': '昼の記録と一致しません。\n過去のどの復元とも一致しません。\nまだ、だれも発表していない姿です。',
    'finale.restore': 'いまの学説の姿に戻す',
    'finale.keep': 'このままにしておく',

    'ending.restore': '展示は、いまの学説どおりの姿に戻った。\n10年後、新しい論文が出た。そこに描かれていたのは、あの夜の姿だった。',
    'ending.keep': '翌朝、だれも気づかなかった。\n10年後、新しい論文が出た。そこに描かれていたのは、あの夜の姿だった。',
    'ending.common': '正しい姿は、いつも「いまのところ」のものだ。',
    'ending.no': 'ENDING {n} / {total}',
    'ending.true': 'TRUE ENDING',
    'ending.true.name': '夜勤',
    'ending.drawer': '引き出しの奥に、まだ読んでいない記録がある。（アーカイブ {n} / {total}）',
    'ending.onemore': '引き出しの奥に、もう1枚あった。',
    'duty.title': '勤務記録　1〜5夜',
    'duty.found': '報告した異変',
    'duty.missed': '見逃した異変',
    'duty.false': 'まちがい報告',
    'duty.retries': 'やり直した夜（失敗）',
    'duty.archiveUses': '昼の記録を使った回数',
    'duty.archive': '学説アーカイブ',
    'duty.plaque': '標本準備室の札',
    'duty.plaque.read': '読んだ',
    'lastlog.head': '警備日誌　最後のページ',
    'lastlog.title': 'R の最後の記録',
    'credits.by': '制作',
    'credits.studio': 'ラッコとまなぶ',
    'credits.event': 'GitHub Game Off 2026 参加作品',
    'credits.ai': 'コードと文章の作成に、AI アシスタント（Claude）を利用しています。',
    'common.continue': 'クリックで次へ',
    'common.continue.touch': 'タップで次へ',

    'hud.cameras': 'カメラ',
    'hud.cam': 'CAM {n}',
    'hud.rec': 'REC',
    'hud.night': '{n}夜目',
    'hud.reported': '報告済み：{n}',
    'hud.warnings': '警告',
    'hud.noWarnings': '警告なし',
    'hud.absent': '展示物が見当たりません：CAM {n}',
    'hud.corridor': '廊下に何かいます：CAM {n}',
    'hud.door': 'ドアの前にいます：CAM {n}',
    'hud.hint': 'CAM {n} を確認',
    'hud.pause': '一時停止',
    'hud.prev': '前へ',
    'hud.next': '次へ',

    'report.ask': '異変を報告する？',
    'report.yes': '報告する',
    'report.no': 'やめる',
    'report.fixed': '異変を修正しました',
    'report.none': '異常なし',
    'report.verifying': '照合中…',
    'report.absent': '台に展示物がありません',
    'report.repelled': '展示を台に追い返しました',
    'report.room': 'この部屋を報告しますか？',
    'fixture.guardPlaque': 'この札は、開館時から記録にあります。',

    'osd.missing': '展示物を確認できません',
    'osd.noSignal': 'NO SIGNAL',
    'tip.absent': '展示が台を離れました。廊下（CAM 6）を確認してください',
    'tip.archive': '『昼の記録』を押すと、もとの姿と見比べられます（一晩に3回まで）',

    'type.old': '姿が古くなる',
    'type.duplicate': '1体増える',
    'type.vanish': 'いなくなる',
    'type.label': '札が書き換わる',
    'type.dark': '照明が落ちる',
    'type.flip': '向きが逆になる',
    'type.swap': '入れかわる',
    'type.upside': 'さかさまになる',
    'type.prints': '足あとが残る',
    'type.intruder': 'だれかいる',
    'hud.untilDawn': '夜明けまで',
    'hud.archive': '昼の記録　残り {n}',
    'hud.missed': '見逃し：CAM {n}（{type}）',
    'osd.archive': '記録写真',
    'explain.old': '古い学説の姿に戻っていました',
    'explain.duplicate': '1体多くなっていました',
    'explain.vanish': '展示がなくなっていました',
    'explain.label': '札が書き換えられていました',
    'explain.dark': '照明が落ちていました',
    'explain.flip': '向きが逆になっていました',
    'explain.swap': '2つの展示が入れかわっていました',
    'explain.upside': 'さかさまに吊られていました',
    'explain.prints': '床に足あとが残っていました',
    'explain.intruder': 'だれかが立っていました',

    'settings.reduceScare': '驚かし演出を弱める',
    'settings.sound': '音',
    'settings.volume': '音量',
    'volume.0': '小',
    'volume.1': '中',
    'volume.2': '大',
    'title.scareNotice': 'このゲームには驚かす演出があります。設定で弱められます',
    'common.on': 'ON',
    'common.off': 'OFF',

    'pause.title': '一時停止',
    'pause.resume': '再開',
    'pause.quit': 'タイトルへ戻る',
    'pause.seed': 'seed {seed}',

    'clear.title': '午前6時',
    'clear.sub': '{n}夜目を乗り切りました。',
    'clear.found': '見つけた異変：{n}',
    'clear.missed': '見逃した異変：{n}',
    'clear.false': 'まちがい報告：{n}',
    'clear.next': '次の夜へ',
    'clear.cards': 'アーカイブに追加',

    'fail.title': '夜勤は終わらなかった',
    'fail.retry': 'NIGHT {n} をやり直す',
    'common.toTitle': 'タイトル',

    'room.triassic': '三畳紀ホール',
    'room.jurassic': 'ジュラ紀ホール',
    'room.cretaceous': '白亜紀ホール',
    'room.seasky': '海と空の展示室',
    'room.preplab': '標本準備室',
    'room.corridor': '警備室前の廊下',

    'ex.coelophysis': 'コエロフィシス',
    'ex.plateosaurus': 'プラテオサウルス',
    'ex.eoraptor': 'エオラプトル',
    'ex.apatosaurus': 'アパトサウルス',
    'ex.diplodocus': 'ディプロドクス',
    'ex.brachiosaurus': 'ブラキオサウルス',
    'ex.stegosaurus': 'ステゴサウルス',
    'ex.trex': 'ティラノサウルス',
    'ex.iguanodon': 'イグアノドン',
    'ex.velociraptor': 'ヴェロキラプトル',
    'ex.spinosaurus': 'スピノサウルス',
    'ex.oviraptor': 'オヴィラプトル',
    'ex.elasmosaurus': 'エラスモサウルス',
    'ex.pteranodon': 'プテラノドン',
    'ex.mosasaurus': 'モササウルス',
    'ex.triceratops-skull': 'トリケラトプスの頭骨',
    'ex.skeleton': '組み立て中の骨格',
    'ex.workbench': '作業台',

    'label.brontosaurus': 'ブロントサウルス',
    'label.eggThief': '卵どろぼう',
    'label.cannibal': '共食いをした恐竜',
    'label.bison': 'バイソン・アルティコルニス',
    'label.itWasHere': 'あなたより先に、ここにいた',
    'label.dontLook': '振り返るな',
    'ex.guardPlaque': '夜間警備員　20世紀の復元',
  },
};

let current = 'en';

export function detectLang(nav) {
  const list = [];
  if (nav && Array.isArray(nav.languages)) list.push(...nav.languages);
  if (nav && nav.language) list.push(nav.language);
  const first = String(list[0] || '').toLowerCase();
  return first.startsWith('ja') ? 'ja' : 'en';
}

export function normalizeLang(l) {
  return LANGS.includes(l) ? l : null;
}

export function setLang(l) {
  current = normalizeLang(l) || 'en';
}

export function getLang() {
  return current;
}

// Touch layout: a key with a "<key>.touch" text shows that one instead (tap, not click; no keys to press)
let touchText = false;
export function setTouchText(on) {
  touchText = !!on;
}
export function isTouchText() {
  return touchText;
}

export function t(key, params) {
  let s;
  if (touchText) s = dict[current][`${key}.touch`] ?? dict.en[`${key}.touch`];
  if (s === undefined) s = dict[current][key];
  if (s === undefined) s = dict.en[key];
  if (s === undefined) return key;
  if (params) for (const k of Object.keys(params)) s = s.split(`{${k}}`).join(String(params[k]));
  return s;
}
