# Bit & Nozzles

The selected BHA component owns one optional bit configuration and zero or more
nozzle size groups. The current component model uses a name; a shared predicate
recognizes canonical bit names and explicit legacy aliases. Bit OD comes from the
existing BHA geometry, not a second bit-size field. No additional sidebar module
or BHA header table is introduced.

- Inputs: optional bit type, manufacturer, model, known TFA (in²), grouped nozzle
  diameters in 1/32 inch and positive integer quantities.
- The 128-size and 100-quantity bounds are application input guards, not claimed
  manufacturer or API limits. Sizes must be unique within a bit.
- Calculated TFA is the sum of pi/4 * (size/32)^2 * quantity. A positive known
  TFA overrides the sum, but both values remain visible. Missing input returns
  null, not zero. The effective area is converted to SI for later hydraulics.
- Reference: SAVA DMR workbook 001, BHA G22:H24, G26, H26, G27. The workbook has
  three fixed rows; the application supports dynamic groups. The original inputs
  in this report are blank; do not infer installed nozzle sizes from it.
- Configurations and nozzle groups are replaced atomically under the existing
  well lock. Clone copies the configuration to newly created component IDs.
  Cascade deletion follows component deletion. Changing a configured bit into a
  non-bit component requires explicit removal of its bit configuration.
- The preview is illustrative, not a manufacturer drawing or actual placement.
- Pressure loss, jet velocity, HHP/HSI, nozzle optimization and historical run
  tracking are outside this MVP. Do not treat TFA alone as hydraulic validation.

Run the existing database migration and verification scripts before using this
feature against a database.
