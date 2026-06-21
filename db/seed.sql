-- ============================================================
-- Seed catalog data. Run AFTER schema.sql.
-- Users + squads are created at runtime by /api/onboarding/profile,
-- so we only seed the shared catalogs here.
-- ============================================================

insert into campuses (name, xp) values
  ('University of Tirana', 4200),
  ('UNYT', 3400),
  ('Epoka University', 3100),
  ('Polis University', 2600),
  ('Canadian Institute of Technology', 2400);

insert into missions (key, title, xp, sparks) values
  ('check_balance', 'Check your balance', 10, 0),
  ('save_half',     'Save €0.50',         15, 5),
  ('read_tip',      'Read a money tip',   10, 2);

insert into rewards (key, name, tag, cost) values
  ('data_pack',  '1GB Mobile Data Pack',    'Partner operator', 25),
  ('internship', 'Internship Raffle Ticket','Career',           60),
  ('course',     'Free Financial Course',   'Learn',            40),
  ('museum',     'Museum Free Entry',       'Culture',          30),
  ('food',       'Food Discount',           'Food',             30),
  ('atm',        'Free ATM Pass',           'Banking',          20),
  ('skin',       'Purple Card Skin',        'Cosmetic',         15);
