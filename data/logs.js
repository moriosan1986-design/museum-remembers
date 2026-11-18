// Security log: one page per night, left by the guard who had this shift before you.
// Shown on the night's start screen (can be skipped). 60-100 words in English, 150-250 characters in Japanese
// (night 4: up to 120 words / 300 characters, it hints at the kinds of anomaly new that night).
// The Japanese is not a translation: the same content, written as natural Japanese.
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
      '夜勤を引き継ぐ人へ\n' +
      '鍵は机のいちばん上の引き出し。コーヒーの機械は、横をたたけば動く。カメラは6台。ぜんぶ見ること。\n' +
      'もうひとつ。夜のあいだに、展示は"古く"なる。ほこりではない。古くなる。もうだれも信じていない姿勢や、名前や、形に。見つけたら報告すれば元に戻る。理由は聞くな。\n' +
      '古いまま長く放っておかないこと。廊下も見ておけ。\n' +
      '——R',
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
      'この博物館は、開館して100年以上になる。事務室の古い案内書に書いてあった。\n' +
      '学説が変わるたびに、模型は作り直されてきた。新しい姿勢、新しい皮膚、展示札の新しい名前。古いものは捨てられなかった。シーツにくるまれて、地下の収蔵庫へ下ろされた。\n' +
      '札も信用するな。あれは名前まで古くなる。\n' +
      '目録を数えてみた。四回作り直された動物もいる。\n' +
      '同じ動物が四体、暗いところにいる。おれたちの下に。',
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
      '昼間、収蔵庫へ下りてみた。明かりをつけて。\n' +
      '扉がへこんでいた。内側から。低く、広く。重いものが、長いあいだ待ちながら寄りかかっていたように。\n' +
      '目録には、しまった理由を書く欄がある。どれも同じ言葉だった。「誤り」。「誤り」。「誤り」。\n' +
      '作られたときは、誤りではなかった。その前に人が立って、信じていた。\n' +
      '明かりが落ちた部屋は、見られたくないことをしている。それと、どっちを向いていたか、覚えておけ。\n' +
      '下の明かりは、つけたままにしてきた。なぜかは、わからない。',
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
      '昼も、もう眠れない\n' +
      'あれらは怒っていない。そこはまちがえていた。戻りたいだけだ。展示室に。明かりの下に。見られていた場所に\n' +
      '下のティラノサウルスは、子どものころの図鑑のように、まっすぐ立っている。好きだった。何度も描いた\n' +
      'おれの知っていることは、ぜんぶ子どものころに覚えた\n' +
      'おれの知っていることも、いつか古くなるのか\n' +
      'おれも',
  },
  { night: 5, blank: true, en: '', ja: '' },
];

// R's last entry: what the blank night 5 page held. Shown after night 5 only when all ten archive cards
// are open (true ending), then kept in the archive. Paragraphs are separated by an empty line.
// The wording is fixed by the design memo: do not edit.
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
    '最後の記録。',
    '全部を報告するのは、だいぶ前にやめた。毎晩ひとつだけ、そのままにしておく。正しい姿で立っているのに、いちばん疲れて見えるやつを。',
    'あれらが来たいのは警備室じゃない。展示室だ。見上げられて、信じられていた、あの場所に立ちたいだけだ。',
    'おれたちはあれらをまちがって作った。それから恥ずかしくなって、地下にしまった。でも、あれはあのときの精いっぱいだった。うそとはちがう。',
    '札は自分で書いた。夜間警備員、20世紀の復元。置き場所は標本準備室にしてくれ。あそこは静かだ。',
    'これを読んでいるだれかへ。あんたもいつか古くなる。立っていられるうちは、まっすぐ立っていろ。',
    '——R',
  ].join('\n\n'),
};

export function logFor(n) {
  return logs.find((l) => l.night === n) || null;
}
