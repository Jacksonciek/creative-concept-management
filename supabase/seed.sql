-- Seed data for local development.
-- EVERYTHING MARKED [PLACEHOLDER] IS NOT REAL DATA (CLAUDE.md 6.12.6, 9.6, 9.16).
-- English and Chinese names are machine-written drafts pending review (CLAUDE.md 6.11).

insert into public.cities (slug, name_i18n) values
  ('medan', '{"id": "Medan", "en": "Medan", "zh-CN": "棉兰"}'),
  ('batam', '{"id": "Batam", "en": "Batam", "zh-CN": "巴淡"}'),
  ('jakarta', '{"id": "Jakarta", "en": "Jakarta", "zh-CN": "雅加达"}');

insert into public.event_types (slug, name_i18n, sort_order) values
  ('expo', '{"id": "Pameran", "en": "Expo", "zh-CN": "展会"}', 1),
  ('mall-booth', '{"id": "Booth Mal", "en": "Mall booth", "zh-CN": "商场展位"}', 2),
  ('roadshow', '{"id": "Roadshow", "en": "Roadshow", "zh-CN": "巡展"}', 3),
  ('activation', '{"id": "Aktivasi Brand", "en": "Activation", "zh-CN": "品牌活动"}', 4),
  ('corporate', '{"id": "Acara Korporat", "en": "Corporate", "zh-CN": "企业活动"}', 5),
  ('other', '{"id": "Lainnya", "en": "Other", "zh-CN": "其他"}', 6);

insert into public.scopes (slug, name_i18n, sort_order) values
  ('concept', '{"id": "Konsep", "en": "Concept", "zh-CN": "创意构思"}', 1),
  ('booth-design', '{"id": "Desain Booth", "en": "Booth design", "zh-CN": "展位设计"}', 2),
  ('production', '{"id": "Produksi", "en": "Production", "zh-CN": "制作"}', 3),
  ('management', '{"id": "Manajemen Acara", "en": "Management", "zh-CN": "活动管理"}', 4);

-- Events: [PLACEHOLDER] dates, venues and counts until the EO supplies real data (9.16).
with t as (select id from public.event_types where slug = 'expo'),
     m as (select id from public.cities where slug = 'medan')
insert into public.events (
  slug, title_i18n, summary_i18n, event_type_id, city_id, venue_name, venue_address,
  start_date, end_date, is_published, is_featured, registration_open, client_name,
  visitors_count, exhibitors_count, booth_count
)
select v.slug, v.title::jsonb, v.summary::jsonb, t.id, m.id, v.venue, '[PLACEHOLDER] Alamat venue',
       v.start_date::date, v.end_date::date, true, v.featured, v.reg_open, '[PLACEHOLDER] Klien',
       v.visitors, v.exhibitors, v.booths
from t, m, (values
  ('centre-point-education-expo-2023',
   '{"id": "Centre Point Education Expo 2023"}',
   '{"id": "[PLACEHOLDER] Ringkasan acara.", "en": "[PLACEHOLDER] Event summary."}',
   '[PLACEHOLDER] Centre Point Mall', '2023-03-10', '2023-03-12', false, false, 0, 0, 0),
  ('centre-point-education-expo-2024',
   '{"id": "Centre Point Education Expo 2024"}',
   '{"id": "[PLACEHOLDER] Ringkasan acara.", "en": "[PLACEHOLDER] Event summary."}',
   '[PLACEHOLDER] Centre Point Mall', '2024-03-08', '2024-03-10', false, false, 0, 0, 0),
  ('centre-point-education-expo-2027',
   '{"id": "Centre Point Education Expo 2027"}',
   '{"id": "[PLACEHOLDER] Edisi mendatang.", "en": "[PLACEHOLDER] Upcoming edition."}',
   '[PLACEHOLDER] Centre Point Mall', '2027-03-12', '2027-03-14', true, true, 0, 0, 0)
) as v(slug, title, summary, venue, start_date, end_date, featured, reg_open, visitors, exhibitors, booths);

insert into public.event_scopes (event_id, scope_id)
select e.id, s.id from public.events e cross join public.scopes s;

-- Site settings: [PLACEHOLDER] values until the EO supplies them (9.3, 9.4, 9.6).
insert into public.site_settings (key, value, is_public) values
  ('contact', '{
     "whatsapp": "6200000000000",
     "email": "placeholder@example.com",
     "address_i18n": {"id": "[PLACEHOLDER] Alamat kantor", "en": "[PLACEHOLDER] Office address"}
   }', true),
  ('socials', '{"instagram": null, "tiktok": null, "youtube": null, "facebook": null, "linkedin": null}', true),
  ('stats', '{"placeholder": true, "items": [
     {"key": "events", "value": 0},
     {"key": "cities", "value": 3},
     {"key": "visitors", "value": 0},
     {"key": "exhibitors", "value": 0}
   ]}', true),
  ('hero_fallback', '{"type": "gradient"}', true),
  ('watermark', '{"type": "text", "text": "Creative Concept Management", "position": "bottom-right",
     "opacity": 0.5, "scale": 0.18, "margin": 24}', false);
