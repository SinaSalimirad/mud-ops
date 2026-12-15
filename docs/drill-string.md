# Drill String

The BHA remains its own management page. A drill string references one existing
BHA in the same well, plus ordered pipe sections above it (position 1 is closest
to the BHA). BHA geometry is live, not duplicated. Each pipe section represents
a total homogeneous length; tool joint metadata is recorded but not included
in the nominal cylindrical model. A selected BHA is not a historical snapshot.
The current BHA grouping is (well_id, number), not a header row; the service
locks the well and blocks removal of a referenced BHA or its final component.
Whole-well/project deletion cascades to strings and pipe rows. Direct SQL writers
must preserve the logical BHA reference; a future BHA header/revision model can
provide a database foreign key and historical snapshots.

The SAVA DMR workbook 001, DMR BI17:BP30 and A409:T420, and Hyd Calc. B28:E38
show lengths, OD, ID, volumes and downstream pressure calculations referencing
the BHA sheet. MudOps uses dynamic pipe sections and shared engineering functions
instead of fixed workbook rows. It does not infer a pipe length from TD or
assign a missing ID zero.

Calculations use nominal cylindrical pipe-body and BHA geometry. Known ID is
required for complete internal and steel volumes. Annular volume requires an
explicit bottom MD, actual bore coverage and no interference. A string extending
above MD zero is not assigned a complete annular volume. Bit clearance at the
hole bottom is nominal; it is not a passability test. Weight covers pipes only.
Single-pump strokes and circulation minutes are estimates excluding surface
lines, compressibility, losses and tool-specific flow geometry. SPM is a scenario
input, not a stored operating measurement. Bit TFA is read separately from the
existing bit configuration. Hydraulics, torque/drag, tally of individual joints,
multi-pump scenarios, and historical run snapshots are outside this MVP.

Migration and demo seed are included; do not use demo dimensions operationally.
