import { BBL_TO_CUBIC_METER, FOOT_TO_METER, INCH_TO_METER, POUND_TO_KILOGRAM, PSI_TO_PASCAL } from "@mud-ops/constants"


export const convert = {
  inchToMeter(value: number): number {
    return value * INCH_TO_METER
  },

  meterToInch(value: number): number {
    return value / INCH_TO_METER
  },

  footToMeter(value: number): number {
    return value * FOOT_TO_METER
  },

  meterToFoot(value: number): number {
    return value / FOOT_TO_METER
  },

  barrelToCubicMeter(value: number): number {
    return value * BBL_TO_CUBIC_METER
  },

  cubicMeterToBarrel(value: number): number {
    return value / BBL_TO_CUBIC_METER
  },

  poundToKilogram(value: number): number {
    return value * POUND_TO_KILOGRAM
  },

  kilogramToPound(value: number): number {
    return value / POUND_TO_KILOGRAM
  },

  psiToPascal(value: number): number {
    return value * PSI_TO_PASCAL
  },

  pascalToPsi(value: number): number {
    return value / PSI_TO_PASCAL
  },
} as const