// Security log: one page per night, left by the guard who had this shift before you.
// Shown on the night's start screen (can be skipped). 60-100 words in English, 150-260 characters in Japanese
// (night 4: up to 120 words / 300 characters, it hints at the kinds of anomaly new that night).
// The Japanese is not a translation: the same content, written as natural Japanese (wording: memo
// 20261118-museum-24-finale-explain-ja-rewrite). Each line is a paragraph, as many as in English.
//
// Fields
//   night : night number
//   blank : true -> the page is empty (night 5)
//   en/ja : the page text ('' when blank)

export const logs = [
  {
    night: 1,
    blank: false,
    en:
      'To whoever takes the night shift,\n' +
      'Keys are in the top drawer. The coffee machine works if you hit the side. Six cameras. Check all of them.\n' +
      'One more thing. During the night, the exhibits get old. Not dusty. Old. A pose, a name, a shape nobody believes in anymore. When you see one, report it and it goes back. Do not ask why.\n' +
      'Do not leave one old for long. Watch the corridor.\n' +
      '— R.',
    ja:
      '次に夜勤をやる人へ\n' +
      '鍵は机のいちばん上の引き出しに入れてある。コーヒーの機械は、横をたたくと動く。カメラは6台ある。ぜんぶ見てくれ。\n' +
      'あとひとつ。ここの展示は、夜のあいだに「古く」なる。ほこりをかぶるという意味じゃない。姿勢も、名前も、形も、いまはもうだれも信じていない昔のものに戻ってしまう。見つけたら報告すれば、元に戻る。理由は聞かないでくれ。\n' +
      '古くなったやつを、長いあいだ放っておくな。廊下のカメラも見ておけ。\n' +
      'R',
  },
  {
    night: 2,
    blank: false,
    en:
      'This place opened more than a hundred years ago. I read it in the old guidebooks in the office.\n' +
      'Every time the science changed, they built the models again. A new pose, new skin, a new name on the plaque. The old ones were never thrown away. They went downstairs, into the storeroom, wrapped in sheets.\n' +
      "Don't trust the plaques either. Even the names go old.\n" +
      'I counted the inventory. Some animals have been made four times.\n' +
      'Four of the same animal, down there in the dark. Under us.',
    ja:
      'この博物館は、できてからもう100年を超えている。事務室にあった古い案内書に、そう書いてあった。\n' +
      '学説が変わるたびに、模型は作り直されてきた。姿勢を変え、皮膚を変え、札の名前を変えて。古い模型は捨てなかったらしい。シーツをかぶせて、地下の収蔵庫に下ろしたそうだ。\n' +
      '札も信用するな。ここでは名前まで古くなる。\n' +
      '目録を数えてみた。4回作り直された動物もいる。\n' +
      'つまり、同じ動物が4体、暗いところに並んでいる。おれたちの足の下に。',
  },
  {
    night: 3,
    blank: false,
    en:
      'I went down to the storeroom today. Daytime, lights on.\n' +
      'The door is dented. From the inside. Low and wide, the way something heavy leans when it has waited a long time.\n' +
      'The inventory has a column for why each one was put away. The same word, all the way down: error. Error. Error.\n' +
      'They were not errors when they were made. People stood in front of them and believed.\n' +
      "A hall that goes dark is doing something it doesn't want seen. And remember which way they were facing.\n" +
      'I left the light on down there. I don’t know why.',
    ja:
      '昼のうちに、収蔵庫へ下りてみた。明かりをつけて。\n' +
      '扉が内側からへこんでいた。低いところが、広く。重いものが長いあいだ、もたれて待っていたみたいに。\n' +
      '目録には、しまった理由を書く欄がある。どれも同じ字だった。「誤り」「誤り」「誤り」。\n' +
      'でも、作られたときは誤りじゃなかった。みんながその前に立って、これが本当の姿だと信じていたんだ。\n' +
      '明かりが消えている部屋では、見られたくないことをしている。それと、展示がどっちを向いていたかも覚えておけ。\n' +
      '下の明かりは、つけたままにしてきた。どうしてそうしたのか、自分でもわからない。',
  },
  {
    night: 4,
    blank: false,
    en:
      'check the plaque matches what stands over it\n' +
      'the hanging ones. check which way is up\n' +
      'look at the floor too\n' +
      'if someone is standing in a room report that too. it may be me. report it anyway\n' +
      'cant sleep in the day anymore\n' +
      'they are not angry. i was wrong about that. they only want to go back. to the halls. to the light. to where they were looked at\n' +
      'the rex downstairs stands straight up like in my school book. i liked that one. i drew it again and again\n' +
      'everything i know about them i learned as a boy\n' +
      'will what i know get old too\n' +
      'will i',
    ja:
      '札と、その上に立っているやつが合っているか見ろ\n' +
      '吊ってあるやつは、どっちが上かも見ろ\n' +
      '床も見ろ\n' +
      '部屋にだれか立っていたら、それも報告しろ。おれかもしれない。それでも報告しろ\n' +
      '昼も眠れなくなった\n' +
      'あいつらは怒ってるんじゃない。おれの勘ちがいだった。戻りたいだけなんだ。明かりのついた展示室で、みんなに見上げられていた、あの場所に\n' +
      '下にいるティラノサウルスは、子どものころの図鑑と同じで、まっすぐ立っている。あの絵が好きだった。何度もまねして描いた\n' +
      '恐竜のことは、ぜんぶ子どものころに覚えた\n' +
      'おれの覚えたことも、いつか古くなるんだろうか\n' +
      'おれも、古くなるんだろうか',
  },
  { night: 5, blank: true, en: '', ja: '' },
];

// R's last entry: what the blank night 5 page held. Shown after night 5 only when all ten archive cards
// are open (true ending), then kept in the archive. Paragraphs are separated by an empty line.
// The wording is fixed by the design memo (ja: 20261118-museum-24-finale-explain-ja-rewrite): do not edit.
export const lastLog = {
  en: [
    'Last entry.',
    'I stopped reporting all of them a while ago. Every night I let one stay. The one that looked most tired of standing the right way.',
    "They don't want the office. They want the floor. To stand where they stood when people looked up at them and believed.",
    'We built them wrong. Then we were ashamed, and we put them in the basement. But they were the best we knew. That is not the same as a lie.',
    "I wrote the plaque myself. Night guard. Twentieth-century reconstruction. Put me in the prep lab. It's quiet there.",
    'Whoever reads this: you will be out of date too. Stand up straight while you can.',
    '——R',
  ].join('\n\n'),
  ja: [
    'これが最後の記録だ。',
    'ぜんぶ報告するのは、だいぶ前にやめた。毎晩ひとつだけ、古い姿のままにしておく。正しい姿で立たされているのが、いちばんつらそうに見えるやつを。',
    'あいつらが行きたいのは警備室じゃない。展示室だ。みんなに見上げられて、本物だと信じてもらえていた、あの場所にもう一度立ちたいだけだ。',
    'あいつらをまちがった姿で作ったのは、おれたちだ。あとで恥ずかしくなって、地下に押しこんだ。でも、あのときはあれが精いっぱいだった。うそをついたわけじゃない。',
    '札は自分で書いた。「夜間警備員　20世紀の復元」。置き場所は標本準備室にしてほしい。あそこは静かだから。',
    'これを読んでいるあんたへ。あんたの知っていることも、いつか古くなる。立っていられるうちは、まっすぐ立っていてくれ。',
    'R',
  ].join('\n\n'),
};

export function logFor(n) {
  return logs.find((l) => l.night === n) || null;
}
