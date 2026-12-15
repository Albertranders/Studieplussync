import test from "node:test";
import assert from "node:assert/strict";

// gwt.js forventer browsermiljøet; det mindste nødvendige sættes op her.
globalThis.window = globalThis;
globalThis.location = { origin: "https://all.studieplus.dk" };
await import("../src/config.js");
await import("../src/errors.js");
await import("../src/gwt.js");

const { parseScheduleData } = globalThis.StudySyncGwt;

// Opdigtet skemasvar med én lektion (ingen rigtige data). Strengtabellen indeholder en
// almindelig tekst med "/" i ("Køreprøve/teori"), som ikke er et GWT-typenavn.
const strings = [
  "java.util.ArrayList/4159755760",
  "dk.uddata.model.skema.SkemaBegivenhed/1234567890",
  "dk.uddata.gwt.comm.shared.UDate/2314285719",
  "Køreprøve/teori",
  "Matematik"
];
const S = text => strings.indexOf(text) + 1;
const LIST = 1, LESSON = 2, DATE = 3;
const date = (y, m, d, h, mi) => [DATE, 0, y - 1900, m - 1, d, h, mi, 0];

// Felterne i den rækkefølge, readLesson læser dem.
const lesson = id => [
  LESSON,
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  S("Matematik"), 0, 0,
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  id, 0, 0,
  ...date(2026, 12, 15, 9, 45), ...date(2026, 12, 15, 8, 15),
  0, 0, 0
];
const response = items => {
  const read = [LIST, items.length, ...items.flat()];
  return [...read.reverse(), strings, 0, 7];
};

test("et tal, der peger på almindelig tekst med '/', læses som tal og ikke som en ukendt type (E403)", () => {
  const result = parseScheduleData(response([lesson(S("Køreprøve/teori"))]));
  assert.equal(result.length, 1);
  assert.equal(result[0].subject, "Matematik");
  assert.equal(result[0].date, "2026-12-15");
  assert.equal(result[0].start, "08:15");
  assert.equal(result[0].end, "09:45");
});

test("ægte ukendte GWT-typer stopper stadig synkroniseringen med E403", () => {
  const extra = [...strings, "dk.uddata.model.skema.NyType/42"];
  const decoded = response([[extra.length]]);
  decoded[decoded.length - 3] = extra;
  assert.throws(() => parseScheduleData(decoded), error => error.code === "E403");
});
