import { Link } from "@tanstack/react-router"
import {
  ActivityIcon,
  DropletsIcon,
  GaugeIcon,
  InfoIcon,
  WrenchIcon,
} from "lucide-react"
import { Rig } from "@/components/icons/rig"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useActiveWell } from "@/features/wellbore/active-well"
import { WellModuleNavigation } from "@/features/wells/components/well-module-navigation"
import { directorySearch } from "@/features/wells/components/wells-directory"
import { useWells } from "@/features/wells/data"
import { sampleMudPumpSnapshot } from "../data"

export function MudPumpsWorkspace({ wellId }: { wellId: string }) {
  const { well } = useActiveWell()
  const snapshot = sampleMudPumpSnapshot
  const runningPumps = snapshot.pumps.filter(
    (pump) => pump.spm !== null && pump.spm > 0,
  ).length
  const isSampleWell =
    well.name.trim().toLowerCase() ===
    snapshot.sourceWellName.toLowerCase()

  const metrics = [
    {
      label: "Installed pumps",
      value: String(snapshot.pumps.length),
      hint: "Configured on the source rig",
      icon: WrenchIcon,
    },
    {
      label: "Running pumps",
      value: runningPumps + " / " + snapshot.pumps.length,
      hint: "Based on recorded SPM",
      icon: ActivityIcon,
    },
    {
      label: "Total flow rate",
      value: formatNumber(snapshot.flowRateGpm) + " GPM",
      hint: "Reported by the DMR",
      icon: DropletsIcon,
    },
    {
      label: "Standpipe pressure",
      value: formatNumber(snapshot.standpipePressurePsi) + " psi",
      hint: "Recorded SPP",
      icon: GaugeIcon,
    },
  ]

  return (
    <main className="@container min-w-0 space-y-6">
      <MudPumpsHeader wellId={wellId} />
      <section
        aria-label="Pump data source"
        className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/30 p-4"
      >
        <div className="flex min-w-0 items-start gap-3">
          <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-background text-muted-foreground">
            <InfoIcon aria-hidden="true" className="size-4" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold">Sample DMR snapshot</p>
              <span className="rounded-full bg-neutral-bg px-2.5 py-1 text-[11px] font-medium text-neutral-fg">
                Preview only
              </span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {snapshot.reportName} · Report #{snapshot.reportNumber} ·{" "}
              {snapshot.sourceWellName} · RIG {snapshot.sourceRigName} ·{" "}
              {snapshot.reportDateLabel}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {isSampleWell
                ? "Historical sample data, not a live pump reading."
                : "This sample belongs to " +
                  snapshot.sourceWellName +
                  " and is not linked to " +
                  well.name +
                  "."}
            </p>
          </div>
        </div>
        <span className="shrink-0 text-xs text-muted-foreground">
          Read-only · API not connected
        </span>
      </section>

      <dl
        aria-label="Mud pump summary"
        className="grid min-w-0 grid-cols-2 gap-4 lg:grid-cols-4"
      >
        {metrics.map(({ label, value, hint, icon: Icon }) => (
          <div
            key={label}
            className="flex min-w-0 items-start gap-3 rounded-xl border border-border bg-card p-4"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
              <Icon aria-hidden="true" className="size-5" />
            </span>
            <div className="min-w-0">
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="mt-1 text-xl font-semibold tabular-nums">
                {value}
              </dd>
              <dd className="mt-1 text-xs text-muted-foreground">{hint}</dd>
            </div>
          </div>
        ))}
      </dl>

      <section
        aria-labelledby="pump-operation-title"
        className="min-w-0 overflow-hidden rounded-xl border border-border bg-card"
      >
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-4 sm:px-5">
          <div>
            <h2 id="pump-operation-title" className="text-base font-semibold">
              Operating status
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Recorded speed and configuration for each installed pump.
            </p>
          </div>
          <span className="rounded-full bg-success-bg px-2.5 py-1 text-xs font-medium text-success-fg">
            {runningPumps} running · {snapshot.pumps.length - runningPumps}{" "}
            standby
          </span>
        </header>
        <div className="grid min-w-0 gap-4 p-4 sm:p-5 md:grid-cols-2 xl:grid-cols-3">
          {snapshot.pumps.map((pump) => (
            <PumpCard key={pump.id} pump={pump} />
          ))}
        </div>
      </section>

      <section
        aria-labelledby="pump-equipment-title"
        className="min-w-0 overflow-hidden rounded-xl border border-border bg-card"
      >
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-4 sm:px-5">
          <div>
            <h2 id="pump-equipment-title" className="text-base font-semibold">
              Pump equipment
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Installed pump models and displacement specifications.
            </p>
          </div>
          <span className="rounded-md bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
            {snapshot.pumps.length} units
          </span>
        </header>
        <div className="min-w-0 overflow-x-auto">
          <Table className="min-w-[760px]">
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead className="h-10 text-xs">Pump</TableHead>
                <TableHead className="h-10 text-xs">Model</TableHead>
                <TableHead className="h-10 text-xs">Type</TableHead>
                <TableHead className="h-10 text-center text-xs">
                  Stroke length
                </TableHead>
                <TableHead className="h-10 text-center text-xs">
                  Liner diameter
                </TableHead>
                <TableHead className="h-10 text-center text-xs">
                  Efficiency
                </TableHead>
                <TableHead className="h-10 text-right text-xs">
                  Gal / stroke
                </TableHead>
                <TableHead className="h-10 text-right text-xs">
                  Status
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {snapshot.pumps.map((pump) => {
                const running = pump.spm !== null && pump.spm > 0
                return (
                  <TableRow key={pump.id}>
                    <TableCell className="font-semibold">
                      Pump #{pump.number}
                    </TableCell>
                    <TableCell>{pump.model}</TableCell>
                    <TableCell>{pump.type}</TableCell>
                    <TableCell className="text-center tabular-nums">
                      {pump.strokeLengthIn} in
                    </TableCell>
                    <TableCell className="text-center tabular-nums">
                      {pump.linerDiameterIn} in
                    </TableCell>
                    <TableCell className="text-center tabular-nums">
                      {pump.efficiencyPercent}%
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatNumber(pump.gallonsPerStroke)}
                    </TableCell>
                    <TableCell className="text-right">
                      <PumpStatus running={running} />
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
        <footer className="border-t border-border bg-surface-subtle px-4 py-3 sm:px-5">
          <p className="text-xs leading-relaxed text-muted-foreground">
            Flow rate and SPP are shown as recorded in the source report. SPM is
            an operating reading; Gal / Stroke is an equipment specification.
            No values are calculated, edited or persisted by this frontend
            preview.
          </p>
        </footer>
      </section>
    </main>
  )
}

function MudPumpsHeader({ wellId }: { wellId: string }) {
  const { well, switchWell } = useActiveWell()
  const wells = useWells()

  return (
    <header className="min-w-0 space-y-3">
      <nav
        aria-label="Well breadcrumb"
        className="flex min-h-4 min-w-0 items-center gap-2 text-xs text-muted-foreground"
      >
        <Link
          to="/wells"
          search={directorySearch({})}
          className="shrink-0 rounded-sm hover:text-foreground focus-visible:outline-ring"
        >
          Wells
        </Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page" className="truncate" title={well.name}>
          {well.name}
        </span>
      </nav>
      <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <GaugeIcon aria-hidden="true" className="size-7 shrink-0" />
          <h1 className="text-[30px] font-bold leading-tight">Mud Pumps</h1>
        </div>
        <Select
          value={wellId}
          onValueChange={(id) => {
            if (id && id !== wellId) switchWell(id)
          }}
        >
          <SelectTrigger
            aria-label="Switch well"
            className="h-14! w-full min-w-0 gap-3 rounded-lg bg-surface px-3 sm:w-64"
            disabled={!wells.data?.length}
          >
            <Rig
              aria-hidden="true"
              className="size-5! text-muted-foreground"
            />
            <span className="flex min-w-0 flex-1 flex-col items-start gap-0.5 text-left">
              <span className="text-xs font-normal text-muted-foreground">
                Current well
              </span>
              <SelectValue className="block w-full truncate font-semibold">
                {well.name}
              </SelectValue>
            </span>
          </SelectTrigger>
          <SelectContent align="end" alignItemWithTrigger={false}>
            {wells.data?.map((item) => (
              <SelectItem key={item.id} value={item.id}>
                {item.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <WellModuleNavigation wellId={wellId} />
    </header>
  )
}

function PumpCard({
  pump,
}: {
  pump: (typeof sampleMudPumpSnapshot.pumps)[number]
}) {
  const running = pump.spm !== null && pump.spm > 0

  return (
    <article className="min-w-0 rounded-lg border border-border bg-background p-4">
      <header className="flex min-w-0 items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
          <GaugeIcon aria-hidden="true" className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold">Pump #{pump.number}</h3>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            {pump.model} · {pump.type}
          </p>
        </div>
        <PumpStatus running={running} />
      </header>
      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
        <PumpMetric
          label="Speed"
          value={pump.spm === null ? "—" : pump.spm + " SPM"}
        />
        <PumpMetric label="Liner" value={pump.linerDiameterIn + " in"} />
        <PumpMetric
          label="Stroke length"
          value={pump.strokeLengthIn + " in"}
        />
        <PumpMetric
          label="Efficiency"
          value={pump.efficiencyPercent + "%"}
        />
        <PumpMetric
          label="Displacement"
          value={formatNumber(pump.gallonsPerStroke) + " gal/stroke"}
        />
      </dl>
    </article>
  )
}

function PumpMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1 truncate text-sm font-semibold tabular-nums">
        {value}
      </dd>
    </div>
  )
}

function PumpStatus({ running }: { running: boolean }) {
  return (
    <span
      className={
        "inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-[11px] font-medium " +
        (running
          ? "bg-success-bg text-success-fg"
          : "bg-neutral-bg text-neutral-fg")
      }
    >
      {running ? "Running" : "Standby"}
    </span>
  )
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
  }).format(value)
}
