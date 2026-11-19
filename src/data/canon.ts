import type { CanonBook, TranslationMeta } from "../types/bible";

export const CANON_66: CanonBook[] = [
  { id: "GEN", slug: "genesis", testament: "OT", category: "law", chapterCount: 50, nameEn: "Genesis", nameMl: "ഉല്പത്തി", apiName: "genesis" },
  { id: "EXO", slug: "exodus", testament: "OT", category: "law", chapterCount: 40, nameEn: "Exodus", nameMl: "പുറപ്പാട്", apiName: "exodus" },
  { id: "LEV", slug: "leviticus", testament: "OT", category: "law", chapterCount: 27, nameEn: "Leviticus", nameMl: "ലേവ്യപുസ്തകം", apiName: "leviticus" },
  { id: "NUM", slug: "numbers", testament: "OT", category: "law", chapterCount: 36, nameEn: "Numbers", nameMl: "സംഖ്യാപുസ്തകം", apiName: "numbers" },
  { id: "DEU", slug: "deuteronomy", testament: "OT", category: "law", chapterCount: 34, nameEn: "Deuteronomy", nameMl: "ആവർത്തനം", apiName: "deuteronomy" },
  { id: "JOS", slug: "joshua", testament: "OT", category: "historical", chapterCount: 24, nameEn: "Joshua", nameMl: "യോശുവ", apiName: "joshua" },
  { id: "JDG", slug: "judges", testament: "OT", category: "historical", chapterCount: 21, nameEn: "Judges", nameMl: "ന്യായാധിപന്മാർ", apiName: "judges" },
  { id: "RUT", slug: "ruth", testament: "OT", category: "historical", chapterCount: 4, nameEn: "Ruth", nameMl: "രൂത്ത്", apiName: "ruth" },
  { id: "1SA", slug: "1-samuel", testament: "OT", category: "historical", chapterCount: 31, nameEn: "1 Samuel", nameMl: "1 ശമൂവേൽ", apiName: "1+samuel" },
  { id: "2SA", slug: "2-samuel", testament: "OT", category: "historical", chapterCount: 24, nameEn: "2 Samuel", nameMl: "2 ശമൂവേൽ", apiName: "2+samuel" },
  { id: "1KI", slug: "1-kings", testament: "OT", category: "historical", chapterCount: 22, nameEn: "1 Kings", nameMl: "1 രാജാക്കന്മാർ", apiName: "1+kings" },
  { id: "2KI", slug: "2-kings", testament: "OT", category: "historical", chapterCount: 25, nameEn: "2 Kings", nameMl: "2 രാജാക്കന്മാർ", apiName: "2+kings" },
  { id: "1CH", slug: "1-chronicles", testament: "OT", category: "historical", chapterCount: 29, nameEn: "1 Chronicles", nameMl: "1 ദിനവൃത്താന്തം", apiName: "1+chronicles" },
  { id: "2CH", slug: "2-chronicles", testament: "OT", category: "historical", chapterCount: 36, nameEn: "2 Chronicles", nameMl: "2 ദിനവൃത്താന്തം", apiName: "2+chronicles" },
  { id: "EZR", slug: "ezra", testament: "OT", category: "historical", chapterCount: 10, nameEn: "Ezra", nameMl: "എസ്രാ", apiName: "ezra" },
  { id: "NEH", slug: "nehemiah", testament: "OT", category: "historical", chapterCount: 13, nameEn: "Nehemiah", nameMl: "നെഹെമ്യാവു", apiName: "nehemiah" },
  { id: "EST", slug: "esther", testament: "OT", category: "historical", chapterCount: 10, nameEn: "Esther", nameMl: "എസ്ഥേർ", apiName: "esther" },
  { id: "JOB", slug: "job", testament: "OT", category: "poetry_wisdom", chapterCount: 42, nameEn: "Job", nameMl: "ഇയ്യോബ്", apiName: "job" },
  { id: "PSA", slug: "psalms", testament: "OT", category: "poetry_wisdom", chapterCount: 150, nameEn: "Psalms", nameMl: "സങ്കീർത്തനങ്ങൾ", apiName: "psalms" },
  { id: "PRO", slug: "proverbs", testament: "OT", category: "poetry_wisdom", chapterCount: 31, nameEn: "Proverbs", nameMl: "സദൃശവാക്യങ്ങൾ", apiName: "proverbs" },
  { id: "ECC", slug: "ecclesiastes", testament: "OT", category: "poetry_wisdom", chapterCount: 12, nameEn: "Ecclesiastes", nameMl: "സഭാപ്രസംഗി", apiName: "ecclesiastes" },
  { id: "SNG", slug: "song-of-solomon", testament: "OT", category: "poetry_wisdom", chapterCount: 8, nameEn: "Song of Solomon", nameMl: "ഉത്തമഗീതം", apiName: "song+of+solomon" },
  { id: "ISA", slug: "isaiah", testament: "OT", category: "major_prophets", chapterCount: 66, nameEn: "Isaiah", nameMl: "യെശയ്യാവു", apiName: "isaiah" },
  { id: "JER", slug: "jeremiah", testament: "OT", category: "major_prophets", chapterCount: 52, nameEn: "Jeremiah", nameMl: "യിരെമ്യാവു", apiName: "jeremiah" },
  { id: "LAM", slug: "lamentations", testament: "OT", category: "major_prophets", chapterCount: 5, nameEn: "Lamentations", nameMl: "വിലാപങ്ങൾ", apiName: "lamentations" },
  { id: "EZK", slug: "ezekiel", testament: "OT", category: "major_prophets", chapterCount: 48, nameEn: "Ezekiel", nameMl: "യെഹെസ്കേൽ", apiName: "ezekiel" },
  { id: "DAN", slug: "daniel", testament: "OT", category: "major_prophets", chapterCount: 12, nameEn: "Daniel", nameMl: "ദാനീയേൽ", apiName: "daniel" },
  { id: "HOS", slug: "hosea", testament: "OT", category: "minor_prophets", chapterCount: 14, nameEn: "Hosea", nameMl: "ഹോശേയ", apiName: "hosea" },
  { id: "JOL", slug: "joel", testament: "OT", category: "minor_prophets", chapterCount: 3, nameEn: "Joel", nameMl: "യോവേൽ", apiName: "joel" },
  { id: "AMO", slug: "amos", testament: "OT", category: "minor_prophets", chapterCount: 9, nameEn: "Amos", nameMl: "ആമോസ്", apiName: "amos" },
  { id: "OBA", slug: "obadiah", testament: "OT", category: "minor_prophets", chapterCount: 1, nameEn: "Obadiah", nameMl: "ഓബദ്യാവു", apiName: "obadiah" },
  { id: "JON", slug: "jonah", testament: "OT", category: "minor_prophets", chapterCount: 4, nameEn: "Jonah", nameMl: "യോനാ", apiName: "jonah" },
  { id: "MIC", slug: "micah", testament: "OT", category: "minor_prophets", chapterCount: 7, nameEn: "Micah", nameMl: "മീഖാ", apiName: "micah" },
  { id: "NAM", slug: "nahum", testament: "OT", category: "minor_prophets", chapterCount: 3, nameEn: "Nahum", nameMl: "നഹൂം", apiName: "nahum" },
  { id: "HAB", slug: "habakkuk", testament: "OT", category: "minor_prophets", chapterCount: 3, nameEn: "Habakkuk", nameMl: "ഹബക്കൂക്", apiName: "habakkuk" },
  { id: "ZEP", slug: "zephaniah", testament: "OT", category: "minor_prophets", chapterCount: 3, nameEn: "Zephaniah", nameMl: "സെഫന്യാവു", apiName: "zephaniah" },
  { id: "HAG", slug: "haggai", testament: "OT", category: "minor_prophets", chapterCount: 2, nameEn: "Haggai", nameMl: "ഹഗ്ഗായി", apiName: "haggai" },
  { id: "ZEC", slug: "zechariah", testament: "OT", category: "minor_prophets", chapterCount: 14, nameEn: "Zechariah", nameMl: "സെഖര്യാവു", apiName: "zechariah" },
  { id: "MAL", slug: "malachi", testament: "OT", category: "minor_prophets", chapterCount: 4, nameEn: "Malachi", nameMl: "മലാഖി", apiName: "malachi" },
  { id: "MAT", slug: "matthew", testament: "NT", category: "gospels", chapterCount: 28, nameEn: "Matthew", nameMl: "മത്തായി", apiName: "matthew" },
  { id: "MRK", slug: "mark", testament: "NT", category: "gospels", chapterCount: 16, nameEn: "Mark", nameMl: "മർക്കൊസ്", apiName: "mark" },
  { id: "LUK", slug: "luke", testament: "NT", category: "gospels", chapterCount: 24, nameEn: "Luke", nameMl: "ലൂക്കൊസ്", apiName: "luke" },
  { id: "JHN", slug: "john", testament: "NT", category: "gospels", chapterCount: 21, nameEn: "John", nameMl: "യോഹന്നാൻ", apiName: "john" },
  { id: "ACT", slug: "acts", testament: "NT", category: "acts", chapterCount: 28, nameEn: "Acts", nameMl: "പ്രവൃത്തികൾ", apiName: "acts" },
  { id: "ROM", slug: "romans", testament: "NT", category: "pauline_epistles", chapterCount: 16, nameEn: "Romans", nameMl: "റോമർ", apiName: "romans" },
  { id: "1CO", slug: "1-corinthians", testament: "NT", category: "pauline_epistles", chapterCount: 16, nameEn: "1 Corinthians", nameMl: "1 കൊരിന്ത്യർ", apiName: "1+corinthians" },
  { id: "2CO", slug: "2-corinthians", testament: "NT", category: "pauline_epistles", chapterCount: 13, nameEn: "2 Corinthians", nameMl: "2 കൊരിന്ത്യർ", apiName: "2+corinthians" },
  { id: "GAL", slug: "galatians", testament: "NT", category: "pauline_epistles", chapterCount: 6, nameEn: "Galatians", nameMl: "ഗലാത്യർ", apiName: "galatians" },
  { id: "EPH", slug: "ephesians", testament: "NT", category: "pauline_epistles", chapterCount: 6, nameEn: "Ephesians", nameMl: "എഫെസ്യർ", apiName: "ephesians" },
  { id: "PHP", slug: "philippians", testament: "NT", category: "pauline_epistles", chapterCount: 4, nameEn: "Philippians", nameMl: "ഫിലിപ്പിയർ", apiName: "philippians" },
  { id: "COL", slug: "colossians", testament: "NT", category: "pauline_epistles", chapterCount: 4, nameEn: "Colossians", nameMl: "കൊലൊസ്സ്യർ", apiName: "colossians" },
  { id: "1TH", slug: "1-thessalonians", testament: "NT", category: "pauline_epistles", chapterCount: 5, nameEn: "1 Thessalonians", nameMl: "1 തെസ്സലൊനീക്യർ", apiName: "1+thessalonians" },
  { id: "2TH", slug: "2-thessalonians", testament: "NT", category: "pauline_epistles", chapterCount: 3, nameEn: "2 Thessalonians", nameMl: "2 തെസ്സലൊനീക്യർ", apiName: "2+thessalonians" },
  { id: "1TI", slug: "1-timothy", testament: "NT", category: "pauline_epistles", chapterCount: 6, nameEn: "1 Timothy", nameMl: "1 തിമൊഥെയൊസ്", apiName: "1+timothy" },
  { id: "2TI", slug: "2-timothy", testament: "NT", category: "pauline_epistles", chapterCount: 4, nameEn: "2 Timothy", nameMl: "2 തിമൊഥെയൊസ്", apiName: "2+timothy" },
  { id: "TIT", slug: "titus", testament: "NT", category: "pauline_epistles", chapterCount: 3, nameEn: "Titus", nameMl: "തീത്തൊസ്", apiName: "titus" },
  { id: "PHM", slug: "philemon", testament: "NT", category: "pauline_epistles", chapterCount: 1, nameEn: "Philemon", nameMl: "ഫിലേമോൻ", apiName: "philemon" },
  { id: "HEB", slug: "hebrews", testament: "NT", category: "general_epistles", chapterCount: 13, nameEn: "Hebrews", nameMl: "എബ്രായർ", apiName: "hebrews" },
  { id: "JAS", slug: "james", testament: "NT", category: "general_epistles", chapterCount: 5, nameEn: "James", nameMl: "യാക്കോബ്", apiName: "james" },
  { id: "1PE", slug: "1-peter", testament: "NT", category: "general_epistles", chapterCount: 5, nameEn: "1 Peter", nameMl: "1 പത്രൊസ്", apiName: "1+peter" },
  { id: "2PE", slug: "2-peter", testament: "NT", category: "general_epistles", chapterCount: 3, nameEn: "2 Peter", nameMl: "2 പത്രൊസ്", apiName: "2+peter" },
  { id: "1JN", slug: "1-john", testament: "NT", category: "general_epistles", chapterCount: 5, nameEn: "1 John", nameMl: "1 യോഹന്നാൻ", apiName: "1+john" },
  { id: "2JN", slug: "2-john", testament: "NT", category: "general_epistles", chapterCount: 1, nameEn: "2 John", nameMl: "2 യോഹന്നാൻ", apiName: "2+john" },
  { id: "3JN", slug: "3-john", testament: "NT", category: "general_epistles", chapterCount: 1, nameEn: "3 John", nameMl: "3 യോഹന്നാൻ", apiName: "3+john" },
  { id: "JUD", slug: "jude", testament: "NT", category: "general_epistles", chapterCount: 1, nameEn: "Jude", nameMl: "യൂദാ", apiName: "jude" },
  { id: "REV", slug: "revelation", testament: "NT", category: "revelation", chapterCount: 22, nameEn: "Revelation", nameMl: "വെളിപ്പാട്", apiName: "revelation" },
];

export const TRANSLATIONS: TranslationMeta[] = [
  {
    id: "en-web",
    code: "WEB",
    languageCode: "en",
    fullName: "World English Bible",
    nativeName: "World English Bible (WEB)",
    licenseType: "Public Domain",
    copyrightNotice: "World English Bible (WEB). Dedicated to the Public Domain.",
  },
  {
    id: "en-kjv",
    code: "KJV",
    languageCode: "en",
    fullName: "King James Version (1769)",
    nativeName: "King James Version (KJV)",
    licenseType: "Public Domain",
    copyrightNotice: "King James Version (Authorized 1769 Edition). Public Domain.",
  },
  {
    id: "en-nkjv",
    code: "NKJV",
    languageCode: "en",
    fullName: "New King James Version",
    nativeName: "New King James Version (NKJV)",
    licenseType: "Copyrighted (API.Bible / Local Pack)",
    copyrightNotice:
      "Scripture taken from the New King James Version®. Copyright © 1982 by Thomas Nelson. Requires licensed API_BIBLE_KEY or user-imported JSON.",
    requiresLicenseOrImport: true,
  },
  {
    id: "en-msg",
    code: "MSG",
    languageCode: "en",
    fullName: "The Message",
    nativeName: "The Message (MSG)",
    licenseType: "Copyrighted (API.Bible / Local Pack)",
    copyrightNotice:
      "Scripture taken from THE MESSAGE. Copyright © 1993, 2002, 2018 by Eugene H. Peterson (NavPress). Requires licensed API_BIBLE_KEY or user-imported JSON.",
    requiresLicenseOrImport: true,
  },
  {
    id: "ml-irvmal",
    code: "IRVMAL",
    languageCode: "ml",
    fullName: "Indian Revised Version — Malayalam (IRVMAL)",
    nativeName: "ഇന്ത്യൻ റിവൈസ്ഡ് വേർഷൻ (IRVMAL)",
    licenseType: "CC BY-SA 4.0",
    copyrightNotice:
      "Malayalam Indian Revised Version (IRVMAL). © Bridge Connectivity Solutions Pvt. Ltd. Licensed under CC BY-SA 4.0.",
  },
  {
    id: "ml-ovbsi",
    code: "MALOVBSI",
    languageCode: "ml",
    fullName: "Malayalam Old Version — Bible Society of India (MALOVBSI)",
    nativeName: "മലയാളം സത്യവേദപുസ്തകം — BSI (MALOVBSI)",
    licenseType: "Copyrighted (BSI / API.Bible / Local Pack)",
    copyrightNotice:
      "Malayalam Old Version (MALOVBSI). © Bible Society of India. Requires licensed API_BIBLE_KEY or user-imported JSON.",
    requiresLicenseOrImport: true,
  },
  {
    id: "ml-sat",
    code: "ML-1910",
    languageCode: "ml",
    fullName: "Malayalam Satyavedapusthakam (1910 Open Edition)",
    nativeName: "സത്യവേദപുസ്തകം (1910 Open Edition)",
    licenseType: "CC BY-SA / Public Domain",
    copyrightNotice:
      "Malayalam Bible (Satyavedapusthakam 1910 Contemporary Orthography). Open / Public Domain heritage text.",
  },
];

export function findBookBySlugOrQuery(input: string): CanonBook | undefined {
  const clean = input.trim().toLowerCase();
  return CANON_66.find(
    (b) =>
      b.slug === clean ||
      b.id.toLowerCase() === clean ||
      b.nameEn.toLowerCase() === clean ||
      b.nameMl === input.trim() ||
      b.nameEn.toLowerCase().startsWith(clean)
  );
}
