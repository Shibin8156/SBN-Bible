import type { VerseEntry } from "../types/bible";

/**
 * Verified Public Domain Scripture corpus (World English Bible & Malayalam Satyavedapusthakam 1910)
 * for instant offline-capable reading and parallel EN+ML comparison.
 * Additional chapters in all 66 books load dynamically from public-domain APIs or user-imported USFM/JSON.
 */
export const CURATED_CHAPTERS: Record<string, VerseEntry[]> = {
  // JOHN 4 (World English Bible - Public Domain)
  "en-web:JHN:4": [
    { verse: 1, verseKey: "JHN.4.1", sectionHeading: "Jesus and the Samaritan Woman", text: "Therefore when the Lord knew that the Pharisees had heard that Jesus was making and baptizing more disciples than John" },
    { verse: 2, verseKey: "JHN.4.2", text: "(although Jesus himself didn't baptize, but his disciples)," },
    { verse: 3, verseKey: "JHN.4.3", text: "he left Judea, and departed into Galilee." },
    { verse: 4, verseKey: "JHN.4.4", text: "He needed to pass through Samaria." },
    { verse: 5, verseKey: "JHN.4.5", text: "So he came to a city of Samaria, called Sychar, near the parcel of ground that Jacob gave to his son, Joseph." },
    { verse: 6, verseKey: "JHN.4.6", text: "Jacob's well was there. Jesus therefore, being tired from his journey, sat down by the well. It was about the sixth hour." },
    { verse: 7, verseKey: "JHN.4.7", text: "A woman of Samaria came to draw water. Jesus said to her, \"Give me a drink.\"" },
    { verse: 8, verseKey: "JHN.4.8", text: "For his disciples had gone away into the city to buy food." },
    { verse: 9, verseKey: "JHN.4.9", text: "The Samaritan woman therefore said to him, \"How is it that you, being a Jew, ask for a drink from me, a Samaritan woman?\" (For Jews have no dealings with Samaritans.)" },
    { verse: 10, verseKey: "JHN.4.10", text: "Jesus answered her, \"If you knew the gift of God, and who it is who says to you, 'Give me a drink,' you would have asked him, and he would have given you living water.\"" },
    { verse: 11, verseKey: "JHN.4.11", text: "The woman said to him, \"Sir, you have nothing to draw with, and the well is deep. So where do you get that living water?" },
    { verse: 12, verseKey: "JHN.4.12", text: "Are you greater than our father, Jacob, who gave us the well, and drank from it himself, as did his children, and his livestock?\"" },
    { verse: 13, verseKey: "JHN.4.13", text: "Jesus answered her, \"Everyone who drinks of this water will thirst again," },
    { verse: 14, verseKey: "JHN.4.14", text: "but whoever drinks of the water that I will give him will never thirst again; but the water that I will give him will become in him a well of water springing up to eternal life.\"" },
    { verse: 15, verseKey: "JHN.4.15", text: "The woman said to him, \"Sir, give me this water, so that I don't get thirsty, neither come all the way here to draw.\"" },
    { verse: 16, verseKey: "JHN.4.16", text: "Jesus said to her, \"Go, call your husband, and come here.\"" },
    { verse: 17, verseKey: "JHN.4.17", text: "The woman answered, \"I have no husband.\" Jesus said to her, \"You said well, 'I have no husband,'" },
    { verse: 18, verseKey: "JHN.4.18", text: "for you have had five husbands; and he whom you now have is not your husband. This you have said truly.\"" },
    { verse: 19, verseKey: "JHN.4.19", text: "The woman said to him, \"Sir, I perceive that you are a prophet." },
    { verse: 20, verseKey: "JHN.4.20", text: "Our fathers worshiped in this mountain, and you Jews say that in Jerusalem is the place where people ought to worship.\"" },
    { verse: 21, verseKey: "JHN.4.21", text: "Jesus said to her, \"Woman, believe me, the hour comes, when neither in this mountain, nor in Jerusalem, will you worship the Father." },
    { verse: 22, verseKey: "JHN.4.22", text: "You worship that which you don't know. We worship that which we know; for salvation is from the Jews." },
    { verse: 23, verseKey: "JHN.4.23", text: "But the hour comes, and now is, when the true worshipers will worship the Father in spirit and truth, for the Father seeks such to be his worshipers." },
    { verse: 24, verseKey: "JHN.4.24", text: "God is spirit, and those who worship him must worship in spirit and truth.\"" },
    { verse: 25, verseKey: "JHN.4.25", text: "The woman said to him, \"I know that Messiah comes, he who is called Christ. When he has come, he will declare to us all things.\"" },
    { verse: 26, verseKey: "JHN.4.26", text: "Jesus said to her, \"I am he, the one who speaks to you.\"" }
  ],

  // JOHN 4 (Malayalam Satyavedapusthakam 1910 - Public Domain)
  "ml-sat:JHN:4": [
    { verse: 4, verseKey: "JHN.4.4", sectionHeading: "യേശുവും ശമര്യാസ്ത്രീയും", text: "അവൻ ശമര്യയിൽകൂടി കടന്നുപോകേണ്ടിവന്നു." },
    { verse: 5, verseKey: "JHN.4.5", text: "അങ്ങനെ അവൻ യാക്കോബ് തന്റെ പുത്രനായ യോസേഫിന്നു കൊടുത്ത നിലത്തിന്നു സമീപമുള്ള സുഖാർ എന്ന ശമര്യപട്ടണത്തിൽ എത്തി." },
    { verse: 6, verseKey: "JHN.4.6", text: "അവിടെ യാക്കോബിന്റെ കിണർ ഉണ്ടായിരുന്നു; യേശു വഴിനടന്നു ക്ഷീണിച്ചിട്ടു കിണറ്റിൻ കരയിൽ ഇരുന്നു; അപ്പോൾ ഏകദേശം ആറാം മണി നേരമായിരുന്നു." },
    { verse: 7, verseKey: "JHN.4.7", text: "വെള്ളം കോരുവാൻ ഒരു ശമര്യാസ്ത്രീ വന്നു; യേശു അവളോടു: എനിക്കു കുടിപ്പാൻ തരിക എന്നു പറഞ്ഞു." },
    { verse: 8, verseKey: "JHN.4.8", text: "അവന്റെ ശിഷ്യന്മാർ ഭക്ഷണം കൊള്ളുവാൻ പട്ടണത്തിൽ പോയിരുന്നു." },
    { verse: 9, verseKey: "JHN.4.9", text: "ശമര്യാസ്ത്രീ അവനോടു: നീ യെഹൂദൻ ആയിരിക്കെ ശമര്യാസ്ത്രീയായ എന്നോടു കുടിപ്പാൻ ചോദിക്കുന്നതു എങ്ങനെ എന്നു പറഞ്ഞു; യെഹൂദന്മാർക്കു ശമര്യരോടു സമ്പർക്കമില്ലല്ലോ." },
    { verse: 10, verseKey: "JHN.4.10", text: "യേശു അവളോടു: നീ ദൈവത്തിന്റെ ദാനവും നിന്നോടു കുടിപ്പാൻ ചോദിക്കുന്നവൻ ആർ എന്നും അറിഞ്ഞു എങ്കിൽ നീ അവനോടു ചോദിക്കയും അവൻ നിനക്കു ജീവനുള്ള വെള്ളം തരികയും ചെയ്യുമായിരുന്നു എന്നു ഉത്തരം പറഞ്ഞു." },
    { verse: 13, verseKey: "JHN.4.13", text: "യേശു അവളോടു: ഈ വെള്ളം കുടിക്കുന്നവന്നു എല്ലാം പിന്നെയും ദാഹിക്കും;" },
    { verse: 14, verseKey: "JHN.4.14", text: "ഞാൻ കൊടുക്കുന്ന വെള്ളം കുടിക്കുന്നവന്നോ ഒരുനാളും ദാഹിക്കയില്ല; ഞാൻ കൊടുക്കുന്ന വെള്ളം അവനിൽ നിത്യജീവങ്കലേക്കു പൊങ്ങിവരുന്ന നീരുറവായി തീരും എന്നു ഉത്തരം പറഞ്ഞു." },
    { verse: 23, verseKey: "JHN.4.23", text: "സത്യനമസ്കാരികൾ പിതാവിനെ ആത്മാവിലും സത്യത്തിലും നമസ്കരിക്കുന്ന നാഴിക വരുന്നു; ഇപ്പോൾ വന്നുമിരിക്കുന്നു. തനിക്കു അങ്ങനെയുള്ള നമസ്കാരികളെ തന്നേ പിതാവു അന്വേഷിക്കുന്നു." },
    { verse: 24, verseKey: "JHN.4.24", text: "ദൈവം ആത്മാവു ആകുന്നു; അവനെ നമസ്കരിക്കുന്നവർ ആത്മാവിലും സത്യത്തിലും നമസ്കരിക്കേണം എന്നു പറഞ്ഞു." },
    { verse: 25, verseKey: "JHN.4.25", text: "സ്ത്രീ അവനോടു: ക്രിസ്തു എന്ന മശീഹാ വരുന്നു എന്നു ഞാൻ അറിയുന്നു; അവൻ വരുമ്പോൾ സകലവും ഞങ്ങളോടു അറിയിക്കും എന്നു പറഞ്ഞു." },
    { verse: 26, verseKey: "JHN.4.26", text: "യേശു അവളോടു: നിന്നോടു സംസാരിക്കുന്ന ഞാൻ തന്നേ അവൻ എന്നു പറഞ്ഞു." }
  ],

  // PSALM 23 (WEB + Malayalam 1910)
  "en-web:PSA:23": [
    { verse: 1, verseKey: "PSA.23.1", sectionHeading: "The Lord Is My Shepherd", text: "Yahweh is my shepherd: I shall lack nothing." },
    { verse: 2, verseKey: "PSA.23.2", text: "He makes me lie down in green pastures. He leads me beside still waters." },
    { verse: 3, verseKey: "PSA.23.3", text: "He restores my soul. He guides me in the paths of righteousness for his name's sake." },
    { verse: 4, verseKey: "PSA.23.4", text: "Even though I walk through the valley of the shadow of death, I will fear no evil, for you are with me. Your rod and your staff, they comfort me." },
    { verse: 5, verseKey: "PSA.23.5", text: "You prepare a table before me in the presence of my enemies. You anoint my head with oil. My cup runs over." },
    { verse: 6, verseKey: "PSA.23.6", text: "Surely goodness and loving kindness shall follow me all the days of my life, and I will dwell in Yahweh's house forever." }
  ],
  "ml-sat:PSA:23": [
    { verse: 1, verseKey: "PSA.23.1", sectionHeading: "യഹോവ എന്റെ ഇടയൻ", text: "യഹോവ എന്റെ ഇടയൻ ആകുന്നു; എനിക്കു മുട്ടുണ്ടാകയില്ല." },
    { verse: 2, verseKey: "PSA.23.2", text: "പച്ചയായ പുല്പുറങ്ങളിൽ അവൻ എന്നെ കിടത്തുന്നു; സ്വസ്ഥതയുള്ള വെള്ളത്തിന്നരികത്തേക്കു അവൻ എന്നെ നടത്തുന്നു." },
    { verse: 3, verseKey: "PSA.23.3", text: "അവൻ എന്റെ പ്രാണനെ തണുപ്പിക്കുന്നു; തന്റെ നാമം നിമിത്തം എന്നെ നീതിയുടെ പാതകളിൽ നടത്തുന്നു." },
    { verse: 4, verseKey: "PSA.23.4", text: "കൂരിരുൾ താഴ്വരയിൽകൂടി നടന്നാലും ഞാൻ ഒരു അനർത്ഥവും ഭയപ്പെടുകയില്ല; നീ എന്നോടുകൂടെ ഇരിക്കുന്നുവല്ലോ; നിന്റെ വടിയും കോലും എന്നെ ആശ്വസിപ്പിക്കുന്നു." },
    { verse: 5, verseKey: "PSA.23.5", text: "എന്റെ ശത്രുക്കൾ കാൺകെ നീ എനിക്കു ഒരു മേശ ഒരുക്കുന്നു; എന്റെ തലയെ എണ്ണകൊണ്ടു അഭിഷേകം ചെയ്യുന്നു; എന്റെ പാനപാത്രം നിറഞ്ഞു കവിയുന്നു." },
    { verse: 6, verseKey: "PSA.23.6", text: "നന്മയും കരുണയും എന്റെ ആയുഷ്കാലമൊക്കെയും എന്നെ പിന്തുടരും; ഞാൻ യഹോവയുടെ ആലയത്തിൽ ദീർഘകാലം വസിക്കും." }
  ],

  // GENESIS 1:1-5
  "en-web:GEN:1": [
    { verse: 1, verseKey: "GEN.1.1", sectionHeading: "The Creation", text: "In the beginning, God created the heavens and the earth." },
    { verse: 2, verseKey: "GEN.1.2", text: "The earth was formless and empty. Darkness was on the surface of the deep and God's Spirit was hovering over the surface of the waters." },
    { verse: 3, verseKey: "GEN.1.3", text: "God said, \"Let there be light,\" and there was light." },
    { verse: 4, verseKey: "GEN.1.4", text: "God saw the light, and saw that it was good. God divided the light from the darkness." },
    { verse: 5, verseKey: "GEN.1.5", text: "God called the light \"day\", and the darkness he called \"night\". There was evening and there was morning, the first day." }
  ],
  "ml-sat:GEN:1": [
    { verse: 1, verseKey: "GEN.1.1", sectionHeading: "സൃഷ്ടി", text: "ആദിയിൽ ദൈവം ആകാശവും ഭൂമിയും സൃഷ്ടിച്ചു." },
    { verse: 2, verseKey: "GEN.1.2", text: "ഭൂമി പാഴായും ശൂന്യമായും ഇരുന്നു; ആഴത്തിന്മീതെ ഇരുൾ ഉണ്ടായിരുന്നു; ദൈവത്തിന്റെ ആത്മാവു വെള്ളത്തിന്മീതെ പരിവർത്തിച്ചുകൊണ്ടിരുന്നു." },
    { verse: 3, verseKey: "GEN.1.3", text: "വെളിച്ചം ഉണ്ടാകട്ടെ എന്നു ദൈവം കല്പിച്ചു; വെളിച്ചം ഉണ്ടായി." },
    { verse: 4, verseKey: "GEN.1.4", text: "വെളിച്ചം നല്ലതു എന്നു ദൈവം കണ്ടു; ദൈവം വെളിച്ചവും ഇരുളും തമ്മിൽ വേർപിരിച്ചു." },
    { verse: 5, verseKey: "GEN.1.5", text: "ദൈവം വെളിച്ചത്തിന്നു പകൽ എന്നും ഇരുളിന്നു രാത്രി എന്നും പേരിട്ടു. സന്ധ്യയായി ഉഷസ്സുമായി, ഒന്നാം ദിവസം." }
  ],

  // JOHN 1:1-14
  "en-web:JHN:1": [
    { verse: 1, verseKey: "JHN.1.1", sectionHeading: "The Word Became Flesh", text: "In the beginning was the Word, and the Word was with God, and the Word was God." },
    { verse: 2, verseKey: "JHN.1.2", text: "The same was in the beginning with God." },
    { verse: 3, verseKey: "JHN.1.3", text: "All things were made through him. Without him, nothing was made that has been made." },
    { verse: 4, verseKey: "JHN.1.4", text: "In him was life, and the life was the light of men." },
    { verse: 5, verseKey: "JHN.1.5", text: "The light shines in the darkness, and the darkness hasn't overcome it." },
    { verse: 14, verseKey: "JHN.1.14", text: "The Word became flesh, and lived among us. We saw his glory, such glory as of the one and only Son of the Father, full of grace and truth." }
  ],
  "ml-sat:JHN:1": [
    { verse: 1, verseKey: "JHN.1.1", sectionHeading: "വചനം ജഡമായിത്തീർന്നു", text: "ആദിയിൽ വചനം ഉണ്ടായിരുന്നു; വചനം ദൈവത്തോടുകൂടെ ആയിരുന്നു; വചനം ദൈവം ആയിരുന്നു." },
    { verse: 2, verseKey: "JHN.1.2", text: "അവൻ ആദിയിൽ ദൈവത്തോടുകൂടെ ആയിരുന്നു." },
    { verse: 3, verseKey: "JHN.1.3", text: "സകലവും അവൻ മുഖാന്തരം ഉളവായി; ഉളവായതു ഒന്നും അവനെ കൂടാതെ ഉളവായതല്ല." },
    { verse: 4, verseKey: "JHN.1.4", text: "അവനിൽ ജീവൻ ഉണ്ടായിരുന്നു; ജീവൻ മനുഷ്യരുടെ വെളിച്ചമായിരുന്നു." },
    { verse: 5, verseKey: "JHN.1.5", text: "വെളിച്ചം ഇരുളിൽ പ്രകാശിക്കുന്നു; ഇരുളോ അതിനെ പിടിച്ചടക്കിയില്ല." },
    { verse: 14, verseKey: "JHN.1.14", text: "വചനം ജഡമായി തീർന്നു, കൃപയും സത്യവും നിറഞ്ഞവനായി നമ്മുടെ ഇടയിൽ പാർത്തു. ഞങ്ങൾ അവന്റെ തേജസ്സു പിതാവിൽനിന്നു ഏകജാതനായവന്റെ തേജസ്സായി കണ്ടു." }
  ],

  // JOHN 3:16-17
  "en-web:JHN:3": [
    { verse: 16, verseKey: "JHN.3.16", sectionHeading: "God So Loved the World", text: "For God so loved the world, that he gave his one and only Son, that whoever believes in him should not perish, but have eternal life." },
    { verse: 17, verseKey: "JHN.3.17", text: "For God didn't send his Son into the world to judge the world, but that the world should be saved through him." }
  ],
  "ml-sat:JHN:3": [
    { verse: 16, verseKey: "JHN.3.16", sectionHeading: "ദൈവം ലോകത്തെ സ്നേഹിച്ചു", text: "തന്റെ ഏകജാതനായ പുത്രനിൽ വിശ്വസിക്കുന്ന ഏവനും നശിച്ചുപോകാതെ നിത്യജീവൻ പ്രാപിക്കേണ്ടതിന്നു ദൈവം അവനെ നല്കുവാൻ തക്കവണ്ണം ലോകത്തെ സ്നേഹിച്ചു." },
    { verse: 17, verseKey: "JHN.3.17", text: "ദൈവം തന്റെ പുത്രനെ ലോകത്തിൽ അയച്ചതു ലോകത്തെ വിധിപ്പാനല്ല, ലോകം അവനാൽ രക്ഷിക്കപ്പെടുവാനത്രേ." }
  ],

  // 1 CORINTHIANS 13
  "en-web:1CO:13": [
    { verse: 1, verseKey: "1CO.13.1", sectionHeading: "The Way of Love", text: "If I speak with the languages of men and of angels, but don't have love, I have become sounding brass, or a clanging cymbal." },
    { verse: 2, verseKey: "1CO.13.2", text: "If I have the gift of prophecy, and know all mysteries and all knowledge; and if I have all faith, so as to remove mountains, but don't have love, I am nothing." },
    { verse: 3, verseKey: "1CO.13.3", text: "If I dole out all my goods to feed the poor, and if I give my body to be burned, but don't have love, it profits me nothing." },
    { verse: 4, verseKey: "1CO.13.4", text: "Love is patient and is kind; love doesn't envy. Love doesn't brag, is not proud," },
    { verse: 5, verseKey: "1CO.13.5", text: "doesn't behave itself inappropriately, doesn't seek its own way, is not provoked, takes no account of evil;" },
    { verse: 6, verseKey: "1CO.13.6", text: "doesn't rejoice in unrighteousness, but rejoices with the truth;" },
    { verse: 7, verseKey: "1CO.13.7", text: "bears all things, believes all things, hopes all things, endures all things." },
    { verse: 8, verseKey: "1CO.13.8", text: "Love never fails. But where there are prophecies, they will be done away with. Where there are various languages, they will cease. Where there is knowledge, it will be done away with." },
    { verse: 13, verseKey: "1CO.13.13", text: "But now faith, hope, and love remain—these three. The greatest of these is love." }
  ],
  "ml-sat:1CO:13": [
    { verse: 1, verseKey: "1CO.13.1", sectionHeading: "സ്നേഹത്തിന്റെ ഉൽകൃഷ്ടത", text: "ഞാൻ മനുഷ്യരുടെയും ദൂതന്മാരുടെയും ഭാഷകളിൽ സംസാരിച്ചാലും എനിക്കു സ്നേഹമില്ല എങ്കിൽ ഞാൻ മുഴങ്ങുന്ന ചെമ്പോ ചിലമ്പുന്ന കൈത്താളമോ അത്രേ." },
    { verse: 4, verseKey: "1CO.13.4", text: "സ്നേഹം ദീർഘക്ഷമയും ദയയുമുള്ളതു; സ്നേഹം സ്പർദ്ധിക്കുന്നില്ല; സ്നേഹം നിഗളിക്കുന്നില്ല, ചീർക്കുന്നില്ല;" },
    { verse: 5, verseKey: "1CO.13.5", text: "അയോഗ്യമായി നടക്കുന്നില്ല, സ്വാർത്ഥം അന്വേഷിക്കുന്നില്ല, ദ്വേഷ്യപ്പെടുന്നില്ല, ദോഷം കണക്കിടുന്നില്ല;" },
    { verse: 6, verseKey: "1CO.13.6", text: "അനീതിയിൽ സന്തോഷിക്കാതെ സത്യത്തിൽ സന്തോഷിക്കുന്നു." },
    { verse: 7, verseKey: "1CO.13.7", text: "എല്ലാം പൊറുക്കുന്നു, എല്ലാം വിശ്വസിക്കുന്നു, എല്ലാം പ്രത്യാശിക്കുന്നു, എല്ലാം സഹിക്കുന്നു." },
    { verse: 8, verseKey: "1CO.13.8", text: "സ്നേഹം ഒരുനാളും ഒഴിഞ്ഞുപോകയില്ല. പ്രവചനങ്ങൾ എങ്കിലോ നീങ്ങിപ്പോകും; ഭാഷകൾ എങ്കിലോ നിന്നുപോകും; ജ്ഞാനം എങ്കിലോ നീങ്ങിപ്പോകും." },
    { verse: 13, verseKey: "1CO.13.13", text: "ആകയാൽ വിശ്വാസം, പ്രത്യാശ, സ്നേഹം ഈ മൂന്നും നിലനിൽക്കുന്നു; ഇവയിൽ വലിയതോ സ്നേഹം തന്നേ." }
  ],

  // ROMANS 8:28, 38-39
  "en-web:ROM:8": [
    { verse: 28, verseKey: "ROM.8.28", sectionHeading: "More Than Conquerors", text: "We know that all things work together for good for those who love God, for those who are called according to his purpose." },
    { verse: 38, verseKey: "ROM.8.38", text: "For I am persuaded that neither death, nor life, nor angels, nor principalities, nor things present, nor things to come, nor powers," },
    { verse: 39, verseKey: "ROM.8.39", text: "nor height, nor depth, nor any other created thing will be able to separate us from God's love which is in Christ Jesus our Lord." }
  ],
  "ml-sat:ROM:8": [
    { verse: 28, verseKey: "ROM.8.28", sectionHeading: "നാം പൂർണ്ണജയം പ്രാപിക്കുന്നു", text: "എന്നാൽ ദൈവത്തെ സ്നേഹിക്കുന്നവർക്കു, നിർണ്ണയപ്രകാരം വിളിക്കപ്പെട്ടവർക്കു തന്നേ, സകലവും നന്മെക്കായി കൂടി വ്യാപരിക്കുന്നു എന്നു നാം അറിയുന്നു." },
    { verse: 38, verseKey: "ROM.8.38", text: "മരണത്തിന്നോ ജീവന്നോ ദൂതന്മാർക്കോ വാഴ്ചകൾക്കോ ഇപ്പോഴുള്ളതിന്നോ വരുവാനുള്ളതിന്നോ" },
    { verse: 39, verseKey: "ROM.8.39", text: "ഉയരത്തിന്നോ ആഴത്തിന്നോ മറ്റു യാതൊരു സൃഷ്ടിക്കോ നമ്മുടെ കർത്താവായ ക്രിസ്തുയേശുവിലുള്ള ദൈവസ്നേഹത്തിൽ നിന്നു നമ്മെ വേർപിരിപ്പാൻ കഴിയുകയില്ല എന്നു ഞാൻ ഉറച്ചിരിക്കുന്നു." }
  ]
};
