export interface DailyVerseSeed {
  id: string;
  bookSlug: string;
  bookId: string;
  chapter: number;
  verse: number;
  verseKey: string;
  refEn: string;
  refMl: string;
  themeEn: string;
  themeMl: string;
  fallbackEn: string;
  fallbackMl: string;
}

export const DAILY_INSIGHT_VERSES: DailyVerseSeed[] = [
  {
    id: "jhn-4-14",
    bookSlug: "john",
    bookId: "JHN",
    chapter: 4,
    verse: 14,
    verseKey: "JHN.4.14",
    refEn: "John 4:14",
    refMl: "യോഹന്നാൻ 4:14",
    themeEn: "Living Water",
    themeMl: "ജീവനുള്ള വെള്ളം",
    fallbackEn:
      "but whoever drinks of the water that I will give him will never thirst again; but the water that I will give him will become in him a well of water springing up to eternal life.",
    fallbackMl:
      "ഞാൻ കൊടുക്കുന്ന വെള്ളം കുടിക്കുന്നവന്നോ ഒരുനാളും ദാഹിക്കയില്ല; ഞാൻ കൊടുക്കുന്ന വെള്ളം അവനിൽ നിത്യജീവങ്കലേക്കു പൊങ്ങിവരുന്ന നീരുറവായി തീരും.",
  },
  {
    id: "isa-40-31",
    bookSlug: "isaiah",
    bookId: "ISA",
    chapter: 40,
    verse: 31,
    verseKey: "ISA.40.31",
    refEn: "Isaiah 40:31",
    refMl: "യെശയ്യാവ് 40:31",
    themeEn: "Renewed Strength",
    themeMl: "പുതുക്കപ്പെടുന്ന ശക്തി",
    fallbackEn:
      "But those who wait for Yahweh will renew their strength. They will mount up with wings like eagles. They will run, and not be weary. They will walk, and not faint.",
    fallbackMl:
      "എന്നാൽ യഹോവയെ കാത്തിരിക്കുന്നവർ ശക്തി പുതുക്കും; അവർ കഴുകന്മാരെപ്പോലെ ചിറകടിച്ചു കയറും; അവർ ഓടിയാലും തളർന്നുപോകയില്ല; നടന്നാലും ക്ഷീണിച്ചുപോകയില്ല.",
  },
  {
    id: "psa-23-1",
    bookSlug: "psalms",
    bookId: "PSA",
    chapter: 23,
    verse: 1,
    verseKey: "PSA.23.1",
    refEn: "Psalm 23:1",
    refMl: "സങ്കീർത്തനം 23:1",
    themeEn: "The Good Shepherd",
    themeMl: "നല്ല ഇടയൻ",
    fallbackEn: "Yahweh is my shepherd: I shall lack nothing.",
    fallbackMl: "യഹോവ എന്റെ ഇടയൻ ആകുന്നു; എനിക്കു മുട്ടുണ്ടാകയില്ല.",
  },
  {
    id: "jos-1-9",
    bookSlug: "joshua",
    bookId: "JOS",
    chapter: 1,
    verse: 9,
    verseKey: "JOS.1.9",
    refEn: "Joshua 1:9",
    refMl: "യോശുവ 1:9",
    themeEn: "Courage & Presence",
    themeMl: "ധൈര്യവും ദൈവസാന്നിധ്യവും",
    fallbackEn:
      "Haven't I commanded you? Be strong and courageous. Don't be afraid. Don't be dismayed, for Yahweh your God is with you wherever you go.",
    fallbackMl:
      "ബലവും ധൈര്യവും ഉള്ളവനായിരിക്ക എന്നു ഞാൻ നിന്നോടു കല്പിച്ചില്ലയോ? ഭയപ്പെടരുതു, ഭ്രമിക്കയും അരുതു; നീ പോകുന്നിടത്തൊക്കെയും നിന്റെ ദൈവമായ യഹോവ നിന്നോടുകൂടെ ഇരിക്കുന്നു.",
  },
  {
    id: "rom-8-28",
    bookSlug: "romans",
    bookId: "ROM",
    chapter: 8,
    verse: 28,
    verseKey: "ROM.8.28",
    refEn: "Romans 8:28",
    refMl: "റോമർ 8:28",
    themeEn: "Sovereign Purpose",
    themeMl: "ദൈവീക കരുതൽ",
    fallbackEn:
      "We know that all things work together for good for those who love God, for those who are called according to his purpose.",
    fallbackMl:
      "ദൈവത്തെ സ്നേഹിക്കുന്നവർക്കു, നിർണ്ണയപ്രകാരം വിളിക്കപ്പെട്ടവർക്കു തന്നേ, സകലവും നന്മെക്കായി കൂടി വ്യാപരിക്കുന്നു എന്നു നാം അറിയുന്നു.",
  },
  {
    id: "php-4-13",
    bookSlug: "philippians",
    bookId: "PHP",
    chapter: 4,
    verse: 13,
    verseKey: "PHP.4.13",
    refEn: "Philippians 4:13",
    refMl: "ഫിലിപ്പിയർ 4:13",
    themeEn: "Sufficiency in Christ",
    themeMl: "ക്രിസ്തുവിലുള്ള ശക്തി",
    fallbackEn: "I can do all things through Christ, who strengthens me.",
    fallbackMl: "എന്നെ ശക്തനാക്കുന്നവൻ മുഖാന്തരം ഞാൻ സകലത്തിന്നും മതിയാകുന്നു.",
  },
  {
    id: "pro-3-5",
    bookSlug: "proverbs",
    bookId: "PRO",
    chapter: 3,
    verse: 5,
    verseKey: "PRO.3.5",
    refEn: "Proverbs 3:5",
    refMl: "സദൃശവാക്യങ്ങൾ 3:5",
    themeEn: "Trust & Wisdom",
    themeMl: "പൂർണ്ണ ആശ്രയം",
    fallbackEn:
      "Trust in Yahweh with all your heart, and don't lean on your own understanding.",
    fallbackMl:
      "പൂർണ്ണഹൃദയത്തോടെ യഹോവയിൽ ആശ്രയിക്ക; സ്വന്ത വിവേകത്തിൽ ഊന്നരുതു.",
  },
  {
    id: "psa-46-1",
    bookSlug: "psalms",
    bookId: "PSA",
    chapter: 46,
    verse: 1,
    verseKey: "PSA.46.1",
    refEn: "Psalm 46:1",
    refMl: "സങ്കീർത്തനം 46:1",
    themeEn: "Ever-Present Refuge",
    themeMl: "അഭയവും ബലവും",
    fallbackEn:
      "God is our refuge and strength, a very present help in trouble.",
    fallbackMl:
      "ദൈവം നമ്മുടെ സങ്കേതവും ബലവും ആകുന്നു; കഷ്ടങ്ങളിൽ അവൻ ഏറ്റവും അടുത്ത തുണയായിരിക്കുന്നു.",
  },
  {
    id: "lam-3-22",
    bookSlug: "lamentations",
    bookId: "LAM",
    chapter: 3,
    verse: 22,
    verseKey: "LAM.3.22",
    refEn: "Lamentations 3:22",
    refMl: "വിലാപങ്ങൾ 3:22",
    themeEn: "Unfailing Mercies",
    themeMl: "അറ്റുപോകാത്ത കരുണ",
    fallbackEn:
      "It is because of Yahweh's loving kindnesses that we are not consumed, because his compassion doesn't fail.",
    fallbackMl:
      "നാം മുടിഞ്ഞുപോകാതിരിക്കുന്നതു യഹോവയുടെ ദയ ആകുന്നു; അവന്റെ കരുണ ഒരിക്കലും തീർന്നുപോകുന്നില്ല.",
  },
  {
    id: "mat-11-28",
    bookSlug: "matthew",
    bookId: "MAT",
    chapter: 11,
    verse: 28,
    verseKey: "MAT.11.28",
    refEn: "Matthew 11:28",
    refMl: "മത്തായി 11:28",
    themeEn: "Rest for the Weary",
    themeMl: "ആത്മാവിന് വിശ്രമം",
    fallbackEn:
      "Come to me, all you who labor and are heavily burdened, and I will give you rest.",
    fallbackMl:
      "അദ്ധ്വാനിക്കുന്നവരും ഭാരം ചുമക്കുന്നവരും ആയുള്ളോരേ, എല്ലാവരും എന്റെ അടുക്കൽ വരുവിൻ; ഞാൻ നിങ്ങളെ ആശ്വസിപ്പിക്കും.",
  },
  {
    id: "jhn-3-16",
    bookSlug: "john",
    bookId: "JHN",
    chapter: 3,
    verse: 16,
    verseKey: "JHN.3.16",
    refEn: "John 3:16",
    refMl: "യോഹന്നാൻ 3:16",
    themeEn: "Love Beyond Measure",
    themeMl: "നിത്യജീവന്റെ ദാനം",
    fallbackEn:
      "For God so loved the world, that he gave his one and only Son, that whoever believes in him should not perish, but have eternal life.",
    fallbackMl:
      "തന്റെ ഏകജാതനായ പുത്രനിൽ വിശ്വസിക്കുന്ന ഏവനും നശിച്ചുപോകാതെ നിത്യജീവൻ പ്രാപിക്കേണ്ടതിന്നു ദൈവം അവനെ നല്കുവാൻ തക്കവണ്ണം ലോകത്തെ സ്നേഹിച്ചു.",
  },
  {
    id: "1co-13-13",
    bookSlug: "1-corinthians",
    bookId: "1CO",
    chapter: 13,
    verse: 13,
    verseKey: "1CO.13.13",
    refEn: "1 Corinthians 13:13",
    refMl: "1 കൊരിന്ത്യർ 13:13",
    themeEn: "The Way of Love",
    themeMl: "സ്നേഹത്തിന്റെ ശ്രേഷ്ഠത",
    fallbackEn:
      "But now faith, hope, and love remain—these three. The greatest of these is love.",
    fallbackMl:
      "ആകയാൽ വിശ്വാസം, പ്രത്യാശ, സ്നേഹം ഈ മൂന്നും നിലനിൽക്കുന്നു; ഇവയിൽ വലിയതോ സ്നേഹം തന്നേ.",
  },
  {
    id: "jer-29-11",
    bookSlug: "jeremiah",
    bookId: "JER",
    chapter: 29,
    verse: 11,
    verseKey: "JER.29.11",
    refEn: "Jeremiah 29:11",
    refMl: "യിരെമ്യാവ് 29:11",
    themeEn: "Future & Hope",
    themeMl: "പ്രത്യാശയും ഭാവിയും",
    fallbackEn:
      "For I know the thoughts that I think toward you, says Yahweh, thoughts of peace, and not of evil, to give you hope and a future.",
    fallbackMl:
      "നിങ്ങൾക്കു ശുഭകരമായ ഭാവിയും പ്രത്യാശയും നല്കുവാൻ തക്കവണ്ണം ഞാൻ നിങ്ങളെക്കുറിച്ചു നിരൂപിക്കുന്ന നിരൂപണങ്ങൾ ഇന്നവ എന്നു ഞാൻ അറിയുന്നു; അവ തിന്മെക്കല്ല സമാധാനത്തിന്നുള്ള നിരൂപണങ്ങൾ തന്നേ.",
  },
  {
    id: "psa-119-105",
    bookSlug: "psalms",
    bookId: "PSA",
    chapter: 119,
    verse: 105,
    verseKey: "PSA.119.105",
    refEn: "Psalm 119:105",
    refMl: "സങ്കീർത്തനം 119:105",
    themeEn: "Lamp Unto My Feet",
    themeMl: "പാതയിലെ പ്രകാശം",
    fallbackEn:
      "Your word is a lamp to my feet, and a light for my path.",
    fallbackMl:
      "നിന്റെ വചനം എന്റെ കാലിന്നു ദീപവും എന്റെ പാതെക്കു പ്രകാശവും ആകുന്നു.",
  },
  {
    id: "isa-41-10",
    bookSlug: "isaiah",
    bookId: "ISA",
    chapter: 41,
    verse: 10,
    verseKey: "ISA.41.10",
    refEn: "Isaiah 41:10",
    refMl: "യെശയ്യാവ് 41:10",
    themeEn: "Fear Not",
    themeMl: "ഭയപ്പെടേണ്ടാ",
    fallbackEn:
      "Don't you be afraid, for I am with you. Don't be dismayed, for I am your God. I will strengthen you. Yes, I will help you. Yes, I will uphold you with the right hand of my righteousness.",
    fallbackMl:
      "നീ ഭയപ്പെടേണ്ടാ, ഞാൻ നിന്നോടുകൂടെ ഉണ്ടു; ഭ്രമിക്കേണ്ടാ, ഞാൻ നിന്റെ ദൈവം ആകുന്നു; ഞാൻ നിന്നെ ശക്തീകരിക്കും; ഞാൻ നിന്നെ സഹായിക്കും; എന്റെ നീതിയുള്ള വലങ്കൈകൊണ്ടു ഞാൻ നിന്നെ താങ്ങും.",
  },
  {
    id: "eph-2-8",
    bookSlug: "ephesians",
    bookId: "EPH",
    chapter: 2,
    verse: 8,
    verseKey: "EPH.2.8",
    refEn: "Ephesians 2:8",
    refMl: "എഫെസ്യർ 2:8",
    themeEn: "Saved by Grace",
    themeMl: "കൃപയാലുള്ള രക്ഷ",
    fallbackEn:
      "for by grace you have been saved through faith, and that not of yourselves; it is the gift of God,",
    fallbackMl:
      "കൃപയാലല്ലോ നിങ്ങൾ വിശ്വാസംമൂലം രക്ഷിക്കപ്പെട്ടിരിക്കുന്നതു; അതിന്നും നിങ്ങൾ കാരണമല്ല; ദൈവത്തിന്റെ ദാനമത്രേ ആകുന്നു.",
  },
  {
    id: "psa-91-1",
    bookSlug: "psalms",
    bookId: "PSA",
    chapter: 91,
    verse: 1,
    verseKey: "PSA.91.1",
    refEn: "Psalm 91:1",
    refMl: "സങ്കീർത്തനം 91:1",
    themeEn: "Shelter of the Most High",
    themeMl: "അത്യുന്നതന്റെ മറവ്",
    fallbackEn:
      "He who dwells in the secret place of the Most High will rest in the shadow of the Almighty.",
    fallbackMl:
      "അത്യുന്നതന്റെ മറവിൽ വസിക്കുകയും സർവ്വശക്തന്റെ നിഴലിൻ കീഴിൽ പാർക്കുകയും ചെയ്യുന്നവൻ യഹോവയെക്കുറിച്ചു:",
  },
  {
    id: "2co-12-9",
    bookSlug: "2-corinthians",
    bookId: "2CO",
    chapter: 12,
    verse: 9,
    verseKey: "2CO.12.9",
    refEn: "2 Corinthians 12:9",
    refMl: "2 കൊരിന്ത്യർ 12:9",
    themeEn: "Sufficient Grace",
    themeMl: "മതിയായ കൃപ",
    fallbackEn:
      "He has said to me, \"My grace is sufficient for you, for my power is made perfect in weakness.\"",
    fallbackMl:
      "എന്റെ കൃപ നിനക്കു മതി; എന്റെ ശക്തി ബലഹീനതയിൽ തികഞ്ഞുവരുന്നു എന്നു അവൻ എന്നോടു പറഞ്ഞു.",
  },
  {
    id: "psa-121-1",
    bookSlug: "psalms",
    bookId: "PSA",
    chapter: 121,
    verse: 1,
    verseKey: "PSA.121.1",
    refEn: "Psalm 121:1",
    refMl: "സങ്കീർത്തനം 121:1",
    themeEn: "Help from Above",
    themeMl: "പർവ്വതങ്ങളിലേക്കുള്ള നോട്ടം",
    fallbackEn:
      "I will lift up my eyes to the hills. Where does my help come from?",
    fallbackMl:
      "ഞാൻ എന്റെ കണ്ണു പർവ്വതങ്ങളിലേക്കു ഉയർത്തുന്നു; എനിക്കു സഹായം എവിടെനിന്നു വരും?",
  },
  {
    id: "jhn-14-27",
    bookSlug: "john",
    bookId: "JHN",
    chapter: 14,
    verse: 27,
    verseKey: "JHN.14.27",
    refEn: "John 14:27",
    refMl: "യോഹന്നാൻ 14:27",
    themeEn: "Peace of Christ",
    themeMl: "ക്രിസ്തുവിന്റെ സമാധാനം",
    fallbackEn:
      "Peace I leave with you. My peace I give to you; not as the world gives, give I to you. Don't let your heart be troubled, neither let it be fearful.",
    fallbackMl:
      "സമാധാനം ഞാൻ നിങ്ങൾക്കു തന്നേച്ചുപോകുന്നു; എന്റെ സമാധാനം ഞാൻ നിങ്ങൾക്കു തരുന്നു; ലോകം തരുന്നതുപോലെ അല്ല ഞാൻ നിങ്ങൾക്കു തരുന്നതു. നിങ്ങളുടെ ഹൃദയം കലങ്ങരുതു, ഭ്രമിക്കയും അരുതു.",
  },
  {
    id: "rom-15-13",
    bookSlug: "romans",
    bookId: "ROM",
    chapter: 15,
    verse: 13,
    verseKey: "ROM.15.13",
    refEn: "Romans 15:13",
    refMl: "റോമർ 15:13",
    themeEn: "Abounding Hope",
    themeMl: "പരിപൂർണ്ണ സന്തോഷവും പ്രത്യാശയും",
    fallbackEn:
      "Now may the God of hope fill you with all joy and peace in believing, that you may abound in hope, in the power of the Holy Spirit.",
    fallbackMl:
      "പ്രത്യാശയുടെ ദൈവം വിശ്വസിക്കുന്നതിൽ നിങ്ങളെ സകല സന്തോഷവും സമാധാനവുംകൊണ്ടു നിറച്ചു നിങ്ങൾ പരിശുദ്ധാത്മാവിന്റെ ശക്തിയാൽ പ്രത്യാശയിൽ സമൃദ്ധിയുള്ളവരാകുമാറാകട്ടെ.",
  },
  {
    id: "mic-6-8",
    bookSlug: "micah",
    bookId: "MIC",
    chapter: 6,
    verse: 8,
    verseKey: "MIC.6.8",
    refEn: "Micah 6:8",
    refMl: "മീഖാ 6:8",
    themeEn: "Justice, Mercy & Humility",
    themeMl: "നീതിയും ദയയും താഴ്മയും",
    fallbackEn:
      "He has shown you, O man, what is good. What does Yahweh require of you, but to act justly, to love mercy, and to walk humbly with your God?",
    fallbackMl:
      "മനുഷ്യാ, നല്ലതു എന്തെന്നു അവൻ നിനക്കു കാണിച്ചുതന്നിരിക്കുന്നു; ന്യായം പ്രവർത്തിപ്പാനും ദയാതത്പരനായിരിപ്പാനും നിന്റെ ദൈവത്തിന്റെ സന്നിധിയിൽ താഴ്മയോടെ നടപ്പാനും അല്ലാതെ എന്താകുന്നു യഹോവ നിന്നോടു ചോദിക്കുന്നതു?",
  },
  {
    id: "psa-34-8",
    bookSlug: "psalms",
    bookId: "PSA",
    chapter: 34,
    verse: 8,
    verseKey: "PSA.34.8",
    refEn: "Psalm 34:8",
    refMl: "സങ്കീർത്തനം 34:8",
    themeEn: "Taste and See",
    themeMl: "യഹോവയുടെ നന്മ",
    fallbackEn:
      "Oh taste and see that Yahweh is good. Blessed is the man who takes refuge in him.",
    fallbackMl:
      "യഹോവ നല്ലവൻ എന്നു രുചിച്ചറിവിൻ; അവനെ ശരണമാക്കുന്ന പുരുഷൻ ഭാഗ്യവാൻ.",
  },
  {
    id: "heb-11-1",
    bookSlug: "hebrews",
    bookId: "HEB",
    chapter: 11,
    verse: 1,
    verseKey: "HEB.11.1",
    refEn: "Hebrews 11:1",
    refMl: "എബ്രായർ 11:1",
    themeEn: "Substance of Faith",
    themeMl: "വിശ്വാസത്തിന്റെ ഉറപ്പ്",
    fallbackEn:
      "Now faith is assurance of things hoped for, proof of things not seen.",
    fallbackMl:
      "വിശ്വാസമോ ആശിക്കുന്നതിന്റെ ഉറപ്പും കാണാത്ത കാര്യങ്ങളുടെ നിശ്ചയവും ആകുന്നു.",
  },
  {
    id: "jhn-1-5",
    bookSlug: "john",
    bookId: "JHN",
    chapter: 1,
    verse: 5,
    verseKey: "JHN.1.5",
    refEn: "John 1:5",
    refMl: "യോഹന്നാൻ 1:5",
    themeEn: "Unconquered Light",
    themeMl: "ഇരുളിൽ പ്രകാശിക്കുന്ന വെളിച്ചം",
    fallbackEn:
      "The light shines in the darkness, and the darkness hasn't overcome it.",
    fallbackMl:
      "വെളിച്ചം ഇരുളിൽ പ്രകാശിക്കുന്നു; ഇരുളോ അതിനെ പിടിച്ചടക്കിയില്ല.",
  },
  {
    id: "1jn-4-18",
    bookSlug: "1-john",
    bookId: "1JN",
    chapter: 4,
    verse: 18,
    verseKey: "1JN.4.18",
    refEn: "1 John 4:18",
    refMl: "1 യോഹന്നാൻ 4:18",
    themeEn: "Perfect Love",
    themeMl: "തികഞ്ഞ സ്നേഹം",
    fallbackEn:
      "There is no fear in love; but perfect love casts out fear, because fear has punishment. He who fears is not made perfect in love.",
    fallbackMl:
      "സ്നേഹത്തിൽ ഭയം ഇല്ല; തികഞ്ഞ സ്നേഹം ഭയത്തെ പുറത്താക്കിക്കളയുന്നു; ഭയത്തിന്നു ദണ്ഡനം ഉണ്ടു; ഭയപ്പെടുന്നവൻ സ്നേഹത്തിൽ തികഞ്ഞവനല്ല.",
  },
  {
    id: "psa-27-1",
    bookSlug: "psalms",
    bookId: "PSA",
    chapter: 27,
    verse: 1,
    verseKey: "PSA.27.1",
    refEn: "Psalm 27:1",
    refMl: "സങ്കീർത്തനം 27:1",
    themeEn: "Light & Salvation",
    themeMl: "വെളിച്ചവും രക്ഷയും",
    fallbackEn:
      "Yahweh is my light and my salvation. Whom shall I fear? Yahweh is the strength of my life. Of whom shall I be afraid?",
    fallbackMl:
      "യഹോവ എന്റെ വെളിച്ചവും എന്റെ രക്ഷയും ആകുന്നു; ഞാൻ ആരെ ഭയപ്പെടും? യഹോവ എന്റെ ജീവന്റെ ബലമാകുന്നു; ഞാൻ ആരെ പേടിക്കും?",
  },
  {
    id: "gal-5-22",
    bookSlug: "galatians",
    bookId: "GAL",
    chapter: 5,
    verse: 22,
    verseKey: "GAL.5.22",
    refEn: "Galatians 5:22",
    refMl: "ഗലാത്യർ 5:22",
    themeEn: "Fruit of the Spirit",
    themeMl: "ആത്മാവിന്റെ ഫലം",
    fallbackEn:
      "But the fruit of the Spirit is love, joy, peace, patience, kindness, goodness, faith,",
    fallbackMl:
      "ആത്മാവിന്റെ ഫലമോ: സ്നേഹം, സന്തോഷം, സമാധാനം, ദീർഘക്ഷമ, ദയ, പരോപകാരം, വിശ്വസ്തത,",
  },
  {
    id: "col-3-23",
    bookSlug: "colossians",
    bookId: "COL",
    chapter: 3,
    verse: 23,
    verseKey: "COL.3.23",
    refEn: "Colossians 3:23",
    refMl: "കൊലൊസ്സ്യർ 3:23",
    themeEn: "Heartfelt Service",
    themeMl: "ഹൃദയപൂർവ്വമായ സേവനം",
    fallbackEn:
      "And whatever you do, work heartily, as for the Lord, and not for men,",
    fallbackMl:
      "നിങ്ങൾ ചെയ്യുന്നതു എല്ലാം മനുഷ്യർക്കല്ല കർത്താവിന്നു എന്നപോലെ മനസ്സോടെ ചെയ്വിൻ.",
  },
  {
    id: "mat-5-14",
    bookSlug: "matthew",
    bookId: "MAT",
    chapter: 5,
    verse: 14,
    verseKey: "MAT.5.14",
    refEn: "Matthew 5:14",
    refMl: "മത്തായി 5:14",
    themeEn: "Light of the World",
    themeMl: "ലോകത്തിന്റെ വെളിച്ചം",
    fallbackEn:
      "You are the light of the world. A city located on a hill can't be hidden.",
    fallbackMl:
      "നിങ്ങൾ ലോകത്തിന്റെ വെളിച്ചം ആകുന്നു; മലമേൽ ഇരിക്കുന്ന പട്ടണം മറഞ്ഞിരിപ്പാൻ പാടില്ല.",
  },
  {
    id: "rev-21-4",
    bookSlug: "revelation",
    bookId: "REV",
    chapter: 21,
    verse: 4,
    verseKey: "REV.21.4",
    refEn: "Revelation 21:4",
    refMl: "വെളിപ്പാടു 21:4",
    themeEn: "All Things Made New",
    themeMl: "സകലവും പുതിയതാക്കപ്പെടുന്നു",
    fallbackEn:
      "He will wipe away every tear from their eyes. Death will be no more; neither will there be mourning, nor crying, nor pain, any more. The first things have passed away.",
    fallbackMl:
      "അവൻ അവരുടെ കണ്ണിൽനിന്നു കണ്ണുനീർ എല്ലാം തുടച്ചുകളയും; ഇനി മരണം ഉണ്ടാകയില്ല; ദുഃഖവും മുറവിളിയും കഷ്ടതയും ഇനി ഉണ്ടാകയില്ല; ഒന്നാമത്തേതു കഴിഞ്ഞുപോയി.",
  },
];

export function getDateSeedKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getDailyVerseEntry(date: Date = new Date(), offset = 0): DailyVerseSeed {
  const dateKey = getDateSeedKey(date);
  let hash = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    hash ^= dateKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const baseIndex = (hash >>> 0) % DAILY_INSIGHT_VERSES.length;
  const safeOffset = ((offset % DAILY_INSIGHT_VERSES.length) + DAILY_INSIGHT_VERSES.length) % DAILY_INSIGHT_VERSES.length;
  return DAILY_INSIGHT_VERSES[(baseIndex + safeOffset) % DAILY_INSIGHT_VERSES.length];
}
