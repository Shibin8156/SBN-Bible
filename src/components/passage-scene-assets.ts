import judeContendFaithImg from "../assets/images/jude_contend_faith_1796722100876.jpg";
import judeAncientWarningsImg from "../assets/images/jude_ancient_warnings_1796722104093.jpg";
import judeWanderingStarsImg from "../assets/images/jude_wandering_stars_1796722102263.jpg";
import judeEnochGloryImg from "../assets/images/jude_enoch_glory_1796722101828.jpg";
import judeMercyDoxologyImg from "../assets/images/jude_mercy_doxology_1796722102974.jpg";
import type { PassageSceneImageKey } from "../lib/passage-scenes";

export const PASSAGE_SCENE_ASSET_URLS: Record<PassageSceneImageKey, string> = {
  "jude-1-contend-faith": judeContendFaithImg,
  "jude-1-ancient-warnings": judeAncientWarningsImg,
  "jude-1-wandering-stars": judeWanderingStarsImg,
  "jude-1-enoch-glory": judeEnochGloryImg,
  "jude-1-mercy-doxology": judeMercyDoxologyImg,
};

export function getPassageSceneImageUrl(imageKey: PassageSceneImageKey): string {
  return PASSAGE_SCENE_ASSET_URLS[imageKey];
}
