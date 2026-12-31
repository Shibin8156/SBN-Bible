import test from "node:test";
import assert from "node:assert/strict";
import {
  hasChordProMarkers,
  isMusicalChordToken,
  parseChordProLine,
  parseChordProSlide,
  recordTapTempo,
  stripChordProChords,
  transposeChordProText,
  transposeChordSymbol,
} from "./chordpro.ts";

test("stripChordProChords removes inline chords but keeps section labels", () => {
  const input = "[Chorus]\n[G]Amazing [D/F#]grace how [Em7]sweet the [C]sound";
  assert.equal(stripChordProChords(input), "[Chorus]\nAmazing grace how sweet the sound");
});

test("isMusicalChordToken distinguishes musical chords from section headers", () => {
  assert.equal(isMusicalChordToken("G"), true);
  assert.equal(isMusicalChordToken("Am7"), true);
  assert.equal(isMusicalChordToken("D/F#"), true);
  assert.equal(isMusicalChordToken("Bb"), true);
  assert.equal(isMusicalChordToken("Chorus"), false);
  assert.equal(isMusicalChordToken("Verse 1"), false);
});

test("hasChordProMarkers detects chorded lyrics accurately", () => {
  assert.equal(hasChordProMarkers("[G]Blessed assurance [C]Jesus is [G]mine"), true);
  assert.equal(hasChordProMarkers("[Chorus]\nBlessed assurance"), false);
});

test("parseChordProLine aligns chords over lyric segments with transpose", () => {
  const parsed = parseChordProLine("[C]Blessed as[F]surance [G]mine", 2);
  assert.equal(parsed.hasChords, true);
  assert.equal(parsed.plainText, "Blessed assurance mine");
  assert.deepEqual(parsed.segments, [
    { chord: "D", lyric: "Blessed as" },
    { chord: "G", lyric: "surance " },
    { chord: "A", lyric: "mine" },
  ]);
});

test("transposeChordSymbol handles slash chords cleanly", () => {
  assert.equal(transposeChordSymbol("D/F#", 2), "E/G#");
  assert.equal(transposeChordSymbol("C", -1), "B");
});

test("transposeChordProText transforms whole slide while keeping plain lyrics intact", () => {
  const src = "[G]Holy, [Em]holy, [C]Lord God Al[D]mighty";
  const out = transposeChordProText(src, 2);
  assert.equal(out, "[A]Holy, [F#m]holy, [D]Lord God Al[E]mighty");
  assert.equal(parseChordProSlide(src).length, 1);
});

test("recordTapTempo calculates clamped BPM and resets after idle gap", () => {
  let state = recordTapTempo({ taps: [], bpm: null }, 1000);
  assert.equal(state.bpm, null);

  // 500ms apart = 120 BPM
  state = recordTapTempo(state, 1500);
  assert.equal(state.bpm, 120);
  state = recordTapTempo(state, 2000);
  assert.equal(state.bpm, 120);

  // After 4s idle gap, restart tap window while keeping previous BPM until next tap
  state = recordTapTempo(state, 6000);
  assert.equal(state.taps.length, 1);
  assert.equal(state.bpm, 120);
  // Now 1000ms apart = 60 BPM
  state = recordTapTempo(state, 7000);
  assert.equal(state.bpm, 60);
});

import { parseChordProSongSheet } from "./chordpro.ts";

test("parseChordProSongSheet extracts metadata directives, sections, and slides", () => {
  const sheet = `{title: Way Maker}
{artist: Sinach}
{key: E}
{tempo: 68}

{start_of_verse: Verse 1}
[E]You are here, moving in our midst
[B]I worship You, I worship You
{end_of_verse}

{soc}
[E]Way maker, miracle worker
[B]Promise keeper, light in the darkness
{eoc}
---
[E]That is who You are`;

  const parsed = parseChordProSongSheet(sheet);
  assert.equal(parsed.title, "Way Maker");
  assert.equal(parsed.author, "Sinach");
  assert.equal(parsed.key, "E");
  assert.equal(parsed.tempo, 68);
  assert.equal(parsed.slides.length, 3);
  assert.ok(parsed.slides[0].startsWith("[Verse 1]\n[E]You are here"));
  assert.ok(parsed.slides[1].startsWith("[Chorus]\n[E]Way maker"));
  assert.equal(parsed.slides[2], "[E]That is who You are");
});

