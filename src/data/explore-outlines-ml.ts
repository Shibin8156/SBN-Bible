/**
 * Complete Malayalam (ml) translations for:
 * 1. All 244 66-book outline sections (`BOOK_OUTLINE_LINE_ML`)
 * 2. All 19 Visual Gallery provenance notes (`GALLERY_PROVENANCE_ML`)
 * 3. Missing key figures and key places across the 66-book encyclopedia (`BOOK_FIGURES_PLACES_ML`)
 */

export const BOOK_OUTLINE_LINE_ML: Record<string, string> = {
  // Genesis
  "1–11: Primeval History (Creation, Fall, Flood, Babel)":
    "1–11: ആദിമ ചരിത്രം (സൃഷ്ടി, പതനം, പ്രളയം, ബാബേൽ)",
  "12–25: Abraham & the Covenant Promise":
    "12–25: അബ്രഹാമും ഉടമ്പടി വാഗ്ദാനവും",
  "25–36: Isaac, Jacob & Israel's Twelve Sons":
    "25–36: യിസ്ഹാക്ക്, യാക്കോബ് & ഇസ്രായേലിന്റെ പന്ത്രണ്ടു പുത്രന്മാർ",
  "37–50: Joseph in Egypt & Covenant Preservation":
    "37–50: ഈജിപ്തിലെ യോസേഫും ഉടമ്പടി സംരക്ഷണവും",

  // Exodus
  "1–11: Oppression in Egypt & Moses' Calling":
    "1–11: ഈജിപ്തിലെ പീഡനവും മോശെയുടെ വിളിയും",
  "12–18: Passover, Red Sea Deliverance & Sinai Journey":
    "12–18: പെസഹ, ചെങ്കടൽ വിടുതൽ & സീനായി യാത്ര",
  "19–24: Sinai Covenant & the Ten Commandments":
    "19–24: സീനായി ഉടമ്പടിയും പത്ത് കല്പനകളും",
  "25–40: Tabernacle Design, Golden Calf & Indwelling Glory":
    "25–40: സമാഗമനകൂടാര നിർമ്മാണം, സ്വർണ്ണക്കാളക്കുട്ടി & ദൈവതേജസ്സ്",

  // Leviticus
  "1–7: The Five Offerings of Worship & Atonement":
    "1–7: ആരാധനയുടെയും പ്രായശ്ചിത്തത്തിന്റെയും അഞ്ച് യാഗങ്ങൾ",
  "8–10: Ordination of Aaron's Priesthood":
    "8–10: അഹരോന്റെ പൗരോഹിത്യ അഭിഷേകം",
  "11–16: Cleanliness & the Day of Atonement":
    "11–16: ശുദ്ധീകരണ നിയമങ്ങളും പ്രായശ്ചിത്ത ദിവസവും",
  "17–27: The Holiness Code, Feasts & Jubilee":
    "17–27: വിശുദ്ധി നിയമസംഹിത, ഉത്സവങ്ങൾ & യോബേൽ സംവത്സരം",

  // Numbers
  "1–10: Organization & Camp Order at Sinai":
    "1–10: സീനായിയിലെ ജനസംഖ്യാ ക്രമീകരണവും പാളയ വ്യവസ്ഥയും",
  "11–21: Spies at Kadesh, Rebellion & Bronze Serpent":
    "11–21: കാദേശിലെ ഒറ്റുകാർ, മത്സരം & പിച്ചള സർപ്പം",
  "22–25: Balaam's Oracles in Moab":
    "22–25: മോവാബിലെ ബിലെയാമിന്റെ പ്രവചനങ്ങൾ",
  "26–36: Second Census & Preparation for Canaan":
    "26–36: രണ്ടാം ജനസംഖ്യാ കണക്കും കനാൻ പ്രവേശന ഒരുക്കവും",

  // Deuteronomy
  "1–4: First Address: Remembering Wilderness Faithfulness":
    "1–4: ഒന്നാം പ്രഭാഷണം: മരുഭൂമിയിലെ ദൈവവിശ്വസ്തത ഓർമ്മിക്കൽ",
  "5–26: Second Address: Shema, Decalogue & Covenant Law":
    "5–26: രണ്ടാം പ്രഭാഷണം: ശേമ, പത്ത് കല്പനകൾ & ഉടമ്പടി നിയമം",
  "27–30: Blessings, Curses & Choice of Life":
    "27–30: അനുഗ്രഹങ്ങളും ശാപങ്ങളും & ജീവന്റെ തിരഞ്ഞെടുപ്പ്",
  "31–34: Joshua Commissioned, Moses' Song & Death on Nebo":
    "31–34: യോശുവയുടെ നിയോഗം, മോശെയുടെ ഗീതം & നെബോയിലെ മരണം",

  // Joshua
  "1–5: Crossing the Jordan & Consecration at Gilgal":
    "1–5: യോർദ്ദാൻ കടക്കലും ഗില്ഗാലിലെ സമർപ്പണവും",
  "6–12: Central, Southern & Northern Campaigns":
    "6–12: മദ്ധ്യ, തെക്കൻ, വടക്കൻ കനാൻ സൈനിക നീക്കങ്ങൾ",
  "13–21: Tribal Land Allotments & Cities of Refuge":
    "13–21: ഗോത്രങ്ങളുടെ ദേശവിഭജനവും സങ്കേതനഗരങ്ങളും",
  "22–24: Shechem Covenant Renewal & Joshua's Farewell":
    "22–24: ശെഖേമിലെ ഉടമ്പടി പുതുക്കലും യോശുവയുടെ വിടവാങ്ങലും",

  // Judges
  "1–2: Incomplete Conquest & the Sevenfold Cycle Pattern":
    "1–2: അപൂർണ്ണമായ കനാൻ ജയവും ഏഴു ഘട്ട ചക്രവും",
  "3–16: Twelve Judges (Othniel, Ehud, Deborah, Gideon, Jephthah, Samson)":
    "3–16: പന്ത്രണ്ടു ന്യായാധിപന്മാർ (ഒത്നീയേൽ, ഏഹൂദ്, ദെബോരാ, ഗിദെയോൻ, യിഫ്താഹ്, ശിംശോൻ)",
  "17–21: Spiritual & Civil Collapse ('No King in Israel')":
    "17–21: ആത്മീയ-സാമൂഹിക അധഃപതനം ('ഇസ്രായേലിൽ രാജാവില്ലായിരുന്നു')",

  // Ruth
  "1: Famine, Bereavement & Ruth's Oath of Loyalty":
    "1: ക്ഷാമം, വിയോഗം & രൂത്തിന്റെ വിശ്വസ്തതയുടെ ശപഥം",
  "2: Gleaning Grace in Boaz's Barley Fields":
    "2: ബോവസിന്റെ യവക്കൃഷിയിടത്തിൽ കാലാ പെറുക്കലും കൃപയും",
  "3: Bold Appeal at the Threshing Floor":
    "3: മെതിക്കളത്തിലെ ധീരമായ അഭ്യർത്ഥന",
  "4: Redemption at the City Gate & David's Genealogy":
    "4: പട്ടണവാതിൽക്കലെ വീണ്ടെടുപ്പും ദാവീദിന്റെ വംശാവലിയും",

  // 1 Samuel
  "1–7: Hannah's Prayer, Samuel's Call & Ark Narratives":
    "1–7: ഹന്നയുടെ പ്രാർത്ഥന, ശമൂവേലിന്റെ വിളി & പെട്ടകത്തിന്റെ ചരിത്രം",
  "8–15: Rise & Rejection of King Saul":
    "8–15: ശൗൽ രാജാവിന്റെ ഉദയവും നിരസിക്കപ്പെടലും",
  "16–31: Anointing of David, Goliath & Wilderness Flight":
    "16–31: ദാവീദിന്റെ അഭിഷേകം, ഗോല്യാത്ത് & മരുഭൂമിയിലെ പലായനം",

  // 2 Samuel
  "1–10: David's Unification of Israel, Jerusalem & Covenant (Ch. 7)":
    "1–10: ഇസ്രായേൽ ഏകീകരണം, യെരൂശലേം & ദാവീദീയ ഉടമ്പടി (അദ്ധ്യാ. 7)",
  "11–12: Sin with Bathsheba, Nathan's Rebuke & Repentance":
    "11–12: ബത്ത്ശേബയുമായുള്ള പാപം, നാഥാന്റെ ശാസന & അനുതാപം",
  "13–20: Absalom's Rebellion & Palace Turmoil":
    "13–20: അബ്ശാലോമിന്റെ കലഹവും കൊട്ടാരത്തിലെ കലക്കവും",
  "21–24: Final Songs, Mighty Men & Araunah's Threshing Floor":
    "21–24: അന്ത്യഗീതങ്ങൾ, വീരന്മാർ & അരൗനയുടെ കളം",

  // 1 Kings
  "1–11: Solomon's Reign, Wisdom & First Temple Dedication":
    "1–11: ശലോമോന്റെ ഭരണം, ജ്ഞാനം & ഒന്നാം ദേവാലയ പ്രതിഷ്ഠ",
  "12–16: Kingdom Split & Early Kings of Israel and Judah":
    "12–16: രാജ്യവിഭജനവും ഇസ്രായേൽ-യഹൂദ്യയിലെ ആദ്യ രാജാക്കന്മാരും",
  "17–22: Elijah's Ministry, Mount Carmel & King Ahab":
    "17–22: ഏലിയാവിന്റെ ശുശ്രൂഷ, കർമ്മേൽ പർവ്വതം & ആഹാബ് രാജാവ്",

  // 2 Kings
  "1–8: Elijah's Ascension & Elisha's Double-Portion Ministry":
    "1–8: ഏലിയാവിന്റെ സ്വർഗ്ഗാരോഹണവും എലീശായുടെ ഇരട്ടി പങ്ക് ശുശ്രൂഷയും",
  "9–17: Jehu to the Fall of Samaria (722 BCE)":
    "9–17: യേഹു മുതൽ ശമര്യയുടെ പതനം വരെ (ക്രി.മു. 722)",
  "18–23: Hezekiah's Deliverance & Josiah's Covenant Reform":
    "18–23: ഹിസ്കീയാവിന്റെ വിടുതലും യോശീയാവിന്റെ ഉടമ്പടി നവീകരണവും",
  "24–25: Siege of Jerusalem, Exile (586 BCE) & Jehoiachin Released":
    "24–25: യെരൂശലേം ഉപരോധം, പ്രവാസം (ക്രി.മു. 586) & യെഹോയാഖീന്റെ മോചനം",

  // 1 Chronicles
  "1–9: Genealogies from Adam Through Israel's Tribes":
    "1–9: ആദാം മുതൽ ഇസ്രായേൽ ഗോത്രങ്ങൾ വരെയുള്ള വംശാവലികൾ",
  "10–21: David's Reign, the Ark & Covenant Promise":
    "10–21: ദാവീദിന്റെ ഭരണം, നിയമപെട്ടകം & ഉടമ്പടി വാഗ്ദാനം",
  "22–29: Temple Preparations, Levitical Choirs & Solomon's Charge":
    "22–29: ദേവാലയ ഒരുക്കങ്ങൾ, ലേവ്യ ഗായകസംഘങ്ങൾ & ശലോമോനുള്ള ചുമതല",

  // 2 Chronicles
  "1–9: Solomon's Temple Construction & Dedication":
    "1–9: ശലോമോന്റെ ദേവാലയ നിർമ്മാണവും പ്രതിഷ്ഠയും",
  "10–20: Divided Kingdom, Asa & Jehoshaphat's Revivals":
    "10–20: വിഭജിത രാജ്യം, ആസായുടെയും യെഹോശാഫാത്തിന്റെയും ഉണർവ്വുകൾ",
  "21–33: Joash, Hezekiah's Passover & Manasseh's Repentance":
    "21–33: യോവാശ്, ഹിസ്കീയാവിന്റെ പെസഹ & മനശ്ശെയുടെ അനുതാപം",
  "34–36: Josiah's Reform, Exile & Edict of Cyrus":
    "34–36: യോശീയാവിന്റെ നവീകരണം, പ്രവാസം & കോരെശിന്റെ വിളംബരം",

  // Ezra
  "1–6: Cyrus's Edict, First Return & Rebuilding the Temple (538–516 BCE)":
    "1–6: കോരെശിന്റെ കല്പന, ആദ്യ മടങ്ങിവരവ് & ദേവാലയ പുനർനിർമ്മാണം (ക്രി.മു. 538–516)",
  "7–10: Ezra's Return (458 BCE) & Covenant Purification":
    "7–10: എസ്രായുടെ മടങ്ങിവരവ് (ക്രി.മു. 458) & ഉടമ്പടി ശുദ്ധീകരണം",

  // Nehemiah
  "1–6: Burden for Jerusalem & Rebuilding the Wall in 52 Days":
    "1–6: യെരൂശലേമിനായുള്ള ഭാരവും 52 ദിവസത്തിനുള്ളിലെ മതിൽ പുനർനിർമ്മാണവും",
  "7–10: Ezra Reads the Law & National Covenant Renewal":
    "7–10: എസ്രാ ന്യായപ്രമാണം വായിക്കലും ദേശീയ ഉടമ്പടി പുതുക്കലും",
  "11–13: Dedication of the Walls & Final Reforms":
    "11–13: മതിലുകളുടെ പ്രതിഷ്ഠയും അവസാന നവീകരണങ്ങളും",

  // Esther
  "1–2: Vashti Deposed & Esther Crowned in Susa":
    "1–2: വശ്തിയുടെ സ്ഥാനഭ്രംശവും ശൂശനിൽ എസ്ഥേറിന്റെ കിരീടധാരണവും",
  "3–5: Haman's Plot, Fasting & Esther's Courageous Approach":
    "3–5: ഹാമാന്റെ ഗൂഢാലോചന, ഉപവാസം & എസ്ഥേറിന്റെ ധീരമായ പ്രവേശനം",
  "6–10: The Great Reversal, Deliverance & Feast of Purim":
    "6–10: വലിയ മാറ്റം, വിടുതൽ & പൂരീം പെരുന്നാൾ",

  // Job
  "1–2: Heavenly Council & Job's Devastating Losses":
    "1–2: സ്വർഗ്ഗീയ സഭയും ഇയ്യോബിന്റെ കഠിന നഷ്ടങ്ങളും",
  "3–31: Three Cycles of Debate with Job's Friends":
    "3–31: ഇയ്യോബും സ്നേഹിതന്മാരുമായുള്ള മൂന്നു വാദപ്രതിവാദ ഘട്ടങ്ങൾ",
  "32–37: Young Elihu's Interlude":
    "32–37: യുവാവായ എലീഹുവിന്റെ പ്രഭാഷണം",
  "38–42: Yahweh Speaks from the Whirlwind & Double Restoration":
    "38–42: ചുഴലിക്കാറ്റിൽ നിന്നുള്ള യഹോവയുടെ മറുപടിയും ഇരട്ടി പുനഃസ്ഥാപനവും",

  // Psalms
  "1–41: Book I (Davidic Prayers & Sanctuary Confidence)":
    "1–41: പുസ്തകം I (ദാവീദിന്റെ പ്രാർത്ഥനകളും വിശുദ്ധമന്ദിര ആശ്രയവും)",
  "42–72: Book II (Korah, Asaph & Solomon's Royal Reign)":
    "42–72: പുസ്തകം II (കോരഹ്, ആസാഫ് & ശലോമോന്റെ രാജകീയ ഭരണം)",
  "73–89: Book III (Crisis of Exile & Covenant Questioning)":
    "73–89: പുസ്തകം III (പ്രവാസ പ്രതിസന്ധിയും ഉടമ്പടി ചോദ്യങ്ങളും)",
  "90–106: Book IV (Mosaic Eternity & Yahweh Reigns)":
    "90–106: പുസ്തകം IV (മോശെയുടെ നിത്യതയും യഹോവയുടെ രാജത്വവും)",
  "107–150: Book V (Songs of Ascents, Torah & Grand Hallel)":
    "107–150: പുസ്തകം V (ആരോഹണ ഗീതങ്ങൾ, തോറ & മഹാ ഹല്ലേൽ)",

  // Proverbs
  "1–9: Fatherly Appeals & Wisdom's Invitation":
    "1–9: പിതാവിന്റെ ഉപദേശങ്ങളും ജ്ഞാനത്തിന്റെ ക്ഷണവും",
  "10–24: Solomon's Sayings & Thirty Wise Teachings":
    "10–24: ശലോമോന്റെ സദൃശവാക്യങ്ങളും ജ്ഞാനികളുടെ മുപ്പതു ഉപദേശങ്ങളും",
  "25–29: Proverbs Copied by Hezekiah's Scribes":
    "25–29: ഹിസ്കീയാവിന്റെ ശാസ്ത്രിമാർ പകർത്തിയ സദൃശവാക്യങ്ങൾ",
  "30–31: Sayings of Agur, Lemuel & the Noble Woman":
    "30–31: ആഗൂർ, ലെമൂവേൽ എന്നിവരുടെ മൊഴികളും ഗുണവതിയായ ഭാര്യയും",

  // Ecclesiastes
  "1–2: All Is Vapor: Testing Wisdom, Pleasure & Toil":
    "1–2: എല്ലാം മായ: ജ്ഞാനം, സുഖഭോഗം & അദ്ധ്വാനം എന്നിവയുടെ പരീക്ഷണം",
  "3–6: Appointed Seasons, Injustice & Contentment":
    "3–6: നിശ്ചിത കാലങ്ങൾ, അനീതി & സംതൃപ്തി",
  "7–11: Living Wisely in an Uncertain World":
    "7–11: അനിശ്ചിത ലോകത്തിലെ ജ്ഞാനപൂർവ്വമായ ജീവിതം",
  "12: Remember Your Creator & Final Conclusion":
    "12: സ്രഷ്ടാവിനെ ഓർക്കുക & അന്തിമ ഉപസംഹാരം",

  // Song of Solomon
  "1–2: Longing, Springtime & Mutual Praise":
    "1–2: സ്നേഹദാഹം, വസന്തകാലം & പരസ്പര പ്രശംസ",
  "3–5: Royal Procession, Wedding & Garden Delight":
    "3–5: രാജകീയ ഘോഷയാത്ര, വിവാഹം & ഉദ്യാന ആനന്ദം",
  "6–8: Renewed Seeking & Love Strong as Death":
    "6–8: പുതുക്കിയ അന്വേഷണവും മരണത്തോളം ശക്തമായ സ്നേഹവും",

  // Isaiah
  "1–12: Judah's Sin, Seraphim Vision & Immanuel Child":
    "1–12: യഹൂദ്യയുടെ പാപം, സെറാഫീം ദർശനം & ഇമ്മാനൂവേൽ ശിശു",
  "13–35: Oracles to the Nations & Cosmic Restoration":
    "13–35: ജനതകൾക്കെതിരായ അരുളപ്പാടുകളും പ്രപഞ്ച പുനഃസ്ഥാപനവും",
  "36–39: Hezekiah's Crisis & Shadow of Babylon":
    "36–39: ഹിസ്കീയാവിന്റെ പ്രതിസന്ധിയും ബാബിലോൺ നിഴലും",
  "40–55: Comfort My People, Cyrus & the Suffering Servant":
    "40–55: എന്റെ ജനത്തെ ആശ്വസിപ്പിപ്പിൻ, കോരെശ് & കഷ്ടപ്പെടുന്ന ദാസൻ",
  "56–66: All Nations Gathered & New Heavens and Earth":
    "56–66: സകല ജനതകളുടെയും സമാഹരണവും പുതിയ ആകാശവും ഭൂമിയും",

  // Jeremiah
  "1–25: Call of Jeremiah & Warnings of Impending Judgment":
    "1–25: യിരെമ്യാവിന്റെ വിളിയും ആസന്നമായ ന്യായവിധിയുടെ മുന്നറിയിപ്പുകളും",
  "26–35: Temple Sermon, Confessions & Book of Consolation (New Covenant)":
    "26–35: ദേവാലയ പ്രസംഗം, ആത്മരോദനങ്ങൾ & ആശ്വാസ പുസ്തകം (പുതിയ ഉടമ്പടി)",
  "36–45: Baruch's Scroll, Siege & Fall of Jerusalem":
    "36–45: ബാരൂക്കിന്റെ ചുരുൾ, ഉപരോധം & യെരൂശലേമിന്റെ പതനം",
  "46–52: Oracles Against the Nations & Appendix on Jerusalem's Fall":
    "46–52: ജനതകൾക്കെതിരായ പ്രവചനങ്ങളും യെരൂശലേം പതന അനുബന്ധവും",

  // Lamentations
  "1: Widow Zion's Desolation":
    "1: വിധവയായ സീയോന്റെ ശൂന്യത",
  "2: The Day of the LORD's Anger Against Jerusalem":
    "2: യെരൂശലേമിനെതിരായ കർത്താവിന്റെ കോപദിവസം",
  "3: Personal Affliction Turning to Great Faithfulness (3:22–23)":
    "3: വ്യക്തിപരമായ കഷ്ടതയിൽ നിന്നുള്ള മഹാ വിശ്വസ്തതയിലേക്കുള്ള തിരിവ് (3:22–23)",
  "4: Gold Grown Dim in the Siege":
    "4: ഉപരോധത്തിൽ മങ്ങിയ പൊന്ന്",
  "5: Communal Prayer: 'Restore Us to Yourself, O LORD'":
    "5: സമൂഹ പ്രാർത്ഥന: 'യഹോവേ, ഞങ്ങളെ നിന്നിലേക്കു തിരിക്കേണമേ'",

  // Ezekiel
  "1–24: Chariot Vision, Dramatic Sign-Acts & Fall of Jerusalem":
    "1–24: രഥദർശനം, പ്രതീകാത്മക പ്രവൃത്തികൾ & യെരൂശലേമിന്റെ പതനം",
  "25–32: Oracles Against Seven Surrounding Nations (Tyre, Egypt)":
    "25–32: ചുറ്റുമുള്ള ഏഴു ജനതകൾക്കെതിരായ പ്രവചനങ്ങൾ (സോർ, ഈജിപ്ത്)",
  "33–39: Watchman, Good Shepherd, New Heart & Dry Bones":
    "33–39: കാവൽക്കാരൻ, നല്ല ഇടയൻ, പുതിയ ഹൃദയം & ഉണങ്ങിയ അസ്ഥികൾ",
  "40–48: Vision of the Restored Temple, River of Life & 'The LORD Is There'":
    "40–48: പുനഃസ്ഥാപിത ദേവാലയം, ജീവനദി & 'യഹോവ അവിടെ ഉണ്ട്'",

  // Daniel
  "1–6: Faithful Exiles in Babylon (Image, Furnace, Writing on Wall, Lions)":
    "1–6: ബാബിലോണിലെ വിശ്വസ്ത പ്രവാസികൾ (പ്രതിമ, തീച്ചൂള, ചുവരിലെ എഴുത്ത്, സിംഹക്കുഴി)",
  "7–12: Four Beasts, Son of Man, Seventy Weeks & Resurrection Hope":
    "7–12: നാലു മൃഗങ്ങൾ, മനുഷ്യപുത്രൻ, എഴുപതു ആഴ്ചവട്ടങ്ങൾ & പുനരുത്ഥാന പ്രത്യാശ",

  // Hosea
  "1–3: Hosea, Gomer & Israel's Unfaithful Heart":
    "1–3: ഹോശേയ, ഗോമെർ & ഇസ്രായേലിന്റെ അവിശ്വസ്ത ഹൃദയം",
  "4–11: Covenant Charges & Compassionate Fatherhood ('Cords of Kindness')":
    "4–11: ഉടമ്പടി കുറ്റപത്രവും കരുണയുള്ള പിതൃത്വവും ('സ്നേഹബന്ധങ്ങൾ')",
  "12–14: Final Call to Repentance & Healing Promise":
    "12–14: അനുതാപത്തിനായുള്ള അന്ത്യവിളിയും സൗഖ്യവാഗ്ദാനവും",

  // Joel
  "1–2:17: The Locust Plague & Call to Heart-Repentance":
    "1–2:17: വെട്ടുകിളി ബാധയും ഹൃദയാനുതാപത്തിനുള്ള വിളിയും",
  "2:18–32: Restoration & Outpouring of the Spirit on All Flesh":
    "2:18–32: പുനഃസ്ഥാപനവും സകല ജഡത്തിന്മേലുമുള്ള ആത്മവർഷവും",
  "3: Judgment in the Valley of Decision & Zion Blessed":
    "3: വിധിനിർണ്ണയ താഴ്വരയിലെ ന്യായവിധിയും സീയോന്റെ അനുഗ്രഹവും",

  // Amos
  "1–2: Oracles Against Seven Neighbors & Israel":
    "1–2: ഏഴു അയൽരാജ്യങ്ങൾക്കും ഇസ്രായേലിനുമെതിരായ അരുളപ്പാടുകൾ",
  "3–6: Sermons Against Hypocrisy & Oppression ('Justice Like Waters')":
    "3–6: കാപട്യത്തിനും പീഡനത്തിനുമെതിരായ പ്രസംഗങ്ങൾ ('നീതി വെള്ളം പോലെ ഒഴുകട്ടെ')",
  "7–9: Five Visions (Locusts, Fire, Plumbline, Summer Fruit) & Restoration":
    "7–9: അഞ്ച് ദർശനങ്ങളും (വെട്ടുകിളി, തീ, തൂക്കുകട്ട, വേനൽക്കനി) പുനഃസ്ഥാപനവും",

  // Obadiah
  "1–9: Pride of Rock-Dwelling Edom Humbled":
    "1–9: പാറക്കെട്ടുകളിൽ വസിക്കുന്ന ഏദോമിന്റെ അഹങ്കാരം താഴ്ത്തപ്പെടുന്നു",
  "10–14: Edom's Betrayal of Brother Judah":
    "10–14: സഹോദരനായ യഹൂദ്യയോടുള്ള ഏദോമിന്റെ വഞ്ചന",
  "15–21: Day of the LORD & Zion's Restoration":
    "15–21: കർത്താവിന്റെ ദിവസവും സീയോന്റെ പുനഃസ്ഥാപനവും",

  // Jonah
  "1: Fleeing the Call & Storm on the Sea":
    "1: ദൈവവിളിയിൽ നിന്നുള്ള ഓട്ടവും കടലിലെ കൊടുങ്കാറ്റും",
  "2: Prayer of Deliverance from the Deep":
    "2: ആഴങ്ങളിൽ നിന്നുള്ള വിടുതലിനായുള്ള പ്രാർത്ഥന",
  "3: Mercy Over Nineveh's Repentance":
    "3: നിനവെയുടെ അനുതാപത്തിലുള്ള ദൈവകരുണ",
  "4: Jonah's Anger & God's Compassionate Rebuke":
    "4: യോനായുടെ കോപവും ദൈവത്തിന്റെ കരുണാർദ്ര ശാസനയും",

  // Micah
  "1–2: Judgment on Samaria, Shephelah Towns & Land Grabbers":
    "1–2: ശമര്യ, ശെഫേലാ പട്ടണങ്ങൾ & ഭൂമി കൈയേറുന്നവർക്കുള്ള ന്യായവിധി",
  "3–5: Corrupt Rulers vs. Bethlehem's Coming Shepherd-King":
    "3–5: ദുഷിച്ച ഭരണാധികാരികളും ബെത്ലഹേമിൽ നിന്ന് വരുന്ന ഇടയ-രാജാവും",
  "6–7: Courtroom Trial (6:8) & Hymn of Forgiving Mercy":
    "6–7: കോടതി വിചാരണ (6:8) & ക്ഷമിക്കുന്ന കരുണയുടെ സ്തോത്രഗീതം",

  // Nahum
  "1: Majesty of the Avenger & Stronghold for His People":
    "1: പ്രതികാരം ചെയ്യുന്നവന്റെ പ്രതാപവും സ്വജനത്തിനുള്ള കോട്ടയും",
  "2: Vivid Siege & Flooding of Nineveh's Gates":
    "2: നിനവെ വാതിലുകളുടെ ഉപരോധവും പ്രളയനാശവും",
  "3: Woe to the Bloody City & Total Fall":
    "3: രക്തപാതക നഗരത്തിന് അയ്യോ കഷ്ടവും പൂർണ്ണ പതനവും",

  // Habakkuk
  "1: Prophet's Two Questions & Babylon's Rise":
    "1: പ്രവാചകന്റെ രണ്ടു ചോദ്യങ്ങളും ബാബിലോണിന്റെ ഉദയവും",
  "2: Watchtower Answer ('Righteous Live by Faith') & Five Woes":
    "2: കാവൽഗോപുര മറുപടിയും ('നീതിമാൻ വിശ്വാസത്താൽ ജീവിക്കും') അഞ്ച് കഷ്ടങ്ങളും",
  "3: Prayer of Awe & Rejoicing Though the Fig Tree Fails":
    "3: ഭയഭക്തിയോടെയുള്ള പ്രാർത്ഥനയും അത്തിവൃക്ഷം തളിർക്കാതിരുന്നാലും ആനന്ദിക്കലും",

  // Zephaniah
  "1: Sweeping Day of the LORD Over Earth & Judah":
    "1: ഭൂമിയിലും യഹൂദ്യയിലും വരുന്ന കർത്താവിന്റെ മഹാദിവസം",
  "2: Seek Humility & Oracles on Surrounding Nations":
    "2: താഴ്മ അന്വേഷിക്കലും ചുറ്റുമുള്ള ജനതകളെക്കുറിച്ചുള്ള അരുളപ്പാടുകളും",
  "3: Purified Lips for Nations & God's Song Over Zion":
    "3: ജനതകൾക്ക് ശുദ്ധമായ അധരങ്ങളും സീയോനെക്കുറിച്ചുള്ള ദൈവത്തിന്റെ ആനന്ദഗീതവും",

  // Haggai
  "1: 'Consider Your Ways!' — Rebuilding Resumes":
    "1: 'നിങ്ങളുടെ വഴികളെ വിചാരിച്ചുനോക്കുവിൻ!' — പുനർനിർമ്മാണം പുനരാരംഭിക്കുന്നു",
  "2:1–9: 'Be Strong' — The Greater Latter Glory":
    "2:1–9: 'ധൈര്യമായിരിപ്പിൻ' — വലിയ പിൽക്കാല മഹത്വം",
  "2:10–23: Holiness, Blessing from Today & Zerubbabel's Signet Ring":
    "2:10–23: വിശുദ്ധി, ഇന്നുമുതലുള്ള അനുഗ്രഹം & സെരുബ്ബാബേലിന്റെ മുദ്രമോതിരം",

  // Zechariah
  "1–6: Call to Return & Eight Night Visions":
    "1–6: മടങ്ങിവരാനുള്ള വിളിയും എട്ടു രാത്രി ദർശനങ്ങളും",
  "7–8: True Fasting & Jerusalem's Future Joy":
    "7–8: യഥാർത്ഥ ഉപവാസവും യെരൂശലേമിന്റെ ഭാവി ആനന്ദവും",
  "9–11: Humble King on a Donkey & Thirty Pieces of Silver":
    "9–11: കഴുതപ്പുറത്തു വരുന്ന താഴ്മയുള്ള രാജാവും മുപ്പതു വെള്ളിക്കാശും",
  "12–14: Pierced Shepherd, Fountain for Sin & Day of the LORD":
    "12–14: കുത്തേറ്റ ഇടയൻ, പാപശുദ്ധീകരണ ഉറവ & കർത്താവിന്റെ ദിവസം",

  // Malachi
  "1–2:9: God's Unchanging Love & Rebuke of Priests":
    "1–2:9: മാറ്റമില്ലാത്ത ദൈവസ്നേഹവും പുരോഹിതന്മാർക്കുള്ള ശാസനയും",
  "2:10–16: Faithfulness in Covenant & Marriage":
    "2:10–16: ഉടമ്പടിയിലും വിവാഹബന്ധത്തിലുമുള്ള വിശ്വസ്തത",
  "2:17–4:6: The Coming Messenger, Open Floodgates & Sun of Righteousness":
    "2:17–4:6: വരുന്ന ദൂതൻ, തുറക്കുന്ന ആകാശകിളിവാതിലുകൾ & നീതിസൂര്യൻ",

  // Matthew
  "1–4: Royal Genealogy, Infancy & Wilderness Testing":
    "1–4: രാജകീയ വംശാവലി, ബാല്യകാലം & മരുഭൂമിയിലെ പരീക്ഷ",
  "5–7: Sermon on the Mount (Kingdom Ethics)":
    "5–7: മലയിലെ പ്രസംഗം (ദൈവരാജ്യ മൂല്യങ്ങൾ)",
  "8–10: Miracles of Authority & Apostolic Mission":
    "8–10: അധികാരമുള്ള അത്ഭുതങ്ങളും അപ്പൊസ്തലിക ദൗത്യവും",
  "11–13: Responses & Parables of the Kingdom":
    "11–13: പ്രതികരണങ്ങളും ദൈവരാജ്യ ഉപമകളും",
  "14–20: Messianic Identity & Community Humility":
    "14–20: മശിഹാത്വ വെളിപ്പാടും സഭാസമൂഹത്തിലെ താഴ്മയും",
  "21–28: Jerusalem Controversy, Passion & Resurrection Commission":
    "21–28: യെരൂശലേം തർക്കങ്ങൾ, പീഡാനുഭവം & ഉയിർപ്പ് മഹാനിയോഗം",

  // Mark
  "1:1–13: Herald & Wilderness Preparation":
    "1:1–13: മുന്നോടിയും മരുഭൂമിയിലെ ഒരുക്കവും",
  "1:14–8:26: Galilean Authority, Parables & Opposition":
    "1:14–8:26: ഗലീലയിലെ അധികാരം, ഉപമകൾ & എതിർപ്പുകൾ",
  "8:27–10:52: Peter's Confession & Way of the Cross":
    "8:27–10:52: പത്രൊസിന്റെ ഏറ്റുപറച്ചിലും ക്രൂശിന്റെ വഴിയും",
  "11–13: Temple Confrontation & Olivet Discourse":
    "11–13: ദേവാലയ ഇടപെടലും ഒലിവുമല പ്രഭാഷണവും",
  "14–16: Passion, Crucifixion & Empty Tomb":
    "14–16: കഷ്ടാനുഭവം, ക്രൂശീകരണം & ഒഴിഞ്ഞ കല്ലറ",

  // Luke
  "1–2: Prologue & Infancy Canticles":
    "1–2: ആമുഖവും ബാല്യകാല സ്തോത്രഗീതങ്ങളും",
  "3:1–9:50: Preparation & Galilean Ministry":
    "3:1–9:50: ഒരുക്കവും ഗലീല ശുശ്രൂഷയും",
  "9:51–19:27: Travel Narrative Toward Jerusalem":
    "9:51–19:27: യെരൂശലേമിലേക്കുള്ള യാത്രാവിവരണം",
  "19:28–23:56: Jerusalem Teaching & Crucifixion":
    "19:28–23:56: യെരൂശലേം ഉപദേശവും ക്രൂശീകരണവും",
  "24: Empty Tomb, Emmaus Road & Ascension":
    "24: ഒഴിഞ്ഞ കല്ലറ, എമ്മാവൂസ് വഴി & സ്വർഗ്ഗാരോഹണം",

  // John
  "1:1–18: Prologue (The Eternal Logos)":
    "1:1–18: ആമുഖം (നിത്യവചനമായ ലോഗോസ്)",
  "1:19–12:50: Book of Signs (Seven Miracles & Feasts)":
    "1:19–12:50: അടയാളങ്ങളുടെ പുസ്തകം (ഏഴു അത്ഭുതങ്ങളും പെരുന്നാളുകളും)",
  "13:1–17:26: Farewell Upper Room Discourse & High Priestly Prayer":
    "13:1–17:26: മാളികമുറി വിടവാങ്ങൽ പ്രഭാഷണവും മഹാപുരോഹിത പ്രാർത്ഥനയും",
  "18:1–20:31: Passion, Crucifixion & Resurrection Faith":
    "18:1–20:31: പീഡാനുഭവം, ക്രൂശീകരണം & പുനരുത്ഥാന വിശ്വാസം",
  "21: Galilean Epilogue & Restoration of Peter":
    "21: ഗലീല ഉപസംഹാരവും പത്രൊസിന്റെ പുനഃസ്ഥാപനവും",

  // Acts
  "1–7: Spirit Outpouring & Jerusalem Church Witness":
    "1–7: ആത്മവർഷവും യെരൂശലേം സഭയുടെ സാക്ഷ്യവും",
  "8–12: Samaria, Ethiopia, Conversion of Paul & Cornelius":
    "8–12: ശമര്യ, എത്യോപ്യ, പൗലോസിന്റെ മാനസാന്തരം & കൊർന്നേല്യൊസ്",
  "13–14: First Missionary Journey & Galatian Churches":
    "13–14: ഒന്നാം മിഷൻ യാത്രയും ഗലാത്യ സഭകളും",
  "15: Jerusalem Apostolic Council on Grace":
    "15: കൃപയെക്കുറിച്ചുള്ള യെരൂശലേം അപ്പൊസ്തലിക കൗൺസിൽ",
  "16–20: Aegean Mission (Philippi, Athens, Corinth, Ephesus)":
    "16–20: ഏജിയൻ മിഷൻ (ഫിലിപ്പി, അഥേന, കൊരിന്ത്, എഫെസൊസ്)",
  "21–28: Arrest, Trials, Shipwreck & Witness in Rome":
    "21–28: അറസ്റ്റ്, വിചാരണകൾ, കപ്പൽച്ചേതം & റോമിലെ സാക്ഷ്യം",

  // Romans
  "1–4: Universal Guilt & Justification by Faith":
    "1–4: സർവ്വലോക പാപാവസ്ഥയും വിശ്വാസത്താലുള്ള നീതീകരണവും",
  "5–8: Peace, Union with Christ & Life in the Spirit":
    "5–8: സമാധാനം, ക്രിസ്തുവുമായുള്ള ഐക്യം & ആത്മാവിലെ ജീവിതം",
  "9–11: God's Sovereign Faithfulness to Israel":
    "9–11: ഇസ്രായേലിനോടുള്ള ദൈവത്തിന്റെ പരമാധികാര വിശ്വസ്തത",
  "12–16: Living Sacrifice, Love & Roman Greetings":
    "12–16: ജീവനുള്ള യാഗം, സ്നേഹം & റോമിലെ വന്ദനങ്ങൾ",

  // 1 Corinthians
  "1–4: Factions & the Wisdom of the Cross":
    "1–4: കക്ഷിഭേദങ്ങളും ക്രൂശിന്റെ ജ്ഞാനവും",
  "5–7: Moral Holiness, Lawsuits & Marriage":
    "5–7: സദാചാര വിശുദ്ധി, വ്യവഹാരങ്ങൾ & വിവാഹം",
  "8–10: Idol Meat & Loving Christian Liberty":
    "8–10: വിഗ്രഹാർപ്പിത ഭക്ഷണവും സ്നേഹത്തിൽ അധിഷ്ഠിതമായ ക്രിസ്തീയ സ്വാതന്ത്ര്യവും",
  "11–14: Worship Order, Love & Spiritual Gifts":
    "11–14: ആരാധനാ ക്രമം, സ്നേഹം & ആത്മീയ വരങ്ങൾ",
  "15–16: Christ's Bodily Resurrection & Collection":
    "15–16: ക്രിസ്തുവിന്റെ ശാരീരിക പുനരുത്ഥാനവും ധനശേഖരണവും",

  // 2 Corinthians
  "1–7: Comfort, New Covenant Glory & Reconciliation":
    "1–7: ആശ്വാസം, പുതിയ ഉടമ്പടി മഹത്വം & നിരപ്പ്",
  "8–9: Collection for Jerusalem & Grace of Giving":
    "8–9: യെരൂശലേം സഹായ ശേഖരണവും നൽകുന്നതിലെ കൃപയും",
  "10–13: Apostolic Defense, Suffering & Weakness":
    "10–13: അപ്പൊസ്തലിക പ്രതിരോധം, കഷ്ടത & ബലഹീനത",

  // Galatians
  "1–2: Defense of Paul's Gospel & Apostolic Independence":
    "1–2: പൗലോസിന്റെ സുവിശേഷ പ്രതിരോധവും അപ്പൊസ്തലിക അധികാരവും",
  "3–4: Abraham's Promise vs. Law & Sonship Adoption":
    "3–4: അബ്രഹാമിന്റെ വാഗ്ദാനം vs. ന്യായപ്രമാണം & പുത്രത്വ ദത്തെടുക്കൽ",
  "5–6: Freedom in the Spirit, Fruit & Cross Boast":
    "5–6: ആത്മാവിലെ സ്വാതന്ത്ര്യം, ആത്മാവിന്റെ ഫലം & ക്രൂശിലുള്ള പ്രശംസ",

  // Ephesians
  "1–3: Spiritual Blessings, Grace & One New Temple":
    "1–3: ആത്മീയ അനുഗ്രഹങ്ങൾ, കൃപ & ഏക പുതിയ മന്ദിരം",
  "4–5:21: Walk in Unity, Holiness & Spirit-Filled Worship":
    "4–5:21: ഐക്യത്തിലും വിശുദ്ധിയിലുമുള്ള നടപ്പും ആത്മനിറഞ്ഞ ആരാധനയും",
  "5:22–6:24: Household Code & Full Armor of God":
    "5:22–6:24: കുടുംബ ബന്ധ ക്രമവും ദൈവത്തിന്റെ സർവ്വായുധവർഗ്ഗവും",

  // Philippians
  "1: Gratitude, Chains Advancing the Gospel & Courage":
    "1: നന്ദി, സുവിശേഷ മുന്നേറ്റത്തിനായുള്ള ചങ്ങലകൾ & ധൈര്യം",
  "2: Christ's Self-Emptying Hymn & Faithful Servants":
    "2: ക്രിസ്തുവിന്റെ ശൂന്യവത്കരണ ഗീതവും വിശ്വസ്ത ദാസന്മാരും",
  "3: Counting All as Loss to Gain Christ":
    "3: ക്രിസ്തുവിനെ നേടാൻ സകലവും ചേതമെന്ന് എണ്ണൽ",
  "4: Rejoice Always, Peace & Generous Contentment":
    "4: എപ്പോഴും സന്തോഷിപ്പിൻ, സമാധാനം & ഉദാരമായ സംതൃപ്തി",

  // Colossians
  "1: Prayer, Christ's Cosmic Supremacy & Paul's Labor":
    "1: പ്രാർത്ഥന, ക്രിസ്തുവിന്റെ പ്രപഞ്ച പരമാധികാരം & പൗലോസിന്റെ പ്രയത്നം",
  "2: Fullness in Christ vs. Hollow Philosophy & Triumph of the Cross":
    "2: ക്രിസ്തുവിലെ സമ്പൂർണ്ണത vs. വ്യർത്ഥ തത്വചിന്ത & ക്രൂശിന്റെ ജയോത്സവം",
  "3:1–4:6: New Life in Christ, Peace & Household Renewal":
    "3:1–4:6: ക്രിസ്തുവിലെ പുതിയ ജീവിതം, സമാധാനം & കുടുംബ നവീകരണം",
  "4:7–18: Tychicus, Onesimus & Fellow-Worker Greetings":
    "4:7–18: തുഹിക്കൊസ്, ഒനേസിമൊസ് & സഹപ്രവർത്തകരുടെ വന്ദനങ്ങൾ",

  // 1 Thessalonians
  "1–3: Praise for Steadfastness & Apostolic Affection":
    "1–3: സ്ഥിരതയ്ക്കുള്ള സ്തുതിയും അപ്പൊസ്തലിക വാത്സല്യവും",
  "4:1–12: Sexual Purity, Brotherly Love & Quiet Work":
    "4:1–12: വിശുദ്ധ ജീവിതം, സഹോദരസ്നേഹം & സ്വസ്ഥമായ അദ്ധ്വാനം",
  "4:13–5:11: Resurrection of the Dead & Vigilance for Christ's Day":
    "4:13–5:11: മരിച്ചവരുടെ ഉയിർപ്പും ക്രിസ്തുവിന്റെ ദിവസത്തിനായുള്ള ജാഗ്രതയും",
  "5:12–28: Rejoice Always, Pray Without Ceasing & Benediction":
    "5:12–28: എപ്പോഴും സന്തോഷിപ്പിൻ, ഇടവിടാതെ പ്രാർത്ഥിപ്പിൻ & ആശീർവ്വാദം",

  // 2 Thessalonians
  "1: Thanksgiving, Persecution & Final Justice":
    "1: സ്തോത്രം, പീഡനം & അന്തിമ നീതിവിധി",
  "2: Signs Before Christ's Return & Standing Firm":
    "2: ക്രിസ്തുവിന്റെ പുനരാഗമനത്തിനു മുമ്പുള്ള അടയാളങ്ങളും ഉറച്ചുനിൽക്കലും",
  "3: Prayer Request, Discipline of Idleness & Autograph Greeting":
    "3: പ്രാർത്ഥനാ അപേക്ഷ, അലസതയ്ക്കുള്ള ശിക്ഷണം & സ്വന്തം കൈപ്പടയിലുള്ള വന്ദനം",

  // 1 Timothy
  "1: Grace to the Chief of Sinners vs. Speculative Myths":
    "1: പാപികളിൽ പ്രധാനിക്കു ലഭിച്ച കൃപ vs. വ്യർത്ഥ കെട്ടുകഥകൾ",
  "2–3: Public Prayer, Liturgical Order & Elder/Deacon Character":
    "2–3: പൊതുപ്രാർത്ഥന, ആരാധനാ ക്രമം & മൂപ്പൻ/ശുശ്രൂഷക യോഗ്യതകൾ",
  "4–5: Training in Godliness & Care for Widows and Elders":
    "4–5: ദൈവഭക്തിയിലെ അഭ്യാസവും വിധവമാർക്കും മൂപ്പന്മാർക്കുമുള്ള കരുതലും",
  "6: Contentment, Fighting the Good Fight & Guarding the Deposit":
    "6: സംതൃപ്തി, നല്ല പോർ പൊരുതലും വിശ്വാസനിക്ഷേപം കാക്കലും",

  // 2 Timothy
  "1: Fan the Flame & Unashamed Loyalty in Suffering":
    "1: ദൈവവരം ജ്വലിപ്പിക്കലും കഷ്ടതയിലെ ലജ്ജയില്ലാത്ത വിശ്വസ്തതയും",
  "2: Soldier, Athlete, Farmer & Passing on the Truth":
    "2: പടയാളി, മല്ലൻ, കൃഷിക്കാരൻ & സത്യം കൈമാറൽ",
  "3: Last Days Peril & God-Breathed Scripture":
    "3: അന്ത്യകാല ദുരിതങ്ങളും ദൈവശ്വാസീയമായ തിരുവെഴുത്തും",
  "4: Preach the Word, Fight Finished & Final Personal Requests":
    "4: വചനം പ്രസംഗിക്കുക, ഓട്ടം തികയ്ക്കൽ & അന്ത്യ വ്യക്തിഗത അപേക്ഷകൾ",

  // Titus
  "1: Appointing Qualified Elders & Silencing Deceivers":
    "1: യോഗ്യരായ മൂപ്പന്മാരെ നിയമിക്കലും വഞ്ചകരുടെ വായടയ്ക്കലും",
  "2: Sound Teaching Across Generations & Saving Grace (2:11–14)":
    "2: തലമുറകൾക്കുള്ള പത്ഥ്യോപദേശവും രക്ഷാകര കൃപയും (2:11–14)",
  "3: Civic Peace, Regeneration by the Spirit & Winter Plans":
    "3: പൗരസമാധാനം, ആത്മാവിനാലുള്ള പുനർജ്ജനനം & ശീതകാല പദ്ധതികൾ",

  // Philemon
  "1:1–7: Greeting & Thanksgiving for Philemon's Love":
    "1:1–7: വന്ദനവും ഫിലേമോന്റെ സ്നേഹത്തിനായുള്ള സ്തോത്രവും",
  "1:8–20: Appeal for Onesimus as Beloved Brother & Debt Pledge":
    "1:8–20: പ്രിയ സഹോദരനായ ഒനേസിമൊസിനായുള്ള അപേക്ഷയും കടബാധ്യതാ ഉറപ്പും",
  "1:21–25: Confidence, Guest Room & Companion Greetings":
    "1:21–25: പ്രത്യാശ, അതിഥിമുറി ഒരുക്കൽ & സഹയാത്രികരുടെ വന്ദനങ്ങൾ",

  // Hebrews
  "1:1–4:13: Superior to Prophets, Angels & Moses; Sabbath Rest":
    "1:1–4:13: പ്രവാചകന്മാർ, ദൂതന്മാർ & മോശെയെക്കാൾ ശ്രേഷ്ഠൻ; ശബ്ബത്ത് വിശ്രമം",
  "4:14–10:18: High Priest After Melchizedek & Once-for-All Sacrifice":
    "4:14–10:18: മൽക്കീസേദെക്കിന്റെ ക്രമപ്രകാരമുള്ള മഹാപുരോഹിതനും എന്നേക്കുമായുള്ള യാഗവും",
  "10:19–12:29: Bold Draw Near, Hall of Faith (Ch. 11) & Unshakable Kingdom":
    "10:19–12:29: ധൈര്യത്തോടെ അടുത്തുചെല്ലൽ, വിശ്വാസവീരന്മാർ (അദ്ധ്യാ. 11) & ഇളകാത്ത രാജ്യം",
  "13: Brotherly Love, Unchanging Christ & Benediction":
    "13: സഹോദരസ്നേഹം, മാറ്റമില്ലാത്ത ക്രിസ്തു & ആശീർവ്വാദം",

  // James
  "1: Joy in Trials, Asking for Wisdom & Doers of the Word":
    "1: പരീക്ഷകളിലെ ആനന്ദം, ജ്ഞാനയാചന & വചനപ്രവർത്തകർ",
  "2: Rejecting Favoritism & Living Faith With Works":
    "2: മുഖപക്ഷം തള്ളിക്കളയലും പ്രവൃത്തികളോടുകൂടിയ ജീവനുള്ള വിശ്വാസവും",
  "3: Taming the Tongue & Two Kinds of Wisdom":
    "3: നാവിനെ മെരുക്കലും രണ്ടു തരം ജ്ഞാനവും",
  "4–5: Humility Before God, Patient Farming & Prayer of Faith":
    "4–5: ദൈവസന്നിധിയിലെ താഴ്മ, ക്ഷമയുള്ള കൃഷിയും വിശ്വാസത്തിന്റെ പ്രാർത്ഥനയും",

  // 1 Peter
  "1:1–2:10: Living Hope, Rebirth & Royal Priesthood":
    "1:1–2:10: ജീവനുള്ള പ്രത്യാശ, വീണ്ടുംജനനം & രാജകീയ പുരോഹിതവർഗ്ഗം",
  "2:11–4:11: Honorable Exile Conduct, Civil Respect & Servant Example":
    "2:11–4:11: പ്രവാസികളെന്ന നിലയിലുള്ള മാന്യമായ നടപ്പ്, അധികാരബഹുമാനം & ദാസമാതൃക",
  "4:12–5:14: Fiery Trials, Humble Shepherds & Babylon Greetings":
    "4:12–5:14: അഗ്നിപരീക്ഷകൾ, താഴ്മയുള്ള ഇടയന്മാർ & ബാബിലോൺ വന്ദനങ്ങൾ",

  // 2 Peter
  "1: Virtues Added to Faith & Eyewitness at the Transfiguration":
    "1: വിശ്വാസത്തോടു ചേർക്കേണ്ട ഗുണങ്ങളും രൂപാന്തരീകരണത്തിലെ ദൃക്‌സാക്ഷ്യവും",
  "2: Condemnation of False Teachers & Moral Corruption":
    "2: കള്ള ഉപദേഷ്ടാക്കളുടെയും ധാർമ്മിക അധഃപതനത്തിന്റെയും ശിക്ഷാവിധി",
  "3: Answering Scoffers, Lord's Patience & New Creation Hope":
    "3: പരിഹാസികൾക്കുള്ള മറുപടി, കർത്താവിന്റെ ദീർഘക്ഷമ & പുതിയ സൃഷ്ടി പ്രത്യാശ",

  // 1 John
  "1:1–2:2: Word of Life, Walking in Light & Christ Our Advocate":
    "1:1–2:2: ജീവന്റെ വചനം, വെളിച്ചത്തിലെ നടപ്പ് & കാര്യസ്ഥനായ ക്രിസ്തു",
  "2:3–3:24: New Commandment, Antichrists & Children of God":
    "2:3–3:24: പുതിയ കല്പന, എതിർക്രിസ്തുക്കൾ & ദൈവമക്കൾ",
  "4: Testing the Spirits & 'God Is Love'":
    "4: ആത്മാക്കളെ ശോധന ചെയ്യലും 'ദൈവം സ്നേഹമാകുന്നു' എന്ന സത്യവും",
  "5: Overcoming Faith & Assurance of Eternal Life":
    "5: ലോകത്തെ ജയിക്കുന്ന വിശ്വാസവും നിത്യജീവന്റെ ഉറപ്പും",

  // 2 John
  "1:1–3: Greeting in Truth & Love":
    "1:1–3: സത്യത്തിലും സ്നേഹത്തിലുമുള്ള വന്ദനം",
  "1:4–6: Walk in the Old-Yet-New Commandment of Love":
    "1:4–6: പഴയതും പുതിയതുമായ സ്നേഹകല്പനയിൽ നടക്കുക",
  "1:7–13: Guard Against Deceivers & Joy of Face-to-Face Visit":
    "1:7–13: വഞ്ചകരിൽ നിന്ന് ജാഗ്രതയും മുഖാമുഖ സന്ദർശന ആനന്ദവും",

  // 3 John
  "1:1–8: Praise for Gaius' Hospitality & Truth-Walk":
    "1:1–8: ഗായൊസിന്റെ ആതിഥ്യത്തിനും സത്യത്തിലെ നടപ്പിനുമുള്ള പ്രശംസ",
  "1:9–10: Exposure of Diotrephes' Power-Hungry Ambition":
    "1:9–10: ദിയൊത്രെഫേസിന്റെ അധികാരമോഹത്തെ തുറന്നുകാട്ടൽ",
  "1:11–15: Commendation of Demetrius & Farewell":
    "1:11–15: ദെമേത്രിയൊസിനുള്ള സാക്ഷ്യവും യാത്രാമൊഴിയും",

  // Jude
  "1:1–4: Call to Contend for the Once-Delivered Faith":
    "1:1–4: ഒരിക്കലായി ഭരമേല്പിച്ച വിശ്വാസത്തിനായി പോരാടാനുള്ള വിളി",
  "1:5–16: Historical Warnings & Exposure of Rebellious Teachers":
    "1:5–16: ചരിത്രപരമായ മുന്നറിയിപ്പുകളും മത്സരികളായ ഉപദേഷ്ടാക്കളുടെ തുറന്നുകാട്ടലും",
  "1:17–25: Building Up in Faith, Showing Mercy & Supreme Doxology":
    "1:17–25: വിശ്വാസത്തിൽ ആത്മീയമായി വളരൽ, കരുണ കാണിക്കൽ & ഉന്നത സ്തോത്രം",

  // Revelation
  "1–3: Patmos Vision of Risen Christ & Letters to Seven Churches":
    "1–3: പത്മോസിൽ ഉയിർത്ത ക്രിസ്തുവിന്റെ ദർശനവും ഏഴു സഭകൾക്കുള്ള ലേഖനങ്ങളും",
  "4–5: Heavenly Throne Room & the Worthy Lamb":
    "4–5: സ്വർഗ്ഗീയ സിംഹാസന സന്നിധിയും യോഗ്യനായ കുഞ്ഞാടും",
  "6–16: Seven Seals, Trumpets & Bowls; Cosmic Conflict":
    "6–16: ഏഴു മുദ്രകൾ, കാഹളങ്ങൾ & കലശങ്ങൾ; പ്രപഞ്ച പോരാട്ടം",
  "17–20: Fall of Babylon, Rider on White Horse & Final Judgment":
    "17–20: ബാബിലോണിന്റെ പതനം, വെള്ളക്കുതിരപ്പുറത്തുള്ളവൻ & അന്തിമ ന്യായവിധി",
  "21–22: New Creation, New Jerusalem & 'Come, Lord Jesus!'":
    "21–22: പുതിയ സൃഷ്ടി, പുതിയ യെരൂശലേം & 'കർത്താവായ യേശുവേ, വരേണമേ!'",
};

export const GALLERY_PROVENANCE_ML: Record<string, string> = {
  "AI-generated editorial photograph for educational visualization; not an archive photograph of a specific extant manuscript.":
    "പഠനാവശ്യത്തിനായി എ.ഐ. നിർമ്മിച്ച കലാപരമായ ചിത്രം; നിലവിലുള്ള ഏതെങ്കിലും പ്രത്യേക പുരാതന കൈയെഴുത്തുപ്രതിയുടെ യഥാർത്ഥ ഫോട്ടോയല്ല.",
  "Illustrative site study; modern street layouts reflect centuries of medieval and Ottoman rebuilding atop Roman-period strata.":
    "സ്ഥലപഠന ചിത്രീകരണം; റോമൻ കാലഘട്ടത്തിലെ അടിത്തറയ്ക്ക് മുകളിൽ മദ്ധ്യകാലഘട്ടത്തിലെയും ഒട്ടോമൻ കാലഘട്ടത്തിലെയും നൂറ്റാണ്ടുകളിലെ പുനർനിർമ്മാണങ്ങൾ ഇന്നത്തെ തെരുവുകളിൽ കാണാം.",
  "Educational museum visualization modeled after Qumran scroll jars and Herodian wheel-made lamps.":
    "ഖുമ്റാൻ ചുരുൾ ഭരണികളെയും ഹെരോദാവിന്റെ കാലത്തെ ചക്രത്തിൽ നിർമ്മിച്ച വിളക്കുകളെയും മാതൃകയാക്കിയുള്ള വിദ്യാഭ്യാസ മ്യൂസിയം ചിത്രീകരണം.",
  "Artistic architectural reconstruction informed by Josephus and archaeological platform measurements; exact elevation details remain scholarly estimates.":
    "ജോസീഫസിന്റെ രചനകളും പുരാവസ്തു അളവുകളും അടിസ്ഥാനമാക്കിയുള്ള കലാപരമായ വാസ്തുശില്പ പുനർനിർമ്മാണം; കൃത്യമായ ഉയരക്കണക്കുകൾ പണ്ഡിതരുടെ അനുമാനങ്ങളാണ്.",
  "AI-generated visual site study inspired by Capernaum and Magdala volcanic stone shorelines.":
    "കഫർന്നഹൂമിലെയും മഗ്ദലയിലെയും കറുത്ത അഗ്നിപർവ്വത ശിലാതീരങ്ങളിൽ നിന്ന് പ്രചോദനം ഉൾക്കൊണ്ടുള്ള എ.ഐ. സ്ഥലപഠന ചിത്രീകരണം.",
  "Illustrative architectural study reflecting Roman Ephesus and Corinth ruins.":
    "റോമൻ കാലഘട്ടത്തിലെ എഫെസൊസിന്റെയും കൊരിന്തിന്റെയും അവശിഷ്ടങ്ങളെ പ്രതിഫലിപ്പിക്കുന്ന വാസ്തുശില്പ പഠന ചിത്രീകരണം.",
  "Illustrative landscape plate; traditional Mount Sinai location (Jebel Musa) remains one of several scholarly candidates.":
    "ഭൂപ്രകൃതി പഠന ചിത്രം; പരമ്പരാഗത സീനായി പർവ്വതമായി കരുതുന്ന ജബൽ മൂസ പല പണ്ഡിത അനുമാനങ്ങളിൽ ഒന്നു മാത്രമാണ്.",
  "AI-generated editorial illustration representing the Psalter and royal Jerusalem traditions.":
    "സങ്കീർത്തന പുസ്തകത്തെയും യെരൂശലേം രാജകീയ പാരമ്പര്യങ്ങളെയും പ്രതിനിധീകരിക്കുന്ന എ.ഐ. ചിത്രീകരണം.",
  "Educational reconstruction informed by the 1st-century Sea of Galilee boat excavated at Ginosar.":
    "ഗിനോസാറിൽ നിന്ന് ഖനനം ചെയ്ത ക്രി.പി. 1-ാം നൂറ്റാണ്ടിലെ ഗലീലക്കടൽ തോണിയെ അടിസ്ഥാനമാക്കിയുള്ള വിദ്യാഭ്യാസ പുനർനിർമ്മാണം.",
  "Documentary heritage landscape plate inspired by the Qumran escarpment above the Dead Sea.":
    "ചാവുകടലിന് മുകളിലുള്ള ഖുമ്റാൻ മലഞ്ചെരുവുകളിൽ നിന്ന് പ്രചോദനം ഉൾക്കൊണ്ടുള്ള പൈതൃക ഭൂപ്രകൃതി ചിത്രം.",
  "Educational museum visualization informed by Late Bronze Age copper serpent finds in the Timna Valley near Edom.":
    "ഏദോമിനടുത്തുള്ള തിമ്ന താഴ്വരയിൽ നിന്ന് ലഭിച്ച വെങ്കലയുഗ അന്ത്യത്തിലെ ചെമ്പുസർപ്പ പുരാവസ്തുക്കളെ അടിസ്ഥാനമാക്കിയുള്ള മ്യൂസിയം ചിത്രീകരണം.",
  "Documentary archaeological visualization illustrating Herodian-era rolling-stone tomb architecture around Jerusalem.":
    "യെരൂശലേമിന് ചുറ്റുമുള്ള ഹെരോദാവിന്റെ കാലത്തെ ഉരുളൻകല്ല് കല്ലറ വാസ്തുവിദ്യ വ്യക്തമാക്കുന്ന പുരാവസ്തു ചിത്രീകരണം.",
  "Editorial heritage site plate evoking first-century Samarian courtyard wells around Shechem/Sychar.":
    "ശെഖേം/സുഖാർ പ്രദേശത്തെ ഒന്നാം നൂറ്റാണ്ടിലെ ശമര്യ കിണറുകളെ അനുസ്മരിപ്പിക്കുന്ന പൈതൃക സ്ഥലചിത്രം.",
  "Architectural reconstruction informed by excavated Neo-Sumerian and Neo-Babylonian ziggurats at Ur and Babylon.":
    "ഊറിലും ബാബിലോണിലും ഖനനം ചെയ്ത നവ-സുമേരിയൻ, നവ-ബാബിലോണിയൻ സിഗുറാറ്റുകളെ അടിസ്ഥാനമാക്കിയുള്ള വാസ്തുശില്പ പുനർനിർമ്മാണം.",
  "Educational museum visualization inspired by inscribed limestone shekel weights excavated in Jerusalem.":
    "യെരൂശലേമിൽ നിന്ന് ഖനനം ചെയ്ത ലിഖിതങ്ങളുള്ള ചുണ്ണാമ്പുകല്ല് ശേക്കെൽ അളവുതൂക്കങ്ങളെ അടിസ്ഥാനമാക്കിയുള്ള വിദ്യാഭ്യാസ മ്യൂസിയം ചിത്രീകരണം.",
  "Museum artefact plate modeled after Herodian-period Jerusalem sundials preserved in archaeological collections.":
    "പുരാവസ്തു ശേഖരങ്ങളിൽ സൂക്ഷിച്ചിരിക്കുന്ന ഹെരോദാവിന്റെ കാലത്തെ യെരൂശലേം സൂര്യഘടികാരങ്ങളെ മാതൃകയാക്കിയുള്ള മ്യൂസിയം പുരാവസ്തു ചിത്രം.",
  "Editorial cultural study reconstructing first-century Galilean and Jerusalem Passover table elements.":
    "ഒന്നാം നൂറ്റാണ്ടിലെ ഗലീലയിലെയും യെരൂശലേമിലെയും പെസഹ മേശയിലെ വിഭവങ്ങളും ക്രമങ്ങളും പുനർനിർമ്മിക്കുന്ന സാംസ്കാരിക പഠനചിത്രം.",
  "Editorial visualization symbolizing cross-Testament textual symmetry and pattern study.":
    "പഴയ-പുതിയ നിയമങ്ങൾ തമ്മിലുള്ള വാക്യഘടനാ സാമ്യതയെയും ബന്ധപഠനത്തെയും പ്രതീകവത്കരിക്കുന്ന ചിത്രീകരണം.",
  "Landscape study reflecting pastoral limestone wadis stretching from Bethlehem toward the Judean wilderness.":
    "ബെത്ലഹേമിൽ നിന്ന് യഹൂദ്യ മരുഭൂമിയിലേക്ക് നീളുന്ന ചുണ്ണാമ്പുകല്ല് താഴ്വരകളും മേച്ചിൽപ്പുറങ്ങളും പ്രതിഫലിപ്പിക്കുന്ന ഭൂപ്രകൃതി പഠനം.",
};

export const BOOK_FIGURES_PLACES_ML: Record<string, string> = {
  // Missing 90 Key Figures across 66 Books
  "Jethro": "യിത്രോ",
  "Bezalel": "ബെസലേൽ",
  "Nadab & Abihu": "നാദാബും അബീഹുവും",
  "Eleazar & Ithamar": "എലെയാസാരും ഈഥാമാരും",
  "Korah": "കോരഹ്",
  "Phinehas": "ഫീനെഹാസ്",
  "Achan": "ആഖാൻ",
  "Jephthah": "യിഫ്താഹ്",
  "Delilah": "ദെലീലാ",
  "Orpah": "ഓർപ്പാ",
  "Obed": "ഓബേദ്",
  "Eli": "ഏലി",
  "Joab": "യോവാബ്",
  "Mephibosheth": "മെഫീബോശെത്ത്",
  "Nathan": "നാഥാൻ",
  "Queen of Sheba": "ശെബയിലെ രാജ്ഞി",
  "Naaman": "നയമാൻ",
  "Jehu": "യേഹു",
  "Asaph": "ആസാഫ്",
  "Asa": "ആസാ",
  "Jehoshaphat": "യെഹോശാഫാത്ത്",
  "Manasseh": "മനശ്ശെ",
  "Zerubbabel": "സെരുബ്ബാബേൽ",
  "Jeshua": "യേശുവ",
  "Darius I": "ദാര്യാവേശ് ഒന്നാമൻ",
  "Artaxerxes I": "അർത്തഹ്ശഷ്ടാ ഒന്നാമൻ",
  "Artaxerxes": "അർത്തഹ്ശഷ്ടാ",
  "Sanballat": "സൻബല്ലത്ത്",
  "Tobiah": "തോബീയാവ്",
  "Geshem": "ഗേശെം",
  "King Ahasuerus (Xerxes)": "അഹശ്വേരോശ് രാജാവ് (സെർക്സസ്)",
  "Haman": "ഹാമാൻ",
  "Eliphaz": "എലീഫസ്",
  "Bildad": "ബിൽദാദ്",
  "Zophar": "സോഫർ",
  "Elihu": "എലീഹു",
  "The Righteous King / Messiah": "നീതിമാനായ രാജാവ് / മശിഹ",
  "Agur": "ആഗൂർ",
  "King Lemuel & His Mother": "ലെമൂവേൽ രാജാവും അമ്മയും",
  "Qohelet (The Preacher)": "സഭാപ്രസംഗി (കൊഹേലെത്ത്)",
  "The Shulammite Beloved": "ശൂലമ്മീത്ത് പ്രിയതമ",
  "King Ahaz": "ആഹാസ് രാജാവ്",
  "Sennacherib": "സൻഹേരീബ്",
  "The Suffering Servant": "കഷ്ടപ്പെടുന്ന ദാസൻ",
  "Baruch": "ബാരൂക്ക്",
  "King Zedekiah": "സിദെക്കീയാവ് രാജാവ്",
  "Ebed-melech": "ഏബെദ്-മേലെക്",
  "The Suffering Witness": "കഷ്ടതയനുഭവിക്കുന്ന സാക്ഷി",
  "King Jehoiachin": "യെഹോയാഖീൻ രാജാവ്",
  "Gog of Magog": "മാഗോഗിലെ ഗോഗ്",
  "Shadrach, Meshach & Abednego": "ശദ്രക്ക്, മേശക്ക്, അബേദ്നെഗോ",
  "Belshazzar": "ബേൽശസ്സർ",
  "Gabriel": "ഗബ്രീയേൽ",
  "Gomer": "ഗോമെർ",
  "Jezreel, Lo-ruhamah & Lo-ammi": "യിസ്രെയേൽ, ലോ-രുഹാമാ, ലോ-അമ്മി",
  "Priests of Zion": "സീയോനിലെ പുരോഹിതന്മാർ",
  "Pagan Sailors": "വിജാതീയ കപ്പൽക്കാർ",
  "The Branch / Humble King": "ശാഖ / താഴ്മയുള്ള രാജാവ്",
  "The Twelve Apostles": "പന്ത്രണ്ടു അപ്പൊസ്തലന്മാർ",
  "Bartimaeus": "ബർത്തിമായി",
  "Roman Centurion": "റോമൻ ശതാധിപൻ",
  "Samaritan Woman": "ശമര്യക്കാരി സ്ത്രീ",
  "Tertius": "തെർത്തിയൊസ്",
  "Phoebe of Cenchreae": "കെംക്രെയയിലെ ഫേബ",
  "Erastus": "എരസ്തൊസ്",
  "Sosthenes": "സൊസ്തെനേസ്",
  "Chloe's Household": "ക്ലോവയുടെ ഭവനക്കാർ",
  "Stephanas": "സ്തെഫാനാസ്",
  "King Aretas (mentioned)": "അരേതസ് രാജാവ് (പരാമർശിതൻ)",
  "Macedonian Churches": "മക്കെദോന്യ സഭകൾ",
  "Tychicus": "തുഹിക്കൊസ്",
  "Clement": "ക്ലേമെന്ത്",
  "Epaphras": "എപ്പഫ്രാസ്",
  "Aristarchus": "അരിസ്തർക്കൊസ്",
  "Archippus": "അർഖിപ്പൊസ്",
  "Silvanus": "സിൽവാനൊസ്",
  "Hymenaeus & Alexander": "ഹുമെനായൊസും അലെക്സാന്ദരും",
  "Lois & Eunice": "ലോവീസും യുനീക്കയും",
  "Onesiphorus": "ഒനേസിഫൊരൊസ്",
  "Demas": "ദേമാസ്",
  "Artemas": "അർത്തേമാസ്",
  "Zenas the Lawyer": "നിയമജ്ഞനായ സേനാസ്",
  "Apphia": "അപ്പിയ",
  "The Elder / Apostle": "മൂപ്പൻ / അപ്പൊസ്തലൻ",
  "The Elect Lady & Children": "ശ്രേഷ്ഠ സഹോദരിയും മക്കളും",
  "Demetrius": "ദെമേത്രിയൊസ്",
  "Archangel Michael": "പ്രധാന ദൂതനായ മീഖായേൽ",
  "Enoch": "ഹാനോക്ക്",
  "Antipas (Martyr)": "അന്തിപ്പാസ് (രക്തസാക്ഷി)",
  "The 24 Elders": "ഇരുപത്തിനാലു മൂപ്പന്മാർ",

  // Compound or descriptive figure strings in 66 books
  "Adam & Eve": "ആദാമും ഹവ്വായും",
  "Abraham & Sarah": "അബ്രഹാമും സാറായും",
  "Joshua & Caleb": "യോശുവയും കാലേബും",
  "Deborah & Barak": "ദെബോരായും ബാരാക്കും",
  "Ahab & Jezebel": "ആഹാബും ഈസേബെലും",
  "Esther (Hadassah)": "എസ്ഥേർ (ഹദസ്സാ)",
  "Lady Wisdom": "ജ്ഞാനമാകുന്ന സ്ത്രീ",
  "The Shepherd-Lover / Solomon": "ഇടയ-പ്രിയതമൻ / ശലോമോൻ",
  "Daughters of Jerusalem": "യെരൂശലേം പുത്രിമാർ",
  "King Hezekiah": "ഹിസ്കീയാവ് രാജാവ്",
  "King Josiah": "യോശീയാവ് രാജാവ്",
  "Lady Zion (Jerusalem personified)": "സീയോൻ മാതാവ് (യെരൂശലേം)",
  "The Shepherd-Prince (David)": "ഇടയ-പ്രഭു (ദാവീദ്)",
  "Daniel (Belteshazzar)": "ദാനിയേൽ (ബേൽത്തേശസ്സർ)",
  "Amaziah (priest of Bethel)": "അമസ്യാവ് (ബേഥേൽ പുരോഹിതൻ)",
  "King Jeroboam II": "യൊരോബെയാം രണ്ടാമൻ രാജാവ്",
  "House of Esau (Edom)": "ഏശാവിന്റെ ഭവനം (ഏദോം)",
  "House of Jacob": "യാക്കോബിന്റെ ഭവനം",
  "King of Nineveh": "നിനവെ രാജാവ്",
  "Joshua the High Priest": "മഹാപുരോഹിതനായ യോശുവ",
  "The Coming Messenger (Elijah)": "വരാനിരിക്കുന്ന ദൂതൻ (ഏലിയാവ്)",
  "Jesus the Messiah": "മശിഹായായ യേശു",
  "Mary & Joseph": "മറിയയും യോസേഫും",
  "John the Baptist": "യോഹന്നാൻ സ്നാപകൻ",
  "Pontius Pilate": "പൊന്തിയൊസ് പീലാത്തൊസ്",
  "Simon Peter": "ശിമോൻ പത്രൊസ്",
  "James & John": "യാക്കോബും യോഹന്നാനും",
  "Mary & Elizabeth": "മറിയയും എലീശബെത്തും",
  "Simeon & Anna": "ശിമെയോനും ഹന്നയും",
  "Martha & Mary": "മാർത്തയും മറിയയും",
  "Jesus (the Logos)": "യേശു (വചനം / ലോഗോസ്)",
  "Lazarus & Sisters": "ലാസറും സഹോദരിമാരും",
  "Mary Magdalene": "മഗ്ദലന മറിയ",
  "James of Jerusalem": "യെരൂശലേമിലെ യാക്കോബ്",
  "Priscilla & Aquila": "പ്രിസ്കില്ലയും അക്വിലായും",
  "Cephas (Peter)": "കേഫാ (പത്രൊസ്)",
  "Abraham & Hagar/Sarah": "അബ്രഹാമും ഹാഗാറും/സാറായും",
  "Christ (Head of the Body)": "ക്രിസ്തു (സഭയുടെ ശിരസ്സ്)",
  "Euodia & Syntyche": "യുവോദ്യയും സുന്തുഖെയും",
  "Silvanus (Silas)": "സിൽവാനൊസ് (ശീലാസ്)",
  "Pontius Pilate (cited in creed)": "പൊന്തിയൊസ് പീലാത്തൊസ്",
  "Jesus (High Priest after Melchizedek)": "യേശു (മൽക്കീസേദെക്കിന്റെ ക്രമപ്രകാരമുള്ള മഹാപുരോഹിതൻ)",
  "Faith Heroes (Ch. 11)": "വിശ്വാസ വീരന്മാർ (അദ്ധ്യാ. 11)",
  "Timothy (13:23)": "തിമൊഥെയൊസ് (13:23)",
  "James (Brother of the Lord)": "യാക്കോബ് (കർത്താവിന്റെ സഹോദരൻ)",
  "Sarah & Abraham": "സാറായും അബ്രഹാമും",
  "Apostle Paul (3:15)": "പൗലോസ് അപ്പൊസ്തലൻ (3:15)",
  "Cain (3:12 cited)": "കയീൻ (3:12)",
  "Jesus Christ the Advocate": "കാര്യസ്ഥനായ യേശുക്രിസ്തു",
  "The Elder (John)": "മൂപ്പൻ (യോഹന്നാൻ)",
  "Cain, Balaam & Korah": "കയീൻ, ബിലെയാം, കോരഹ്",
  "Jesus Christ (The Lamb & Alpha/Omega)": "യേശുക്രിസ്തു (കുഞ്ഞാടും അല്ഫയും ഒമേഗയും)",
  "John of Patmos": "പത്മോസിലെ യോഹന്നാൻ",

  // Missing 76 Key Places across 66 Books
  "Nile Delta": "നൈൽ നദീമുഖം",
  "Marah": "മാറാ",
  "Tent of Meeting": "സമാഗമനകൂടാരം",
  "Kadesh-barnea": "കാദേശ്-ബർന്നെയ",
  "Hor": "ഹോർ പർവ്വതം",
  "Plains of Moab": "മോവാബ് സമഭൂമി",
  "Mount Ebal & Gerizim": "ഏബാൽ, ഗെരിസീം പർവ്വതങ്ങൾ",
  "Mount Nebo": "നെബോ പർവ്വതം",
  "Ai": "ഹായി",
  "Mount Ebal": "ഏബാൽ പർവ്വതം",
  "Mount Tabor": "താബോർ പർവ്വതം",
  "Valley of Jezreel": "യിസ്രെയേൽ താഴ്വര",
  "Gilead": "ഗിലെയാദ്",
  "Gaza": "ഗാസാ",
  "Moab": "മോവാബ്",
  "Ramah": "രാമാ",
  "Gibeah": "ഗിബെയാ",
  "Valley of Elah": "ഏലാ താഴ്വര",
  "En-gedi": "ഏൻ-ഗെദി",
  "Rabbah": "രബ്ബാ",
  "Mahanaim": "മഹനയീം",
  "Megiddo": "മെഗിദ്ദോ",
  "Lachish": "ലാഖീശ്",
  "Gibeon": "ഗിബെയോൻ",
  "Mount Moriah": "മോരിയാ പർവ്വതം",
  "Valley of Beracah": "ബെരാഖാ താഴ്വര",
  "Ahava Canal": "അഹവാ നദി",
  "Water Gate": "വെള്ളവാതിൽ",
  "Sheep Gate": "ആട്ടുവാതിൽ",
  "Land of Uz": "ഊസ് ദേശം",
  "Mount Hermon": "ഹെർമ്മോൻ പർവ്വതം",
  "Sharon": "ശാരോൻ",
  "Lebanon": "ലെബനൻ",
  "Hermon": "ഹെർമ്മോൻ",
  "Anathoth": "അനാഥോത്ത്",
  "Tyre": "സോർ",
  "Valley of Dry Bones": "ഉണങ്ങിയ അസ്ഥികളുടെ താഴ്വര",
  "Plain of Dura": "ദൂരാ സമഭൂമി",
  "Tigris River": "ടൈഗ്രിസ് നദി",
  "Jezreel": "യിസ്രെയേൽ",
  "Valley of Jehoshaphat": "യെഹോശാഫാത്ത് താഴ്വര",
  "Tekoa": "തെക്കോവ",
  "Sela / Edomite Cliffs": "സേലാ / ഏദോം പാറക്കെട്ടുകൾ",
  "Joppa": "യോപ്പ",
  "Tarshish (intended)": "തർശീശ് (ലക്ഷ്യമിട്ടത്)",
  "Moresheth": "മോരേശെത്ത്",
  "Elkosh": "എൽക്കോശ്",
  "No-amon (Thebes)": "നോ-ആമോൻ (തീബ്സ്)",
  "Teman / Paran": "തേമാൻ / പാരാൻ",
  "Philistia": "ഫെലിസ്ത്യ ദേശം",
  "Cush": "കൂശ്",
  "Valley of Megiddo": "മെഗിദ്ദോ താഴ്വര",
  "Mount of Beatitudes": "ധന്യവചനങ്ങളുടെ മല",
  "Decapolis": "ദെക്കപ്പൊലി",
  "Emmaus": "എമ്മാവൂസ്",
  "Pool of Bethesda": "ബേഥെസ്ദാ കുളം",
  "Pool of Siloam": "ശിലോഹാം കുളം",
  "Cenchreae": "കെംക്രെയ",
  "Spain": "സ്പെയിൻ",
  "Isthmian Arena": "ഇസ്ത്മിയൻ കായികവേദി",
  "Macedonia": "മക്കെദോന്യ",
  "Troas": "ത്രോവാസ്",
  "Arabia": "അറേബ്യ",
  "Asia Minor": "ഏഷ്യാമൈനർ",
  "Hierapolis": "ഹിയരാപ്പൊലിസ്",
  "Miletus": "മിലേത്തൊസ്",
  "Nicopolis": "നിക്കൊപ്പൊലിസ്",
  "Italy (Greetings from)": "ഇറ്റലി (വന്ദനങ്ങൾ)",
  "Mediterranean Diaspora": "മെഡിറ്ററേനിയൻ പ്രവാസസമൂഹം",
  "Pontus": "പൊന്തൊസ്",
  "Cappadocia": "കപ്പദൊക്യ",
  "Asia": "ആസ്യ",
  "Bithynia": "ബിഥുന്യ",
  "Sodom & Gomorrah": "സൊദോമും ഗൊമോറയും",
  "Thyatira": "തുയഥൈര",
  "Philadelphia": "ഫിലദെൽഫ്യ",

  // Remaining descriptive place strings across 66 books
  "Ur of the Chaldeans": "കൽദായരുടെ ഊർ",
  "Wilderness Sanctuary": "മരുഭൂമിയിലെ വിശുദ്ധമന്ദിരം",
  "Jordan River": "യോർദ്ദാൻ നദി",
  "Jerusalem (City of David)": "യെരൂശലേം (ദാവീദിന്റെ നഗരം)",
  "Jerusalem Temple": "യെരൂശലേം ദേവാലയം",
  "Mount Horeb": "ഹോരേബ് പർവ്വതം",
  "Jerusalem Walls": "യെരൂശലേം മതിലുകൾ",
  "Susa (Shushan) Royal Citadel": "ശൂശൻ രാജകോട്ട",
  "Mount Zion / Jerusalem": "സീയോൻ പർവ്വതം / യെരൂശലേം",
  "Jerusalem Royal Court": "യെരൂശലേം രാജസദസ്സ്",
  "Tahpanhes (Egypt)": "തഹ്ഫനേസ് (ഈജിപ്ത്)",
  "Ruined Jerusalem": "തകർന്ന യെരൂശലേം",
  "Temple Mount": "ദേവാലയ കുന്നു്",
  "Chebar Canal (Babylon)": "ഖേബാർ നദി (ബാബിലോൺ)",
  "New Temple": "പുതിയ ദേവാലയം",
  "Mount Zion": "സീയോൻ പർവ്വതം",
  "Bethlehem Ephrathah": "ബെത്ലഹേം എഫ്രാത്താ",
  "Jerusalem Watchtower": "യെരൂശലേം കാവൽഗോപുരം",
  "Jerusalem (Fish Gate, Second Quarter)": "യെരൂശലേം (മത്സ്യവാതിൽ, രണ്ടാം ഭാഗം)",
  "Second Temple Mount (Jerusalem)": "രണ്ടാം ദേവാലയ കുന്നു് (യെരൂശലേം)",
  "Jerusalem Second Temple": "യെരൂശലേം രണ്ടാം ദേവാലയം",
  "Caesarea Philippi": "കൈസര്യ ഫിലിപ്പി",
  "Sea of Galilee": "ഗലീലക്കടൽ",
  "Cana of Galilee": "ഗലീലയിലെ കാനാ",
  "Sychar (Jacob's Well)": "സുഖാർ (യാക്കോബിന്റെ കിണർ)",
  "Athens (Areopagus)": "അഥേന (അരയോപ്പഗസ്)",
  "Syrian Antioch": "സിറിയൻ അന്ത്യോക്യ",
  "Rome (Prison)": "റോം (കാരാഗൃഹം)",
  "Rome (Praetorian Guard)": "റോം (പ്രിത്തോറിയൻ കാവൽസേന)",
  "Rome (Dungeon)": "റോം (തടവറ)",
  "Mount Sinai vs. Heavenly Zion": "സീനായി പർവ്വതം vs. സ്വർഗ്ഗീയ സീയോൻ",
  "Wilderness Tabernacle": "മരുഭൂമിയിലെ സമാഗമനകൂടാരം",
  "Rome ('Babylon')": "റോം ('ബാബിലോൺ')",
  "Rome / 'Holy Mountain' of Transfiguration": "റോം / രൂപാന്തരീകരണത്തിന്റെ 'വിശുദ്ധ പർവ്വതം'",
  "Ephesus / Roman Asia Minor": "എഫെസൊസ് / റോമൻ ഏഷ്യാമൈനർ",
  "Asia Minor (Ephesus sphere)": "ഏഷ്യാമൈനർ (എഫെസൊസ് മേഖല)",
  "Asia Minor Local House Church": "ഏഷ്യാമൈനറിലെ ഗൃഹസഭ",
  "Egypt & Wilderness": "ഈജിപ്തും മരുഭൂമിയും",
};
