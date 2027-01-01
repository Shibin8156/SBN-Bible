import charKingDavidImg from "../assets/images/char_king_david_harp_1794761048316.jpg";
import charGalileeFishermanImg from "../assets/images/char_galilee_fisherman_1794761048550.jpg";
import heroScrollManuscriptImg from "../assets/images/hero_scroll_manuscript_1794744524575.jpg";
import placeSinaiWildernessImg from "../assets/images/place_sinai_wilderness_1794761051278.jpg";
import placeJerusalemCourtyardImg from "../assets/images/place_jerusalem_courtyard_1794744525484.jpg";
import placeSeaGalileeImg from "../assets/images/place_sea_galilee_1794761050377.jpg";
import placeEphesusMediterraneanImg from "../assets/images/place_ephesus_mediterranean_1794761050834.jpg";
import patternCovenantScrollImg from "../assets/images/pattern_covenant_scroll_1794939188746.jpg";
import wallpaperOliveSanctuaryImg from "../assets/images/verse_wallpaper_olive_sanctuary_1794923876521.jpg";
import artifactDeadSeaJarImg from "../assets/images/artifact_dead_sea_jar_1794744526341.jpg";
import reconstructionSecondTempleImg from "../assets/images/reconstruction_second_temple_1794744526292.jpg";

export interface HomeHighlightCharacter {
  id: string;
  nameEn: string;
  nameMl: string;
  imageUrl: string;
}

export interface HomeHighlightPlace {
  id: string;
  ancientNameEn: string;
  ancientNameMl: string;
  imageUrl: string;
}

export interface HomeHighlightPattern {
  id: string;
  titleEn: string;
  titleMl: string;
  imageUrl: string;
}

export interface HomeHighlightGalleryPlate {
  id: string;
  titleEn: string;
  titleMl: string;
  imageUrl: string;
}

export const HOME_FEATURED_CHARACTERS: HomeHighlightCharacter[] = [
  {
    id: "david",
    nameEn: "King David",
    nameMl: "ദാവീദ് രാജാവ്",
    imageUrl: charKingDavidImg,
  },
  {
    id: "samaritan-woman",
    nameEn: "The Samaritan Woman",
    nameMl: "ശമര്യാസ്ത്രീ",
    imageUrl: charGalileeFishermanImg,
  },
  {
    id: "paul",
    nameEn: "Apostle Paul",
    nameMl: "പൗലോസ് അപ്പൊസ്തലൻ",
    imageUrl: heroScrollManuscriptImg,
  },
  {
    id: "moses",
    nameEn: "Moses",
    nameMl: "മോശെ",
    imageUrl: placeSinaiWildernessImg,
  },
];

export const HOME_FEATURED_PLACES: HomeHighlightPlace[] = [
  {
    id: "jerusalem",
    ancientNameEn: "Jerusalem",
    ancientNameMl: "യെരൂശലേം",
    imageUrl: placeJerusalemCourtyardImg,
  },
  {
    id: "capernaum",
    ancientNameEn: "Capernaum",
    ancientNameMl: "കഫർന്നഹൂം",
    imageUrl: placeSeaGalileeImg,
  },
  {
    id: "ephesus",
    ancientNameEn: "Ephesus",
    ancientNameMl: "എഫെസൊസ്",
    imageUrl: placeEphesusMediterraneanImg,
  },
  {
    id: "sinai",
    ancientNameEn: "Mount Sinai (Traditional Jebel Musa)",
    ancientNameMl: "സീനായി പർവ്വതം",
    imageUrl: placeSinaiWildernessImg,
  },
];

export const HOME_FEATURED_PATTERNS: HomeHighlightPattern[] = [
  {
    id: "num-40",
    titleEn: "The Number 40: Testing, Waiting, Preparation & Transition",
    titleMl: "40 എന്ന സംഖ്യ: പരീക്ഷണം, കാത്തിരിപ്പ്, ഒരുക്കം, മാറ്റം",
    imageUrl: patternCovenantScrollImg,
  },
  {
    id: "symbol-water",
    titleEn: "Water in Scripture: Chaos, Judgment, Cleansing & Living Spirit",
    titleMl: "തിരുവെഴുത്തിലെ വെള്ളം: ശുദ്ധീകരണവും ജീവജലവും",
    imageUrl: placeSeaGalileeImg,
  },
  {
    id: "hidden-eden-new-jerusalem",
    titleEn: "From the Garden of Eden to the New Jerusalem",
    titleMl: "ഏദെൻ തോട്ടം മുതൽ പുതിയ യെരൂശലേം വരെ",
    imageUrl: wallpaperOliveSanctuaryImg,
  },
  {
    id: "hidden-bronze-serpent",
    titleEn: "The Bronze Serpent Standard & John 3:14: 'Look and Live'",
    titleMl: "താമ്രസർപ്പവും യോഹന്നാൻ 3:14-ഉം: 'നോക്കി ജീവിക്കുക'",
    imageUrl: reconstructionSecondTempleImg,
  },
];

export const HOME_FEATURED_GALLERY: HomeHighlightGalleryPlate[] = [
  {
    id: "plate-1",
    titleEn: "Scroll & Bound Codex Tradition",
    titleMl: "ചുരുളുകളും പുരാതന ബൈബിൾ കൈയെഴുത്തുപ്രതികളും",
    imageUrl: heroScrollManuscriptImg,
  },
  {
    id: "plate-2",
    titleEn: "Jerusalem Limestone Steps & Olive Courtyard",
    titleMl: "യെരൂശലേമിലെ കല്പടവുകളും ഒലിവ് മരവും",
    imageUrl: placeJerusalemCourtyardImg,
  },
  {
    id: "plate-3",
    titleEn: "Judean Scroll Jar & Herodian Oil Lamp",
    titleMl: "യഹൂദ മൺഭരണിയും ഹെരോദ്യൻ വിളക്കും",
    imageUrl: artifactDeadSeaJarImg,
  },
  {
    id: "plate-4",
    titleEn: "Second Temple Complex (Herodian Expansion)",
    titleMl: "രണ്ടാം യെരൂശലേം ആലയ സമുച്ചയം (പുനർനിർമ്മാണ ചിത്രം)",
    imageUrl: reconstructionSecondTempleImg,
  },
];
