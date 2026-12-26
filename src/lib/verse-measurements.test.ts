import test from "node:test";
import assert from "node:assert/strict";
import { findVerseMeasurements } from "./verse-measurements";
import {
  findVerseEntities,
  parseStudyLinksMode,
  tokenizeVerseWithStudyMode,
} from "./verse-entities";

test("Psalms 25:5 does not falsely match cubit or any measurement", () => {
  const mlIrv =
    "അങ്ങേയുടെ സത്യത്തിൽ എന്നെ നടത്തി പഠിപ്പിക്കേണമേ; അവിടുന്ന് എന്‍റെ രക്ഷയുടെ ദൈവമാകുന്നുവല്ലോ; ദിവസം മുഴുവൻ ഞാൻ അങ്ങേയ്ക്കായി കാത്തിരിക്കുന്നു.";
  const mlWp =
    "നിന്റെ സത്യത്തിൽ എന്നെ നടത്തി എന്നെ പഠിപ്പിക്കേണമേ; നീ എന്റെ രക്ഷയുടെ ദൈവമാകുന്നുവല്ലോ; ദിവസം മുഴുവനും ഞാൻ നിങ്കൽ പ്രത്യാശവെക്കുന്നു.";
  const en =
    "Guide me in your truth, and teach me, for you are the God of my salvation. I wait for you all day long.";

  assert.deepEqual(findVerseMeasurements(mlIrv), []);
  assert.deepEqual(findVerseMeasurements(mlWp), []);
  assert.deepEqual(findVerseMeasurements(en), []);
});

test("common-cubit rejects homographs and unrelated words starting with മുഴ", () => {
  const falseSamples = [
    "ദിവസം മുഴുവൻ ഞാൻ കാത്തിരിക്കുന്നു.",
    "ഭൂമി മുഴുവനും കർത്താവിന്റെതാണ്.",
    "പെരുവെള്ളത്തിന്റെ മുഴക്കം പോലെ",
    "കാഹളം മുഴങ്ങുന്നു.",
    "ആഴത്തിൽ മുഴുകി.",
    "അവൻ മുഴങ്കാൽ മടക്കി പ്രാർത്ഥിച്ചു.",
    "കുരുട്, ചതവ്, മുറിവ്, മുഴ, ചൊറി",
    "പരിചകളുടെ തടിച്ച മുഴകളോടുകൂടി",
    "മുഴുശക്തിയോടെ സ്നേഹിക്കുക",
  ];
  for (const sample of falseSamples) {
    assert.deepEqual(
      findVerseMeasurements(sample).map((m) => m.id),
      [],
      `Expected no measurement in: ${sample}`
    );
  }
});

test("common-cubit and royal-cubit match genuine cubit references", () => {
  assert.deepEqual(
    findVerseMeasurements("പെട്ടകത്തിന്റെ നീളം മുന്നൂറു മുഴം ആയിരിക്കണം.").map((m) => m.id),
    ["common-cubit"]
  );
  assert.deepEqual(
    findVerseMeasurements("അവൻ ആറു മുഴവും ഒരു ചാണും ഉയരമുള്ളവൻ ആയിരുന്നു.").map((m) => m.id),
    ["common-cubit", "span"]
  );
  assert.deepEqual(
    findVerseMeasurements("മുഴം ഒന്നിന് ഒരു മുഴവും നാലു വിരലും").map((m) => m.id),
    ["common-cubit", "royal-cubit"]
  );
  assert.deepEqual(
    findVerseMeasurements("The ark shall be 300 cubits long, 50 cubits wide.").map((m) => m.id),
    ["common-cubit", "common-cubit"]
  );
  assert.deepEqual(
    findVerseMeasurements("each cubit being a cubit and a handbreadth").map((m) => m.id),
    ["common-cubit", "royal-cubit"]
  );
});

test("fathom rejects movement/change/bosom words and matches Acts 27:28", () => {
  const falseSamples = [
    "അവൻ അവിടെനിന്ന് മാറിപ്പോയി.",
    "വസ്ത്രങ്ങൾക്ക് മാറ്റം സംഭവിച്ചു.",
    "അവന് മാറ്റമില്ല.",
    "ചുങ്കക്കാരൻ മാറത്തടിച്ചു പ്രാർത്ഥിച്ചു.",
    "അവന്റെ മാറിടത്തിൽ ചാരിയിരുന്നു.",
  ];
  for (const sample of falseSamples) {
    assert.deepEqual(
      findVerseMeasurements(sample).map((m) => m.id),
      [],
      `Expected no measurement in: ${sample}`
    );
  }
  const acts2728 =
    "അവർ ഈയം ഇട്ടു ഇരുപതു മാറെന്ന് കണ്ടു; കുറച്ച് അപ്പുറം പോയിട്ട് വീണ്ടും ഈയം ഇട്ടു പതിനഞ്ചു മാറെന്ന് കണ്ടു.";
  assert.deepEqual(
    findVerseMeasurements(acts2728).map((m) => m.id),
    ["fathom", "fathom"]
  );
});

test("span, hin, seah, cab, log, handbreadth, stadion reject Malayalam false positives", () => {
  const falseCases: Array<[string, string]> = [
    ["span vs dung (ചാണകം)", "അതിന്റെ തോലും ചാണകവും തീയിട്ട് ചുടണം."],
    ["hin vs vile (ഹീനമായ)", "അവൻ ഹീനപ്രവൃത്തികളാലും ഹീനമായതും ചെയ്തു."],
    ["seah vs Mount Seir (സേയീർ)", "അവർ സേയീർപർവ്വതത്തിൽ താമസിച്ചു."],
    ["cab vs Cabul (കാബൂൽ)", "അത് കാബൂൽ വരെ എത്തി."],
    ["log vs Lod / Lo-debar (ലോദ്)", "ലോദിലും ലോദെബാരിലും താമസിച്ചവർ."],
    ["handbreadth vs handwriting (കൈപ്പടയിൽതന്നെ)", "എന്റെ സ്വന്തം കൈപ്പടയിൽതന്നെ എഴുതിയിരിക്കുന്നു."],
    ["handbreadth vs 24 fingers (ഇരുപത്തിനാലു വിരൽ)", "അവന് ഇരുപത്തിനാലു വിരൽ ഉണ്ടായിരുന്നു."],
    ["stadion vs hour (നാഴിക)", "ആ നാഴികയിൽത്തന്നെ സൗഖ്യമായി. ഒരു നാഴികപോലും ഉണർന്നിരിക്കാൻ കഴിഞ്ഞില്ല."],
    ["drachma vs silver shekels (EN)", "They weighed out thirty pieces of silver for his wages."],
    ["drachma vs silver shekels (ML)", "അവർ അവന് മുപ്പതു വെള്ളിക്കാശ് തൂക്കിക്കൊടുത്തു."],
    ["denarius vs Dinah (ദീനാ)", "യാക്കോബിന്റെ മകളായ ദീനാ പുറപ്പെട്ടു പോയി."],
  ];
  for (const [label, sample] of falseCases) {
    assert.deepEqual(
      findVerseMeasurements(sample),
      [],
      `False positive for ${label}: ${sample}`
    );
  }
  // Luke 19:13 "പത്തുറാത്തൽ വെള്ളി" is a Greek mina, not a Roman pound.
  assert.deepEqual(
    findVerseMeasurements("അവൻ പത്തു ദാസന്മാരെ വിളിച്ചു അവർക്ക് പത്തുറാത്തൽ വെള്ളി കൊടുത്തു.").map((m) => m.id),
    ["mina-weight"]
  );
});

test("genuine Malayalam & English measurements still match cleanly", () => {
  assert.deepEqual(
    findVerseMeasurements("ശേക്കെലിന് ഒരു സെയാ ഗോതമ്പുമാവും").map((m) => m.id),
    ["shekel-weight", "seah"]
  );
  assert.deepEqual(
    findVerseMeasurements("കാൽകബ് പ്രാക്കാഷ്ഠത്തിന് അഞ്ചു വെള്ളിക്കാശും").map((m) => m.id),
    ["cab"]
  );
  assert.deepEqual(
    findVerseMeasurements("ചാണുകൊണ്ട് ആകാശത്തിന്റെ പരിമാണമെടുക്കുകയും").map((m) => m.id),
    ["span"]
  );
  assert.deepEqual(
    findVerseMeasurements("എണ്ണ ഒരു ഹീൻ കൊണ്ടുവരണം.").map((m) => m.id),
    ["hin"]
  );
  assert.deepEqual(
    findVerseMeasurements("ഇതാ, അവിടുന്ന് എന്റെ നാളുകൾ നാലുവിരൽ നീളമാക്കിയിരിക്കുന്നു").map((m) => m.id),
    ["handbreadth"]
  );
  assert.deepEqual(
    findVerseMeasurements("ബേഥാന്യ യെരൂശലേമിനരികെ ഏകദേശം പതിനഞ്ചു നാഴിക ദൂരത്തായിരുന്നു.").map((m) => m.id),
    ["stadion"]
  );
  assert.deepEqual(
    findVerseMeasurements("ഒരു സ്ത്രീക്ക് പത്തു ദ്രഹ്മ ഉണ്ട്").map((m) => m.id),
    ["drachma"]
  );
  assert.deepEqual(
    findVerseMeasurements("അപ്പോൾ മറിയ സ്വച്ഛജടാമാംസിതൈലം ഒരു റാത്തൽ എടുത്തു").map((m) => m.id),
    ["roman-pound"]
  );
});

test("entity rules reject Jonathan/Jonadab->Jonah, Annas/Hanniel->Hannah, Susi/Susanna->Susa, Ezrahite->Ezra, son of Ur->Ur", () => {
  assert.deepEqual(findVerseEntities("യോനാഥാനും യോനാദാബും ശൗലിന്റെ അടുക്കൽ വന്നു."), []);
  assert.deepEqual(findVerseEntities("അവർ അവനെ മഹാപുരോഹിതനായ ഹന്നാവിന്റെ അടുക്കൽ കൊണ്ടുപോയി."), []);
  assert.deepEqual(findVerseEntities("മനശ്ശെഗോത്രത്തിൽ സൂസിയുടെ മകൻ ഗദ്ദി."), []);
  assert.deepEqual(findVerseEntities("ഹസർ-സൂസീമിലും ശൂശന്നയും ഉണ്ടായിരുന്നു."), []);
  assert.deepEqual(findVerseEntities("എസ്രാഹ്യനായ ഏഥാൻ."), []);
  assert.deepEqual(findVerseEntities("Eliphal the son of Ur"), []);

  // Positive checks
  assert.deepEqual(
    findVerseEntities("യോനായ്ക്ക് യഹോവയുടെ വചനം ഉണ്ടായി.").map((e) => e.id),
    ["jonah"]
  );
  assert.deepEqual(
    findVerseEntities("ഹന്നാ യഹോവയോട് പ്രാർത്ഥിച്ചു.").map((e) => e.id),
    ["hannah"]
  );
  assert.deepEqual(
    findVerseEntities("ശൂശൻ രാജധാനിയിൽവച്ച്").map((e) => e.id),
    ["susa"]
  );
  assert.deepEqual(
    findVerseEntities("എസ്രാപുരോഹിതൻ നിയമം വായിച്ചു.").map((e) => e.id),
    ["ezra"]
  );
  assert.deepEqual(
    findVerseEntities("Abram came out of Ur of the Chaldees.").map((e) => e.id),
    ["abraham", "ur"]
  );
});

test("Malayalam Unicode normalizer preserves exact original slice offsets across ZWJ/ZWNJ/archaic vowels", () => {
  const withZwj = "ദാവീദി\u0d28\u0d4d\u200d\u0d31\u0d46 അപ്പനായ യിശായി";
  const m1 = findVerseEntities(withZwj);
  assert.equal(m1.length, 1);
  assert.equal(m1[0].id, "david");
  assert.equal(withZwj.slice(m1[0].start, m1[0].end), "ദാവീദി\u0d28\u0d4d\u200d\u0d31\u0d46");

  // Archaic ൌ and short ൊ from Sathyavedapusthakam (WP)
  const wpPaul = "അപ്പ\u0d47\u0d3eൾ പ\u0d4cലൊസ് എന്നും പേരുള്ള ശ\u0d4cൽ";
  const m2 = findVerseEntities(wpPaul, { bookId: "ACT", chapter: 13, verse: 9 });
  assert.deepEqual(
    m2.map((e) => e.id),
    ["paul"]
  );
  assert.equal(wpPaul.slice(m2[0].start, m2[0].end), "പ\u0d4cലൊസ്");
});

test("measurement context rules exclude Bathsheba/Bath-shua/Gera and match denarius, stater, sabbath-journey, omer, mina", () => {
  // Bathsheba & Bath-shua must never match liquid bath
  assert.deepEqual(
    findVerseMeasurements("ഊരീയാവിന്റെ ഭാര്യയുമായ ബത്ത്-ശേബ എന്ന സ്ത്രീയാണ്.", {
      bookId: "2SA",
      chapter: 11,
      verse: 3,
    }),
    []
  );
  assert.deepEqual(
    findVerseMeasurements("അമ്മീയേലിന്റെ മകളായ ബത്ത്-ശൂവ പ്രസവിച്ച ശിമേയാ", {
      bookId: "1CH",
      chapter: 3,
      verse: 5,
    }),
    []
  );
  // Genuine liquid bath still matches
  assert.deepEqual(
    findVerseMeasurements("ഒരു ബത്ത് എണ്ണ").map((m) => m.id),
    ["bath"]
  );

  // Gera (Benjaminite man) must not match gerah weight; Exo 30:13 must match
  assert.deepEqual(
    findVerseMeasurements("ബെന്യാമീന്റെ പുത്രന്മാർ: ബേല, ബേഖെർ, അശ്ബേൽ, ഗേരാ", {
      bookId: "GEN",
      chapter: 46,
      verse: 21,
    }),
    []
  );
  assert.deepEqual(
    findVerseMeasurements("ശേക്കൽ എന്നത് ഇരുപതു ഗേരാ.", {
      bookId: "EXO",
      chapter: 30,
      verse: 13,
    }).map((m) => m.id),
    ["shekel-weight", "gerah"]
  );

  // NT denarius vs OT silver shekels
  assert.deepEqual(
    findVerseMeasurements("തനിക്കു നൂറു വെള്ളിക്കാശ് കടമ്പെട്ട ഒരു കൂട്ടുദാസനെ", {
      bookId: "MAT",
      chapter: 18,
      verse: 28,
    }).map((m) => m.id),
    ["denarius"]
  );
  assert.deepEqual(
    findVerseMeasurements("ഇരുനൂറ് പണത്തിന് അപ്പം മതിയാകയില്ല", {
      bookId: "JHN",
      chapter: 6,
      verse: 7,
    }).map((m) => m.id),
    ["denarius"]
  );
  assert.deepEqual(
    findVerseMeasurements("അവർ അവന് മുപ്പതു വെള്ളിക്കാശ് തൂക്കിക്കൊടുത്തു.", {
      bookId: "MAT",
      chapter: 26,
      verse: 15,
    }),
    []
  );

  // Stater, sabbath-journey, night-watches (morning watch), omer (Exo 16), mina (Ezk 45:12 & Luk 19:20)
  assert.deepEqual(
    findVerseMeasurements("ഒരു ചതുർദ്രഹ്മപ്പണം കാണും", {
      bookId: "MAT",
      chapter: 17,
      verse: 27,
    }).map((m) => m.id),
    ["stater"]
  );
  assert.deepEqual(
    findVerseMeasurements("ഒരു ശബ്ബത്ത് ദിവസത്തെ വഴിദൂരമുള്ള ഒലിവുമലവിട്ട്", {
      bookId: "ACT",
      chapter: 1,
      verse: 12,
    }).map((m) => m.id),
    ["sabbath-journey"]
  );
  assert.deepEqual(
    findVerseMeasurements("പ്രഭാതയാമത്തിൽ യഹോവ അഗ്നിമേഘസ്തംഭത്തിൽനിന്ന്", {
      bookId: "EXO",
      chapter: 14,
      verse: 24,
    }).map((m) => m.id),
    ["night-watches"]
  );
  assert.deepEqual(
    findVerseMeasurements("ഒരാൾക്ക് ഇടങ്ങഴിവീതം പെറുക്കിക്കൊള്ളേണം", {
      bookId: "EXO",
      chapter: 16,
      verse: 16,
    }).map((m) => m.id),
    ["omer"]
  );
  assert.deepEqual(
    findVerseMeasurements("കർത്താവേ, ഇതാ നിന്റെ റാത്തൽ; ഞാൻ അത് ഒരു തൂവാലയിൽ പൊതിഞ്ഞു വെച്ചിരുന്നു.", {
      bookId: "LUK",
      chapter: 19,
      verse: 20,
    }).map((m) => m.id),
    ["mina-weight"]
  );
});

test("entity context rules eliminate homonym false positives across OT & NT", () => {
  // Jeshua (OT) vs Jesus (NT)
  assert.deepEqual(
    findVerseEntities("യേശുവ, നെഹെമ്യാവ്, സെരായാവ്", { bookId: "EZR", chapter: 2, verse: 2 }).map((e) => e.id),
    ["nehemiah"]
  );
  assert.deepEqual(
    findVerseEntities("യേശുവേ, ദാവീദിന്റെ പുത്രാ, എന്നോട് കരുണ തോന്നേണമേ!", {
      bookId: "LUK",
      chapter: 18,
      verse: 38,
    }).map((e) => e.id),
    ["jesus", "david"]
  );

  // Pathros (OT) vs Apostle Peter (NT)
  assert.deepEqual(
    findVerseEntities("മിസ്രയീമിൽനിന്നും പത്രോസിൽനിന്നും", { bookId: "ISA", chapter: 11, verse: 11 }),
    []
  );
  assert.deepEqual(
    findVerseEntities("പത്രോസ് അവരോട് പറഞ്ഞു.", { bookId: "ACT", chapter: 2, verse: 38 }).map((e) => e.id),
    ["peter"]
  );

  // Seraphim & Serah vs Sarah
  assert.deepEqual(
    findVerseEntities("സാറാഫുകൾ അവിടുത്തെ ചുറ്റും നിന്നു", { bookId: "ISA", chapter: 6, verse: 2 }),
    []
  );
  assert.deepEqual(
    findVerseEntities("ആശേരിന്റെ പുത്രിക്ക് സാറാ എന്നു പേർ.", { bookId: "NUM", chapter: 26, verse: 46 }),
    []
  );

  // Caesarea Philippi (ML reversed word order) vs Caesarea Maritima
  assert.deepEqual(
    findVerseEntities("യേശു ഫിലിപ്പിന്റെ കൈസര്യയുടെ പ്രദേശത്ത് എത്തിയശേഷം", {
      bookId: "MAT",
      chapter: 16,
      verse: 13,
    }).map((e) => e.id),
    ["jesus", "caesarea-philippi"]
  );

  // John the Baptist (EN "Baptizer" + bare context) vs Apostle John
  assert.deepEqual(
    findVerseEntities("In those days, John the Baptizer came preaching.", {
      bookId: "MAT",
      chapter: 3,
      verse: 1,
    }).map((e) => e.id),
    ["john-the-baptist"]
  );
  assert.deepEqual(
    findVerseEntities("There came a man, sent from God, whose name was John.", {
      bookId: "JHN",
      chapter: 1,
      verse: 6,
    }).map((e) => e.id),
    ["john-the-baptist"]
  );
  assert.deepEqual(
    findVerseEntities("യോഹന്നാൻ വന്നു മരുഭൂമിയിൽ സ്നാനം കഴിപ്പിച്ചു.", {
      bookId: "MRK",
      chapter: 1,
      verse: 4,
    }).map((e) => e.id),
    ["john-the-baptist"]
  );
  assert.deepEqual(
    findVerseEntities("യേശു യോഹന്നാനേക്കാൾ അധികം ആളുകളെ ശിഷ്യന്മാരാക്കി", {
      bookId: "JHN",
      chapter: 4,
      verse: 1,
    }).map((e) => e.id),
    ["jesus", "john-the-baptist"]
  );

  // Mary of Bethany vs Mary Magdalene vs Mary (mother of Jesus)
  assert.deepEqual(
    findVerseEntities("Mary, Martha, and Lazarus lived in Bethany.", {
      bookId: "JHN",
      chapter: 11,
      verse: 1,
    }).map((e) => e.id),
    ["mary-of-bethany", "martha", "lazarus", "bethany"]
  );
  assert.deepEqual(
    findVerseEntities("Jesus said to her, 'Mary!' She turned to him.", {
      bookId: "JHN",
      chapter: 20,
      verse: 16,
    }).map((e) => e.id),
    ["jesus", "mary-magdalene"]
  );

  // Amoz (father of Isaiah), Jeshaiah, city of Adam, Stephanas, Anna, Jehezkel, Carmel in Judah, Psalm Selah
  assert.deepEqual(
    findVerseEntities("ആമോസിന്റെ മകനായ യെശയ്യാവിന്റെ അടുക്കൽ", { bookId: "2KI", chapter: 19, verse: 2 }).map(
      (e) => e.id
    ),
    ["isaiah"]
  );
  assert.deepEqual(
    findVerseEntities("യെദൂഥൂനിന്റെ മകൻ യെശയ്യാവ്", { bookId: "1CH", chapter: 25, verse: 3 }),
    []
  );
  assert.deepEqual(
    findVerseEntities("സാരെഥാന് സമീപത്തുള്ള ആദാംപട്ടണത്തിന്നരികെ", { bookId: "JOS", chapter: 3, verse: 16 }),
    []
  );
  assert.deepEqual(
    findVerseEntities("സ്തെഫാനൊസിന്റെ ഭവനക്കാരെയും ഞാൻ സ്നാനം കഴിപ്പിച്ചു", {
      bookId: "1CO",
      chapter: 1,
      verse: 16,
    }),
    []
  );
  assert.deepEqual(
    findVerseEntities("ഫനൂവേലിന്റെ മകളായ ഹന്നാ എന്നൊരു പ്രവാചകി", { bookId: "LUK", chapter: 2, verse: 36 }),
    []
  );
  assert.deepEqual(
    findVerseEntities("ഇരുപതാമത്തേത് യെഹെസ്കേലിനും", { bookId: "1CH", chapter: 24, verse: 16 }),
    []
  );
  assert.deepEqual(
    findVerseEntities("കർമ്മേലിൽ വ്യാപാരിയായ ഒരു മാവോന്യൻ", { bookId: "1SA", chapter: 25, verse: 2 }),
    []
  );
  assert.deepEqual(
    findVerseEntities("There is no help for him in God. Selah.", { bookId: "PSA", chapter: 3, verse: 2 }),
    []
  );
});

test("newly mapped Malayalam variants and encyclopedia characters/places match cleanly", () => {
  assert.deepEqual(
    findVerseEntities("ഹെരോദാരാജാവിന്റെ കാലത്ത് യേശു യെഹൂദ്യയിലെ ബേത്ത്-ലേഹേമിൽ ജനിച്ചു.").map((e) => e.id),
    ["jesus", "bethlehem"]
  );
  assert.deepEqual(
    findVerseEntities("യേശു ഗലീലക്കടല്പുറത്ത് നടക്കുമ്പോൾ").map((e) => e.id),
    ["jesus", "sea-of-galilee"]
  );
  assert.deepEqual(
    findVerseEntities("തെസ്സലോനീക്യയിൽ എത്തി").map((e) => e.id),
    ["thessalonica"]
  );
  assert.deepEqual(
    findVerseEntities("അബ്രാം ശെഖേം എന്ന സ്ഥലംവരെയും സഞ്ചരിച്ചു.").map((e) => e.id),
    ["abraham", "sychar"]
  );
  assert.deepEqual(
    findVerseEntities("ശമര്യസ്ത്രീ വെള്ളംകോരുവാൻ വന്നു").map((e) => e.id),
    ["samaritan-woman"]
  );
  assert.deepEqual(
    findVerseEntities("മൽക്കീസേദെക്ക്, റിബെക്കാ, മിര്യാം, ശിംശോൻ, ബോവസ്, യോശീയാവ്, നിക്കോദെമോസ്, പ്രിസ്ക").map(
      (e) => e.id
    ),
    ["melchizedek", "rebekah", "miriam", "samson", "boaz", "josiah", "nicodemus", "priscilla"]
  );
  assert.deepEqual(
    findVerseEntities("ശീലോവിൽ, യോർദ്ദാനരികെ, താബോർപർവ്വതത്തിൽ, മെഗിദ്ദോവെള്ളത്തിനരികെ, യോപ്പയിൽ, എമ്മവുസ്സ്, ബെരോവയ്ക്ക്, കൊലൊസ്സ്യപട്ടണത്തിലുള്ള, സ്മുർന്നയിലെ").map(
      (e) => e.id
    ),
    ["shiloh", "jordan-river", "mount-tabor", "megiddo", "joppa", "emmaus", "beroea", "colossae", "smyrna"]
  );
  assert.deepEqual(
    findVerseEntities("സോർരാജാവായ ഹൂരാം ദാവീദിന്റെ അടുക്കൽ", { bookId: "2SA", chapter: 5, verse: 11 }).map(
      (e) => e.id
    ),
    ["tyre", "david"]
  );
  assert.deepEqual(
    findVerseEntities("സേല പട്ടണം യുദ്ധം ചെയ്തു പിടിച്ച്", { bookId: "2KI", chapter: 14, verse: 7 }).map((e) => e.id),
    ["petra-sela"]
  );
  assert.deepEqual(
    findVerseEntities("എസ്ഥേറിന് രാജസന്നിധിയിൽ ചെല്ലുവാൻ", { bookId: "EST", chapter: 2, verse: 15 }).map((e) => e.id),
    ["esther"]
  );
  assert.deepEqual(
    findVerseEntities("തേരഹ് ഹാരാനിൽവച്ചു മരിച്ചു.", { bookId: "GEN", chapter: 11, verse: 32 }).map((e) => e.id),
    ["haran"]
  );
});

test("parseStudyLinksMode defaults safely to first", () => {
  assert.equal(parseStudyLinksMode("first"), "first");
  assert.equal(parseStudyLinksMode("all"), "all");
  assert.equal(parseStudyLinksMode("off"), "off");
  assert.equal(parseStudyLinksMode(null), "first");
  assert.equal(parseStudyLinksMode("unknown"), "first");
});

test("tokenizeVerseWithStudyMode underlines each entity only on first chapter mention in first mode", () => {
  const verses = [
    { verse: 1, text: "യേശു യോഹന്നാനേക്കാൾ അധികം ആളുകളെ ശിഷ്യന്മാരാക്കി" },
    { verse: 2, text: "എന്നാൽ യേശു തന്നെയല്ല, അവന്റെ ശിഷ്യന്മാരായിരുന്നു സ്നാനം കഴിപ്പിച്ചത്" },
    { verse: 4, text: "യേശു ശമര്യയിൽകൂടി പോകേണ്ടതായിരുന്നു." },
  ];

  // "first" mode: Jesus only in v1, John the Baptist only in v1, Samaria only in v4
  const seenFirst = new Set<string>();
  const firstModeEntities = verses.map((v) =>
    tokenizeVerseWithStudyMode(v.text, { bookId: "JHN", chapter: 4, verse: v.verse }, "first", seenFirst)
      .filter((t) => t.type === "entity")
      .map((t) => `${t.kind}:${t.id}`)
  );
  assert.deepEqual(firstModeEntities, [
    ["character:jesus", "character:john-the-baptist"],
    [],
    ["place:samaria-city"],
  ]);

  // Repeated mention inside v2 collapses cleanly into plain text without dropping characters
  const seenMerge = new Set<string>(["character:jesus"]);
  const mergedTokens = tokenizeVerseWithStudyMode(
    verses[1].text,
    { bookId: "JHN", chapter: 4, verse: 2 },
    "first",
    seenMerge
  );
  assert.deepEqual(mergedTokens, [{ type: "text", text: verses[1].text }]);

  // "all" mode: Jesus appears in all 3 verses
  const allModeEntities = verses.map((v) =>
    tokenizeVerseWithStudyMode(v.text, { bookId: "JHN", chapter: 4, verse: v.verse }, "all")
      .filter((t) => t.type === "entity")
      .map((t) => `${t.kind}:${t.id}`)
  );
  assert.deepEqual(allModeEntities, [
    ["character:jesus", "character:john-the-baptist"],
    ["character:jesus"],
    ["character:jesus", "place:samaria-city"],
  ]);

  // "off" mode: zero inline study links
  const offTokens = tokenizeVerseWithStudyMode(
    verses[0].text,
    { bookId: "JHN", chapter: 4, verse: 1 },
    "off",
    new Set<string>()
  );
  assert.deepEqual(offTokens, [{ type: "text", text: verses[0].text }]);
});
