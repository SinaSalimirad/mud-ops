# Circulation

Drill String > Circulation is a transient engineering scenario. Select a well
and drill string, then enter strokes per minute (SPM) for each configured pump.
Blank or zero SPM means stopped. The same pumps' efficiency-adjusted output
(gallons per stroke) is supplied by the existing Mud Pumps API.

The shared calculation sums pump flow rates (gal/stroke × stroke/min).
For a volume V in US gallons and a combined flow Q in US gallons/min, the
nominal displacement time is V/Q. Full circulation adds the internal and
annular displacement times. Each running pump's strokes equal its own SPM
times that duration; there is no universal stroke count across different pumps.
No additional efficiency factor is applied.

Unknown volumes, stopped pumps, and incomplete or obstructed flow paths must
not produce a fabricated circulation time. Return-to-surface estimates require
actual bore coverage, nominal clearance and top MD at zero. Nominal contact
at a bit can also suppress the result: the cylindrical model does not resolve
real bit bypass geometry. Flow rate itself remains a pump scenario estimate,
not proof that circulation is possible.

This is not a measurement of actual lag, a hydraulics pressure model, or a
well-control calculation. Surface line volume, compressibility, losses and
irregular tool flow geometry are excluded. No new database table or migration
is needed. SPM scenarios are not persisted; actual operating data should be
recorded in a future DMR workflow.

The seed adds a second illustrative pump to Pars 02 without overwriting existing
pump numbers. Try entering SPM values for both pumps, then reset or stop one.
