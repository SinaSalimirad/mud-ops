-- Only installations that applied one of the retired migration versions need repair.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM drizzle.__drizzle_migrations
    WHERE created_at = 1797148800000 AND hash IN (
      '8f45e6843264584455e0b79283a44fc4cf02212318eab6d83cdc559dad9b3a4a',
      'd74bf931fe8f5ddbdb50bd9320b47f41792b40a3914f9f3b1c3ee18a1ff29547'
    )
  ) THEN
    CREATE SCHEMA retired_inventory;
    ALTER TABLE public.sections SET SCHEMA retired_inventory;
    ALTER TABLE public.reports SET SCHEMA retired_inventory;
    ALTER TABLE public.product_inventory SET SCHEMA retired_inventory;

    -- Keep archived relationships within inventory, releasing references to live rows.
    ALTER TABLE retired_inventory.sections
      DROP CONSTRAINT IF EXISTS sections_well_id_wells_id_fk,
      DROP CONSTRAINT IF EXISTS sections_well_id_fkey;
    ALTER TABLE retired_inventory.reports
      DROP CONSTRAINT IF EXISTS reports_well_id_wells_id_fk,
      DROP CONSTRAINT IF EXISTS reports_well_id_fkey;
    ALTER TABLE retired_inventory.product_inventory
      DROP CONSTRAINT IF EXISTS product_inventory_project_product_id_project_products_id_fk,
      DROP CONSTRAINT IF EXISTS product_inventory_project_product_id_fkey;
  END IF;
END $$;
