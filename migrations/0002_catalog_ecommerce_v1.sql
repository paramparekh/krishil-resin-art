-- Keep development databases created from the earlier preview aligned with
-- the e-commerce-only version 1 catalogue. Product IDs stay stable so saved
-- carts and order references remain valid.
UPDATE product_catalog
SET slug = 'shree-krishna-mantra-frame',
    name = 'Shree Krishna Mantra Frame'
WHERE id = 'mantra-frame';

UPDATE product_catalog
SET name = 'Forever Us Photo Frame'
WHERE id = 'couple-frame';

UPDATE product_catalog
SET slug = 'botanical-welcome-nameplate',
    name = 'Botanical Welcome Nameplate'
WHERE id = 'nameplate';
