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
    'howto.body':
      'You are the night guard of a dinosaur museum. Watch the six cameras until 6:00 AM.\n' +
      'While you are not looking, the exhibits change. Click (or tap) a changed exhibit and report it to set it right.\n' +
      'A wrong report locks the cameras for 5 seconds while the system verifies.\n' +
      'An exhibit left changed for too long steps down from its pedestal and comes along the corridor (CAM 6) toward you. Report its shadow in the corridor to send it back.\n' +
      'It does not move while CAM 6 is on screen. If it reaches you, the night is lost.\n' +
      'Hold "Day record" (or Space) to see the room as it should look, and compare. The clock keeps running, and you cannot report meanwhile (not on CAM 6).\n\n' +
      'Left Shift / Right Shift: previous / next camera\n' +
      '← → or A D, number keys 1–6, or the camera list: switch cameras\n' +
      'Space (hold): day record\n' +
      'Esc: pause\n\n' +
      'On Windows, pressing Shift five times may open the Sticky Keys dialog. If it appears, choose "No", or use the ← → keys.',

    'title.night': 'Night',
    'title.archive': 'Archive ({n}/{total})',
    'title.endings': 'Endings',
    'ending.mark.restore': 'Restored',
    'ending.mark.keep': 'Left as it was',

    'intro.night': 'NIGHT {n}',
    'intro.log': 'Security log, night {n}',
    'intro.begin': 'Begin the shift',

    'archive.title': 'Archive',
    'archive.count': '{n} of {total} cards',
    'archive.locked': 'Not found yet',
    'archive.lockedBody': 'When this exhibit returns to an old idea, report it and set it right. Its card opens here.',
    'card.new': 'Archive card: {name} — {old}',
    'card.when': 'When / who',
    'card.why': 'Why it changed',
    'card.of': '{i} / {n}',

    'hud.unknown': 'Matches no record: CAM {n}',
    'finale.ask': 'No restoration of any era looks like this.',
    'finale.restore': 'Restore the current look',
    'finale.keep': 'Leave it as it is',

    'ending.restore': 'The exhibits match current science. — For now.',
    'ending.keep': 'The next morning, no one noticed. Ten years later, a paper came out.',
    'ending.common': 'The right shape is always “for now.”',
    'credits.by': 'A game by',
    'credits.studio': 'Rakko Games',
    'credits.event': 'Made for GitHub Game Off 2026',
    'credits.ai': 'Code and text were written with the help of an AI assistant (Claude).',
    'common.continue': 'Click to continue',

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

    'osd.missing': 'UNABLE TO CONFIRM EXHIBIT',
    'osd.noSignal': 'NO SIGNAL',
    'tip.absent': 'An exhibit has left its pedestal. Check the corridor (CAM 6).',
    'tip.archive': 'Hold "Day record" to compare with how the room should look.',

    'type.old': 'Old shape',
    'type.duplicate': 'One extra',
    'type.vanish': 'Missing',
    'type.label': 'Plaque changed',
    'type.dark': 'Lights out',
    'type.flip': 'Facing the wrong way',
    'notice.new': 'NEW',
    'intro.notice': 'Watch for tonight',
    'hud.tonight': "Tonight's anomalies",
    'hud.archive': 'Day record (hold Space)',
    'hud.missed': 'Missed: CAM {n} ({type})',
    'osd.archive': 'ARCHIVE PHOTO',
    'explain.old': 'It had gone back to an old reconstruction.',
    'explain.duplicate': 'There was one too many.',
    'explain.vanish': 'The exhibit was missing.',
    'explain.label': 'The plaque had been rewritten.',
    'explain.dark': 'The lights were out.',
    'explain.flip': 'It was facing the wrong way.',
    'howto.types': 'Kinds of anomaly',
    'howto.type.old': 'An exhibit takes the shape of an old scientific idea.',
    'howto.type.duplicate': 'One more of the same exhibit stands beside it.',
    'howto.type.vanish': 'An exhibit is gone from its place.',
    'howto.type.label': 'The plaque under an exhibit says something else.',
    'howto.type.dark': 'The lights of the whole room go out. Report any exhibit there.',
    'howto.type.flip': 'An exhibit faces the other way, mirrored.',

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
    'howto.body':
      'あなたは恐竜博物館の夜間警備員です。午前6時まで、6台の監視カメラを見張ってください。\n' +
      '見ていない間に、展示が変わります。変わった展示をクリック（タップ）して報告すると、元に戻ります。\n' +
      'まちがった報告をすると、照合のためカメラが5秒間操作できなくなります。\n' +
      '変わったまま放っておいた展示は、台からおりて廊下（CAM 6）を警備室へ近づいてきます。廊下の影を報告すると追い返せます。\n' +
      'CAM 6 を映している間は、影は動きません。たどり着かれると失敗です。\n' +
      '「昼の記録」（または Space）を押している間、その部屋の正しい姿が映り、見比べられます。その間も時計は進み、報告はできません（CAM 6 では使えません）。\n\n' +
      '左 Shift／右 Shift：前のカメラ／次のカメラ\n' +
      '← → または A D、数字キー 1〜6、カメラ一覧：カメラの切り替え\n' +
      'Space（押している間）：昼の記録\n' +
      'Esc：一時停止\n\n' +
      'Windows では Shift を5回続けて押すと「固定キー機能」の確認が出ることがあります。出たら「いいえ」を選ぶか、← → キーを使ってください。',

    'title.night': '夜',
    'title.archive': 'アーカイブ（{n}/{total}）',
    'title.endings': '結末',
    'ending.mark.restore': '戻した',
    'ending.mark.keep': 'そのままにした',

    'intro.night': 'NIGHT {n}',
    'intro.log': '警備日誌　{n}夜目',
    'intro.begin': '夜勤をはじめる',

    'archive.title': 'アーカイブ',
    'archive.count': '{total}枚中 {n} 枚',
    'archive.locked': 'まだ見つけていない',
    'archive.lockedBody': 'この展示が昔の学説に戻ったとき、報告して直すと、ここでカードが読めるようになる。',
    'card.new': 'アーカイブ：{name}　{old}',
    'card.when': 'いつ・だれ',
    'card.why': 'なぜ変わったか',
    'card.of': '{i} / {n}',

    'hud.unknown': '記録にない姿：CAM {n}',
    'finale.ask': 'どの時代の復元にもない姿だ。',
    'finale.restore': '今の姿に戻す',
    'finale.keep': 'そのままにする',

    'ending.restore': '展示は現在の学説のとおりです。——今のところは。',
    'ending.keep': '翌朝、だれも気づかなかった。10年後、論文が出た。',
    'ending.common': '正しい姿は、いつも"今のところ"だ。',
    'credits.by': '制作',
    'credits.studio': 'Rakko Games',
    'credits.event': 'GitHub Game Off 2026 参加作品',
    'credits.ai': 'コードと文章の作成に、AI アシスタント（Claude）を利用しています。',
    'common.continue': 'クリックで次へ',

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

    'osd.missing': '展示物を確認できません',
    'osd.noSignal': 'NO SIGNAL',
    'tip.absent': '展示が台を離れました。廊下（CAM 6）を確認してください',
    'tip.archive': '『昼の記録』を押すと、もとの姿と見比べられます',

    'type.old': '姿が古くなる',
    'type.duplicate': '1体増える',
    'type.vanish': 'いなくなる',
    'type.label': '札が書き換わる',
    'type.dark': '照明が落ちる',
    'type.flip': '向きが逆になる',
    'notice.new': 'NEW',
    'intro.notice': '今夜の注意',
    'hud.tonight': '今夜の異変',
    'hud.archive': '昼の記録（Space 長押し）',
    'hud.missed': '見逃し：CAM {n}（{type}）',
    'osd.archive': '記録写真',
    'explain.old': '古い学説の姿に戻っていました',
    'explain.duplicate': '1体多くなっていました',
    'explain.vanish': '展示がなくなっていました',
    'explain.label': '札が書き換えられていました',
    'explain.dark': '照明が落ちていました',
    'explain.flip': '向きが逆になっていました',
    'howto.types': '異変の種類',
    'howto.type.old': '展示が、昔の学説の姿になる',
    'howto.type.duplicate': '同じ展示が、もう1体ならぶ',
    'howto.type.vanish': '展示が、その場所から消える',
    'howto.type.label': '展示の下の札が、別の言葉になる',
    'howto.type.dark': '部屋全体の照明が落ちる。その部屋のどれかの展示を報告する',
    'howto.type.flip': '展示が、左右反対の向きになる',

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

export function t(key, params) {
  let s = dict[current][key];
  if (s === undefined) s = dict.en[key];
  if (s === undefined) return key;
  if (params) for (const k of Object.keys(params)) s = s.split(`{${k}}`).join(String(params[k]));
  return s;
}
