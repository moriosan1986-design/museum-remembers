// Theory archive: one card per 'theory' anomaly (data/anomalies.js), opened the first time it is fixed.
//
// Fields
//   id         : the theory anomaly id
//   exhibitKey : i18n key of the exhibit name
//   tag        : { en, ja } the theory in one word, to tell apart cards of the same exhibit
//                (archive list and card head; 20261118-museum-20-archive-list-fit)
//   en / ja    : { old, when, why }
//     old  : the old look, in one line ("was thought to ...")
//     when : when and who
//     why  : why it changed (2-3 sentences)
//
// Years and names follow the design memos (20261116-museum-3-story, 20261116-museum-13-more-theory for
// the last five cards, 20261117-museum-16-card-wording-readme for the Oviraptor "why", and
// 20261118-museum-23-two-more-theories for ovi-old and skull-bison). Do not change them here.
// The wording stays careful: "was thought", "is now thought"; open debates are said to be open.

export const cards = [
  {
    id: 'trex-upright',
    exhibitKey: 'ex.trex',
    tag: { en: 'Upright', ja: '直立' },
    en: {
      old: 'Thought to stand upright, dragging its tail on the ground.',
      when: 'Named by Osborn in 1905. In 1915 the American Museum of Natural History mounted an upright skeleton, and that pose stayed the standard for a long time.',
      why: 'Studies from the 1970s on suggested a level back and tail, balancing each other over the hips. Tail-drag marks are almost never found among fossil trackways.',
    },
    ja: {
      old: '体を起こし、尾を地面に引きずっていると考えられていた。',
      when: '1905年にオズボーンが命名。1915年にアメリカ自然史博物館が直立の骨格を展示し、この姿が長く定番になった。',
      why: '1970年代以降の研究で、背骨と尾を水平にしてつり合いをとる姿勢だと考えられるようになった。尾を引きずった跡は、足跡化石にほとんど残っていない。',
    },
  },
  {
    id: 'iguanodon-horn',
    exhibitKey: 'ex.iguanodon',
    tag: { en: 'Nose horn', ja: '鼻の角' },
    en: {
      old: 'Thought to be a four-legged lizard with a horn on its nose.',
      when: 'Named by Mantell in 1825. The life-size statue at the Crystal Palace in London, in 1854, wore a nose horn too.',
      why: 'In 1878 many complete skeletons were found in the Bernissart coal mine in Belgium. The “horn” turned out to be a thumb spike (Dollo, 1882).',
    },
    ja: {
      old: '鼻の上に角がある、四つ足のトカゲのような姿だと考えられていた。',
      when: '1825年にマンテルが命名。1854年、ロンドンの水晶宮につくられた実物大の像にも、鼻の角がついていた。',
      why: '1878年、ベルギーのベルニサール炭鉱で全身の骨格が多数見つかった。「角」は親指のトゲだとわかった（ドロー、1882年）。',
    },
  },
  {
    id: 'raptor-scaly',
    exhibitKey: 'ex.velociraptor',
    tag: { en: 'Scaly', ja: 'うろこ' },
    en: {
      old: 'Thought to have bare, scaly skin, like a lizard.',
      when: 'After Osborn named it in 1924, it was drawn with scales for a long time.',
      why: 'In 2007, quill knobs, the bumps where feathers attach, were reported on a forearm bone. The bones themselves pointed to feathers.',
    },
    ja: {
      old: '羽毛のない、ウロコにおおわれたトカゲのような体だと考えられていた。',
      when: '1924年にオズボーンが命名してから長いあいだ、ウロコの姿で描かれてきた。',
      why: '2007年、前あしの骨に、羽軸がつく突起（羽軸こぶ）があると報告された。羽毛があったことが、骨そのものから示された。',
    },
  },
  {
    id: 'bronto-label',
    exhibitKey: 'ex.apatosaurus',
    tag: { en: '“Brontosaurus”', ja: 'ブロントサウルス' },
    en: {
      old: 'Its plaque read “Brontosaurus.”',
      when: 'Named by Marsh in 1879. In 1903 Riggs pointed out that it belonged with Apatosaurus, but the name lived on in museums and books.',
      why: 'The name given first takes priority. In 2015 a study argued it is a separate genus after all, and the debate goes on.',
    },
    ja: {
      old: '展示札には「ブロントサウルス」と書かれていた。',
      when: '1879年にマーシュが命名。1903年にリッグスがアパトサウルスと同じ仲間だと指摘したが、名前は展示や本に残り続けた。',
      why: '名前は先につけたほうが優先される。2015年には、やはり別の属だとする研究も出ていて、今も議論が続いている。',
    },
  },
  {
    id: 'elasmo-head',
    exhibitKey: 'ex.elasmosaurus',
    tag: { en: 'Head on the tail', ja: '尾に頭' },
    en: {
      old: 'Thought to have its head at the end of its tail.',
      when: 'Restored by Cope in 1868 (published the following year).',
      why: 'In 1870 Leidy pointed out that the head had been put on the tail end. The long part was the neck.',
    },
    ja: {
      old: '頭が尾の先についていると考えられていた。',
      when: '1868年にコープが復元した（発表は翌年）。',
      why: '1870年にライディが、頭を尾の側につけていると指摘した。長いのは首のほうだった。',
    },
  },
  {
    id: 'diplo-sprawl',
    exhibitKey: 'ex.diplodocus',
    tag: { en: 'Sprawling legs', ja: 'がに股' },
    en: {
      old: 'Thought to sprawl with its legs out to the sides, dragging its belly.',
      when: 'In 1908–1909, Hay and Tornier argued for a lizard-like posture.',
      why: 'In 1910 Holland replied that in that pose its chest would sink into the ground. Trackways found later also showed legs held straight beneath the body.',
    },
    ja: {
      old: '足を横に広げ、腹を引きずって這っていたと考えられていた。',
      when: '1908〜1909年に、ヘイとトルニエがトカゲのような姿勢を唱えた。',
      why: '1910年にホランドが、その姿勢では胸が地面にめりこむと反論した。のちに見つかった足跡も、足をまっすぐ下ろして歩いていたことを示している。',
    },
  },
  {
    id: 'brachio-swamp',
    exhibitKey: 'ex.brachiosaurus',
    tag: { en: 'In the swamp', ja: '沼の中' },
    en: {
      old: 'Thought to stand in swamps up to its neck, breathing with only its head above water.',
      when: 'Until the mid-20th century, giant sauropods were thought too heavy to live anywhere but in water.',
      why: 'In 1951 Kermack showed that in deep water the pressure would keep the lungs from filling. From the 1970s on, the view that they lived on land took hold.',
    },
    ja: {
      old: '沼に首までつかり、頭だけ出して息をしていたと考えられていた。',
      when: '20世紀なかばまで、巨大な竜脚類は重すぎて、水の中で暮らしていたと考えられていた。',
      why: '1951年にカーマックが、深い水の中では水圧で肺がふくらまないと示した。1970年代以降、陸で暮らしていたという見方が定着した。',
    },
  },
  {
    id: 'stego-flat',
    exhibitKey: 'ex.stegosaurus',
    tag: { en: 'Flat plates', ja: '寝た板' },
    en: {
      old: 'Thought to have its plates lying flat, covering the body like a shell.',
      when: 'Named by Marsh in 1877. The name means “roof lizard”: the plates were pictured like overlapping roof tiles.',
      why: 'Later skeleton finds showed the plates standing upright in rows along the back. What the plates were for is still not settled.',
    },
    ja: {
      old: '背中の板が寝て、甲羅のように体をおおっていると考えられていた。',
      when: '1877年にマーシュが命名。名前は「屋根のトカゲ」の意味で、板を屋根がわらのように並べて考えていた。',
      why: 'その後の骨格の発見で、板は背中に立って並んでいたとわかった。何のための板だったのかは、まだはっきりしていない。',
    },
  },
  {
    id: 'spino-upright',
    exhibitKey: 'ex.spinosaurus',
    tag: { en: 'Upright', ja: '直立' },
    en: {
      old: 'Thought to stand upright and walk on land on two legs.',
      when: 'Described by Stromer in 1915. The specimen was lost in an air raid in 1944, and for a long time the gaps were filled in by guesswork.',
      why: 'In 2014 a new specimen suggested a life spent by the water, and in 2020 a fin-like tail was reported. The debate is still going on.',
    },
    ja: {
      old: '体を起こし、二本足で陸を歩いていたと考えられていた。',
      when: '1915年にシュトローマーが記載。標本は1944年の空襲で失われ、長いあいだ想像で補われてきた。',
      why: '2014年に新しい標本から水辺で暮らす姿が示され、2020年にはひれのような尾が報告された。今も議論が続いている。',
    },
  },
  {
    id: 'ovi-label',
    exhibitKey: 'ex.oviraptor',
    tag: { en: 'Egg thief', ja: '卵どろぼう' },
    en: {
      old: 'Its plaque read “Egg Thief.”',
      when: 'Named by Osborn in 1924. It was found on top of a nest of eggs, so it was thought to have been stealing another dinosaur’s eggs.',
      why: 'In 1994, an egg of the same type was reported with the bones of a baby oviraptorid inside. The eggs were its own kind’s. More adults were then found sitting on nests like a brooding bird.',
    },
    ja: {
      old: '展示札には「卵どろぼう」と書かれていた。',
      when: '1924年にオズボーンが命名。卵の巣の上で見つかったため、ほかの恐竜の卵を盗んでいたと考えられた。',
      why: '1994年、同じ種類の卵の中から、オヴィラプトルのなかまの赤ちゃんの骨が報告された。卵は自分たちのものだった。その後、鳥のように巣の上で卵を抱いた姿の化石も見つかった。',
    },
  },
  {
    id: 'iguanodon-kangaroo',
    exhibitKey: 'ex.iguanodon',
    tag: { en: 'Kangaroo stance', ja: 'カンガルー立ち' },
    en: {
      old: 'Thought to stand up like a kangaroo, resting its tail on the ground like a third leg.',
      when: 'In 1878 many complete skeletons were found in the Bernissart coal mine in Belgium. In 1882–1883 they were mounted under Dollo, with the cassowary and the kangaroo as models.',
      why: 'The tail was held stiff by bony tendons, and the only way into that pose was to break it. In 1980 Norman studied the skeletons again: the back and tail were level, and it is thought to have spent much of its time on all fours.',
    },
    ja: {
      old: 'カンガルーのように体を起こし、尾を3本目の足のようについて立つと考えられていた。',
      when: '1878年、ベルギーのベルニサール炭鉱で全身の骨格が多数見つかった。1882〜1883年にドローの指示で、ヒクイドリとカンガルーを手本に組み立てられた。',
      why: '尾は骨化した腱でかたく伸びていて、この姿勢にするには尾を折り曲げるしかなかった。1980年にノーマンが調べ直し、背中と尾を水平にして、多くの時間を四つ足で過ごしたと考えられるようになった。',
    },
  },
  {
    id: 'apato-skull',
    exhibitKey: 'ex.apatosaurus',
    tag: { en: 'Wrong head', ja: 'ちがう頭' },
    en: {
      old: 'Thought to have a short, boxy head that did not fit its body.',
      when: 'No skeleton had been found with its skull, so in 1883 Marsh restored it with a skull found elsewhere. The Carnegie Museum showed it headless in 1915, then from the 1930s until 1979 with the head of another dinosaur (Camarasaurus).',
      why: 'In 1915 Holland had argued that the head should be long and slender, like that of Diplodocus. In the 1970s Berman and McIntosh backed him up, and in 1979 the head was replaced.',
    },
    ja: {
      old: '体に合わない、短く箱形の頭だと考えられていた。',
      when: '頭骨のついた骨格が見つからず、1883年にマーシュが、別の場所で見つかった頭骨で復元した。カーネギー博物館は1915年に頭のないまま展示し、1930年代から1979年まで、別の恐竜（カマラサウルス）の頭をのせていた。',
      why: '1915年にホランドが、ディプロドクスに似た細長い頭のはずだと主張していた。1970年代にバーマンとマッキントッシュがそれを裏づけ、1979年に頭が取りかえられた。',
    },
  },
  {
    id: 'mosa-fringe',
    exhibitKey: 'ex.mosasaurus',
    tag: { en: 'Frill', ja: '背のひだ' },
    en: {
      old: 'Thought to have a frill along its back and a thin, eel-like tail with no fin.',
      when: 'In 1898 Williston took a row of rings in a well-kept fossil for a frill along the back. Knight’s paintings spread the idea, and it stayed in books for a long time.',
      why: 'The rings were the cartilage of the windpipe. Osborn saw this the next year, in 1899, and Williston himself admitted the mistake. A fossil reported in 2013 also showed that the tail had a fin, like a shark’s.',
    },
    ja: {
      old: '背中にたてがみのようなフリルがあり、尾はひれのないウナギのような形だと考えられていた。',
      when: '1898年にウィリストンが、保存のよい化石に並ぶ輪を「背中のフリル」だと考えた。画家ナイトの絵で広まり、長く図鑑に描かれ続けた。',
      why: '輪は気管の軟骨だった。翌1899年にオズボーンが正しく見抜き、ウィリストン自身も誤りを認めた。尾も、2013年に報告された化石から、サメのようなひれがあったとわかった。',
    },
  },
  {
    id: 'plateo-sprawl',
    exhibitKey: 'ex.plateosaurus',
    tag: { en: 'Sprawling legs', ja: 'がに股' },
    en: {
      old: 'Thought to crawl on all fours like a lizard.',
      when: 'In 1913–1914 Jaekel restored it crawling on four sprawled legs, like a lizard. Von Huene argued in 1926 that it walked on two legs, but four-legged restorations went on being drawn for a long time.',
      why: 'In 2010 Mallison and colleagues put the skeleton together again in 3D and showed that the palms could not face the ground: its front legs could not be used for walking.',
    },
    ja: {
      old: 'トカゲのように四つ足で這っていたと考えられていた。',
      when: '1913〜1914年にイェーケルが、トカゲのように這う四つ足の姿で復元した。フォン・ヒューネは1926年に二本足だと主張したが、四つ足の復元はその後も長く描かれた。',
      why: '2010年にマリソンらが骨格を立体的に組み直し、手のひらを地面に向けられない、つまり前足で歩けないことを示した。',
    },
  },
  {
    id: 'coelo-cannibal',
    exhibitKey: 'ex.coelophysis',
    tag: { en: 'Cannibal', ja: '共食い' },
    en: {
      old: 'Its plaque read “The cannibal dinosaur.”',
      when: 'In 1947 Colbert and his team found a great many skeletons at Ghost Ranch, New Mexico. They took small bones in the belly area for young Coelophysis, and saw them as proof of cannibalism.',
      why: 'In 2006 Nesbitt and colleagues looked again: the bones were not a dinosaur’s, but those of a small reptile closer to crocodiles.',
    },
    ja: {
      old: '展示札には「共食いをした恐竜」と書かれていた。',
      when: '1947年にコルバートらが、ニューメキシコ州ゴーストランチで大量の骨格を発見した。おなかの位置にあった小さな骨を子どものコエロフィシスだと考え、共食いの証拠とした。',
      why: '2006年にネスビットらが調べ直し、その骨は恐竜ではなく、ワニに近い小さな爬虫類のものだとわかった。',
    },
  },
  {
    id: 'ovi-old',
    exhibitKey: 'ex.oviraptor',
    tag: { en: 'Scaly', ja: 'うろこ' },
    en: {
      old: 'It was pictured as a scaly, lizard-like egg thief.',
      when: 'Osborn named it in 1924. It lay beside a nest of eggs, and for decades it was drawn bare-skinned, reaching for them.',
      why: 'Close relatives were found with feathers, and adults were found sitting on nests like brooding birds. It is now restored feathered, guarding its own eggs.',
    },
    ja: {
      old: 'うろこの肌をした、トカゲのような卵どろぼうとして描かれていた。',
      when: '1924年にオズボーンが命名。巣の卵のすぐそばで見つかり、何十年ものあいだ、羽毛のない姿で卵に手をのばす絵が描かれた。',
      why: '近いなかまの化石に羽毛が見つかり、鳥のように巣で卵を抱いた姿の化石も見つかった。いまは羽毛があり、自分の卵を守る姿で復元される。',
    },
  },
  {
    id: 'skull-bison',
    exhibitKey: 'ex.triceratops-skull',
    tag: { en: 'Bison', ja: 'バイソン' },
    en: {
      old: 'The first horns were taken for those of a giant bison.',
      when: 'In 1887 a pair of horns was found near Denver. Marsh thought the rocks were only a few million years old and named the animal Bison alticornis.',
      why: 'A far more complete skull followed, with a third horn on the nose. In 1889 Marsh named it Triceratops, and the "bison" turned out to be the same kind of dinosaur.',
    },
    ja: {
      old: '最初に見つかった角は、大きなバイソンのものだと考えられていた。',
      when: '1887年、デンバーの近くで1対の角が見つかった。マーシュは地層を数百万年前のものと考え、Bison alticornis（バイソン）と名づけた。',
      why: 'そのあと、鼻に3本目の角がある、ずっと完全な頭骨が見つかった。1889年、マーシュはトリケラトプスと名づけ、あの「バイソン」も同じなかまの恐竜だと分かった。',
    },
  },
];

export function cardById(id) {
  return cards.find((c) => c.id === id) || null;
}

// Card text in a language (falls back to English)
export function cardText(card, lang) {
  return (card && (card[lang] || card.en)) || null;
}

// The card's one-word tag in a language (falls back to English, '' without a tag)
export function cardTag(card, lang) {
  return (card && card.tag && (card.tag[lang] || card.tag.en)) || '';
}
