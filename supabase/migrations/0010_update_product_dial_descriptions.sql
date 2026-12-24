-- Migration 0010: Update seeded product descriptions to reflect dial-only & custom photo dial printing

UPDATE public.products
SET description = 'Built around a bold 42mm surgical-grade steel case with a knurled fluted bezel, the Sovereign Chronograph pairs crisp symmetry with bespoke dial finishes and custom photo dial printing.'
WHERE slug = 'sovereign-chronograph';

UPDATE public.products
SET description = 'Engineered for everyday versatility, the Monarch Steel Chrono lets you personalize your dial colorway or print a custom photograph right onto the dial before assembly.'
WHERE slug = 'monarch-steel-chrono';

UPDATE public.products
SET description = 'Our signature dress timepiece celebrates rich burgundy horology. Tailored with a slim 8.5mm profile, luminous gold hands, and customizable dial artwork & case finishes.'
WHERE slug = 'regency-burgundy';

UPDATE public.products
SET description = 'Designed for collectors who appreciate mechanical depth, the Obsidian Open-Heart reveals crisp architectural symmetry with rose-gold framing. Personalize your dial finish, custom dial photograph, and bezel finish.'
WHERE slug = 'obsidian-open-heart';

UPDATE public.products
SET description = 'A collector favorite combining deep matte black casework with warm rose-gold accents, custom dial finishes, and personalized photo dial printing.'
WHERE slug = 'atelier-noir-rose';
