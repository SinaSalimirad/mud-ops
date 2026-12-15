---
name: engineering-calculations
description: Use for BHA, wellbore, drill string, mud pump, volume, clearance, hydraulics and other drilling-fluid engineering calculations, unit conversions or numerical verification in MudOps.
---

# Engineering calculations

Read AGENTS.md, packages/calcs, packages/constants and affected contracts.
Use the excel-reverse-engineering skill when translating workbook formulas.

## Implementation

- Define inputs, outputs, units, reference depth, applicability and assumptions
  before coding. Identify measured, nominal, planned and estimated values.
- Implement formulas as pure, deterministic, framework-independent TypeScript
  functions in packages/calcs. Reuse shared constants and conversion helpers.
  Do not depend on database, React, browser APIs or network.
- Use consistent SI internally; convert at application boundaries. Store geometry
  to four decimal places as defined by existing validation. Do not round
  intermediates unnecessarily; format final values separately.
- Validate finite inputs, dimensions, domain bounds and result ranges. Avoid
  equality comparisons on derived floating-point values where tolerance matters.
- Never turn an unknown ID or length into zero. Report incomplete totals as
  incomplete; distinguish a solid cylinder (ID=0) from an unknown bore.
- Preserve source geometry and do not persist calculated values unless history or
  performance explicitly requires a versioned snapshot or consistent cache.

## BHA and wellbore specifics

- Position 1 is the bottom-most component in the current BHA model. Calculate
  offsets from the bottom reference; do not equate bottom MD with hole TD.
- For nominal cylindrical geometry, external area is pi*OD^2/4, internal area
  pi*ID^2/4, and steel area their difference. Multiply by length for volumes.
- Closed-end displacement is an envelope estimate for cylindrical geometry, not
  a verified physical volume of an irregular tool. Motors, scrapers, stabilizers,
  bits and whipstocks may require manufacturer or measured geometry.
- Annular area is pi*(bore^2-OD^2)/4. Use casing ID or actual open-hole diameter;
  split components at section boundaries. Handle gaps, nested bores, interference
  and zero nominal clearance explicitly. Do not imply safe passage from nominal
  clearance alone.
- Keep MD and TVD distinct; decide explicitly how above-reference placement is
  handled. Do not silently infer survey or run data.
- TFA uses nozzle area times quantity (convert 32nds of an inch first); measured
  TFA overrides require explicit provenance. Pressure-loss models need documented
  assumptions, inputs and applicability, not invented coefficients.

## Verification

Write independent reference tests, including units, null/zero, invalid geometry,
mixed configurations, interval boundaries and numerical precision. Check physical
identities when applicable (external = internal + steel). Compare Excel results
only for equivalent inputs and assumptions. Document deviations and unverified
models. Never present these estimates as validated operational or well-control
decisions without appropriate engineering review.

Report formula references, assumptions, input/output units, test results and
limitations. Use the testing skill for the verification workflow.
