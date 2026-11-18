// Security log: one page per night, left by the guard who had this shift before you.
// Shown on the night's start screen (can be skipped). 60-130 words in English, 150-260 characters in Japanese
// (night 4: up to 300 characters, it hints at the kinds of anomaly new that night).
// The English reads as a plain note a person left (wording: memo 20261118-museum-25-en-log-rewrite):
// whole sentences, no long dashes, straight quotes, signed "R.".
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
      'To whoever has the night shift after me,\n' +
      'The keys are in the top drawer. The coffee machine works if you hit it on the side. There are six cameras and you need to check all of them.\n' +
      "One more thing. At night the exhibits go old. I don't mean dusty. I mean they go back to a pose or a name or a shape that nobody has believed in for years. If you see one like that, report it and it goes back to normal. Please don't ask me why.\n" +
      "Don't leave an old one alone for long. And keep an eye on the corridor.\n" +
      'R.',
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
      'This place has been open for more than a hundred years. I found that in an old guidebook in the office.\n' +
      'Every time the science changed, they rebuilt the models with a different pose, different skin and a different name on the plaque. They never threw the old ones out. They wrapped them in sheets and took them down to the storeroom.\n' +
      "Don't trust the plaques either. The names go old as well.\n" +
      'I went through the inventory. Some animals have been built four times.\n' +
      'So there are four of the same animal standing down there in the dark, right under us.',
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
      'I went down to the storeroom today, in the daytime, with the lights on.\n' +
      'The door is dented from the inside. The dent is low and wide, as if something heavy had been leaning on it for a long time.\n' +
      'The inventory has a column for the reason each model was put away. Every line has the same word in it, which is "error".\n' +
      'But they were not errors on the day they were made. People stood in front of them and believed that was what the animal looked like.\n' +
      'If a hall goes dark, something in it does not want to be watched. Also, remember which way each exhibit was facing.\n' +
      "I left the light on down there. I can't tell you why I did that.",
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
      'with the hanging ones check which way is up\n' +
      'look at the floor too\n' +
      'if someone is standing in a room report that too. it may be me. report it anyway\n' +
      'i cant sleep in the day anymore\n' +
      'i was wrong about them being angry. they only want to go back up to the halls where the lights are on and people used to look up at them\n' +
      'the rex downstairs stands straight up like the one in my school book. i liked that picture. i copied it over and over\n' +
      'everything i know about dinosaurs i learned as a boy\n' +
      'will the things i know go old too\n' +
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
// The wording is fixed by the design memo (ja: 20261118-museum-24-finale-explain-ja-rewrite,
// en: 20261118-museum-25-en-log-rewrite): do not edit.
export const lastLog = {
  en: [
    'This is my last entry.',
    'I stopped reporting all of them a while ago. Every night I leave one of them the old way. I pick the one that looks most worn out from standing the way we now say is right.',
    'As far as I can tell, all they want is to be back in the halls, standing where people used to look up at them and believe in them. The office just happens to be on the way.',
    "We built them wrong, and later we were ashamed of that and put them in the basement. But at the time they were the best we knew how to do, and I don't think that counts as lying.",
    'I wrote the plaque myself. It says Night Guard, 20th-century restoration. Please put me in the prep lab, because it is quiet in there.',
    'To whoever is reading this: what you know will go out of date as well. Stand up straight for as long as you can.',
    'R.',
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
