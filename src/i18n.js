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
      'If three anomalies are left unresolved for too long, you fail.\n\n' +
      'Left Shift / Right Shift: previous / next camera\n' +
      '← → or A D, number keys 1–6, or the camera list: switch cameras\n' +
      'Esc: pause\n\n' +
      'On Windows, pressing Shift five times may open the Sticky Keys dialog. If it appears, choose "No", or use the ← → keys.',

    'intro.night': 'NIGHT {n}',

    'hud.cameras': 'Cameras',
    'hud.cam': 'CAM {n}',
    'hud.rec': 'REC',
    'hud.night': 'NIGHT {n}',
    'hud.reported': 'Reported: {n}',
    'hud.warnings': 'Warnings',
    'hud.noWarnings': 'No warnings',
    'hud.overload': 'Too many unresolved anomalies. Signal loss in {s}s',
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

    'fail.title': 'SIGNAL LOST',
    'fail.sub': 'The museum remembered too much.',
    'fail.retry': 'Retry',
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
      '直していない異変が3つたまったまま時間がたつと、失敗です。\n\n' +
      '左 Shift／右 Shift：前のカメラ／次のカメラ\n' +
      '← → または A D、数字キー 1〜6、カメラ一覧：カメラの切り替え\n' +
      'Esc：一時停止\n\n' +
      'Windows では Shift を5回続けて押すと「固定キー機能」の確認が出ることがあります。出たら「いいえ」を選ぶか、← → キーを使ってください。',

    'intro.night': 'NIGHT {n}',

    'hud.cameras': 'カメラ',
    'hud.cam': 'CAM {n}',
    'hud.rec': 'REC',
    'hud.night': '{n}夜目',
    'hud.reported': '報告済み：{n}',
    'hud.warnings': '警告',
    'hud.noWarnings': '警告なし',
    'hud.overload': '未確認の異変が多すぎます。あと{s}秒で信号が途絶えます',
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

    'fail.title': '信号途絶',
    'fail.sub': '博物館は、思い出しすぎた。',
    'fail.retry': 'もう一度',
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
