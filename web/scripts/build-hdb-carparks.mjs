// Builds src/data/hdb-carparks.json: every HDB carpark with its address and lat/lng.
// Run once (or when HDB adds carparks):   node scripts/build-hdb-carparks.mjs
//
// Source: "HDB Carpark Information" on data.gov.sg (Singapore Open Data Licence).
// Its coordinates are SVY21 (Singapore's map grid, in metres), so we convert them to WGS84 lat/lng,
// the system GPS and map apps use. Live free-lot counts come from a different API at request time
// (see src/lib/moto-lots.ts); this file only holds where each carpark is.

import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const RESOURCE = "d_23f946fa557947f93a8043bbef41dd09";
const OUT = join(dirname(fileURLToPath(import.meta.url)), "..", "src", "data", "hdb-carparks.json");

// ---------------------------------------------------------------
// SVY21 -> WGS84 (standard inverse Transverse Mercator for SVY21)
// Constants from the Singapore Land Authority's SVY21 definition.
// ---------------------------------------------------------------
const a = 6378137; // WGS84 semi-major axis (m)
const f = 1 / 298.257223563; // WGS84 flattening
const oLat = 1.366666; // origin latitude
const oLon = 103.833333; // origin longitude
const oN = 38744.572; // false northing
const oE = 28001.642; // false easting
const k = 1; // scale factor

const rad = Math.PI / 180;
const b = a * (1 - f);
const e2 = 2 * f - f * f;
const e4 = e2 * e2;
const e6 = e4 * e2;
const A0 = 1 - e2 / 4 - (3 * e4) / 64 - (5 * e6) / 256;
const A2 = (3 / 8) * (e2 + e4 / 4 + (15 * e6) / 128);
const A4 = (15 / 256) * (e4 + (3 * e6) / 4);
const A6 = (35 * e6) / 3072;
const n = (a - b) / (a + b);
const n2 = n * n, n3 = n2 * n, n4 = n2 * n2;
const G = a * (1 - n) * (1 - n2) * (1 + (9 * n2) / 4 + (225 * n4) / 64) * rad;

/** Meridian distance from the equator to latitude `lat` (degrees). */
const calcM = (lat) => {
  const r = lat * rad;
  return a * (A0 * r - A2 * Math.sin(2 * r) + A4 * Math.sin(4 * r) - A6 * Math.sin(6 * r));
};

/** SVY21 northing/easting (metres) -> { lat, lng } in degrees. */
function svy21ToLatLng(N, E) {
  const Mprime = calcM(oLat) + (N - oN) / k;
  const sigma = (Mprime / G) * rad;
  const latPrime =
    sigma +
    ((3 * n) / 2 - (27 * n3) / 32) * Math.sin(2 * sigma) +
    ((21 * n2) / 16 - (55 * n4) / 32) * Math.sin(4 * sigma) +
    ((151 * n3) / 96) * Math.sin(6 * sigma) +
    ((1097 * n4) / 512) * Math.sin(8 * sigma);

  const sin2 = Math.sin(latPrime) ** 2;
  const rho = (a * (1 - e2)) / Math.pow(1 - e2 * sin2, 1.5);
  const v = a / Math.sqrt(1 - e2 * sin2);
  const psi = v / rho, psi2 = psi * psi, psi3 = psi2 * psi, psi4 = psi3 * psi;
  const t = Math.tan(latPrime), t2 = t * t, t4 = t2 * t2, t6 = t4 * t2;
  const Ep = E - oE;
  const x = Ep / (k * v), x3 = x ** 3, x5 = x ** 5, x7 = x ** 7;

  const latFactor = t / (k * rho);
  const lat =
    latPrime -
    latFactor * ((Ep * x) / 2) +
    latFactor * ((Ep * x3) / 24) * (-4 * psi2 + 9 * psi * (1 - t2) + 12 * t2) -
    latFactor * ((Ep * x5) / 720) *
      (8 * psi4 * (11 - 24 * t2) - 12 * psi3 * (21 - 71 * t2) + 15 * psi2 * (15 - 98 * t2 + 15 * t4) + 180 * psi * (5 * t2 - 3 * t4) + 360 * t4) +
    latFactor * ((Ep * x7) / 40320) * (1385 - 3633 * t2 + 4095 * t4 + 1575 * t6);

  const sec = 1 / Math.cos(lat);
  const lon =
    oLon * rad +
    x * sec -
    ((x3 * sec) / 6) * (psi + 2 * t2) +
    ((x5 * sec) / 120) * (-4 * psi3 * (1 - 6 * t2) + psi2 * (9 - 68 * t2) + 72 * psi * t2 + 24 * t4) -
    ((x7 * sec) / 5040) * (61 + 662 * t2 + 1320 * t4 + 720 * t6);

  return { lat: lat / rad, lng: lon / rad };
}

// ---------------------------------------------------------------
// Download every record (the API pages results), convert, save
// ---------------------------------------------------------------
const rows = [];
for (let offset = 0; ; offset += 1000) {
  const url = `https://data.gov.sg/api/action/datastore_search?resource_id=${RESOURCE}&limit=1000&offset=${offset}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`data.gov.sg ${res.status} at offset ${offset}`);
  const page = (await res.json()).result.records;
  rows.push(...page);
  if (page.length < 1000) break;
}

const round = (x) => Math.round(x * 1e6) / 1e6; // ~0.1 m precision is plenty
const carparks = rows
  .filter((r) => r.x_coord && r.y_coord)
  .map((r) => {
    const { lat, lng } = svy21ToLatLng(Number(r.y_coord), Number(r.x_coord)); // y = northing, x = easting
    return { no: r.car_park_no, address: r.address, lat: round(lat), lng: round(lng) };
  });

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify(carparks));
console.log(`Saved ${carparks.length} HDB carparks to ${OUT}`);
console.log("Check:", carparks.find((c) => c.no === "ACB")); // Albert Centre, should be about 1.3011, 103.8545
