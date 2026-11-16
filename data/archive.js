// Theory archive: one card per 'theory' anomaly (data/anomalies.js), opened the first time it is fixed.
//
// Fields
//   id         : the theory anomaly id
//   exhibitKey : i18n key of the exhibit name
//   en / ja    : { old, when, why }
//     old  : the old look, in one line ("was thought to ...")
//     when : when and who
//     why  : why it changed (2-3 sentences)
//
// Years and names follow the design memo (20261116-museum-3-story). Do not change them here.
// The wording stays careful: "was thought", "is now thought"; open debates are said to be open.

export const cards = [
  {
    id: 'trex-upright',
    exhibitKey: 'ex.trex',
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
    en: {
      old: 'Its plaque read “Brontosaurus.”',
      when: 'Named by Marsh in 1879. In 1903 Riggs pointed out that it belonged with Apatosaurus, but the name lived on in museums and books.',
      why: 'The name given first takes priority. With no skull found, it was long restored with a boxy head like Camarasaurus, until the 1970s showed a long, low head closer to Diplodocus. In 2015 a study argued it is a separate genus after all, and the debate goes on.',
    },
    ja: {
      old: '展示札には「ブロントサウルス」と書かれていた。',
      when: '1879年にマーシュが命名。1903年にリッグスがアパトサウルスと同じ仲間だと指摘したが、名前は展示や本に残り続けた。',
      why: '名前は先につけたほうが優先される。頭骨が見つかっておらず、長いあいだカマラサウルスに似た箱形の頭で復元されていたが、1970年代にディプロドクスに近い細長い頭だとわかった。2015年には、やはり別の属だとする研究も出ていて、今も議論が続いている。',
    },
  },
  {
    id: 'elasmo-head',
    exhibitKey: 'ex.elasmosaurus',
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
    en: {
      old: 'Its plaque read “Egg Thief.”',
      when: 'Named by Osborn in 1924. It was found on top of a nest of eggs, so it was thought to have been stealing another dinosaur’s eggs.',
      why: 'In the 1990s, the bones of a baby of the same kind were found inside one of those eggs. It had been sitting on its own nest.',
    },
    ja: {
      old: '展示札には「卵どろぼう」と書かれていた。',
      when: '1924年にオズボーンが命名。卵の巣の上で見つかったため、ほかの恐竜の卵を盗んでいたと考えられた。',
      why: '1990年代に、同じ種類の卵の中から赤ちゃんの骨が見つかった。巣で自分の卵を抱いていたとわかった。',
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
