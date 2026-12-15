import test from "node:test";
import assert from "node:assert/strict";

// gwt.js forventer browsermiljøet; det mindste nødvendige sættes op her.
globalThis.window = globalThis;
globalThis.location = { origin: "https://all.studieplus.dk" };
await import("../src/config.js");
await import("../src/errors.js");
await import("../src/gwt.js");

const { parseScheduleData } = globalThis.StudySyncGwt;

// Opdigtede skemasvar (ingen rigtige data) med samme opbygning som Studie+'s skemaservice.
const strings = [
  "java.util.ArrayList/4159755760",
  "dk.uddata.model.skema.SkemaBegivenhed/1234567890",
  "dk.uddata.gwt.comm.shared.UDate/2314285719",
  "Køreprøve/time",
  "Matematik",
  "dk.uddata.model.skema.PersSkemaData/2623342155",
  "java.util.HashMap/1797211028",
  "java.lang.Integer/3438268394",
  "dk.uddata.model.skema.Aarstyp/3436335387",
  "dk.uddata.model.skema.Aarstyp$AarsagsType/1185577946",
  "dk.uddata.model.skema.Aarstyp$AmuKode/1890370738",
  "dk.uddata.model.skema.Aarstyp$Status/2076508582",
  "Sygdom"
];
const S = text => strings.indexOf(text) + 1;
const LIST = 1, LESSON = 2, DATE = 3, PERS = 6, MAP = 7, INT = 8, AARSTYP = 9, TYPE = 10, AMU = 11, STATUS = 12;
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
const response = (read, table = strings) => [...[...read].reverse(), table, 0, 7];

test("et tal, der peger på almindelig tekst med '/', læses som tal og ikke som en ukendt type (E403)", () => {
  const result = parseScheduleData(response([LIST, 1, ...lesson(S("Køreprøve/time"))]));
  assert.equal(result.length, 1);
  assert.equal(result[0].subject, "Matematik");
  assert.equal(result[0].date, "2026-12-15");
  assert.equal(result[0].start, "08:15");
  assert.equal(result[0].end, "09:45");
});

test("fraværsårsager (Aarstyp) med det nye talfelt fra december 2026 læses uden E402", () => {
  // Aarstyp: type, (ref), tal, AMU-kode, navn, NYT talfelt, status. Den anden bruger henvisninger.
  const aarsager = [
    MAP, 2,
    INT, 32, AARSTYP, TYPE, 2, -3, 1, AMU, 3, S("Køreprøve/time"), 0, STATUS, 0,
    INT, 33, AARSTYP, TYPE, 0, -8, 1, -6, S("Sygdom"), 1, -7
  ];
  const read = [
    PERS,
    ...aarsager, 0, 0, 0,          // årsager + tre felter + legacy-listen
    0, 0, 0, 0,
    0, 0, 0, 0, 0, 0, 0, 0, 0,
    0, 0, 0,
    MAP, 1, INT, 20, LIST, 1, ...lesson(4242), // lektioner pr. dato
    0                               // ingen noter
  ];
  const result = parseScheduleData(response(read));
  assert.equal(result.length, 1);
  assert.equal(result[0].lessonId, 4242);
  assert.equal(result[0].subject, "Matematik");
});

test("ægte ukendte GWT-typer stopper stadig synkroniseringen med E403", () => {
  const extra = [...strings, "dk.uddata.model.skema.NyType/42"];
  assert.throws(() => parseScheduleData(response([extra.length], extra)), error => error.code === "E403");
});
