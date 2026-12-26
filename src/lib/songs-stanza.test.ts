import test from "node:test";
import assert from "node:assert/strict";
import { parseSongStanza } from "./songs-stanza";

test("extracts space-separated stanza number for Malayalam and Manglish stanzas", () => {
  assert.deepEqual(
    parseSongStanza("1 കാഹളനാദം കേട്ടിടുന്ന നാളിൽ\nഹല്ലേലുയ്യാ ഗീതം"),
    {
      stanzaNumber: "1",
      body: "കാഹളനാദം കേട്ടിടുന്ന നാളിൽ\nഹല്ലേലുയ്യാ ഗീതം",
    }
  );

  assert.deepEqual(
    parseSongStanza("2 ennini njaan chernnidum ponnumokham kaanuvan"),
    {
      stanzaNumber: "2",
      body: "ennini njaan chernnidum ponnumokham kaanuvan",
    }
  );
});

test("handles already-dotted stanza numbers without producing double dots", () => {
  assert.deepEqual(
    parseSongStanza("1. ലോകം ദുഷിച്ചിടുമ്പോൾ\nദൈവം സ്നേഹിക്കുന്നു"),
    {
      stanzaNumber: "1",
      body: "ലോകം ദുഷിച്ചിടുമ്പോൾ\nദൈവം സ്നേഹിക്കുന്നു",
    }
  );
});

test("keeps unnumbered choruses and numeric lyrics untouched", () => {
  assert.deepEqual(
    parseSongStanza("ആ.. ആ.. ആ.. ആ..\nഎന്നു കാണും യേശുരാജനെ"),
    {
      stanzaNumber: null,
      body: "ആ.. ആ.. ആ.. ആ..\nഎന്നു കാണും യേശുരാജനെ",
    }
  );

  assert.deepEqual(parseSongStanza("1 John 4: 7 and 8."), {
    stanzaNumber: null,
    body: "1 John 4: 7 and 8.",
  });

  assert.deepEqual(parseSongStanza("10 thousand reasons for my heart"), {
    stanzaNumber: null,
    body: "10 thousand reasons for my heart",
  });

  assert.deepEqual(parseSongStanza("1 2 1 2 3 4"), {
    stanzaNumber: null,
    body: "1 2 1 2 3 4",
  });
});
