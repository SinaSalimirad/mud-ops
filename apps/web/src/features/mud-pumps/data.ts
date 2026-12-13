export type MudPumpEquipment = {
  id: string
  number: number
  model: string
  type: string
  strokeLengthIn: number
  efficiencyPercent: number
  linerDiameterIn: number
  gallonsPerStroke: number
  spm: number | null
}

export const sampleMudPumpSnapshot: {
  sourceWellName: string
  sourceRigName: string
  reportName: string
  reportNumber: number
  reportDateLabel: string
  flowRateGpm: number
  standpipePressurePsi: number
  pumps: MudPumpEquipment[]
} = {
  sourceWellName: "PYW-24ST1",
  sourceRigName: "GPTK-G2",
  reportName: "DMR-SAVA-008",
  reportNumber: 8,
  reportDateLabel: "04 Aug 2026",
  flowRateGpm: 352,
  standpipePressurePsi: 1460,
  pumps: [
    {
      id: "pump-1",
      number: 1,
      model: "FH 1500",
      type: "Triplex",
      strokeLengthIn: 12,
      efficiencyPercent: 95,
      linerDiameterIn: 6,
      gallonsPerStroke: 4.19,
      spm: 42,
    },
    {
      id: "pump-2",
      number: 2,
      model: "FH 1500",
      type: "Triplex",
      strokeLengthIn: 12,
      efficiencyPercent: 95,
      linerDiameterIn: 6,
      gallonsPerStroke: 4.19,
      spm: 42,
    },
    {
      id: "pump-3",
      number: 3,
      model: "FH 1500",
      type: "Triplex",
      strokeLengthIn: 12,
      efficiencyPercent: 95,
      linerDiameterIn: 6.5,
      gallonsPerStroke: 4.91,
      spm: null,
    },
  ],
}
