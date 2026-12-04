export type StudyEntryMode = "passage" | "character" | "place" | "topic" | "question";

export interface StudyModeTheme {
  id: StudyEntryMode;
  labelEn: string;
  labelMl: string;
  activeTabClass: string;
  ambientGlow: string;
  badgeDotColor: string;
  inputPlaceholder: string;
}

export const STUDY_MODE_THEMES: Record<StudyEntryMode, StudyModeTheme> = {
  passage: {
    id: "passage",
    labelEn: "Passage",
    labelMl: "വാക്യം / അധ്യായം",
    activeTabClass: "bg-gradient-to-r from-[#e2c287] to-[#c7a46b] text-[#1b1815] shadow-sm",
    ambientGlow: "radial-gradient(circle at 85% 15%, rgba(212, 180, 123, 0.22), transparent 55%)",
    badgeDotColor: "#d4b47b",
    inputPlaceholder: "John 4:14",
  },
  character: {
    id: "character",
    labelEn: "Character",
    labelMl: "വ്യക്തി",
    activeTabClass: "bg-gradient-to-r from-[#e79d84] to-[#c96a4e] text-[#1b1815] shadow-sm",
    ambientGlow: "radial-gradient(circle at 85% 15%, rgba(201, 106, 78, 0.24), transparent 55%)",
    badgeDotColor: "#e08d72",
    inputPlaceholder: "e.g. David, Samaritan Woman, Paul...",
  },
  place: {
    id: "place",
    labelEn: "Place",
    labelMl: "സ്ഥലം",
    activeTabClass: "bg-gradient-to-r from-[#9dc8a4] to-[#689470] text-[#1b1815] shadow-sm",
    ambientGlow: "radial-gradient(circle at 85% 15%, rgba(111, 160, 120, 0.24), transparent 55%)",
    badgeDotColor: "#8fbe96",
    inputPlaceholder: "e.g. Jerusalem, Capernaum, Sinai...",
  },
  topic: {
    id: "topic",
    labelEn: "Topic",
    labelMl: "വിഷയം",
    activeTabClass: "bg-gradient-to-r from-[#94bee2] to-[#5e8bb8] text-[#151a21] shadow-sm",
    ambientGlow: "radial-gradient(circle at 85% 15%, rgba(94, 139, 184, 0.25), transparent 55%)",
    badgeDotColor: "#85b2d9",
    inputPlaceholder: "e.g. Grace, Covenant, Faith...",
  },
  question: {
    id: "question",
    labelEn: "Question",
    labelMl: "ചോദ്യം",
    activeTabClass: "bg-gradient-to-r from-[#e7c482] to-[#be8f3f] text-[#1b1815] shadow-sm",
    ambientGlow: "radial-gradient(circle at 85% 15%, rgba(199, 164, 107, 0.24), transparent 55%)",
    badgeDotColor: "#dfb76f",
    inputPlaceholder: "Ask any question about the Bible...",
  },
};

export const STUDY_MODE_LIST: StudyModeTheme[] = [
  STUDY_MODE_THEMES.passage,
  STUDY_MODE_THEMES.character,
  STUDY_MODE_THEMES.place,
  STUDY_MODE_THEMES.topic,
  STUDY_MODE_THEMES.question,
];

export interface CuratedStudyPathway {
  id: string;
  entryType: StudyEntryMode;
  queryOrRef: string;
  categoryEn: string;
  categoryMl: string;
  titleEn: string;
  titleMl: string;
  subtitleEn: string;
  subtitleMl: string;
  cardClass: string;
  accentTextClass: string;
  dotColor: string;
}

export const CURATED_STUDY_PATHWAYS: CuratedStudyPathway[] = [
  {
    id: "path-living-water",
    entryType: "passage",
    queryOrRef: "JHN.4.14",
    categoryEn: "Gospel Discourse · John 4:14",
    categoryMl: "സുവിശേഷ പഠനം · യോഹന്നാൻ 4:14",
    titleEn: "Living Water at Jacob's Well",
    titleMl: "യാക്കോബിന്റെ കിണറ്റിലെ ജീവജലം",
    subtitleEn: "Trace 'hudor zon' from Isaiah's prophetic wells to Samaria.",
    subtitleMl: "യിസ്രായേലിന്റെ പ്രവാചക പാരമ്പര്യത്തിൽ നിന്ന് ശമര്യയിലേക്കുള്ള ജീവജല സന്ദേശം.",
    cardClass:
      "border-[#9a743b]/22 dark:border-[#d4b47b]/25 bg-gradient-to-br from-[#faf5eb] via-[#f5ebd8] to-[#efe1c6] dark:from-[#262018] dark:via-[#211c15] dark:to-[#1b1712]",
    accentTextClass: "text-[#8a632b] dark:text-[#e2c287]",
    dotColor: "#c7a46b",
  },
  {
    id: "path-david",
    entryType: "character",
    queryOrRef: "King David",
    categoryEn: "Biblical Biography · 1–2 Samuel & Psalms",
    categoryMl: "വ്യക്തി പഠനം · ശമൂവേൽ & സങ്കീർത്തനങ്ങൾ",
    titleEn: "Shepherd, Psalmist & Covenant King",
    titleMl: "ഇടയനും സങ്കീർത്തനക്കാരനും രാജാവും",
    subtitleEn: "Examine David's anointing, repentance in Psalm 51, and Messianic promise.",
    subtitleMl: "ദാവീദിന്റെ അഭിഷേകവും സങ്കീർത്തനം 51-ലെ അനുതാപവും ഉടമ്പടി വാഗ്ദാനവും.",
    cardClass:
      "border-[#9a4a31]/22 dark:border-[#e08d72]/25 bg-gradient-to-br from-[#fbf4f1] via-[#f6e6df] to-[#efd7cd] dark:from-[#281c18] dark:via-[#221815] dark:to-[#1c1412]",
    accentTextClass: "text-[#94422a] dark:text-[#e79d84]",
    dotColor: "#c96a4e",
  },
  {
    id: "path-jerusalem",
    entryType: "place",
    queryOrRef: "Jerusalem & Second Temple",
    categoryEn: "Sacred Geography · Zion",
    categoryMl: "ബൈബിൾ ഭൂമിശാസ്ത്രം · യെരൂശലേം",
    titleEn: "Jerusalem & the Temple Courts",
    titleMl: "യെരൂശലേമും വിശുദ്ധ ആലയവും",
    subtitleEn: "Walk the limestone ridges from City of David to the Court of the Gentiles.",
    subtitleMl: "ദാവീദിന്റെ നഗരം മുതൽ രണ്ടാം ആലയത്തിന്റെ മുറ്റങ്ങൾ വരെയുള്ള ചരിത്രയാത്ര.",
    cardClass:
      "border-[#3a5a40]/22 dark:border-[#8fbe96]/25 bg-gradient-to-br from-[#f2f7f3] via-[#e5efe7] to-[#d6e7da] dark:from-[#17231a] dark:via-[#151e17] dark:to-[#111913]",
    accentTextClass: "text-[#2f5237] dark:text-[#98caa0]",
    dotColor: "#5f8567",
  },
  {
    id: "path-covenant",
    entryType: "topic",
    queryOrRef: "Biblical Covenant (Berit & Diatheke)",
    categoryEn: "Theological Thread · Gen–Rev",
    categoryMl: "ദൈവശാസ്ത്ര വിഷയം · ഉടമ്പടികൾ",
    titleEn: "Covenant Steadfastness Across Testaments",
    titleMl: "പഴയ-പുതിയ നിയമങ്ങളിലെ ഉടമ്പടി",
    subtitleEn: "Compare Abraham, Sinai, David, Jeremiah 31, and the New Covenant cup.",
    subtitleMl: "അബ്രഹാം, സീനായി, ദാവീദ് ഉടമ്പടികളും പുതിയ നിയമത്തിലെ പൂർത്തീകരണവും.",
    cardClass:
      "border-[#295173]/22 dark:border-[#85b2d9]/25 bg-gradient-to-br from-[#f1f6fa] via-[#e3edf5] to-[#d4e2ef] dark:from-[#16202a] dark:via-[#141c24] dark:to-[#11171e]",
    accentTextClass: "text-[#224869] dark:text-[#8ebae0]",
    dotColor: "#4f7da6",
  },
  {
    id: "path-psalm23",
    entryType: "passage",
    queryOrRef: "PSA.23.1",
    categoryEn: "Hebrew Poetry · Psalm 23",
    categoryMl: "സങ്കീർത്തന പഠനം · സങ്കീ. 23",
    titleEn: "The LORD Is My Shepherd",
    titleMl: "യഹോവ എന്റെ ഇടയനാകുന്നു",
    subtitleEn: "Explore 'ro'i', green pastures, and the valley of deep shadow.",
    subtitleMl: "പച്ചയായ പുൽപ്പുറങ്ങളും കൂരിരുൾ താഴ്വരയും വിവരിക്കുന്ന ഹീബ്രു കാവ്യപഠനം.",
    cardClass:
      "border-[#6f4b3e]/22 dark:border-[#d1a494]/25 bg-gradient-to-br from-[#faf5f2] via-[#f2e7e0] to-[#e9d9cf] dark:from-[#241c19] dark:via-[#1f1816] dark:to-[#1a1412]",
    accentTextClass: "text-[#6e4637] dark:text-[#d9b0a1]",
    dotColor: "#9c6a58",
  },
  {
    id: "path-parables",
    entryType: "question",
    queryOrRef: "Why did Jesus teach primarily in parables across Galilee?",
    categoryEn: "Inductive Inquiry · Gospels",
    categoryMl: "പഠന ചോദ്യം · ഉപമകൾ",
    titleEn: "Why Did Jesus Teach in Parables?",
    titleMl: "യേശു ഉപമകളിലൂടെ പഠിപ്പിച്ചത് എന്തുകൊണ്ട്?",
    subtitleEn: "Unpack Isaiah 6, Mark 4, and everyday Galilean agrarian metaphors.",
    subtitleMl: "ഗലീലയിലെ കാർഷിക ജീവിതവും മർക്കൊസ് 4-ലെ രാജ്യരഹസ്യങ്ങളും.",
    cardClass:
      "border-[#6a5233]/22 dark:border-[#d6b888]/25 bg-gradient-to-br from-[#f8f5ee] via-[#efe8d8] to-[#e6dcc4] dark:from-[#231f17] dark:via-[#1d1a14] dark:to-[#171510]",
    accentTextClass: "text-[#6b512a] dark:text-[#dfc08d]",
    dotColor: "#b58d4c",
  },
];

export interface StudySectionPalette {
  letter: string;
  headingClass: string;
  badgeClass: string;
  dividerClass: string;
  washCardClass: string;
}

export const STUDY_SECTION_PALETTES: Record<
  "A" | "B" | "C" | "D" | "E" | "F" | "G" | "H",
  StudySectionPalette
> = {
  A: {
    letter: "A",
    headingClass: "text-[#8d672e] dark:text-[#dfb878]",
    badgeClass: "bg-[#9a743b] text-[#faf7f2] dark:bg-[#d4b47b] dark:text-[#1b1815]",
    dividerClass: "border-[#9a743b]/20 dark:border-[#d4b47b]/22",
    washCardClass:
      "border-[#9a743b]/16 dark:border-[#d4b47b]/18 bg-[#faf4e8]/80 dark:bg-[#272118]/75",
  },
  B: {
    letter: "B",
    headingClass: "text-[#94422a] dark:text-[#e3967c]",
    badgeClass: "bg-[#9a4a31] text-[#faf7f2] dark:bg-[#e08d72] dark:text-[#1b1815]",
    dividerClass: "border-[#9a4a31]/20 dark:border-[#e08d72]/22",
    washCardClass:
      "border-[#9a4a31]/18 dark:border-[#e08d72]/20 bg-gradient-to-br from-[#faf2ef] to-[#f4e6e0] dark:from-[#271b18] dark:to-[#201714]",
  },
  C: {
    letter: "C",
    headingClass: "text-[#244c6e] dark:text-[#86b3db]",
    badgeClass: "bg-[#295173] text-[#faf7f2] dark:bg-[#85b2d9] dark:text-[#12161c]",
    dividerClass: "border-[#295173]/20 dark:border-[#85b2d9]/22",
    washCardClass:
      "border-[#295173]/18 dark:border-[#85b2d9]/20 bg-gradient-to-br from-[#f1f6fa] to-[#e5eef6] dark:from-[#16202a] dark:to-[#131b23]",
  },
  D: {
    letter: "D",
    headingClass: "text-[#3a4569] dark:text-[#9eb0e0]",
    badgeClass: "bg-[#3f4b6e] text-[#faf7f2] dark:bg-[#9eb0e0] dark:text-[#12151f]",
    dividerClass: "border-[#3f4b6e]/20 dark:border-[#9eb0e0]/22",
    washCardClass:
      "border-[#3f4b6e]/16 dark:border-[#9eb0e0]/18 bg-gradient-to-br from-[#f3f4f9] to-[#e9ecf5] dark:from-[#191d29] dark:to-[#151822]",
  },
  E: {
    letter: "E",
    headingClass: "text-[#2f5237] dark:text-[#91c399]",
    badgeClass: "bg-[#3a5a40] text-[#faf7f2] dark:bg-[#8fbe96] dark:text-[#121914]",
    dividerClass: "border-[#3a5a40]/20 dark:border-[#8fbe96]/22",
    washCardClass:
      "border-[#3a5a40]/16 dark:border-[#8fbe96]/18 bg-[#f2f7f3]/80 dark:bg-[#162119]/75",
  },
  F: {
    letter: "F",
    headingClass: "text-[#7a352e] dark:text-[#e0938b]",
    badgeClass: "bg-[#7a352e] text-[#faf7f2] dark:bg-[#dc8f86] dark:text-[#1c1211]",
    dividerClass: "border-[#7a352e]/20 dark:border-[#dc8f86]/22",
    washCardClass:
      "border-[#7a352e]/18 dark:border-[#dc8f86]/20 bg-gradient-to-br from-[#faf2f1] to-[#f4e5e3] dark:from-[#261817] dark:to-[#1e1413]",
  },
  G: {
    letter: "G",
    headingClass: "text-[#23543d] dark:text-[#84cca4]",
    badgeClass: "bg-[#2e5a44] text-[#faf7f2] dark:bg-[#7ec49f] dark:text-[#111c16]",
    dividerClass: "border-[#2e5a44]/20 dark:border-[#7ec49f]/22",
    washCardClass:
      "border-[#2e5a44]/18 dark:border-[#7ec49f]/20 bg-gradient-to-br from-[#eff7f3] to-[#e2efe8] dark:from-[#15231c] dark:to-[#121c17]",
  },
  H: {
    letter: "H",
    headingClass: "text-[#8a632b] dark:text-[#e2c287]",
    badgeClass: "bg-[#9a743b] text-[#faf7f2] dark:bg-[#d4b47b] dark:text-[#1b1815]",
    dividerClass: "border-[#9a743b]/25 dark:border-[#d4b47b]/25",
    washCardClass:
      "border-[#9a743b]/25 dark:border-[#d4b47b]/25 bg-gradient-to-br from-[#f8f1e1] via-[#f5ebd6] to-[#eaeede] dark:from-[#231e16] dark:via-[#1c2128] dark:to-[#17201a]",
  },
};
