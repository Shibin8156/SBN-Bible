import type { EvidenceClass, PatternCategoryMeta, ReadingPathItem } from "../types/patterns";

export const EVIDENCE_CLASS_META: Record<
  EvidenceClass,
  {
    shortEn: string;
    shortMl: string;
    descriptionEn: string;
    descriptionMl: string;
    dotColor: string;
    textColorClass: string;
  }
> = {
  "Explicit Biblical Teaching": {
    shortEn: "Explicit Biblical Teaching",
    shortMl: "വ്യക്തമായ വേദപുസ്തക ഉപദേശം",
    descriptionEn: "Directly stated and taught by Scripture itself.",
    descriptionMl: "തിരുവെഴുത്ത് തന്നെ നേരിട്ട് പ്രസ്താവിക്കുകയും പഠിപ്പിക്കുകയും ചെയ്യുന്നത്.",
    dotColor: "#10b981",
    textColorClass: "text-emerald-700 dark:text-emerald-400",
  },
  "Strong Biblical Connection": {
    shortEn: "Strong Biblical Connection",
    shortMl: "ശക്തമായ തിരുവെഴുത്തു ബന്ധം",
    descriptionEn: "Supported by explicit cross-references, direct quotations, or biblical authors.",
    descriptionMl: "വേദപുസ്തക എഴുത്തുകാരുടെ ഉദ്ധരണികളാലും സമാന്തര വാക്യങ്ങളാലും സ്ഥിരീകരിക്കപ്പെട്ടത്.",
    dotColor: "#2563eb",
    textColorClass: "text-[#2563eb] dark:text-[#60a5fa]",
  },
  "Recurring Biblical Pattern": {
    shortEn: "Recurring Biblical Pattern",
    shortMl: "ആവർത്തിക്കുന്ന തിരുവെഴുത്തു മാതൃക",
    descriptionEn: "A repeated historical, literary, or narrative pattern observed across passages.",
    descriptionMl: "വിവിധ വേദഭാഗങ്ങളിൽ ആവർത്തിച്ചു കാണുന്ന ചരിത്രപരവും സാഹിത്യപരവുമായ മാതൃക.",
    dotColor: "#d4af63",
    textColorClass: "text-[#9a7623] dark:text-[#f2d98d]",
  },
  "Theological Interpretation": {
    shortEn: "Theological Interpretation",
    shortMl: "ദൈവശാസ്ത്രപരമായ വ്യാഖ്യാനം",
    descriptionEn: "A reasoned theological synthesis drawn from comparing multiple biblical texts.",
    descriptionMl: "പല വേദഭാഗങ്ങൾ താരതമ്യം ചെയ്തതിൽ നിന്നുള്ള യുക്തിസഹമായ ദൈവശാസ്ത്ര വ്യാഖ്യാനം.",
    dotColor: "#8b5cf6",
    textColorClass: "text-violet-700 dark:text-violet-400",
  },
  "Debated or Speculative Connection": {
    shortEn: "Debated or Speculative Connection",
    shortMl: "ചർച്ചാവിധേയമായ / അനുമാന ബന്ധം",
    descriptionEn: "A possible parallel or tradition that must not be treated as settled biblical fact.",
    descriptionMl: "സാധ്യതയുള്ള ഒരു സമാന്തരമായി മാത്രം കാണേണ്ടതും ഉറച്ച സത്യമായി കരുതരുതാത്തതുമായ ആശയം.",
    dotColor: "#f97316",
    textColorClass: "text-orange-700 dark:text-orange-400",
  },
};

export const PATTERN_CATEGORIES: PatternCategoryMeta[] = [
  {
    id: "numbers",
    code: "A",
    titleEn: "Biblical Numbers & Numerical Patterns",
    titleMl: "വേദപുസ്തക സംഖ്യകളും സംഖ്യാ മാതൃകകളും",
    subtitleEn: "1, 2, 3, 4, 7, 10, 12, 30, 40, 50, 70 & 120",
    subtitleMl: "1, 2, 3, 4, 7, 10, 12, 30, 40, 50, 70 & 120",
    descriptionEn:
      "Distinguishing explicit covenant numbers from literary structuring without assigning mystical meanings to every occurrence.",
    descriptionMl:
      "ഓരോ സംഖ്യയ്ക്കും നിഗൂഢാർത്ഥങ്ങൾ കല്പിക്കാതെ തിരുവെഴുത്തിലെ വ്യക്തമായ സംഖ്യാ മാതൃകകൾ പരിശോധിക്കുന്നു.",
    accentColor: "#d4af63",
    sampleTopics: [
      { titleEn: "40 — Testing, Wilderness & Preparation", titleMl: "40 — പരീക്ഷണം, മരുഭൂമി, ഒരുക്കം", studyId: "num-40", researchPrompt: "Why does the number 40 appear so often in the Bible?" },
      { titleEn: "7 — Sabbath, Completion & Cycles", titleMl: "7 — ശബ്ബത്ത്, പൂർണ്ണത, ചക്രങ്ങൾ", studyId: "num-7", researchPrompt: "What are the major biblical patterns involving the number seven?" },
      { titleEn: "12 — Tribes, Apostles & Covenant", titleMl: "12 — ഗോത്രങ്ങൾ, അപ്പൊസ്തലന്മാർ, ഉടമ്പടി", studyId: "num-12", researchPrompt: "How does the number 12 connect Israel's twelve tribes and the twelve apostles?" },
      { titleEn: "1 — Unity & Oneness of God", titleMl: "1 — ദൈവത്തിന്റെ ഏകത്വം", researchPrompt: "How is the number 1 used across Scripture for God's unity and the Shema?" },
      { titleEn: "2 — Witness & Testimony", titleMl: "2 — സാക്ഷ്യവും തെളിവും", researchPrompt: "Why does Scripture repeatedly pair two witnesses across Deuteronomy and the Gospels?" },
      { titleEn: "3 — Third-Day Patterns & Resurrection", titleMl: "3 — മൂന്നാം ദിവസത്തെ മാതൃകകൾ", studyId: "period-three-days", researchPrompt: "What is the biblical significance of the number 3 and the third day?" },
      { titleEn: "4 — Directions & Four Corners", titleMl: "4 — ദിശകളും സൃഷ്ടിയും", researchPrompt: "How does Scripture use the number 4 for creation and the four winds?" },
      { titleEn: "10 — Commandments & Groups of Ten", titleMl: "10 — കല്പനകളും പത്തു കൂട്ടങ്ങളും", researchPrompt: "How does the number 10 function in the Ten Words, plagues, and parables?" },
      { titleEn: "30 — Ages & Priestly Ministry", titleMl: "30 — പ്രായവും ശുശ്രൂഷാരംഭവും", researchPrompt: "Why do Joseph, David, Levites, and Jesus share the age of 30?" },
      { titleEn: "50 — Jubilee & Pentecost", titleMl: "50 — ജൂബിലിയും പെന്തെക്കൊസ്തും", studyId: "num-50", researchPrompt: "How does the fiftieth-year Jubilee connect with the fiftieth-day Pentecost?" },
      { titleEn: "70 — Nations, Elders & Years", titleMl: "70 — ജനതകളും മൂപ്പന്മാരും", researchPrompt: "How are 70 nations, 70 elders, and 70 years connected in Scripture?" },
      { titleEn: "120 — Years, Trumpeters & Upper Room", titleMl: "120 — വർഷങ്ങളും മാളികമുറിയും", researchPrompt: "Where does 120 appear in Genesis 6, 2 Chronicles 5, and Acts 1, and are those occurrences connected?" },
    ],
  },
  {
    id: "themes",
    code: "B",
    titleEn: "Recurring Biblical Themes",
    titleMl: "ആവർത്തിക്കുന്ന വേദപുസ്തക പ്രമേയങ്ങൾ",
    subtitleEn: "Creation, Covenant, Wilderness, Kingdom & Spirit",
    subtitleMl: "സൃഷ്ടി, ഉടമ്പടി, മരുഭൂമി, രാജ്യം, പരിശുദ്ധാത്മാവ്",
    descriptionEn:
      "Trace major theological threads as they unfold chronologically from Genesis through the Prophets into Christ and Revelation.",
    descriptionMl:
      "ഉല്പത്തി മുതൽ വെളിപ്പാട് വരെ തിരുവെഴുത്തു പ്രമേയങ്ങൾ വളരുന്ന വിധം പിന്തുടരുന്നു.",
    accentColor: "#2563eb",
    sampleTopics: [
      { titleEn: "Wilderness Experiences & Testing", titleMl: "മരുഭൂമിയിലെ അനുഭവങ്ങളും പരീക്ഷണവും", studyId: "theme-wilderness-testing", researchPrompt: "What does the Bible teach about wilderness testing and preparation?" },
      { titleEn: "Creation & New Creation", titleMl: "സൃഷ്ടിയും പുതിയ സൃഷ്ടിയും", studyId: "theme-creation-new-creation", researchPrompt: "How does creation in Genesis develop into new creation in Isaiah, Paul, and Revelation?" },
      { titleEn: "Covenant & God's Promises", titleMl: "ഉടമ്പടിയും ദൈവിക വാഗ്ദാനങ്ങളും", researchPrompt: "How do Noahic, Abrahamic, Mosaic, Davidic, and New Covenants fit together?" },
      { titleEn: "Waiting for God's Promises", titleMl: "വാഗ്ദാനങ്ങൾക്കായുള്ള കാത്തിരിപ്പ്", researchPrompt: "What does the Bible teach about waiting for God's promises across Abraham, David, and Simeon?" },
      { titleEn: "Exile & Return", titleMl: "പ്രവാസവും മടങ്ങിവരവും", researchPrompt: "How does the theme of exile and return shape Israel's story and New Testament hope?" },
      { titleEn: "Shepherd & Sheep", titleMl: "ഇടയനും ആടുകളും", studyId: "theme-shepherd-sheep", researchPrompt: "Trace the Shepherd motif from Psalm 23 and Ezekiel 34 to John 10." },
      { titleEn: "The Kingdom of God", titleMl: "ദൈവരാജ്യം", researchPrompt: "How does the Kingdom of God develop from Israel's monarchy and Daniel to Jesus' parables?" },
      { titleEn: "The Work of the Holy Spirit", titleMl: "പരിശുദ്ധാത്മാവിന്റെ പ്രവൃത്തി", researchPrompt: "Compare the Spirit's work in Genesis 1, Exodus 31, Ezekiel 36, and Acts 2." },
    ],
  },
  {
    id: "symbols",
    code: "C",
    titleEn: "Biblical Symbols & Their Significance",
    titleMl: "വേദപുസ്തക പ്രതീകങ്ങളും അർത്ഥങ്ങളും",
    subtitleEn: "Water, Fire, Oil, Lamb, Vine, Rock & Ark",
    subtitleMl: "വെള്ളം, തീ, എണ്ണ, കുഞ്ഞാട്, മുന്തിരിവള്ളി, പാറ, പെട്ടകം",
    descriptionEn:
      "Interpret symbols within each immediate literary context—recognizing when the same image signifies judgment, life, or purification.",
    descriptionMl:
      "ഓരോ പ്രതീകത്തിന്റെയും സന്ദർഭോചിതമായ അർത്ഥങ്ങൾ വേർതിരിച്ചു മനസ്സിലാക്കുന്നു.",
    accentColor: "#0ea5e9",
    sampleTopics: [
      { titleEn: "Water — Chaos, Cleansing & Living Spirit", titleMl: "വെള്ളം — ശുദ്ധീകരണവും ജീവജലവും", studyId: "symbol-water", researchPrompt: "Explain how water carries different symbolic meanings across Genesis, Exodus, John 4, and Revelation 22." },
      { titleEn: "Lamb — Sacrifice & Enthroned Victory", titleMl: "കുഞ്ഞാട് — യാഗവും സിംഹാസനവും", studyId: "symbol-lamb", researchPrompt: "Trace the Lamb symbol from Exodus 12 and Isaiah 53 to John 1:29 and Revelation 5." },
      { titleEn: "Fire & Clouds", titleMl: "അഗ്നിയും മേഘവും", researchPrompt: "How do fire and cloud represent God's holiness, guidance, and judgment across Scripture?" },
      { titleEn: "Bread & Wine", titleMl: "അപ്പവും വീഞ്ഞും", studyId: "symbol-bread-wine", researchPrompt: "Connect Melchizedek, Passover, Manna, and the Last Supper on bread and wine." },
      { titleEn: "Oil, Lampstand & Light", titleMl: "എണ്ണ, വിളക്കുതണ്ട്, പ്രകാശം", researchPrompt: "Study olive oil and the golden lampstand from Exodus 25 and Zechariah 4 to Revelation 1." },
      { titleEn: "Rock, Mountain & Door", titleMl: "പാറ, പർവ്വതം, വാതിൽ", researchPrompt: "Examine Rock imagery from Deuteronomy 32 and Psalm 18 to 1 Corinthians 10:4." },
      { titleEn: "Serpent, Crown & Garments", titleMl: "സർപ്പം, കിരീടം, വസ്ത്രം", researchPrompt: "Why can the serpent symbolize deception in Genesis 3 yet bronze healing in Numbers 21?" },
    ],
  },
  {
    id: "events",
    code: "D",
    titleEn: "Biblical Patterns & Repeated Events",
    titleMl: "ആവർത്തിക്കുന്ന സംഭവങ്ങളും മാതൃകകളും",
    subtitleEn: "Crossings, Barrenness, Younger Chosen & Feasts",
    subtitleMl: "നദീതരണം, വന്ധ്യത, ഇളയവന്റെ തിരഞ്ഞെടുപ്പ്, പെരുന്നാളുകൾ",
    descriptionEn:
      "Compare recurring narrative situations—observing both structural echoes and crucial historical differences.",
    descriptionMl:
      "സമാനമായ സംഭവങ്ങളിലെ സാമ്യങ്ങളും നിർണ്ണായകമായ വ്യത്യാസങ്ങളും താരതമ്യം ചെയ്യുന്നു.",
    accentColor: "#14b8a6",
    sampleTopics: [
      { titleEn: "Water Crossings: Red Sea & Jordan River", titleMl: "ചെങ്കടലും യോർദ്ദാൻ നദിയും കടക്കൽ", studyId: "event-water-crossings", researchPrompt: "Compare the Red Sea crossing, Jordan River crossing, Elijah/Elisha, and Christian baptism." },
      { titleEn: "Barrenness Followed by a Promised Child", titleMl: "വന്ധ്യതയ്ക്ക് ശേഷം വാഗ്ദത്ത സന്തതി", researchPrompt: "Compare Sarah, Rebekah, Rachel, Hannah, Manoah's wife, and Elizabeth in Scripture." },
      { titleEn: "Younger Siblings Chosen Over Older", titleMl: "മൂത്തവനേക്കാൾ ഇളയവന്റെ തിരഞ്ഞെടുപ്പ്", studyId: "event-younger-chosen", researchPrompt: "Why does God repeatedly choose the younger sibling (Isaac, Jacob, Joseph, Ephraim, David)?" },
      { titleEn: "Encounters with God on Mountains", titleMl: "പർവ്വതങ്ങളിലെ ദൈവദർശനങ്ങൾ", researchPrompt: "Compare Sinai/Horeb, Moriah, Carmel, Hermon/Transfiguration, and Olives." },
      { titleEn: "Deliverers Raised in Oppression", titleMl: "അടിമത്തത്തിൽ ഉയർത്തപ്പെട്ട രക്ഷകർ", researchPrompt: "Examine the pattern of deliverance from Moses and Judges to Jesus Christ." },
    ],
  },
  {
    id: "prophecies",
    code: "E",
    titleEn: "Biblical Prophecies & Fulfilments",
    titleMl: "പ്രവചനങ്ങളും നിവൃത്തികളും",
    subtitleEn: "Direct Fulfilment, Typology & Interpretive Care",
    subtitleMl: "നേരിട്ടുള്ള നിവൃത്തി, പ്രതീകാത്മകത, വ്യാഖ്യാനങ്ങൾ",
    descriptionEn:
      "Examine original audience context, New Testament usage, and Christian interpretive traditions with careful distinctions.",
    descriptionMl:
      "പഴയനിയമ ചരിത്ര പശ്ചാത്തലവും പുതിയനിയമ നിവൃത്തിയും സത്യസന്ധമായി പരിശോധിക്കുന്നു.",
    accentColor: "#8b5cf6",
    sampleTopics: [
      { titleEn: "The Suffering Servant (Isaiah 52:13–53:12)", titleMl: "കഷ്ടമനുഭവിക്കുന്ന ദാസൻ (യെശ. 53)", studyId: "prophecy-suffering-servant", researchPrompt: "Analyze Isaiah 52:13-53:12 in its historical setting and its New Testament fulfilments." },
      { titleEn: "The Promised Seed (Genesis 3:15)", titleMl: "വാഗ്ദത്ത സന്തതി (ഉല്പ. 3:15)", researchPrompt: "Examine Genesis 3:15 across Jewish, Reformed, Catholic, and evangelical interpretation." },
      { titleEn: "Virgin Birth Context (Isaiah 7:14 & Matthew 1)", titleMl: "കന്യകാജനന പ്രവചനം (യെശ. 7:14)", researchPrompt: "Explain Isaiah 7:14 to King Ahaz and how Matthew 1:22-23 cites it." },
      { titleEn: "Bethlehem & the Messiah (Micah 5:2)", titleMl: "ബെത്ലഹേമും മശിഹായും (മീഖാ 5:2)", researchPrompt: "Analyze Micah 5:2 in 8th-century Judah and Matthew 2." },
      { titleEn: "New Covenant & Spirit Outpouring", titleMl: "പുതിയ ഉടമ്പടിയും ആത്മവർഷവും", studyId: "prophecy-new-covenant", researchPrompt: "Connect Jeremiah 31:31-34 and Joel 2:28-32 to Hebrews 8 and Acts 2." },
    ],
  },
  {
    id: "characters",
    code: "F",
    titleEn: "Biblical People & Character Connections",
    titleMl: "വ്യക്തികളും സ്വഭാവ ബന്ധങ്ങളും",
    subtitleEn: "Moses & Jesus, Joseph, Elijah & John, Jonah & David",
    subtitleMl: "മോശെയും യേശുവും, യോസേഫ്, ഏലിയാവ്, യോനാ, ദാവീദ്",
    descriptionEn:
      "Explore typology, historical parallels, contrasts, and personal lessons linking Old and New Testament figures.",
    descriptionMl:
      "വ്യക്തികളുടെ ജീവിതാനുഭവങ്ങളിലെ സമാനതകളും വ്യത്യാസങ്ങളും ആത്മീയ പാഠങ്ങളും.",
    accentColor: "#f59e0b",
    sampleTopics: [
      { titleEn: "Moses and Jesus: The Prophet & New Exodus", titleMl: "മോശെയും യേശുവും", studyId: "char-moses-jesus", researchPrompt: "What is the connection between Moses and Jesus in Deuteronomy 18 and the Gospels?" },
      { titleEn: "Joseph: Suffering, Providence & Deliverance", titleMl: "യോസേഫ്: സഹനവും ദൈവപരിപാലനയും", researchPrompt: "Examine parallels and differences between Joseph in Genesis 37-50 and Christ." },
      { titleEn: "Elijah & John the Baptist", titleMl: "ഏലിയാവും യോഹന്നാൻ സ്നാപകനും", studyId: "char-elijah-john", researchPrompt: "Why did Malachi 4:5 and Jesus connect John the Baptist with Elijah?" },
      { titleEn: "Melchizedek & Christ's Priesthood", titleMl: "മൽക്കീസേദെക്കും ക്രിസ്തുവിന്റെ പൗരോഹിത്യവും", researchPrompt: "Connect Genesis 14, Psalm 110:4, and Hebrews 7 on Melchizedek." },
      { titleEn: "Saul vs. David: Contrasting Obedience", titleMl: "ശൗലും ദാവീദും: അനുസരണത്തിന്റെ താരതമ്യം", researchPrompt: "Compare King Saul and King David on repentance, leadership, and heart posture." },
    ],
  },
  {
    id: "locations",
    code: "G",
    titleEn: "Biblical Locations & Geographical Connections",
    titleMl: "സ്ഥലങ്ങളും ഭൂമിശാസ്ത്ര ബന്ധങ്ങളും",
    subtitleEn: "Eden, Moriah, Jerusalem, Sinai, Jordan, Babylon & Patmos",
    subtitleMl: "ഏദെൻ, മോരിയാ, യെരൂശലേം, സീനായി, യോർദ്ദാൻ, ബാബിലോൺ",
    descriptionEn:
      "Discover why the same sacred mountains, rivers, and cities become repeated stages of redemptive history.",
    descriptionMl:
      "ചരിത്രത്തിലുടനീളം ദൈവപ്രവൃത്തിയുടെ വേദികളായ പ്രധാന സ്ഥലങ്ങളുടെ ബന്ധങ്ങൾ.",
    accentColor: "#e11d48",
    sampleTopics: [
      { titleEn: "Mount Moriah & Jerusalem Across Testaments", titleMl: "മോരിയാ മലയും യെരൂശലേമും", studyId: "loc-jerusalem-moriah", researchPrompt: "Connect Mount Moriah in Genesis 22, Solomon's Temple, Golgotha, and New Jerusalem." },
      { titleEn: "Egypt: Refuge, Bondage & Flight", titleMl: "മിസ്രയീം: അഭയവും അടിമത്തവും", researchPrompt: "Trace Egypt from Abraham and Joseph to Hosea 11:1 and Matthew 2:15." },
      { titleEn: "Babylon: From Babel to Revelation", titleMl: "ബാബിലോൺ: ബാബേൽ മുതൽ വെളിപ്പാട് വരെ", studyId: "loc-babylon-babel", researchPrompt: "Compare Genesis 11, Isaiah/Jeremiah's Babylon, 1 Peter 5:13, and Revelation 17-18." },
      { titleEn: "Bethlehem, Nazareth & Capernaum", titleMl: "ബെത്ലഹേം, നസറെത്ത്, കഫർന്നഹൂം", researchPrompt: "Trace the prophetic and geographical roles of Bethlehem, Nazareth, and Capernaum." },
    ],
  },
  {
    id: "periods",
    code: "H",
    titleEn: "Biblical Time Periods & Seasons",
    titleMl: "വേദപുസ്തക കാലയളവുകളും ഋതുക്കളും",
    subtitleEn: "3 Days, 7 Days, 40 Years, 70 Years, Jubilee & Feasts",
    subtitleMl: "3 ദിവസം, 7 ദിവസം, 40 വർഷം, 70 വർഷം, ജൂബിലി",
    descriptionEn:
      "Understand Hebrew lunar-solar calendars, sabbatical rhythms, night watches, and appointed seasons in their historical world.",
    descriptionMl:
      "എബ്രായ കലണ്ടർ, ശബ്ബത്ത് വർഷങ്ങൾ, ഉത്സവങ്ങൾ, രാത്രിയാമങ്ങൾ എന്നിവയുടെ പ്രാധാന്യം.",
    accentColor: "#06b6d4",
    sampleTopics: [
      { titleEn: "Three Days: Crisis, Deliverance & Resurrection", titleMl: "മൂന്നു ദിവസങ്ങൾ: ഉയിർത്തെഴുന്നേല്പ്", studyId: "period-three-days", researchPrompt: "Study 'three days' and 'the third day' from Genesis 22 and Jonah 1 to 1 Corinthians 15:4." },
      { titleEn: "70 Years of Exile & Jeremiah's Prophecy", titleMl: "70 വർഷത്തെ പ്രവാസവും യെരമ്യാവും", researchPrompt: "Explore Jeremiah 25:11, 2 Chronicles 36:21, and Daniel 9 on the 70 years." },
      { titleEn: "Appointed Feasts of Leviticus 23", titleMl: "ലേവ്യപുസ്തകം 23-ലെ ഉത്സവങ്ങൾ", studyId: "period-feasts", researchPrompt: "Connect Passover, Firstfruits, Weeks, Trumpets, Atonement, and Booths to Christ." },
      { titleEn: "The Intertestamental 400 Years", titleMl: "പുതിയ-പഴയ നിയമങ്ങൾക്കിടയിലെ കാലം", researchPrompt: "What happened historically between Malachi and Matthew (Persian, Greek, Maccabean eras)?" },
    ],
  },
  {
    id: "contrasts",
    code: "I",
    titleEn: "Biblical Contrasts & Comparisons",
    titleMl: "വേദപുസ്തക താരതമ്യങ്ങളും വൈരുദ്ധ്യങ്ങളും",
    subtitleEn: "First & Last Adam, Law & Grace, Two Kingdoms",
    subtitleMl: "ആദാമും ക്രിസ്തുവും, ന്യായപ്രമാണവും കൃപയും, രണ്ടു രാജ്യങ്ങൾ",
    descriptionEn:
      "Examine Scripture's deliberate antitheses and escalation comparisons ('how much more') in their exact epistolary arguments.",
    descriptionMl:
      "തിരുവെഴുത്ത് തന്നെ നേരിട്ട് നടത്തുന്ന താരതമ്യങ്ങളും ആത്മീയ വൈരുദ്ധ്യങ്ങളും.",
    accentColor: "#ec4899",
    sampleTopics: [
      { titleEn: "First Adam & Last Adam", titleMl: "ആദ്യത്തെ ആദാമും ഒടുക്കത്തെ ആദാമും", studyId: "contrast-adam-christ", researchPrompt: "Examine Paul's comparison between the first Adam and last Adam in Romans 5 and 1 Corinthians 15." },
      { titleEn: "Old Covenant & New Covenant", titleMl: "പഴയ ഉടമ്പടിയും പുതിയ ഉടമ്പടിയും", studyId: "contrast-old-new-covenant", researchPrompt: "Compare the Sinai covenant and the New Covenant using Jeremiah 31, 2 Corinthians 3, and Hebrews 8." },
      { titleEn: "Flesh & Spirit (Galatians 5 & Romans 8)", titleMl: "ജഡവും ആത്മാവും", researchPrompt: "How does Paul contrast walking by the flesh and walking by the Spirit?" },
      { titleEn: "Earthly Kingdoms vs. God's Kingdom", titleMl: "ഭൗമിക രാജ്യങ്ങളും ദൈവരാജ്യവും", researchPrompt: "Compare Daniel 2 & 7 with Jesus' teaching before Pilate in John 18:36." },
    ],
  },
  {
    id: "hidden_connections",
    code: "J",
    titleEn: "Hidden-in-Plain-Sight Connections",
    titleMl: "അറിയപ്പെടാതെ കിടക്കുന്ന ആഴമേറിയ ബന്ധങ്ങൾ",
    subtitleEn: "Deuteronomy in the Wilderness, Eden to New Jerusalem & Manna",
    subtitleMl: "മരുഭൂമിയിലെ ആവർത്തനപുസ്തകം, ഏദെൻ മുതൽ പുതിയ യെരൂശലേം വരെ",
    descriptionEn:
      "Uncover subtle echoes across Genesis, Exodus, Psalms, and the Gospels—clearly separating apostolic citations from theological reflections.",
    descriptionMl:
      "സാധാരണ വായനയിൽ വിട്ടുപോകാൻ സാധ്യതയുള്ള വേദപുസ്തക ബന്ധങ്ങൾ തെളിവുകളോടെ കണ്ടെത്തുന്നു.",
    accentColor: "#6366f1",
    sampleTopics: [
      { titleEn: "Why Jesus Quotes Deuteronomy in the Wilderness", titleMl: "യേശു ആവർത്തനപുസ്തകം ഉദ്ധരിച്ചതിന്റെ രഹസ്യം", studyId: "hidden-deuteronomy-temptation", researchPrompt: "Why does Jesus quote Deuteronomy during His wilderness temptation?" },
      { titleEn: "From Eden to the New Jerusalem", titleMl: "ഏദെൻ മുതൽ പുതിയ യെരൂശലേം വരെ", studyId: "hidden-eden-new-jerusalem", researchPrompt: "What are the connections between the Garden of Eden and the New Jerusalem?" },
      { titleEn: "The Bronze Serpent & John 3:14", titleMl: "താമ്രസർപ്പവും യോഹന്നാൻ 3:14-ഉം", studyId: "hidden-bronze-serpent", researchPrompt: "Explain the connection between Numbers 21:4-9 and Jesus' words in John 3:14-15." },
      { titleEn: "Manna, the Rock & John 6 / 1 Corinthians 10", titleMl: "മന്നയും പാറയും പുതിയനിയമത്തിലും", researchPrompt: "How do Exodus 16-17 connect to Jesus as Bread of Life (John 6) and Paul (1 Corinthians 10:4)?" },
      { titleEn: "Day of Atonement & Hebrews 9", titleMl: "പാപപരിഹാര ദിവസവും എബ്രായർ 9-ഉം", researchPrompt: "Connect Leviticus 16's Day of Atonement rituals with Hebrews 9." },
    ],
  },
];

export const RECOMMENDED_READING_PATHS: ReadingPathItem[] = [
  {
    id: "path-wilderness-40",
    titleEn: "01. Wilderness, Waiting & the Number 40",
    titleMl: "01. മരുഭൂമി, കാത്തിരിപ്പ് & 40 എന്ന സംഖ്യ",
    descriptionEn:
      "Follow Israel's 40 years, Moses and Elijah at Horeb, and Jesus' 40-day victory grounded in Deuteronomy.",
    descriptionMl:
      "ഇസ്രായേലിന്റെ 40 വർഷത്തെ യാത്രയും യേശുവിന്റെ മരുഭൂമിയിലെ വിജയവും ആഴത്തിൽ പഠിക്കുക.",
    durationLabel: "3 Studies",
    studyIds: ["num-40", "theme-wilderness-testing", "hidden-deuteronomy-temptation"],
  },
  {
    id: "path-eden-to-kingdom",
    titleEn: "02. From Genesis Creation to the New Jerusalem",
    titleMl: "02. സൃഷ്ടി മുതൽ പുതിയ യെരൂശലേം വരെ",
    descriptionEn:
      "Trace Scripture's grand narrative arc across creation, Adam & Christ, Mount Moriah, and restored Eden.",
    descriptionMl:
      "ആദിയിലെ ഏദെൻ മുതൽ വെളിപ്പാടിലെ പുതിയ യെരൂശലേം വരെയുള്ള ദൈവിക പദ്ധതി.",
    durationLabel: "4 Studies",
    studyIds: ["theme-creation-new-creation", "contrast-adam-christ", "loc-jerusalem-moriah", "hidden-eden-new-jerusalem"],
  },
  {
    id: "path-exodus-to-cross",
    titleEn: "03. Exodus Deliverance, Passover Lamb & Christ",
    titleMl: "03. പുറപ്പാടും പെസഹാക്കുഞ്ഞാടും ക്രിസ്തുവും",
    descriptionEn:
      "Examine how Red Sea crossings, Moses, the Suffering Servant, and the three-day pattern converge in the Gospel.",
    descriptionMl:
      "ചെങ്കടൽ തരണം, മോശെ, കഷ്ടമനുഭവിക്കുന്ന ദാസൻ, മൂന്നാം ദിവസം എന്നിവയുടെ ക്രിസ്തുബന്ധം.",
    durationLabel: "4 Studies",
    studyIds: ["event-water-crossings", "symbol-lamb", "char-moses-jesus", "prophecy-suffering-servant"],
  },
  {
    id: "path-covenant-rhythm",
    titleEn: "04. Numbers, Time & Covenant Order",
    titleMl: "04. സംഖ്യകളും ഉടമ്പടി ക്രമവും",
    descriptionEn:
      "Distinguish literary covenant patterns of 7, 12, and 3 days from mystical number speculation.",
    descriptionMl:
      "7, 12, 3 ദിവസം എന്നിവയുടെ ഉടമ്പടി പ്രാധാന്യം പ്രമാണങ്ങളുടെ വെളിച്ചത്തിൽ പരിശോധിക്കുക.",
    durationLabel: "3 Studies",
    studyIds: ["num-7", "num-12", "period-three-days"],
  },
];

export const AI_RESEARCH_SUGGESTIONS: Array<{ en: string; ml: string; categoryId: string }> = [
  {
    en: "Why does the number 40 appear so often in the Bible?",
    ml: "വേദപുസ്തകത്തിൽ 40 എന്ന സംഖ്യ ഇത്രയധികം ആവർത്തിക്കുന്നത് എന്തുകൊണ്ട്?",
    categoryId: "numbers",
  },
  {
    en: "What is the connection between Moses and Jesus?",
    ml: "മോശെയും യേശുവും തമ്മിലുള്ള പ്രധാന ബന്ധങ്ങൾ എന്തെല്ലാം?",
    categoryId: "characters",
  },
  {
    en: "How many times does the Bible mention the wilderness and why does it matter?",
    ml: "മരുഭൂമി അനുഭവങ്ങൾ വേദപുസ്തകത്തിൽ എന്തിനാണ് ആവർത്തിക്കുന്നത്?",
    categoryId: "themes",
  },
  {
    en: "What is the relationship between the Passover and the Last Supper?",
    ml: "പെസഹായും അന്ത്യഅത്താഴവും തമ്മിലുള്ള ബന്ധം എന്താണ്?",
    categoryId: "hidden_connections",
  },
  {
    en: "What are the connections between Eden and the New Jerusalem?",
    ml: "ഏദെൻ തോട്ടവും പുതിയ യെരൂശലേമും തമ്മിലുള്ള ബന്ധങ്ങൾ എന്തെല്ലാം?",
    categoryId: "hidden_connections",
  },
  {
    en: "Which Old Testament prophecies are connected with Jesus?",
    ml: "യേശുവുമായി ബന്ധപ്പെട്ട പ്രധാന പഴയനിയമ പ്രവചനങ്ങൾ ഏതെല്ലാം?",
    categoryId: "prophecies",
  },
  {
    en: "What are the major biblical patterns involving the number seven?",
    ml: "7 എന്ന സംഖ്യയുമായി ബന്ധപ്പെട്ട വേദപുസ്തക മാതൃകകൾ ഏവ?",
    categoryId: "numbers",
  },
  {
    en: "What does the Bible teach about waiting for God's promises?",
    ml: "ദൈവവാഗ്ദാനങ്ങൾക്കായി കാത്തിരിക്കുന്നതിനെക്കുറിച്ച് വേദപുസ്തകം എന്തു പഠിപ്പിക്കുന്നു?",
    categoryId: "themes",
  },
];
