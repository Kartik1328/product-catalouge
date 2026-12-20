-- =============================================================================
-- SAMPLE DATA for local testing only. Do NOT run on the live database.
-- Every product is marked "(Sample)" and has a SKU starting with SAMPLE-.
-- Images point to placeholder SVGs in /public/sample.
-- =============================================================================

insert into public.categories (name, sort_order) values
  ('Home & Kitchen', 1),
  ('Hardware & Tools', 2),
  ('Electricals', 3);

with c as (select id, name from public.categories)
insert into public.products
  (name, price, short_description, description, category_id, sku, availability, is_published, is_featured)
values
  ('Stainless Steel Pressure Cooker 5L (Sample)', 2450.00,
   'Sample product. Heavy-gauge steel body, works on gas and induction.',
   E'Sample product for testing.\n\nCapacity: 5 litres\nMaterial: Stainless steel\nWarranty: 5 years',
   (select id from c where name = 'Home & Kitchen'), 'SAMPLE-HK-001', 'in_stock', true, true),

  ('3-Tier Steel Tiffin Box (Sample)', 680.00,
   'Sample product. Leak-proof lids, easy-carry handle.',
   'Sample product for testing. Three stackable containers with a locking clip.',
   (select id from c where name = 'Home & Kitchen'), 'SAMPLE-HK-002', 'in_stock', true, false),

  ('Non-stick Tawa 28 cm (Sample)', 899.50,
   'Sample product. Even heating, cool-touch handle.',
   'Sample product for testing.',
   (select id from c where name = 'Home & Kitchen'), 'SAMPLE-HK-003', 'out_of_stock', true, false),

  ('Claw Hammer 500 g (Sample)', 375.00,
   'Sample product. Forged steel head with rubber grip.',
   'Sample product for testing.',
   (select id from c where name = 'Hardware & Tools'), 'SAMPLE-HT-001', 'not_specified', true, false),

  ('Cordless Power Drill 12V (Sample)', 125000.00,
   'Sample product. Priced high to test Indian number formatting (₹1,25,000).',
   E'Sample product for testing.\n\nIncludes 2 batteries, charger and carry case.',
   (select id from c where name = 'Hardware & Tools'), 'SAMPLE-HT-002', 'in_stock', true, true),

  ('Home Tool Kit, 45 pieces (Sample)', 1999.00,
   'Sample product. Everyday tools in a sturdy case.',
   'Sample product for testing.',
   (select id from c where name = 'Hardware & Tools'), null, 'in_stock', true, true),

  ('9W LED Bulb, pack of 4 (Sample)', 299.00,
   'Sample product. Cool daylight, B22 base.',
   'Sample product for testing.',
   (select id from c where name = 'Electricals'), 'SAMPLE-EL-001', 'in_stock', true, false),

  ('4-Socket Extension Board (Sample, hidden)', 549.00,
   'Sample product. Hidden from the public site to test the Publish toggle.',
   'Sample product for testing. This product is NOT published.',
   (select id from c where name = 'Electricals'), 'SAMPLE-EL-002', 'not_specified', false, false);

insert into public.product_images (product_id, url, storage_path, sort_order)
select p.id, '/sample/' || v.file, null, 0
from (values
  ('SAMPLE-HK-001', 'pressure-cooker.svg'),
  ('SAMPLE-HK-002', 'steel-tiffin.svg'),
  ('SAMPLE-HK-003', 'non-stick-tawa.svg'),
  ('SAMPLE-HT-001', 'hammer.svg'),
  ('SAMPLE-HT-002', 'drill.svg'),
  ('SAMPLE-EL-001', 'led-bulb.svg'),
  ('SAMPLE-EL-002', 'extension-board.svg')
) as v (sku, file)
join public.products p on p.sku = v.sku;

-- Tool kit has no SKU: attach by name. Drill gets a second photo for the gallery.
insert into public.product_images (product_id, url, storage_path, sort_order)
select id, '/sample/tool-kit.svg', null, 0 from public.products where name like 'Home Tool Kit%'
union all
select id, '/sample/tool-kit.svg', null, 1 from public.products where sku = 'SAMPLE-HT-002';
