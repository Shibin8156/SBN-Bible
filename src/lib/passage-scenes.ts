export type PassageSceneImageKey =
  | "jude-1-contend-faith"
  | "jude-1-ancient-warnings"
  | "jude-1-wandering-stars"
  | "jude-1-enoch-glory"
  | "jude-1-mercy-doxology";

export interface PassageScene {
  id: string;
  bookId: string;
  chapter: number;
  sceneNumber: number;
  startVerse: number;
  endVerse: number;
  anchorVerse: number;
  imageKey: PassageSceneImageKey;
  /** Crops outer painted border when an artwork includes a perimeter frame */
  needsEdgeCrop?: boolean;
  verseRangeLabelEn: string;
  verseRangeLabelMl: string;
  kickerEn: string;
  kickerMl: string;
  titleEn: string;
  titleMl: string;
  situationSummaryEn: string;
  situationSummaryMl: string;
  meaningDetailEn: string;
  meaningDetailMl: string;
  visualSymbolsEn: string[];
  visualSymbolsMl: string[];
  altEn: string;
  altMl: string;
}

const JUDE_1_SCENES: PassageScene[] = [
  {
    id: "jud-1-scene-01",
    bookId: "JUD",
    chapter: 1,
    sceneNumber: 1,
    startVerse: 1,
    endVerse: 4,
    anchorVerse: 1,
    imageKey: "jude-1-contend-faith",
    verseRangeLabelEn: "Jude 1:1–4",
    verseRangeLabelMl: "യൂദാ 1:1–4",
    kickerEn: "An Urgent Call to Stand Firm",
    kickerMl: "വിശ്വാസത്തിനായുള്ള അടിയന്തിര ആഹ്വാനം",
    titleEn: "Contending Earnestly for the Faith",
    titleMl: "ഭരമേല്പിച്ച വിശ്വാസത്തിനുവേണ്ടി പോരാടുക",
    situationSummaryEn:
      "Jude pauses his planned joyful letter about shared salvation and urgently writes by lamplight to warn believers that deceptive teachers have quietly slipped into the church, twisting God's grace into an excuse for compromise.",
    situationSummaryMl:
      "പൊതുവായ രക്ഷയെക്കുറിച്ച് എഴുതുവാൻ ആഗ്രഹിച്ച യൂദാ, സഭയിലേക്ക് രഹസ്യമായി നുഴഞ്ഞുകയറിയ ദുരുപദേശകർ ദൈവകൃപയെ ദുരുപയോഗം ചെയ്യുന്നതു കണ്ട് വിശ്വാസികൾക്കായി അടിയന്തിര മുന്നറിയിപ്പ് എഴുതുന്നു.",
    meaningDetailEn:
      "This opening scene sets the dramatic stakes of the entire letter: the church is called not to passive comfort, but to alert guardianship. Notice Jude begins by reassuring readers they are 'beloved in God the Father and kept for Jesus Christ' before summoning them to contend for truth.",
    meaningDetailMl:
      "ഈ ലേഖനത്തിന്റെ മുഴുവൻ പശ്ചാത്തലവും ഇവിടെ വ്യക്തമാകുന്നു. വിശ്വാസികൾ ദൈവത്താൽ സ്നേഹിക്കപ്പെട്ടവരും ക്രിസ്തുവിനായി സൂക്ഷിക്കപ്പെട്ടവരുമാണെന്ന് ഉറപ്പു നൽകിയ ശേഷമാണ്, ഒരിക്കലായി ഭരമേല്പിക്കപ്പെട്ട വിശ്വാസത്തിനുവേണ്ടി ഉറച്ചുനിൽക്കാൻ യൂദാ ആഹ്വാനം ചെയ്യുന്നത്.",
    visualSymbolsEn: [
      "Unrolled parchment & oil lamp — an urgent pastoral letter composed in vigilance",
      "Open arched doorway over twilight olive hills — guarding the flock from quiet infiltration",
      "Gathered believers — those called, beloved, and kept in Christ",
    ],
    visualSymbolsMl: [
      "തുറന്ന തുകൽച്ചുരുളും എണ്ണവിളക്കും — ജാഗ്രതയോടെയുള്ള ഇടയലേഖനം",
      "സന്ധ്യാകാശത്തേക്കുള്ള കമാനം — സഭയെ കാക്കുന്ന കാവൽബോധം",
      "ഒന്നിച്ചു കൂടിയ വിശ്വാസികൾ — വിളിക്കപ്പെട്ടവരും സൂക്ഷിക്കപ്പെട്ടവരുമായ സമൂഹം",
    ],
    altEn:
      "First-century elder writing urgently on a parchment scroll by warm oil-lamp light inside a stone house-church overlooking olive hills at dusk",
    altMl:
      "സന്ധ്യാസമയത്ത് എണ്ണവിളക്കിന്റെ വെളിച്ചത്തിൽ കല്ലുകൊണ്ടുള്ള ഭവനസഭയിൽ തുകൽച്ചുരുളിൽ അടിയന്തിര ലേഖനം എഴുതുന്ന യൂദാ",
  },
  {
    id: "jud-1-scene-02",
    bookId: "JUD",
    chapter: 1,
    sceneNumber: 2,
    startVerse: 5,
    endVerse: 7,
    anchorVerse: 5,
    imageKey: "jude-1-ancient-warnings",
    verseRangeLabelEn: "Jude 1:5–7",
    verseRangeLabelMl: "യൂദാ 1:5–7",
    kickerEn: "Three Sobering Examples from History",
    kickerMl: "ചരിത്രത്തിലെ മൂന്ന് ഗൗരവമുള്ള മുന്നറിയിപ്പുകൾ",
    titleEn: "Privilege Does Not Shield Unbelief",
    titleMl: "അനുഭവിച്ച കൃപ അവിശ്വാസത്തിന് കവചമാകില്ല",
    situationSummaryEn:
      "Jude reminds the church of three tragic turning points: rescued Israelites who still doubted in the wilderness, rebellious angels who abandoned their proper domain, and Sodom and Gomorrah reduced to an enduring witness of judgment.",
    situationSummaryMl:
      "മിസ്രയീമിൽ നിന്നു രക്ഷിക്കപ്പെട്ടിട്ടും മരുഭൂമിയിൽ അവിശ്വസിച്ച ഇസ്രായേല്യർ, സ്വന്തവാസസ്ഥലം വിട്ടുപോയ ദൂതന്മാർ, നിത്യാഗ്നിയുടെ ദൃഷ്ടാന്തമായി മാറിയ സൊദോം-ഗൊമോറ എന്നിവരെ യൂദാ ഓർമ്മിപ്പിക്കുന്നു.",
    meaningDetailEn:
      "In the ancient Dead Sea valley, smoking ruins warned every traveler what happens when spiritual privilege turns into willful rebellion. Jude invokes history not to crush humble believers, but to shatter false security among teachers who assume grace grants immunity from accountability.",
    meaningDetailMl:
      "ചാവുകടൽ താഴ്വരയിലെ പുകയുന്ന അവശിഷ്ടങ്ങൾ ദൈവകൃപയെ നിസ്സാരമാക്കിയതിന്റെ പ്രതീകമായിരുന്നു. മുൻകാല അനുഭവങ്ങളോ സ്ഥാനമഹിമയോ അല്ല, വിശ്വാസത്തിന്റെയും അനുസരണത്തിന്റെയും നിലനിൽപ്പാണ് പ്രധാനമെന്ന് ഈ ഭാഗം ഓർമ്മിപ്പിക്കുന്നു.",
    visualSymbolsEn: [
      "Charred basalt ruins & smoke — Sodom & Gomorrah standing as a sobering warning",
      "Dead Sea cliffs & twilight storm clouds — wilderness rebellion and boundary-breaking",
      "Glow of distant firelight — solemn divine justice in sacred history",
    ],
    visualSymbolsMl: [
      "കരിഞ്ഞ കല്ലുകളും പുകയും — ദൃഷ്ടാന്തമായി നിൽക്കുന്ന സൊദോം-ഗൊമോറ",
      "ചാവുകടൽ മലനിരകളും കൊടുങ്കാറ്റും — ദൈവകല്പന ലംഘിച്ചതിന്റെ പരിണാമം",
      "ദൂരെ തെളിയുന്ന അഗ്നിവെളിച്ചം — ദൈവീക നീതിയുടെ ഗൗരവം",
    ],
    altEn:
      "Dramatic chiaroscuro scene of smoldering ancient basalt ruins overlooking the Dead Sea under bruised storm clouds and glowing ember horizon",
    altMl:
      "ചാവുകടലിനു സമീപമുള്ള കരിഞ്ഞ പുരാതന നഗരാവശിഷ്ടങ്ങളും ഇരുണ്ട കൊടുങ്കാറ്റും പശ്ചാത്തലമായുള്ള ദൃശ്യം",
  },
  {
    id: "jud-1-scene-03",
    bookId: "JUD",
    chapter: 1,
    sceneNumber: 3,
    startVerse: 8,
    endVerse: 13,
    anchorVerse: 8,
    imageKey: "jude-1-wandering-stars",
    verseRangeLabelEn: "Jude 1:8–13",
    verseRangeLabelMl: "യൂദാ 1:8–13",
    kickerEn: "Living Metaphors of Empty Promise",
    kickerMl: "വഞ്ചനാത്മകമായ ഉപദേശങ്ങളുടെ രൂപകങ്ങൾ",
    titleEn: "Wild Waves, Waterless Clouds & Wandering Stars",
    titleMl: "കൊടിയ തിരകളും ജലമില്ലാത്ത മേഘങ്ങളും വഴിതെറ്റിയ നക്ഷത്രങ്ങളും",
    situationSummaryEn:
      "Contrasting the humility of Archangel Michael—who refused to revile even the devil—with arrogant false teachers, Jude paints four unforgettable nature images: hidden sea reefs, wind-blown rainless clouds, uprooted fruitless trees, and straying stars.",
    situationSummaryMl:
      "പ്രധാനദൂതനായ മീഖായേലിന്റെ വിനയത്തിന് വിപരീതമായി അഹങ്കരിക്കുന്നവരെക്കുറിച്ച് യൂദാ നാല് ശക്തമായ പ്രകൃതിദൃശ്യങ്ങൾ വരച്ചുകാട്ടുന്നു: മറഞ്ഞുകിടക്കുന്ന പാറകൾ, ജലമില്ലാത്ത മേഘങ്ങൾ, വേരോടെ പിഴുത വൃക്ഷങ്ങൾ, അലയുന്ന നക്ഷത്രങ്ങൾ.",
    meaningDetailEn:
      "Every metaphor exposes empty spectacle: a sailor trusts fixed stars to navigate, yet 'wandering stars' drift off course and mislead the ship; a parched farmer hopes for rain from passing clouds that bring none; fellowship feasts hide sharp reefs beneath calm-looking water.",
    meaningDetailMl:
      "നാവികരെ വഴിതെറ്റിക്കുന്ന അലയുന്ന നക്ഷത്രങ്ങളും, വരണ്ട മണ്ണിലേക്ക് മഴ നൽകാതെ കടന്നുപോകുന്ന മേഘങ്ങളും, ഫലമില്ലാതെ വേരോടെ പിഴുതെറിയപ്പെട്ട വൃക്ഷങ്ങളും പുറമെ ഭംഗിയുള്ളതും അകമേ ശൂന്യവുമായ ഉപദേശങ്ങളുടെ സ്വഭാവം വെളിപ്പെടുത്തുന്നു.",
    visualSymbolsEn: [
      "Hidden jagged sea reefs in foam — danger concealed inside church love-feasts",
      "Dark wind-driven clouds without rain — bold spiritual promises with zero nourishment",
      "Uprooted autumn trees & stray meteor star — lifeless roots and lost navigation",
    ],
    visualSymbolsMl: [
      "തിരമാലകളിൽ മറഞ്ഞുകിടക്കുന്ന പാറകൾ — സ്നേഹസദ്യകളിലെ ഒളിഞ്ഞിരിക്കുന്ന അപകടം",
      "മഴയില്ലാത്ത കാറ്റിൽ പാറുന്ന മേഘങ്ങൾ — ആത്മീയ ഫലമില്ലാത്ത വലിയ വാഗ്ദാനങ്ങൾ",
      "വേരോടെ പിഴുത വൃക്ഷങ്ങളും വഴിതെറ്റിയ നക്ഷത്രവും — വേരില്ലാത്ത വിശ്വാസവും ദിശതെറ്റിയ ജീവിതവും",
    ],
    altEn:
      "Midnight storm-tossed sea crashing over black reefs beneath dark clouds, uprooted leafless trees on rocky cliffs, and a single wandering comet streaking across a break in the night sky",
    altMl:
      "രാത്രിയിലെ കൊടുങ്കാറ്റിൽ പാറക്കെട്ടുകളിൽ ആഞ്ഞടിക്കുന്ന തിരമാലകളും വേരോടെ പിഴുത വൃക്ഷങ്ങളും ആകാശത്തിലൂടെ തെറ്റിപ്പായുന്ന നക്ഷത്രവും",
  },
  {
    id: "jud-1-scene-04",
    bookId: "JUD",
    chapter: 1,
    sceneNumber: 4,
    startVerse: 14,
    endVerse: 19,
    anchorVerse: 14,
    imageKey: "jude-1-enoch-glory",
    verseRangeLabelEn: "Jude 1:14–19",
    verseRangeLabelMl: "യൂദാ 1:14–19",
    kickerEn: "Prophecy & Apostolic Vigilance",
    kickerMl: "പ്രവചനവും അപ്പൊസ്തലിക മുന്നറിയിപ്പും",
    titleEn: "Behold, the Lord Comes With Ten Thousands",
    titleMl: "കർത്താവ് ആയിരമായിരം വിശുദ്ധന്മാരോടുകൂടെ വരുന്നു",
    situationSummaryEn:
      "Citing Enoch's ancient prophecy alongside the warnings of Jesus' apostles, Jude lifts the reader's eyes above present divisions and grumbling mockers toward the certain day when Christ appears in unveiled majesty.",
    situationSummaryMl:
      "ആദാമിൽ നിന്ന് ഏഴാമനായ ഹാനോക്കിന്റെ പ്രവചനവും അപ്പൊസ്തലന്മാരുടെ മുന്നറിയിപ്പും ഉദ്ധരിച്ചുകൊണ്ട്, പരിഹാസികളുടെയും ഭിന്നതയുണ്ടാക്കുന്നവരുടെയും ഇടയിൽ കർത്താവിന്റെ മഹത്വമുള്ള വരവ് ഉറപ്പാണെന്ന് യൂദാ വ്യക്തമാക്കുന്നു.",
    meaningDetailEn:
      "Notice the dramatic upward shift in perspective: dark mocking voices below feel loud in the present moment, yet above the rugged Judean horizon the heavens hold the unstoppable coming of the Lord with His holy ones. Remembering the apostles' forewarning turns shock into steadfastness.",
    meaningDetailMl:
      "ഈ ലോകത്തിലെ പിറുപിറുപ്പുകൾക്കും പരിഹാസങ്ങൾക്കും മുകളിൽ ചരിത്രത്തെ നയിക്കുന്ന ദൈവത്തിന്റെ മഹത്വം വെളിപ്പെടുന്ന നിമിഷം. അപ്പൊസ്തലന്മാർ നേരത്തെ പ്രവചിച്ച കാര്യങ്ങൾ നടക്കുന്നുവെന്നത് വിശ്വാസികളെ ഭയപ്പെടുത്തുകയല്ല, ജാഗ്രതയുള്ളവരാക്കുകയാണ് ചെയ്യേണ്ടത്.",
    visualSymbolsEn: [
      "Parting storm sky bathed in radiant gold — the Lord arriving to unveil every deed",
      "Ten thousands of luminous hosts — divine holiness answering earthly mockery",
      "Rugged desert ridges below — believers waiting faithfully in the last days",
    ],
    visualSymbolsMl: [
      "സ്വർണ്ണപ്രഭയോടെ തുറക്കപ്പെടുന്ന ആകാശം — സകലത്തെയും വിധിക്കുവാനുള്ള കർത്താവിന്റെ വരവ്",
      "ആയിരമായിരം വിശുദ്ധദൂതന്മാർ — ലൗകിക പരിഹാസങ്ങൾക്ക് മുകളിലുള്ള ദൈവീക മഹത്വം",
      "താഴെ കാണുന്ന പർവ്വതനിരകൾ — അന്ത്യകാലത്ത് പ്രത്യാശയോടെ കാത്തിരിക്കുന്ന ഭൂമി",
    ],
    altEn:
      "Dark heavens rolling apart above rugged Judean mountain ridges at night, revealing radiant golden clouds and myriad shimmering heavenly hosts descending in brilliance",
    altMl:
      "യഹൂദ്യൻ മലനിരകൾക്ക് മുകളിലുള്ള രാത്രിയാകാശം പിളർന്ന് ആയിരമായിരം വിശുദ്ധന്മാരോടുകൂടെ കർത്താവിന്റെ മഹത്വപ്രഭ ഇറങ്ങിവരുന്ന പ്രവചനദൃശ്യം",
  },
  {
    id: "jud-1-scene-05",
    bookId: "JUD",
    chapter: 1,
    sceneNumber: 5,
    startVerse: 20,
    endVerse: 25,
    anchorVerse: 20,
    imageKey: "jude-1-mercy-doxology",
    needsEdgeCrop: true,
    verseRangeLabelEn: "Jude 1:20–25",
    verseRangeLabelMl: "യൂദാ 1:20–25",
    kickerEn: "Compassion, Rescue & Eternal Doxology",
    kickerMl: "കരുണയും രക്ഷാപ്രവർത്തനവും സ്തുതിപ്പും",
    titleEn: "Snatching From the Fire Into Radiant Joy",
    titleMl: "തീയിൽനിന്നു വലിച്ചെടുത്ത് തേജസ്സിന്റെ സന്നിധിയിലേക്ക്",
    situationSummaryEn:
      "Having exposed the storm, Jude ends with radiant warmth: build yourselves up in prayer and God's love, show mercy to doubters, snatch others boldly from the fire, and rest in the One who keeps you blameless forever.",
    situationSummaryMl:
      "കൊടുങ്കാറ്റുകളുടെ മുന്നറിയിപ്പിന് ശേഷം യൂദാ പ്രത്യാശയുടെ വെളിച്ചത്തിൽ ലേഖനം അവസാനിപ്പിക്കുന്നു: വിശുദ്ധ വിശ്വാസത്തിൽ വളരുക, സംശയിക്കുന്നവരോട് കരുണ കാണിക്കുക, ചിലരെ തീയിൽനിന്നു വലിച്ചെടുത്തു രക്ഷിക്കുക; വീഴാതെ സൂക്ഷിക്കുന്ന ഏകദൈവത്തിന് മഹത്വം!",
    meaningDetailEn:
      "Jude balances courage with deep compassion. Rescuing people from spiritual ruin is not cold debate—it is reaching urgently toward smoke and embers to pull someone into the light, resting all the while in one of Scripture's greatest doxologies: 'To Him who is able to keep you from stumbling.'",
    meaningDetailMl:
      "സത്യത്തിനുവേണ്ടി പോരാടുക എന്നാൽ കഠിനഹൃദയരാകുക എന്നല്ല, മറിച്ച് അഗ്നിയിൽ അകപ്പെട്ടവരെ കരുണയോടെ വലിച്ചെടുക്കുക എന്നതാണ്. നമ്മെ വീഴാതെ കാക്കുന്നവനും മഹാസന്തോഷത്തോടെ തന്റെ സന്നിധിയിൽ നിർത്തുവാൻ ശക്തനുമായ ഏകരക്ഷിതാവായ ദൈവത്തിന്റെ മഹത്വത്തോടെയാണ് ലേഖനം സമാപിക്കുന്നത്.",
    visualSymbolsEn: [
      "Compassionate hands pulling from embers — active mercy snatching lives out of fire",
      "Pillars flooded with golden morning light — standing faultless in God's presence",
      "Shift from dark smoke to warm sanctuary dawn — Jude's closing crescendo of joy",
    ],
    visualSymbolsMl: [
      "പുകയും കനലുകളും കടന്ന് രക്ഷിക്കാനായി നീളുന്ന കൈകൾ — തീയിൽനിന്നു വലിച്ചെടുക്കുന്ന കരുണ",
      "സ്വർണ്ണവെളിച്ചം നിറഞ്ഞ വിശുദ്ധ മന്ദിരം — കളങ്കമില്ലാതെ മഹിമാസന്നിധിയിൽ നിൽക്കുന്ന അവസ്ഥ",
      "ഇരുട്ടിൽ നിന്നു പ്രഭാതവെളിച്ചത്തിലേക്കുള്ള മാറ്റം — യൂദാ 24-25-ലെ മഹത്വസ്തുതി",
    ],
    altEn:
      "Silhouette of compassionate outstretched hands pulling a rescued figure away from smoldering dark embers and smoke toward a sunlit ancient stone sanctuary glowing with warm golden light",
    altMl:
      "പുകയുന്ന കനലുകളിൽനിന്ന് ഒരാളെ സ്നേഹത്തോടെ വലിച്ചെടുത്ത് സ്വർണ്ണപ്രഭ നിറഞ്ഞ വിശുദ്ധ ആലയവെളിച്ചത്തിലേക്ക് നയിക്കുന്ന ദൃശ്യം",
  },
];

const ALL_PASSAGE_SCENES: PassageScene[] = [...JUDE_1_SCENES];

export function getChapterScenes(bookId: string, chapter: number): PassageScene[] {
  const normalizedBook = (bookId || "").trim().toUpperCase();
  if (!normalizedBook || !Number.isFinite(chapter) || chapter < 1) return [];
  return ALL_PASSAGE_SCENES.filter(
    (scene) => scene.bookId === normalizedBook && scene.chapter === chapter
  ).sort((a, b) => a.sceneNumber - b.sceneNumber);
}

export function hasChapterScenes(bookId: string, chapter: number): boolean {
  return getChapterScenes(bookId, chapter).length > 0;
}

export function getSceneAnchoredBeforeVerse(
  bookId: string,
  chapter: number,
  verse: number
): PassageScene | null {
  const scenes = getChapterScenes(bookId, chapter);
  return scenes.find((scene) => scene.anchorVerse === verse) ?? null;
}

export function getSceneForVerse(
  bookId: string,
  chapter: number,
  verse: number
): PassageScene | null {
  const scenes = getChapterScenes(bookId, chapter);
  return (
    scenes.find((scene) => verse >= scene.startVerse && verse <= scene.endVerse) ?? null
  );
}

export function getAdjacentSceneInChapter(
  bookId: string,
  chapter: number,
  currentSceneId: string,
  direction: "prev" | "next"
): PassageScene | null {
  const scenes = getChapterScenes(bookId, chapter);
  const idx = scenes.findIndex((s) => s.id === currentSceneId);
  if (idx < 0) return null;
  const targetIdx = direction === "next" ? idx + 1 : idx - 1;
  return scenes[targetIdx] ?? null;
}
