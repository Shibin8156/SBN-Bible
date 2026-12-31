import "./atlas.css";
import {
  Award,
  BookOpen,
  ChevronDown, ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  GitBranch,
  Image as ImageIcon,
  Languages,
  Landmark,
  Layers,
  MapPin,
  Search,
  Shuffle,
  Users,
} from "lucide-react";
import type { ExploreSection, Locale } from "../../types/bible";
import {
  formatExploreModuleCount,
  type ExploreArchiveCounts,
} from "../../lib/explore-hub";

import archiveHeroImg from "../../assets/images/explore_archive_hero_1798279225107.jpg";
import constellationScrollsImg from "../../assets/images/explore_constellation_scrolls_1798279224916.jpg";
import geographyCompassImg from "../../assets/images/explore_geography_compass_1798279227633.jpg";
import timelineAstrolabeImg from "../../assets/images/explore_timeline_astrolabe_1798279225736.jpg";
import covenantScrollImg from "../../assets/images/pattern_covenant_scroll_1794939188746.jpg";
import kingDavidHarpImg from "../../assets/images/char_king_david_harp_1794761048316.jpg";
import romanEpistleImg from "../../assets/images/explore_roman_epistle_1795367767822.jpg";
import passoverTableImg from "../../assets/images/topic_passover_table_1794939188635.jpg";
import secondTempleImg from "../../assets/images/reconstruction_second_temple_1794744526292.jpg";
import qumranCavesImg from "../../assets/images/gallery_dead_sea_qumran_1794945019031.jpg";
import synagogueBimahImg from "../../assets/images/explore_synagogue_bimah_1795367767739.jpg";

interface ExploreHeroShowcaseProps {
  locale: Locale;
  title: string;
  sectionTabs: Array<{ id: ExploreSection; label: string }>;
  activeSection: ExploreSection;
  onChangeSection: (section: ExploreSection) => void;
  onJumpToWorkspace: () => void;
  onSurpriseBook: () => void;
  counts: ExploreArchiveCounts;
}

const SECTION_ICONS: Record<ExploreSection, typeof BookOpen> = {
  books: BookOpen,
  patterns: Layers,
  characters: Users,
  places: MapPin,
  languages: Languages,
  crossrefs: GitBranch,
  timeline: Clock,
  topics: Landmark,
  visuals: ImageIcon,
  quizzes: Award,
  search: Search,
};

const SECTION_IMAGES: Record<ExploreSection, string> = {
  books: archiveHeroImg,
  patterns: covenantScrollImg,
  languages: constellationScrollsImg,
  places: geographyCompassImg,
  timeline: timelineAstrolabeImg,
  characters: kingDavidHarpImg,
  crossrefs: romanEpistleImg,
  topics: passoverTableImg,
  visuals: secondTempleImg,
  quizzes: synagogueBimahImg,
  search: qumranCavesImg,
};

export function ExploreHeroShowcase({
  locale,
  title,
  sectionTabs,
  activeSection,
  onChangeSection,
  onJumpToWorkspace,
  onSurpriseBook,
  counts,
}: ExploreHeroShowcaseProps) {
  const isMl = locale === "ml";
  const name = sectionTabs.find(t=>t.id===activeSection)?.label;
  return <header className="atlas-head">
    <div className="atlas-banner">
      <img key={activeSection} src={SECTION_IMAGES[activeSection]} alt=""/>
      <div>
        <span><Compass size={17}/>{title}</span>
        <h1>{name}</h1>
        <p>{formatExploreModuleCount(activeSection,counts,locale)}</p>
      </div>
      <div className="atlas-actions">
        <button onClick={onJumpToWorkspace}><ChevronDown size={17}/>{isMl?"തുറക്കുക":"Browse"}</button>
        <button onClick={onSurpriseBook}><Shuffle size={17}/>{isMl?"ഒരു പുസ്തകം":"Random book"}</button>
      </div>
    </div>
    <nav aria-label={title}>{sectionTabs.map(({id,label})=>{
      const Icon=SECTION_ICONS[id];
      return <button key={id} aria-pressed={id===activeSection} onClick={()=>id===activeSection?onJumpToWorkspace():onChangeSection(id)}>
        <Icon size={18}/>{label}
      </button>
    })}</nav>
  </header>
}

export function DirectoryTools({label,ids,current,select,reset,ml}:{
  label:string; ids:string[]; current:string; select:(id:string)=>void; reset:()=>void; ml:boolean;
}){
  const index=ids.indexOf(current);
  return <div className="atlas-tools">
    <strong>{label} · {ids.length}</strong>
    <button onClick={reset}>{ml?"എല്ലാം":"Reset"}</button>
    {[-1,1].map(step=><button key={step} disabled={!ids.length}
      aria-label={step<0?(ml?"മുമ്പത്തെ":"Previous result"):(ml?"അടുത്തത്":"Next result")}
      onClick={()=>select(ids[(index<0?(step<0?ids.length-1:0):(index+step+ids.length)%ids.length)])}>
      {step<0?<ChevronLeft size={17}/>:<ChevronRight size={17}/>}
    </button>)}
  </div>
}