import type { Locale } from "../types/bible";
import type { ArchiveBookEntry, ArchiveMotif } from "../data/canon-archive";

function renderMotifEmblem(
  motif: ArchiveMotif,
  accent: string,
  ink: string,
  cream: string,
  gold: string,
  goldGradId: string
) {
  const g = `url(#${goldGradId})`;

  switch (motif) {
    /* 1. Genesis — Primordial Sunburst & Waters */
    case "creation":
      return (
        <g>
          <circle cx="120" cy="126" r="76" fill={accent} fillOpacity="0.09" />
          <circle cx="120" cy="126" r="56" fill="none" stroke={g} strokeWidth="1.1" strokeDasharray="2 3" />
          <circle cx="120" cy="126" r="38" fill={accent} />
          <circle cx="120" cy="126" r="18" fill={g} />
          <circle cx="120" cy="126" r="8" fill={cream} />
          {Array.from({ length: 16 }).map((_, i) => {
            const ang = (i * 22.5 * Math.PI) / 180;
            return (
              <line
                key={i}
                x1={120 + Math.cos(ang) * 44}
                y1={126 + Math.sin(ang) * 44}
                x2={120 + Math.cos(ang) * (i % 2 === 0 ? 78 : 66)}
                y2={126 + Math.sin(ang) * (i % 2 === 0 ? 78 : 66)}
                stroke={i % 2 === 0 ? ink : accent}
                strokeWidth={i % 2 === 0 ? "1.6" : "1"}
                strokeOpacity="0.78"
              />
            );
          })}
          <path d="M28 214 Q120 184 212 214" fill="none" stroke={ink} strokeWidth="2.2" />
          <path d="M44 226 Q120 202 196 226" fill="none" stroke={accent} strokeWidth="1.4" />
          <path d="M64 236 Q120 218 176 236" fill="none" stroke={gold} strokeWidth="1.1" />
        </g>
      );

    /* 2. Exodus — Burning Bush & Parted Sea */
    case "burning_bush":
      return (
        <g>
          <circle cx="120" cy="122" r="74" fill={accent} fillOpacity="0.08" />
          <path d="M120 44 C156 84 166 122 146 164 L120 184 L94 164 C74 122 84 84 120 44 Z" fill={accent} stroke={ink} strokeWidth="1.3" />
          <path d="M120 76 C140 102 144 128 132 156 L120 170 L108 156 C96 128 100 102 120 76 Z" fill={g} />
          <path d="M120 184 L120 130 M120 162 L92 134 M120 154 L148 128 M120 144 L102 114 M120 140 L138 110" stroke={ink} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M36 210 Q74 190 106 212 M134 212 Q166 190 204 210" fill="none" stroke={accent} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M48 224 Q80 208 108 226 M132 226 Q160 208 192 224" fill="none" stroke={ink} strokeWidth="1.5" strokeLinecap="round" />
        </g>
      );

    /* 3. Leviticus — Seven-Branched Temple Menorah */
    case "menorah":
      return (
        <g>
          <circle cx="120" cy="134" r="74" fill={accent} fillOpacity="0.08" />
          <rect x="86" y="210" width="68" height="10" rx="2" fill={ink} />
          <rect x="96" y="202" width="48" height="8" fill={g} />
          <line x1="120" y1="84" x2="120" y2="202" stroke={ink} strokeWidth="4" />
          {[18, 36, 54].map((dx, i) => (
            <path
              key={dx}
              d={`M${120 - dx} 92 C${120 - dx} ${156 - i * 14} ${120} ${176 - i * 16} 120 ${176 - i * 16} C120 ${176 - i * 16} ${120 + dx} ${156 - i * 14} ${120 + dx} 92`}
              fill="none"
              stroke={g}
              strokeWidth="3.2"
              strokeLinecap="round"
            />
          ))}
          {[-54, -36, -18, 0, 18, 36, 54].map((dx) => (
            <g key={dx}>
              <rect x={120 + dx - 4} y="88" width="8" height="5" fill={ink} />
              <path d={`M${120 + dx} 68 Q${120 + dx + 5} 78 ${120 + dx} 86 Q${120 + dx - 5} 78 ${120 + dx} 68 Z`} fill={accent} />
            </g>
          ))}
        </g>
      );

    /* 4. Numbers — Pillar of Fire & Wilderness Camp */
    case "pillar_fire":
      return (
        <g>
          <circle cx="120" cy="136" r="74" fill={accent} fillOpacity="0.08" />
          <path d="M104 188 C100 136 94 92 120 46 C146 92 140 136 136 188 Z" fill={accent} fillOpacity="0.88" stroke={ink} strokeWidth="1.2" />
          <path d="M112 188 C110 144 108 106 120 74 C132 106 130 144 128 188 Z" fill={g} />
          <circle cx="102" cy="70" r="14" fill={cream} stroke={ink} strokeWidth="1.2" />
          <circle cx="138" cy="72" r="13" fill={cream} stroke={ink} strokeWidth="1.2" />
          <polygon points="120,176 74,216 166,216" fill={ink} fillOpacity="0.88" />
          <polygon points="120,186 96,216 144,216" fill={cream} fillOpacity="0.85" />
          <path d="M38 224 Q120 212 202 224" fill="none" stroke={ink} strokeWidth="2" />
        </g>
      );

    /* 5. Deuteronomy — Twin Tablets of the Torah */
    case "tablets":
      return (
        <g>
          <circle cx="120" cy="136" r="78" fill={accent} fillOpacity="0.08" />
          <path d="M54 222 L54 96 A30 30 0 0 1 114 96 L114 222 Z" fill={accent} stroke={ink} strokeWidth="1.2" />
          <path d="M126 222 L126 96 A30 30 0 0 1 186 96 L186 222 Z" fill={ink} stroke={g} strokeWidth="1.2" />
          {[104, 124, 144, 164, 184, 202].map((y, idx) => (
            <g key={y}>
              <line x1="68" y1={y} x2="100" y2={y} stroke={cream} strokeWidth="2" strokeOpacity={0.92 - idx * 0.06} />
              <line x1="140" y1={y} x2="172" y2={y} stroke={cream} strokeWidth="2" strokeOpacity={0.92 - idx * 0.06} />
            </g>
          ))}
          <circle cx="120" cy="48" r="14" fill={g} />
          <circle cx="120" cy="48" r="7" fill={cream} />
        </g>
      );

    /* 6. Joshua — Ram's Horn Shofar & 12 Memorial Stones */
    case "shofar_stones":
      return (
        <g>
          <circle cx="120" cy="134" r="74" fill={accent} fillOpacity="0.08" />
          <path d="M62 152 C74 114 114 92 178 72 L188 94 C132 122 104 148 88 176 Z" fill={g} stroke={ink} strokeWidth="1.8" />
          <ellipse cx="183" cy="83" rx="6" ry="12" transform="rotate(-24 183 83)" fill={accent} stroke={ink} strokeWidth="1.2" />
          <path d="M44 220 L196 220" stroke={ink} strokeWidth="2" />
          {[68, 94, 120, 146, 172].map((cx, i) => (
            <circle key={cx} cx={cx} cy={204 - (i % 2) * 8} r="10" fill={i % 2 === 0 ? accent : ink} stroke={cream} strokeWidth="1.2" />
          ))}
          <circle cx="94" cy="186" r="8" fill={g} stroke={ink} strokeWidth="1" />
          <circle cx="120" cy="182" r="9" fill={accent} stroke={ink} strokeWidth="1" />
          <circle cx="146" cy="186" r="8" fill={g} stroke={ink} strokeWidth="1" />
        </g>
      );

    /* 7. Judges — Gideon's Pitcher, Torch & Sword */
    case "pitcher_torch":
      return (
        <g>
          <circle cx="120" cy="136" r="74" fill={accent} fillOpacity="0.09" />
          <path d="M120 44 C144 74 148 102 130 126 L120 136 L110 126 C92 102 96 74 120 44 Z" fill={accent} stroke={ink} strokeWidth="1.2" />
          <path d="M120 68 C132 88 132 106 120 124 C108 106 108 88 120 68 Z" fill={g} />
          <path d="M90 138 L150 138 L158 196 L120 220 L82 196 Z" fill={ink} fillOpacity="0.9" stroke={g} strokeWidth="1.6" />
          <path d="M96 146 L116 174 L92 196 M144 146 L124 176 L146 196" fill="none" stroke={cream} strokeWidth="2" />
          <line x1="58" y1="218" x2="182" y2="104" stroke={g} strokeWidth="2.6" strokeLinecap="round" />
        </g>
      );

    /* 8. Ruth — Barley Wheat Sheaves & Bethlehem Star */
    case "wheat_sheaf":
      return (
        <g>
          <circle cx="120" cy="138" r="74" fill={accent} fillOpacity="0.08" />
          <path d="M120 42 L124 54 L136 58 L124 62 L120 74 L116 62 L104 58 L116 54 Z" fill={g} stroke={ink} strokeWidth="0.9" />
          {[-26, -12, 0, 12, 26].map((dx) => (
            <path key={dx} d={`M${120 + dx * 0.4} 222 Q${120 + dx * 0.8} 156 ${120 + dx * 1.4} 88`} fill="none" stroke={ink} strokeWidth="2" />
          ))}
          {[-34, -17, 0, 17, 34].map((dx, i) => (
            <ellipse key={dx} cx={120 + dx} cy={104 + Math.abs(i - 2) * 8} rx="7" ry="16" transform={`rotate(${dx * 0.45} ${120 + dx} ${104 + Math.abs(i - 2) * 8})`} fill={g} stroke={ink} strokeWidth="1.2" />
          ))}
          <rect x="92" y="168" width="56" height="10" rx="4" fill={accent} stroke={ink} strokeWidth="1.2" />
        </g>
      );

    /* 9. 1 Samuel — Anointing Horn & Shepherd's Sling */
    case "anointing_horn":
      return (
        <g>
          <circle cx="120" cy="134" r="74" fill={accent} fillOpacity="0.08" />
          <path d="M68 158 C88 102 128 74 176 62 C164 98 134 128 96 154 Z" fill={g} stroke={ink} strokeWidth="1.8" />
          <path d="M124 148 Q128 164 124 172 Q120 164 124 148 Z" fill={accent} />
          <path d="M138 166 Q142 180 138 188 Q134 180 138 166 Z" fill={accent} />
          <circle cx="88" cy="204" r="11" fill={ink} />
          <circle cx="120" cy="210" r="10" fill={accent} />
          <circle cx="152" cy="204" r="11" fill={ink} />
          <path d="M62 190 Q120 236 178 190" fill="none" stroke={ink} strokeWidth="1.6" strokeDasharray="3 3" />
        </g>
      );

    /* 10. 2 Samuel — Royal Crown of David */
    case "david_crown":
      return (
        <g>
          <circle cx="120" cy="140" r="72" fill={accent} fillOpacity="0.1" />
          <path d="M46 206 L46 114 L82 142 L120 78 L158 142 L194 114 L194 206 Z" fill={accent} stroke={ink} strokeWidth="1.5" />
          <rect x="42" y="208" width="156" height="14" fill={ink} />
          <rect x="42" y="204" width="156" height="4" fill={g} />
          <circle cx="120" cy="64" r="8" fill={g} />
          <circle cx="46" cy="100" r="6" fill={g} />
          <circle cx="194" cy="100" r="6" fill={g} />
          <polygon points="120,136 134,162 106,162" fill="none" stroke={cream} strokeWidth="1.6" />
          <polygon points="120,170 134,144 106,144" fill="none" stroke={cream} strokeWidth="1.6" />
        </g>
      );

    /* 11. 1 Kings — Solomon's Twin Temple Pillars (Jachin & Boaz) */
    case "temple_pillars":
      return (
        <g>
          <circle cx="120" cy="136" r="74" fill={accent} fillOpacity="0.08" />
          <polygon points="48,88 120,54 192,88" fill={accent} stroke={ink} strokeWidth="1.4" />
          <rect x="64" y="88" width="24" height="122" fill={g} stroke={ink} strokeWidth="1.4" />
          <rect x="152" y="88" width="24" height="122" fill={g} stroke={ink} strokeWidth="1.4" />
          <rect x="56" y="86" width="40" height="14" rx="3" fill={ink} />
          <rect x="144" y="86" width="40" height="14" rx="3" fill={ink} />
          <path d="M104 210 L104 142 A16 16 0 0 1 136 142 L136 210 Z" fill={ink} />
          <rect x="46" y="210" width="148" height="12" fill={ink} />
        </g>
      );

    /* 12. 2 Kings — Elijah's Chariot of Fire */
    case "chariot_fire":
      return (
        <g>
          <circle cx="120" cy="138" r="74" fill={accent} fillOpacity="0.1" />
          <path d="M52 214 Q112 184 186 84" fill="none" stroke={accent} strokeWidth="3.2" strokeLinecap="round" />
          <path d="M68 226 Q128 196 196 108" fill="none" stroke={g} strokeWidth="2" strokeLinecap="round" />
          <circle cx="120" cy="138" r="42" fill="none" stroke={ink} strokeWidth="4" />
          <circle cx="120" cy="138" r="34" fill="none" stroke={g} strokeWidth="2" />
          {[0, 45, 90, 135].map((deg) => {
            const r = (deg * Math.PI) / 180;
            return (
              <line
                key={deg}
                x1={120 - Math.cos(r) * 34}
                y1={138 - Math.sin(r) * 34}
                x2={120 + Math.cos(r) * 34}
                y2={138 + Math.sin(r) * 34}
                stroke={ink}
                strokeWidth="2"
              />
            );
          })}
          <circle cx="120" cy="138" r="9" fill={accent} stroke={ink} strokeWidth="1.4" />
        </g>
      );

    /* 13. 1 Chronicles — Ark of the Covenant */
    case "ark_covenant":
      return (
        <g>
          <circle cx="120" cy="138" r="74" fill={accent} fillOpacity="0.09" />
          <path d="M68 122 C74 84 102 82 118 118" fill="none" stroke={g} strokeWidth="3.2" strokeLinecap="round" />
          <path d="M172 122 C166 84 138 82 122 118" fill="none" stroke={g} strokeWidth="3.2" strokeLinecap="round" />
          <rect x="64" y="128" width="112" height="58" rx="3" fill={g} stroke={ink} strokeWidth="1.8" />
          <rect x="74" y="138" width="92" height="38" fill={accent} fillOpacity="0.88" stroke={ink} strokeWidth="1" />
          <line x1="34" y1="176" x2="206" y2="176" stroke={ink} strokeWidth="4" strokeLinecap="round" />
          <circle cx="120" cy="110" r="7" fill={accent} />
        </g>
      );

    /* 14. 2 Chronicles — Altar & Fire from Heaven */
    case "altar_fire":
      return (
        <g>
          <circle cx="120" cy="136" r="74" fill={accent} fillOpacity="0.09" />
          <path d="M120 46 C142 82 146 112 120 144 C94 112 98 82 120 46 Z" fill={accent} stroke={ink} strokeWidth="1.2" />
          <path d="M120 78 C132 100 132 118 120 136 C108 118 108 100 120 78 Z" fill={g} />
          <path d="M62 146 L76 158 L164 158 L178 146 L178 212 L62 212 Z" fill={ink} stroke={g} strokeWidth="1.4" />
          <rect x="76" y="166" width="88" height="34" fill={accent} fillOpacity="0.25" stroke={cream} strokeWidth="1" />
          <line x1="48" y1="220" x2="192" y2="220" stroke={ink} strokeWidth="2.5" />
        </g>
      );

    /* 15. Ezra — Unrolled Torah Scroll & Scribe's Quill */
    case "torah_scroll":
      return (
        <g>
          <circle cx="120" cy="138" r="74" fill={accent} fillOpacity="0.08" />
          <rect x="66" y="76" width="108" height="126" fill={cream} stroke={ink} strokeWidth="1.8" />
          <rect x="54" y="64" width="14" height="150" rx="6" fill={g} stroke={ink} strokeWidth="1.4" />
          <rect x="172" y="64" width="14" height="150" rx="6" fill={g} stroke={ink} strokeWidth="1.4" />
          {[96, 114, 132, 150, 168].map((y) => (
            <line key={y} x1="82" y1={y} x2="158" y2={y} stroke={ink} strokeWidth="1.5" strokeOpacity="0.65" />
          ))}
          <path d="M138 194 L184 114 C172 116 154 134 138 194 Z" fill={accent} stroke={ink} strokeWidth="1.2" />
        </g>
      );

    /* 16. Nehemiah — Rebuilt Jerusalem Wall & Trowel */
    case "city_rampart":
      return (
        <g>
          <circle cx="120" cy="138" r="74" fill={accent} fillOpacity="0.08" />
          <path d="M44 106 H66 V122 H88 V106 H110 V122 H130 V106 H152 V122 H174 V106 H196 V214 H44 Z" fill={ink} stroke={g} strokeWidth="1.4" />
          <path d="M98 214 L98 164 A22 22 0 0 1 142 164 L142 214 Z" fill={accent} stroke={cream} strokeWidth="1.4" />
          <line x1="48" y1="146" x2="192" y2="146" stroke={cream} strokeWidth="1" strokeOpacity="0.4" />
          <polygon points="120,62 134,86 106,86" fill={g} stroke={ink} strokeWidth="1.2" />
          <line x1="120" y1="86" x2="120" y2="100" stroke={ink} strokeWidth="2.4" />
        </g>
      );

    /* 17. Esther — Golden Scepter & Queen's Diadem */
    case "royal_scepter":
      return (
        <g>
          <circle cx="120" cy="138" r="74" fill={accent} fillOpacity="0.09" />
          <path d="M62 126 L78 86 L102 110 L120 74 L138 110 L162 86 L178 126 Z" fill={g} stroke={ink} strokeWidth="1.6" />
          <circle cx="120" cy="68" r="5" fill={accent} />
          <line x1="56" y1="210" x2="178" y2="132" stroke={ink} strokeWidth="4.2" strokeLinecap="round" />
          <line x1="56" y1="210" x2="178" y2="132" stroke={g} strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="180" cy="130" r="10" fill={accent} stroke={ink} strokeWidth="1.4" />
        </g>
      );

    /* 18. Job — Whirlwind & Redeeming Dawn */
    case "whirlwind_dawn":
      return (
        <g>
          <circle cx="120" cy="136" r="74" fill={accent} fillOpacity="0.08" />
          <ellipse cx="120" cy="76" rx="54" ry="12" fill="none" stroke={ink} strokeWidth="2.2" />
          <ellipse cx="120" cy="100" rx="42" ry="10" fill="none" stroke={accent} strokeWidth="2" />
          <ellipse cx="120" cy="124" rx="30" ry="8" fill="none" stroke={ink} strokeWidth="1.8" />
          <ellipse cx="120" cy="146" rx="18" ry="6" fill="none" stroke={g} strokeWidth="1.8" />
          <path d="M76 208 A44 44 0 0 1 164 208 Z" fill={g} />
          <line x1="44" y1="208" x2="196" y2="208" stroke={ink} strokeWidth="2.4" />
        </g>
      );

    /* 19. Psalms — Davidic Harp / Lyre */
    case "david_harp":
      return (
        <g>
          <ellipse cx="120" cy="142" rx="64" ry="74" fill={accent} fillOpacity="0.08" stroke={ink} strokeWidth="1.6" />
          <ellipse cx="120" cy="142" rx="58" ry="68" fill="none" stroke={g} strokeWidth="0.9" />
          <path d="M82 198 C82 132 90 90 120 68 C150 90 158 132 158 198" fill={accent} fillOpacity="0.22" stroke={accent} strokeWidth="2.4" />
          {[98, 109, 120, 131, 142].map((x) => (
            <line key={x} x1={x} y1="86" x2={x} y2="198" stroke={ink} strokeWidth="1.4" strokeOpacity="0.78" />
          ))}
          <rect x="74" y="198" width="92" height="7" rx="2" fill={ink} />
          <rect x="82" y="194" width="76" height="4" fill={g} />
        </g>
      );

    /* 20. Proverbs — Balanced Scales of Wisdom */
    case "wisdom_scales":
      return (
        <g>
          <circle cx="120" cy="136" r="74" fill={accent} fillOpacity="0.08" />
          <line x1="120" y1="70" x2="120" y2="206" stroke={ink} strokeWidth="3.2" />
          <rect x="86" y="206" width="68" height="10" rx="3" fill={ink} />
          <line x1="62" y1="100" x2="178" y2="100" stroke={g} strokeWidth="3.2" strokeLinecap="round" />
          <path d="M62 100 L44 156 H80 Z" fill="none" stroke={ink} strokeWidth="1.4" />
          <path d="M178 100 L160 156 H196 Z" fill="none" stroke={ink} strokeWidth="1.4" />
          <path d="M40 156 Q62 174 84 156 Z" fill={accent} />
          <path d="M156 156 Q178 174 200 156 Z" fill={accent} />
          <circle cx="120" cy="64" r="9" fill={g} stroke={ink} strokeWidth="1.2" />
        </g>
      );

    /* 21. Ecclesiastes — Hourglass ("A Time for Everything") */
    case "hourglass":
      return (
        <g>
          <circle cx="120" cy="138" r="74" fill={accent} fillOpacity="0.08" />
          <rect x="70" y="66" width="100" height="8" rx="2" fill={ink} />
          <rect x="70" y="204" width="100" height="8" rx="2" fill={ink} />
          <path d="M80 74 C80 114 114 128 114 139 C114 150 80 164 80 204 H160 C160 164 126 150 126 139 C126 128 160 114 160 74 Z" fill={cream} stroke={ink} strokeWidth="2" />
          <polygon points="94,104 146,104 120,132" fill={g} />
          <polygon points="88,202 152,202 120,170" fill={accent} />
          <line x1="120" y1="138" x2="120" y2="172" stroke={g} strokeWidth="1.8" strokeDasharray="2 3" />
        </g>
      );

    /* 22. Song of Solomon — Lily / Rose of Sharon & Heart Seal */
    case "sharon_lily":
      return (
        <g>
          <circle cx="120" cy="136" r="74" fill={accent} fillOpacity="0.09" />
          <path d="M120 58 C144 92 146 128 120 154 C94 128 96 92 120 58 Z" fill={accent} stroke={ink} strokeWidth="1.2" />
          <path d="M120 154 C84 132 62 102 74 78 C96 86 112 114 120 154 Z" fill={g} stroke={ink} strokeWidth="1.2" />
          <path d="M120 154 C156 132 178 102 166 78 C144 86 128 114 120 154 Z" fill={g} stroke={ink} strokeWidth="1.2" />
          <line x1="120" y1="154" x2="120" y2="218" stroke={ink} strokeWidth="2.6" />
          <circle cx="120" cy="186" r="18" fill={accent} stroke={g} strokeWidth="1.6" />
        </g>
      );

    /* 23. Isaiah — Six-Winged Seraphic Ember & Eagle Wings */
    case "seraph_wings":
      return (
        <g>
          <circle cx="120" cy="134" r="74" fill={accent} fillOpacity="0.09" />
          <path d="M120 124 C78 88 46 72 38 96 C62 116 92 128 120 132" fill={g} stroke={ink} strokeWidth="1.2" />
          <path d="M120 124 C162 88 194 72 202 96 C178 116 148 128 120 132" fill={g} stroke={ink} strokeWidth="1.2" />
          <path d="M120 140 C82 146 52 170 46 196 C78 188 104 170 120 148" fill={accent} fillOpacity="0.85" stroke={ink} strokeWidth="1.2" />
          <path d="M120 140 C158 146 188 170 194 196 C162 188 136 170 120 148" fill={accent} fillOpacity="0.85" stroke={ink} strokeWidth="1.2" />
          <circle cx="120" cy="134" r="18" fill={ink} stroke={g} strokeWidth="2" />
          <circle cx="120" cy="134" r="8" fill={accent} />
        </g>
      );

    /* 24. Jeremiah — Potter's Vessel & New Covenant Heart */
    case "potter_jar":
      return (
        <g>
          <circle cx="120" cy="138" r="74" fill={accent} fillOpacity="0.09" />
          <path d="M98 72 H142 L134 94 C158 116 160 156 140 194 H100 C80 156 82 116 106 94 Z" fill={accent} stroke={ink} strokeWidth="1.8" />
          <rect x="92" y="66" width="56" height="8" rx="3" fill={g} stroke={ink} strokeWidth="1.2" />
          <rect x="64" y="198" width="112" height="10" rx="2" fill={ink} />
          <line x1="120" y1="208" x2="120" y2="226" stroke={ink} strokeWidth="4" />
          <circle cx="120" cy="142" r="14" fill={cream} fillOpacity="0.9" stroke={g} strokeWidth="1.5" />
        </g>
      );

    /* 25. Lamentations — Ruined Arch & New Morning Dawn */
    case "weeping_arch":
      return (
        <g>
          <circle cx="120" cy="138" r="74" fill={accent} fillOpacity="0.08" />
          <path d="M62 214 V124 A58 58 0 0 1 114 66" fill="none" stroke={ink} strokeWidth="8" strokeLinecap="round" />
          <path d="M178 214 V124 A58 58 0 0 0 134 68" fill="none" stroke={ink} strokeWidth="8" strokeDasharray="10 6" strokeLinecap="round" />
          <path d="M84 214 A36 36 0 0 1 156 214 Z" fill={g} />
          <line x1="48" y1="214" x2="192" y2="214" stroke={ink} strokeWidth="2.4" />
          <path d="M120 112 Q132 134 120 148 Q108 134 120 112 Z" fill={accent} />
        </g>
      );

    /* 26. Ezekiel — Chebar Vision Wheels & Temple River */
    case "vision_wheels":
      return (
        <g>
          <circle cx="120" cy="126" r="62" fill={accent} fillOpacity="0.08" />
          <circle cx="120" cy="126" r="54" fill="none" stroke={ink} strokeWidth="2.6" />
          <circle cx="120" cy="126" r="38" fill="none" stroke={g} strokeWidth="2.4" />
          <ellipse cx="120" cy="126" rx="54" ry="20" fill="none" stroke={accent} strokeWidth="1.8" />
          <ellipse cx="120" cy="126" rx="20" ry="54" fill="none" stroke={accent} strokeWidth="1.8" />
          <circle cx="120" cy="126" r="10" fill={g} stroke={ink} strokeWidth="1.4" />
          <path d="M44 206 Q120 186 196 206" fill="none" stroke={accent} strokeWidth="2.4" />
          <path d="M56 220 Q120 202 184 220" fill="none" stroke={ink} strokeWidth="1.6" />
        </g>
      );

    /* 27. Daniel — Fiery Furnace Arch & Royal Lion Crest */
    case "fiery_arch":
      return (
        <g>
          <circle cx="120" cy="138" r="74" fill={accent} fillOpacity="0.1" />
          <path d="M62 214 V128 A58 58 0 0 1 178 128 V214 Z" fill={ink} stroke={g} strokeWidth="2" />
          <path d="M84 214 V134 A36 36 0 0 1 156 134 V214 Z" fill={accent} fillOpacity="0.88" />
          <path d="M120 106 L142 138 L130 194 H110 L98 138 Z" fill={g} stroke={cream} strokeWidth="1.2" />
          <circle cx="120" cy="140" r="9" fill={ink} />
        </g>
      );

    /* 28. Hosea — Covenant Ring & Olive Branch */
    case "restored_ring":
      return (
        <g>
          <circle cx="120" cy="136" r="74" fill={accent} fillOpacity="0.08" />
          <circle cx="120" cy="132" r="46" fill="none" stroke={g} strokeWidth="6" />
          <circle cx="120" cy="132" r="46" fill="none" stroke={ink} strokeWidth="1.4" />
          <path d="M66 198 Q120 162 174 198" fill="none" stroke={accent} strokeWidth="2.8" strokeLinecap="round" />
          <ellipse cx="94" cy="180" rx="10" ry="5" transform="rotate(-25 94 180)" fill={accent} />
          <ellipse cx="146" cy="180" rx="10" ry="5" transform="rotate(25 146 180)" fill={accent} />
          <circle cx="120" cy="86" r="10" fill={accent} stroke={ink} strokeWidth="1.4" />
        </g>
      );

    /* 29. Joel — Outpoured Spirit Vessel & Flame */
    case "spirit_outpour":
      return (
        <g>
          <circle cx="120" cy="138" r="74" fill={accent} fillOpacity="0.09" />
          <path d="M120 50 C142 84 146 112 120 140 C94 112 98 84 120 50 Z" fill={accent} stroke={ink} strokeWidth="1.2" />
          <path d="M120 76 C132 96 132 114 120 130 C108 114 108 96 120 76 Z" fill={g} />
          <path d="M84 148 Q120 168 156 148 M74 172 Q120 194 166 172 M64 196 Q120 220 176 196" fill="none" stroke={ink} strokeWidth="2" strokeLinecap="round" />
        </g>
      );

    /* 30. Amos — Builder's Plumb-Line & Justice Stream */
    case "plumbline":
      return (
        <g>
          <circle cx="120" cy="136" r="74" fill={accent} fillOpacity="0.08" />
          <line x1="60" y1="68" x2="180" y2="68" stroke={ink} strokeWidth="3.5" />
          <line x1="120" y1="68" x2="120" y2="144" stroke={g} strokeWidth="2.4" />
          <polygon points="104,144 136,144 120,186" fill={accent} stroke={ink} strokeWidth="1.6" />
          <path d="M44 204 Q82 190 120 204 T196 204" fill="none" stroke={ink} strokeWidth="2.4" />
          <path d="M56 220 Q90 208 120 220 T184 220" fill="none" stroke={accent} strokeWidth="1.8" />
        </g>
      );

    /* 31. Obadiah — Mountain Citadel & Banner of Zion */
    case "zion_citadel":
      return (
        <g>
          <circle cx="120" cy="138" r="74" fill={accent} fillOpacity="0.08" />
          <polygon points="40,214 96,104 130,152 154,116 200,214" fill={ink} stroke={g} strokeWidth="1.5" />
          <line x1="96" y1="54" x2="96" y2="106" stroke={ink} strokeWidth="2.6" />
          <polygon points="96,56 144,68 96,82" fill={accent} stroke={ink} strokeWidth="1.2" />
          <circle cx="154" cy="96" r="8" fill={g} />
        </g>
      );

    /* 32. Jonah — Great Fish & Three-Day Waves */
    case "great_fish":
      return (
        <g>
          <circle cx="120" cy="136" r="74" fill={accent} fillOpacity="0.09" />
          <path d="M54 142 C72 96 132 88 164 124 L190 102 L182 142 L192 172 L162 154 C132 182 72 176 54 142 Z" fill={ink} stroke={g} strokeWidth="1.6" />
          <circle cx="84" cy="134" r="4" fill={cream} />
          <path d="M40 198 Q80 182 120 198 T200 198" fill="none" stroke={accent} strokeWidth="2.6" />
          <path d="M52 216 Q86 202 120 216 T188 216" fill="none" stroke={ink} strokeWidth="1.8" />
        </g>
      );

    /* 33. Micah — Bethlehem Star over Judean Hills */
    case "bethlehem_hills":
      return (
        <g>
          <circle cx="120" cy="136" r="74" fill={accent} fillOpacity="0.08" />
          <path d="M120 52 L127 84 L158 92 L127 100 L120 132 L113 100 L82 92 L113 84 Z" fill={g} stroke={ink} strokeWidth="1.2" />
          <path d="M36 212 Q84 156 142 212 Z" fill={ink} />
          <path d="M98 212 Q150 144 204 212 Z" fill={accent} fillOpacity="0.88" stroke={ink} strokeWidth="1.2" />
        </g>
      );

    /* 34. Nahum — Stronghold Tower & Shield */
    case "stronghold_tower":
      return (
        <g>
          <circle cx="120" cy="136" r="74" fill={accent} fillOpacity="0.09" />
          <path d="M76 74 H94 V88 H112 V74 H128 V88 H146 V74 H164 V158 C164 192 120 218 120 218 C120 218 76 192 76 158 Z" fill={ink} stroke={g} strokeWidth="1.8" />
          <rect x="108" y="122" width="24" height="46" rx="12" fill={accent} stroke={cream} strokeWidth="1.2" />
        </g>
      );

    /* 35. Habakkuk — Watchtower Rampart & Beacon */
    case "watchtower_lamp":
      return (
        <g>
          <circle cx="120" cy="138" r="74" fill={accent} fillOpacity="0.08" />
          <polygon points="88,214 98,110 142,110 152,214" fill={ink} stroke={g} strokeWidth="1.5" />
          <rect x="82" y="96" width="76" height="16" fill={accent} stroke={ink} strokeWidth="1.4" />
          <circle cx="120" cy="70" r="14" fill={g} />
          <circle cx="120" cy="70" r="24" fill="none" stroke={accent} strokeWidth="1.2" strokeDasharray="3 3" />
          <rect x="112" y="142" width="16" height="28" rx="8" fill={cream} />
        </g>
      );

    /* 36. Zephaniah — Joyful Remnant Trumpet */
    case "remnant_trumpet":
      return (
        <g>
          <circle cx="120" cy="136" r="74" fill={accent} fillOpacity="0.08" />
          <polygon points="62,150 152,110 176,88 182,144 150,132 68,162" fill={g} stroke={ink} strokeWidth="1.6" />
          <circle cx="120" cy="186" r="22" fill={accent} stroke={ink} strokeWidth="1.4" />
          <path d="M108 186 Q120 172 132 186 Q120 200 108 186 Z" fill={cream} />
        </g>
      );

    /* 37. Haggai — Dressed Temple Cornerstone */
    case "cornerstone_square":
      return (
        <g>
          <circle cx="120" cy="138" r="74" fill={accent} fillOpacity="0.08" />
          <polygon points="120,70 182,106 182,174 120,210 58,174 58,106" fill={accent} fillOpacity="0.22" stroke={ink} strokeWidth="2" />
          <line x1="120" y1="70" x2="120" y2="210" stroke={ink} strokeWidth="1.6" />
          <line x1="58" y1="106" x2="120" y2="140" stroke={ink} strokeWidth="1.6" />
          <line x1="182" y1="106" x2="120" y2="140" stroke={ink} strokeWidth="1.6" />
          <path d="M84 94 V162 H152" fill="none" stroke={g} strokeWidth="5" strokeLinecap="square" />
        </g>
      );

    /* 38. Zechariah — Golden Lampstand & Two Olive Branches */
    case "olive_lampstand":
      return (
        <g>
          <circle cx="120" cy="138" r="74" fill={accent} fillOpacity="0.08" />
          <rect x="86" y="196" width="68" height="10" fill={ink} />
          <line x1="120" y1="108" x2="120" y2="196" stroke={g} strokeWidth="4.5" />
          <rect x="82" y="102" width="76" height="10" rx="4" fill={g} stroke={ink} strokeWidth="1.2" />
          {[94, 120, 146].map((x) => (
            <path key={x} d={`M${x} 76 Q${x + 6} 88 ${x} 98 Q${x - 6} 88 ${x} 76 Z`} fill={accent} />
          ))}
          <path d="M56 172 C52 132 64 102 82 88" fill="none" stroke={ink} strokeWidth="2.2" />
          <path d="M184 172 C188 132 176 102 158 88" fill="none" stroke={ink} strokeWidth="2.2" />
          <circle cx="66" cy="118" r="5" fill={accent} />
          <circle cx="174" cy="118" r="5" fill={accent} />
        </g>
      );

    /* 39. Malachi — Rising Sun of Righteousness with Wings */
    case "healing_sun":
      return (
        <g>
          <circle cx="120" cy="136" r="74" fill={accent} fillOpacity="0.09" />
          <path d="M36 142 C66 122 92 124 102 142 C82 154 58 156 36 142 Z" fill={g} stroke={ink} strokeWidth="1.2" />
          <path d="M204 142 C174 122 148 124 138 142 C158 154 182 156 204 142 Z" fill={g} stroke={ink} strokeWidth="1.2" />
          <circle cx="120" cy="138" r="28" fill={accent} stroke={ink} strokeWidth="1.5" />
          <circle cx="120" cy="138" r="14" fill={cream} />
          {[-60, -30, 0, 30, 60].map((deg) => {
            const r = ((deg - 90) * Math.PI) / 180;
            return <line key={deg} x1={120 + Math.cos(r) * 34} y1={138 + Math.sin(r) * 34} x2={120 + Math.cos(r) * 56} y2={138 + Math.sin(r) * 56} stroke={ink} strokeWidth="1.8" />;
          })}
          <line x1="46" y1="202" x2="194" y2="202" stroke={ink} strokeWidth="2" />
        </g>
      );

    /* 40. Matthew — Royal Crown Cross & King Star */
    case "king_star_cross":
      return (
        <g>
          <circle cx="120" cy="138" r="70" fill={accent} fillOpacity="0.1" stroke={g} strokeWidth="1.4" />
          <path d="M84 82 L98 56 L120 74 L142 56 L156 82 Z" fill={g} stroke={ink} strokeWidth="1.2" />
          <rect x="114" y="88" width="12" height="122" fill={ink} />
          <rect x="74" y="124" width="92" height="12" fill={ink} />
          <circle cx="120" cy="130" r="18" fill="none" stroke={accent} strokeWidth="2.4" />
        </g>
      );

    /* 41. Mark — Urgent Servant Cross & Waves */
    case "servant_cross":
      return (
        <g>
          <circle cx="120" cy="132" r="68" fill={accent} fillOpacity="0.1" />
          <rect x="113" y="58" width="14" height="132" fill={ink} />
          <rect x="66" y="102" width="108" height="14" fill={ink} />
          <path d="M54 198 Q120 174 186 198" fill="none" stroke={accent} strokeWidth="3" />
          <path d="M68 214 Q120 194 172 214" fill="none" stroke={g} strokeWidth="2" />
        </g>
      );

    /* 42. Luke — Physician's Cross & Shepherd's Crook */
    case "physician_shepherd":
      return (
        <g>
          <circle cx="120" cy="136" r="70" fill={accent} fillOpacity="0.1" stroke={ink} strokeWidth="1.4" />
          <rect x="111" y="76" width="18" height="104" rx="2" fill={accent} />
          <rect x="68" y="119" width="104" height="18" rx="2" fill={accent} />
          <path d="M158 216 V100 A18 18 0 0 0 122 100" fill="none" stroke={g} strokeWidth="4" strokeLinecap="round" />
        </g>
      );

    /* 43. John — Logos Cross, Halo & Living Water */
    case "logos_living_water":
      return (
        <g>
          <circle cx="120" cy="126" r="68" fill={accent} fillOpacity="0.11" stroke={accent} strokeWidth="1.4" />
          <circle cx="120" cy="126" r="52" fill="none" stroke={g} strokeWidth="1.2" strokeDasharray="3 3" />
          <rect x="113" y="54" width="14" height="140" fill={ink} />
          <rect x="64" y="102" width="112" height="14" fill={ink} />
          <circle cx="120" cy="109" r="21" fill="none" stroke={g} strokeWidth="2.5" />
          <path d="M44 210 Q82 194 120 210 T196 210" fill="none" stroke={accent} strokeWidth="2.6" />
          <path d="M58 224 Q90 210 120 224 T182 224" fill="none" stroke={g} strokeWidth="1.8" />
        </g>
      );

    /* 44. Acts — Gospel Ship Under Sail & Pentecost Fire */
    case "acts_ship":
      return (
        <g>
          <circle cx="120" cy="140" r="66" fill={accent} fillOpacity="0.09" stroke={ink} strokeWidth="1.5" strokeDasharray="4 3" />
          <path d="M44 192 Q120 158 196 192" fill="none" stroke={accent} strokeWidth="2.8" />
          <path d="M58 204 Q120 178 182 204" fill="none" stroke={ink} strokeWidth="1.4" />
          <path d="M120 64 L120 184" stroke={ink} strokeWidth="2.4" />
          <path d="M120 70 L172 134 L120 156 Z" fill={accent} stroke={ink} strokeWidth="1" />
          <path d="M120 84 L74 142 L120 156 Z" fill={ink} fillOpacity="0.88" />
          <circle cx="120" cy="54" r="6" fill={g} />
        </g>
      );

    /* 45. Romans — Cathedral Arch, Faith Cross */
    case "faith_cathedral":
      return (
        <g>
          <path d="M58 214 V118 A62 62 0 0 1 182 118 V214 Z" fill={accent} fillOpacity="0.1" stroke={ink} strokeWidth="2" />
          <path d="M74 214 V120 A46 46 0 0 1 166 120 V214" fill="none" stroke={g} strokeWidth="1.5" />
          <rect x="114" y="88" width="12" height="106" fill={ink} />
          <rect x="84" y="118" width="72" height="12" fill={ink} />
          <circle cx="120" cy="124" r="16" fill="none" stroke={g} strokeWidth="2" />
        </g>
      );

    /* 46. 1 Corinthians — Chalice & Agape Flame */
    case "agape_cup":
      return (
        <g>
          <circle cx="120" cy="138" r="74" fill={accent} fillOpacity="0.09" />
          <path d="M76 86 H164 C162 130 142 152 120 154 C98 152 78 130 76 86 Z" fill={g} stroke={ink} strokeWidth="1.8" />
          <line x1="120" y1="154" x2="120" y2="202" stroke={ink} strokeWidth="4" />
          <rect x="86" y="202" width="68" height="10" rx="4" fill={ink} />
          <path d="M120 46 C132 62 132 74 120 82 C108 74 108 62 120 46 Z" fill={accent} />
        </g>
      );

    /* 47. 2 Corinthians — Jar of Clay Shining with Inner Gold */
    case "clay_treasure":
      return (
        <g>
          <circle cx="120" cy="138" r="74" fill={accent} fillOpacity="0.1" />
          <path d="M96 76 H144 L138 98 C164 122 162 172 140 208 H100 C78 172 76 122 102 98 Z" fill={ink} stroke={g} strokeWidth="1.8" />
          <path d="M120 104 L126 140 L108 164 L134 190" fill="none" stroke={g} strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="120" cy="146" r="12" fill={g} />
        </g>
      );

    /* 48. Galatians — Broken Chains & Spirit Branch */
    case "freedom_chains":
      return (
        <g>
          <circle cx="120" cy="138" r="74" fill={accent} fillOpacity="0.08" />
          <ellipse cx="76" cy="144" rx="22" ry="12" transform="rotate(-24 76 144)" fill="none" stroke={ink} strokeWidth="4.5" />
          <ellipse cx="164" cy="144" rx="22" ry="12" transform="rotate(24 164 144)" fill="none" stroke={ink} strokeWidth="4.5" />
          <path d="M120 208 V84" stroke={accent} strokeWidth="3" />
          <circle cx="120" cy="74" r="12" fill={g} />
          <circle cx="98" cy="96" r="8" fill={accent} />
          <circle cx="142" cy="96" r="8" fill={accent} />
        </g>
      );

    /* 49. Ephesians — Full Armor Shield of Faith */
    case "armor_shield":
      return (
        <g>
          <circle cx="120" cy="138" r="74" fill={accent} fillOpacity="0.09" />
          <path d="M64 76 H176 V150 C176 192 120 220 120 220 C120 220 64 192 64 150 Z" fill={accent} stroke={ink} strokeWidth="2.2" />
          <path d="M74 86 H166 V148 C166 182 120 206 120 206 C120 206 74 182 74 148 Z" fill="none" stroke={g} strokeWidth="1.4" />
          <rect x="114" y="102" width="12" height="84" fill={cream} />
          <rect x="86" y="128" width="68" height="12" fill={cream} />
        </g>
      );

    /* 50. Philippians — Victor's Joy Laurel Wreath */
    case "joy_wreath":
      return (
        <g>
          <circle cx="120" cy="138" r="74" fill={accent} fillOpacity="0.08" />
          <path d="M104 196 C58 176 52 106 94 74" fill="none" stroke={g} strokeWidth="4" strokeLinecap="round" />
          <path d="M136 196 C182 176 188 106 146 74" fill="none" stroke={g} strokeWidth="4" strokeLinecap="round" />
          <rect x="114" y="96" width="12" height="82" fill={ink} />
          <rect x="88" y="124" width="64" height="12" fill={ink} />
          <circle cx="120" cy="130" r="14" fill="none" stroke={accent} strokeWidth="2" />
        </g>
      );

    /* 51. Colossians — Cosmic Christ Alpha & Omega Orbits */
    case "cosmic_christ":
      return (
        <g>
          <circle cx="120" cy="138" r="68" fill={accent} fillOpacity="0.1" stroke={ink} strokeWidth="1.6" />
          <ellipse cx="120" cy="138" rx="68" ry="24" transform="rotate(-25 120 138)" fill="none" stroke={g} strokeWidth="1.8" />
          <ellipse cx="120" cy="138" rx="68" ry="24" transform="rotate(25 120 138)" fill="none" stroke={g} strokeWidth="1.8" />
          <rect x="114" y="88" width="12" height="100" fill={ink} />
          <rect x="84" y="122" width="72" height="12" fill={ink} />
          <circle cx="120" cy="128" r="9" fill={accent} />
        </g>
      );

    /* 52. 1 Thessalonians — Returning Trumpet & Watchful Lamp */
    case "return_trumpet":
      return (
        <g>
          <circle cx="120" cy="138" r="74" fill={accent} fillOpacity="0.09" />
          <polygon points="56,118 144,86 178,66 182,126 144,108 58,128" fill={g} stroke={ink} strokeWidth="1.5" />
          <path d="M84 178 H156 L146 206 H94 Z" fill={ink} />
          <path d="M120 144 Q130 160 120 172 Q110 160 120 144 Z" fill={accent} />
        </g>
      );

    /* 53. 2 Thessalonians — Steadfast Anchor Crest */
    case "steadfast_anchor":
      return (
        <g>
          <circle cx="120" cy="138" r="74" fill={accent} fillOpacity="0.08" />
          <circle cx="120" cy="80" r="12" fill="none" stroke={g} strokeWidth="4" />
          <line x1="120" y1="92" x2="120" y2="196" stroke={ink} strokeWidth="5" />
          <line x1="88" y1="120" x2="152" y2="120" stroke={g} strokeWidth="4.5" strokeLinecap="round" />
          <path d="M72 162 C78 202 120 212 120 212 C120 212 162 202 168 162" fill="none" stroke={accent} strokeWidth="5" strokeLinecap="round" />
        </g>
      );

    /* 54. 1 Timothy — Pastoral Crook & Burning Study Lamp */
    case "pastor_lamp":
      return (
        <g>
          <circle cx="120" cy="138" r="74" fill={accent} fillOpacity="0.08" />
          <path d="M84 214 V104 A20 20 0 0 1 124 104" fill="none" stroke={ink} strokeWidth="4.5" strokeLinecap="round" />
          <path d="M108 176 H178 L166 204 H120 Z" fill={g} stroke={ink} strokeWidth="1.4" />
          <path d="M158 140 Q168 156 158 168 Q148 156 158 140 Z" fill={accent} />
        </g>
      );

    /* 55. 2 Timothy — Passing Torch & Righteousness Crown */
    case "torch_crown":
      return (
        <g>
          <circle cx="120" cy="138" r="74" fill={accent} fillOpacity="0.09" />
          <polygon points="106,120 134,120 124,212 116,212" fill={ink} />
          <path d="M120 56 C140 82 140 104 120 120 C100 104 100 82 120 56 Z" fill={accent} />
          <path d="M72 162 L84 140 L102 154 L120 134 L138 154 L156 140 L168 162 Z" fill={g} stroke={ink} strokeWidth="1.2" />
        </g>
      );

    /* 56. Titus — Cretan Island Compass & Anchor */
    case "island_compass":
      return (
        <g>
          <circle cx="120" cy="136" r="64" fill={accent} fillOpacity="0.08" stroke={ink} strokeWidth="2" />
          <polygon points="120,62 132,124 194,136 132,148 120,210 108,148 46,136 108,124" fill={g} stroke={ink} strokeWidth="1.4" />
          <circle cx="120" cy="136" r="12" fill={accent} stroke={cream} strokeWidth="2" />
        </g>
      );

    /* 57. Philemon — Unsealed Letter & Brotherhood Rings */
    case "brother_hands":
      return (
        <g>
          <rect x="52" y="68" width="136" height="148" fill={cream} stroke={ink} strokeWidth="2" />
          <line x1="72" y1="98" x2="168" y2="98" stroke={ink} strokeWidth="1.5" strokeOpacity="0.55" />
          <line x1="72" y1="116" x2="156" y2="116" stroke={ink} strokeWidth="1.5" strokeOpacity="0.55" />
          <circle cx="104" cy="166" r="22" fill="none" stroke={accent} strokeWidth="4" />
          <circle cx="136" cy="166" r="22" fill="none" stroke={g} strokeWidth="4" />
        </g>
      );

    /* 58. Hebrews — Split Sanctuary Curtain & Golden Censer */
    case "high_priest_censer":
      return (
        <g>
          <circle cx="120" cy="138" r="74" fill={accent} fillOpacity="0.09" />
          <path d="M52 64 H104 C92 126 78 176 52 214 Z" fill={ink} />
          <path d="M188 64 H136 C148 126 162 176 188 214 Z" fill={ink} />
          <line x1="120" y1="64" x2="120" y2="132" stroke={g} strokeWidth="2.5" />
          <ellipse cx="120" cy="154" rx="26" ry="20" fill={g} stroke={ink} strokeWidth="1.4" />
          <circle cx="120" cy="196" r="10" fill={accent} />
        </g>
      );

    /* 59. James — Ship's Rudder & Sprouting Seed */
    case "rudder_seed":
      return (
        <g>
          <circle cx="120" cy="138" r="74" fill={accent} fillOpacity="0.08" />
          <circle cx="120" cy="136" r="46" fill="none" stroke={ink} strokeWidth="6" />
          <circle cx="120" cy="136" r="46" fill="none" stroke={g} strokeWidth="2" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
            const r = (deg * Math.PI) / 180;
            return <line key={deg} x1={120 + Math.cos(r) * 14} y1={136 + Math.sin(r) * 14} x2={120 + Math.cos(r) * 60} y2={136 + Math.sin(r) * 60} stroke={ink} strokeWidth="2.4" strokeLinecap="round" />;
          })}
          <circle cx="120" cy="136" r="14" fill={accent} stroke={cream} strokeWidth="2" />
        </g>
      );

    /* 60. 1 Peter — Living Cornerstone & Royal Priesthood Crown */
    case "living_stone":
      return (
        <g>
          <circle cx="120" cy="138" r="74" fill={accent} fillOpacity="0.08" />
          <polygon points="120,96 176,130 176,196 120,224 64,196 64,130" fill={ink} stroke={g} strokeWidth="1.8" />
          <path d="M84 86 L98 62 L120 78 L142 62 L156 86 Z" fill={g} stroke={ink} strokeWidth="1.2" />
          <rect x="114" y="132" width="12" height="58" fill={accent} />
          <rect x="92" y="152" width="56" height="12" fill={accent} />
        </g>
      );

    /* 61. 2 Peter — Morning Star & Prophetic Lamp in Darkness */
    case "daystar_lamp":
      return (
        <g>
          <circle cx="120" cy="138" r="72" fill={ink} />
          <path d="M120 76 L128 102 L154 110 L128 118 L120 144 L112 118 L86 110 L112 102 Z" fill={g} />
          <path d="M86 176 H154 L142 200 H98 Z" fill={accent} stroke={cream} strokeWidth="1.2" />
          <path d="M120 150 Q128 164 120 174 Q112 164 120 150 Z" fill={g} />
        </g>
      );

    /* 62. 1 John — Sunburst of Light & Agape Love */
    case "light_love":
      return (
        <g>
          <circle cx="120" cy="138" r="68" fill={accent} fillOpacity="0.12" stroke={g} strokeWidth="1.8" />
          {Array.from({ length: 12 }).map((_, i) => {
            const ang = (i * 30 * Math.PI) / 180;
            return <line key={i} x1={120 + Math.cos(ang) * 34} y1={138 + Math.sin(ang) * 34} x2={120 + Math.cos(ang) * 62} y2={138 + Math.sin(ang) * 62} stroke={g} strokeWidth="2" />;
          })}
          <path d="M120 166 C94 148 84 126 98 114 C108 106 118 114 120 122 C122 114 132 106 142 114 C156 126 146 148 120 166 Z" fill={accent} stroke={ink} strokeWidth="1.2" />
        </g>
      );

    /* 63. 2 John — Truth & Love Sealed Scroll */
    case "truth_ribbon":
      return (
        <g>
          <rect x="52" y="66" width="136" height="156" fill={cream} stroke={ink} strokeWidth="2" />
          <rect x="60" y="74" width="120" height="140" fill="none" stroke={g} strokeWidth="0.9" />
          <line x1="72" y1="96" x2="168" y2="96" stroke={ink} strokeWidth="1.5" strokeOpacity="0.55" />
          <line x1="72" y1="114" x2="156" y2="114" stroke={ink} strokeWidth="1.5" strokeOpacity="0.55" />
          <circle cx="120" cy="172" r="24" fill={accent} />
          <circle cx="120" cy="172" r="18" fill="none" stroke={g} strokeWidth="1.6" />
          <path d="M112 172 L128 172 M120 164 L120 180" stroke={cream} strokeWidth="2.2" />
        </g>
      );

    /* 64. 3 John — Pilgrim Hospitality Lantern */
    case "hospitality_lantern":
      return (
        <g>
          <circle cx="120" cy="138" r="74" fill={accent} fillOpacity="0.08" />
          <circle cx="120" cy="70" r="10" fill="none" stroke={ink} strokeWidth="2.6" />
          <polygon points="88,92 152,92 140,80 100,80" fill={ink} />
          <rect x="90" y="92" width="60" height="92" fill={g} fillOpacity="0.25" stroke={ink} strokeWidth="2.4" />
          <path d="M120 112 C132 132 132 152 120 166 C108 152 108 132 120 112 Z" fill={accent} />
          <rect x="82" y="184" width="76" height="14" rx="2" fill={ink} />
        </g>
      );

    /* 65. Jude — Shield of Faith & Doxology Stars */
    case "contend_crest":
      return (
        <g>
          <circle cx="120" cy="138" r="74" fill={accent} fillOpacity="0.09" />
          <path d="M72 88 H168 V154 C168 190 120 214 120 214 C120 214 72 190 72 154 Z" fill={ink} stroke={g} strokeWidth="2" />
          <polygon points="120,108 128,132 152,132 132,146 140,170 120,156 100,170 108,146 88,132 112,132" fill={g} />
        </g>
      );

    /* 66. Revelation — Alpha & Omega Apocalyptic Star */
    case "apocalypse":
      return (
        <g>
          <circle cx="120" cy="138" r="72" fill={ink} />
          <circle cx="120" cy="138" r="60" fill="none" stroke={g} strokeWidth="1.8" />
          <polygon
            points="120,76 134,118 178,118 142,144 156,186 120,160 84,186 98,144 62,118 106,118"
            fill={accent}
          />
          <circle cx="120" cy="138" r="16" fill={g} />
          <circle cx="120" cy="138" r="7" fill={cream} />
        </g>
      );
  }
}

function MotifArtwork({
  motif,
  accent,
  ink = "#141414",
  cream = "#FAF5EB",
  gold = "#CFA349",
  idPrefix = "m",
}: {
  motif: ArchiveMotif;
  accent: string;
  ink?: string;
  cream?: string;
  gold?: string;
  idPrefix?: string;
}) {
  const gradId = `${idPrefix}-wash`;
  const goldGradId = `${idPrefix}-gold`;

  return (
    <svg
      viewBox="0 0 240 280"
      className="h-full w-full"
      shapeRendering="geometricPrecision"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={gradId} cx="50%" cy="42%" r="68%">
          <stop offset="0%" stopColor={cream} />
          <stop offset="70%" stopColor="#F2E9D8" />
          <stop offset="100%" stopColor="#E4D6BC" />
        </radialGradient>
        <linearGradient id={goldGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F2D98D" />
          <stop offset="50%" stopColor={gold} />
          <stop offset="100%" stopColor="#9A7122" />
        </linearGradient>
      </defs>

      {/* Fine cotton rag engraving paper */}
      <rect x="0" y="0" width="240" height="280" fill={`url(#${gradId})`} />

      {/* Micro double hairline border with beveled corners */}
      <rect
        x="10"
        y="10"
        width="220"
        height="260"
        fill="none"
        stroke={ink}
        strokeWidth="1"
        strokeOpacity="0.24"
      />
      <rect
        x="16"
        y="16"
        width="208"
        height="248"
        fill="none"
        stroke={`url(#${goldGradId})`}
        strokeWidth="1.2"
        strokeOpacity="0.72"
      />

      {/* Corner rosette pips */}
      {[
        [16, 16],
        [224, 16],
        [16, 264],
        [224, 264],
      ].map(([cx, cy], idx) => (
        <circle key={idx} cx={cx} cy={cy} r="2.6" fill={accent} />
      ))}

      {renderMotifEmblem(motif, accent, ink, cream, gold, goldGradId)}
    </svg>
  );
}

/**
 * Spine view rendered for flanking 66 books along the curved archival shelf
 */
export function BibleSpineFace({
  book,
  locale,
}: {
  book: ArchiveBookEntry;
  locale: Locale;
}) {
  const numStr = String(book.bookNumber).padStart(2, "0");

  return (
    <div
      className="relative flex h-full w-full flex-col items-center justify-between overflow-hidden rounded-[2px] border border-black/35 px-[3px] py-2 select-none"
      style={{
        background: `linear-gradient(90deg, rgba(0,0,0,0.42) 0%, ${book.spineTint} 16%, ${book.spineTint} 50%, ${book.spineTint} 84%, rgba(0,0,0,0.34) 100%)`,
        boxShadow:
          "inset 1px 0 0 rgba(255,255,255,0.22), inset -1px 0 0 rgba(0,0,0,0.4), inset 0 2px 3px rgba(255,255,255,0.12)",
      }}
    >
      {/* Top raised gold-tooled spine hub bands */}
      <div className="w-full space-y-[3px]">
        <div className="h-[2.5px] w-full bg-gradient-to-r from-[#8E6A20] via-[#F0D68A] to-[#8E6A20]" />
        <div className="text-center font-archive-sans text-[8.5px] font-bold tracking-[0.06em] text-[#FAF3E3] tabular-nums">
          {numStr}
        </div>
        <div className="h-[1px] w-full bg-[#F0D68A]/40" />
      </div>

      {/* Vertical crisp serif book title */}
      <div className="flex flex-1 items-center justify-center overflow-hidden py-1">
        <span
          className="font-archive-serif text-[11px] font-semibold tracking-[0.12em] uppercase text-[#FFF9ED] whitespace-nowrap"
          style={{
            writingMode: "vertical-rl",
            transform: "rotate(180deg)",
            textShadow: "0 1px 1px rgba(0,0,0,0.65)",
          }}
        >
          {locale === "ml" ? book.nameMl : book.nameEn}
        </span>
      </div>

      {/* Bottom hub band + Testament crest */}
      <div className="w-full space-y-1 flex flex-col items-center">
        <div className="h-[1.5px] w-full bg-gradient-to-r from-[#8E6A20] via-[#F0D68A] to-[#8E6A20]" />
        <span className="font-archive-sans text-[6.5px] font-semibold tracking-[0.14em] uppercase text-[#F5EFE2]/75">
          SBN
        </span>
        <span className="border border-[#F0D68A]/65 bg-black/25 px-1 py-[0.5px] font-archive-sans text-[6.5px] font-bold tracking-[0.08em] text-[#FFF9ED]">
          {book.testament}
        </span>
      </div>

      {/* Compositor-only distance darkening layer */}
      <div
        aria-hidden="true"
        className="spine-shade pointer-events-none absolute inset-0 bg-[#0C0B0A]"
        style={{ opacity: 0 }}
      />
    </div>
  );
}

/**
 * Centerpiece BIG BIBLE — ultra-detailed 4K hardcover leather/cloth volume with
 * metallic gold filigree corners, book-colored spine & binding bands, crystal-clear
 * book title plaque, and smooth 3D opening animation revealing a 2-page spread.
 */
export function BigBibleCenterFace({
  book,
  locale,
  onInspectSheet,
}: {
  book: ArchiveBookEntry;
  locale: Locale;
  onInspectSheet: () => void;
}) {
  const numStr = String(book.bookNumber).padStart(2, "0");
  const titleText = locale === "ml" ? book.nameMl : book.nameEn;

  return (
    <div className="relative h-full w-full select-none">
      {/* Outer Big Bible Binding & Gilded Page Block */}
      <div
        className="relative h-full w-full rounded-[4px]"
        style={{
          background: "#FAF5EA",
          border: `2px solid ${book.spineTint}`,
          boxShadow:
            "0 28px 52px -16px rgba(10,10,12,0.52), 0 8px 18px -6px rgba(10,10,12,0.28)",
          transformStyle: "preserve-3d",
        }}
      >
        {/* Right & bottom gilded deckle fore-edge page layers */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-[3px] bottom-[3px] right-[-7px] w-[7px] rounded-r-[3px]"
          style={{
            background:
              "repeating-linear-gradient(to right, #F6EFE0 0px, #CFA349 1.2px, #FBF6EC 2.4px)",
            borderTop: "1px solid rgba(35,28,18,0.5)",
            borderBottom: "1px solid rgba(35,28,18,0.5)",
            borderRight: "1.5px solid rgba(35,28,18,0.65)",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-[4px] right-[-4px] -bottom-[5px] h-[5px] rounded-b-[2px]"
          style={{
            background:
              "repeating-linear-gradient(to bottom, #F4ECE0 0px, #C6983C 1.2px, #FAF5EB 2.4px)",
            borderLeft: "1px solid rgba(35,28,18,0.45)",
            borderRight: "1px solid rgba(35,28,18,0.55)",
            borderBottom: "1px solid rgba(35,28,18,0.65)",
          }}
        />

        {/* Woven crimson/gold satin bookmark ribbon hanging cleanly beneath */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-[28%] -bottom-[18px] w-[10px] h-[22px] z-0 drop-shadow-sm"
          style={{
            background: `linear-gradient(90deg, ${book.plateAccent} 0%, #DFB85C 50%, ${book.spineTint} 100%)`,
            clipPath: "polygon(0 0, 100% 0, 100% 100%, 50% 74%, 0 100%)",
          }}
        />

        {/* FRONT HARDCOVER BOARD (Always closed at center; clicking opens book details) */}
        <div
          onClick={(e) => {
            e.stopPropagation();
            onInspectSheet();
          }}
          className="absolute inset-0 rounded-[3px] overflow-hidden cursor-pointer"
          style={{
            background: `linear-gradient(145deg, ${book.spineTint} 0%, #141210 115%)`,
            boxShadow:
              "inset 7px 0 14px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.22), inset -2px 0 6px rgba(0,0,0,0.3)",
          }}
        >
          {/* Fine double gold-foil inner border */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[6px] rounded-[2px] border border-[#DFB85C]/65"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[10px] rounded-[1px] border border-[#DFB85C]/30"
          />

          {/* Metallic brass/gold filigree corner brackets */}
          <div aria-hidden="true" className="pointer-events-none absolute top-[6px] left-[6px] h-3 w-3 border-t-2 border-l-2 border-[#F2D98D]" />
          <div aria-hidden="true" className="pointer-events-none absolute top-[6px] right-[6px] h-3 w-3 border-t-2 border-r-2 border-[#F2D98D]" />
          <div aria-hidden="true" className="pointer-events-none absolute bottom-[6px] left-[6px] h-3 w-3 border-b-2 border-l-2 border-[#F2D98D]" />
          <div aria-hidden="true" className="pointer-events-none absolute bottom-[6px] right-[6px] h-3 w-3 border-b-2 border-r-2 border-[#F2D98D]" />

          {/* Left spine rib creases */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 bottom-0 left-0 w-[10px] border-r border-black/35 bg-gradient-to-r from-black/40 via-white/10 to-black/15"
          />

          <div className="relative flex h-full w-full flex-col justify-between p-3.5 pl-4 sm:p-4 sm:pl-5 text-[#FFF9ED]">
            {/* Top Header Band: Holy Bible Seal + Book Count */}
            <div className="flex items-center justify-between text-[7px] font-archive-sans font-bold tracking-[0.18em] uppercase text-[#F2D98D]">
              <span>HOLY SCRIPTURE</span>
              <span className="border border-[#F2D98D]/50 bg-black/30 px-1.5 py-[1px] tabular-nums text-[#FFF9ED]">
                {numStr} / 66
              </span>
            </div>

            {/* Crisp High-Contrast Cotton Plaque with 4K Book Name + Original Script */}
            <div className="my-1 rounded-[2px] border border-[#DFB85C]/75 bg-[#FAF5EA] px-2.5 py-2 text-[#141414] shadow-[0_2px_8px_rgba(0,0,0,0.32)]">
              <div className="flex items-center justify-between gap-1">
                <span
                  className="font-archive-sans text-[6.5px] font-bold uppercase tracking-[0.15em]"
                  style={{ color: book.plateAccent }}
                >
                  {locale === "ml" ? book.divisionMl : book.divisionEn}
                </span>
                <span className="font-archive-sans text-[6.5px] font-bold text-[#6D6A63] tabular-nums">
                  {book.romanNum}
                </span>
              </div>
              <h3
                className={`mt-0.5 font-archive-serif font-bold leading-[1.06] tracking-[-0.015em] text-[#141414] truncate ${
                  locale === "ml"
                    ? "scripture-serif-ml text-[15px] sm:text-[17px]"
                    : "text-[18px] sm:text-[21px]"
                }`}
              >
                {titleText}
              </h3>
              <p className="mt-0.5 font-archive-sans text-[7.5px] font-medium tracking-[0.06em] text-[#57524A] truncate">
                {book.originalTitle} · {locale === "ml" ? book.nameEn : book.nameMl}
              </p>
            </div>

            {/* Central Duotone Archival Engraving Medallion */}
            <div className="my-1 flex-1 min-h-0 overflow-hidden rounded-[2px] border border-[#DFB85C]/70 shadow-inner">
              <MotifArtwork
                motif={book.motif}
                accent={book.plateAccent}
                idPrefix={`cover-${book.id}`}
              />
            </div>

            {/* Footer Plaque: Era / Chapters / Accent Color Swatch */}
            <div className="flex items-center justify-between pt-1 text-[7px] font-archive-sans font-semibold uppercase tracking-[0.14em] text-[#F2D98D]">
              <span className="truncate">
                {book.chapterCount} CH · {book.testament} · {book.eraLabel}
              </span>
              <span
                className="ml-1.5 inline-block h-2 w-2 shrink-0 rounded-full border border-[#F2D98D]"
                style={{ backgroundColor: book.plateAccent }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * High-detail archival plate SVG rendered inside the Ink-Bleed Expanding Detail Sheet
 */
export function IlluminatedBookPlateSvg({
  book,
  locale,
}: {
  book: ArchiveBookEntry;
  locale: Locale;
}) {
  return (
    <g>
      <rect x="0" y="0" width="360" height="520" fill="#F4EFE4" />
      <rect x="14" y="14" width="332" height="492" fill="none" stroke="#141414" strokeWidth="1.2" strokeOpacity="0.32" />
      <rect x="20" y="20" width="320" height="480" fill="none" stroke={book.plateAccent} strokeWidth="0.9" strokeOpacity="0.55" />

      {/* Top Plate Header */}
      <text
        x="34"
        y="48"
        fontSize="10"
        fontFamily="Inter Tight, sans-serif"
        fontWeight="600"
        letterSpacing="2.4"
        fill="#6D6A63"
      >
        SBN CANONICAL ARCHIVE · VOL. {String(book.bookNumber).padStart(2, "0")}
      </text>
      <text
        x="326"
        y="48"
        textAnchor="end"
        fontSize="10"
        fontFamily="Inter Tight, sans-serif"
        fontWeight="700"
        letterSpacing="1.6"
        fill={book.plateAccent}
      >
        {book.testament} · {book.chapterCount} CH
      </text>

      {/* Book Title Display */}
      <text
        x="34"
        y="86"
        fontSize="30"
        fontFamily={locale === "ml" ? "var(--font-sans-ml)" : "Newsreader, Georgia, serif"}
        fontWeight="600"
        fill="#141414"
      >
        {locale === "ml" ? book.nameMl : book.nameEn}
      </text>
      <text
        x="34"
        y="108"
        fontSize="11.5"
        fontFamily="Inter Tight, sans-serif"
        letterSpacing="1.5"
        fill={book.plateAccent}
      >
        {book.originalTitle}
      </text>

      {/* Scaled crisp engraving plate */}
      <g transform="translate(34, 126) scale(1.216, 1.13)">
        <MotifArtwork
          motif={book.motif}
          accent={book.plateAccent}
          idPrefix={`sheet-${book.id}`}
        />
      </g>

      {/* Lower Scripture Seal */}
      <line x1="34" y1="454" x2="326" y2="454" stroke="#141414" strokeOpacity="0.22" />
      <text
        x="34"
        y="476"
        fontSize="10.5"
        fontFamily="Inter Tight, sans-serif"
        fontWeight="600"
        letterSpacing="1.8"
        fill="#141414"
      >
        {book.keyVerseRef.toUpperCase()}
      </text>
      <text
        x="326"
        y="476"
        textAnchor="end"
        fontSize="10"
        fontFamily="Inter Tight, sans-serif"
        letterSpacing="1.5"
        fill="#6D6A63"
      >
        {book.eraLabel}
      </text>
    </g>
  );
}
