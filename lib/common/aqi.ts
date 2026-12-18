/**
 * @module Aqi
 * US EPA AQI from PM2.5, using the 2024 breakpoints so Homey `level_aqi`
 * agrees with current AirGradient firmware and the EPA category scale.
 *
 * Firmware `PMSBase::pm25ToAQI` has used these concentration cuts since
 * release 3.1.11. The index edges 50 / 100 / 150 / 200 / 300 / 500 did not
 * move in that revision. Inside a band the index is the EPA piecewise-linear map
 *   I = (I_high − I_low) / (C_high − C_low) × (C − C_low) + I_low
 * truncated toward zero, because the firmware returns that expression as an `int`.
 * EPA rounds half up, so a fraction of 0.5 or more is one point lower here.
 * Nowcast and 24-hour averaging are intentionally not applied: the monitor
 * displays the nowcast-free conversion of the current concentration.
 * Above 325.4 µg/m³ the scale is saturated at 500, matching the firmware.
 *
 * ponytail: the moderate band uses EPA C_low 9.1. Firmware subtracts 9.0 while
 * dividing by (35.4 − 9.1), so an integer concentration can disagree with the
 * monitor by one index point. Categories still meet at the same cuts.
 * Upgrade: copy that firmware expression if a 1-point match is required.
 *
 * @see https://document.airnow.gov/technical-assistance-document-for-the-reporting-of-daily-air-quailty.pdf — EPA AQI Technical Assistance Document (May 2026, Table 6)
 * @see https://aqs.epa.gov/aqsweb/documents/codetables/aqi_breakpoints.html — EPA AQS AQI breakpoint table
 * @see https://github.com/Open-Air-Foundation/firmware-one-openair/blob/master/src/PMS/PMS.cpp — AirGradient firmware `pm25ToAQI`
 */

/**
 * Homey `level_aqi` enum ids on the EPA six-band scale.
 * Stock Homey values stop at four bands, so outdoor drivers override them;
 * these ids have to match that override or Flow conditions never hit.
 */
export type AqiLevel =
  | 'good'
  | 'moderate'
  | 'unhealthy_sensitive'
  | 'unhealthy'
  | 'very_unhealthy'
  | 'hazardous';

/**
 * Piecewise-linear concentration→AQI bands from the 2024 EPA PM2.5 table.
 *
 * Lookup uses `<= cHigh` and walks the table in order, so a concentration
 * sitting on a breakpoint gets that band's high index. The 0.1 µg/m³ gaps are
 * the EPA table's; a value inside a gap falls through to the next band and
 * truncates back to the previous category ceiling. The last band ends at
 * 325.4 µg/m³, where the index is already 500.
 *
 * @see https://github.com/Open-Air-Foundation/firmware-one-openair/blob/master/src/PMS/PMS.cpp
 */
const PM25_TO_AQI_BANDS: ReadonlyArray<{
  readonly cLow: number;
  readonly cHigh: number;
  readonly iLow: number;
  readonly iHigh: number;
}> = [
  {
    cLow: 0.0, cHigh: 9.0, iLow: 0, iHigh: 50,
  },
  {
    cLow: 9.1, cHigh: 35.4, iLow: 51, iHigh: 100,
  },
  {
    cLow: 35.5, cHigh: 55.4, iLow: 101, iHigh: 150,
  },
  {
    cLow: 55.5, cHigh: 125.4, iLow: 151, iHigh: 200,
  },
  {
    cLow: 125.5, cHigh: 225.4, iLow: 201, iHigh: 300,
  },
  {
    cLow: 225.5, cHigh: 325.4, iLow: 301, iHigh: 500,
  },
];

/**
 * Inclusive US AQI upper bounds for `level_aqi`.
 * EPA closes each category on the high side, so an index of exactly 50 stays Good.
 */
const AQI_TO_LEVEL: ReadonlyArray<{ readonly max: number; readonly level: AqiLevel }> = [
  { max: 50, level: 'good' },
  { max: 100, level: 'moderate' },
  { max: 150, level: 'unhealthy_sensitive' },
  { max: 200, level: 'unhealthy' },
  { max: 300, level: 'very_unhealthy' },
  { max: Infinity, level: 'hazardous' },
];

/**
 * PM2.5 (µg/m³) to a US AQI index, truncated the way the firmware `int` return is.
 * Truncation toward zero is required: rounding half up would disagree with the
 * monitor by a point whenever the linear map lands on n.5 or above.
 * Negative concentrations are treated as zero; a missing reading stays unset
 * rather than becoming AQI 0, which is a real "good" value.
 *
 * @param pm25 - PM2.5 mass concentration in µg/m³
 */
export function pm25ToUsAqi(pm25: number | null | undefined): number | null {
  if (pm25 === undefined || pm25 === null || Number.isNaN(pm25)) {
    return null;
  }

  const concentration = Math.max(0, pm25);
  const band = PM25_TO_AQI_BANDS.find((entry) => concentration <= entry.cHigh);
  if (!band) {
    return 500;
  }

  const aqi = ((band.iHigh - band.iLow) / (band.cHigh - band.cLow)) * (concentration - band.cLow) + band.iLow;
  return Math.trunc(aqi);
}

/**
 * US AQI index to the `level_aqi` enum.
 * Flow cards and the capability store the band id, not the 0–500 index.
 *
 * @param aqi - US AQI index (0–500)
 */
export function aqiLevelFromUsAqi(aqi: number | null | undefined): AqiLevel | null {
  if (aqi === undefined || aqi === null || Number.isNaN(aqi)) {
    return null;
  }

  return AQI_TO_LEVEL.find((band) => aqi <= band.max)?.level ?? 'hazardous';
}
