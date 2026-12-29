-- Site Pages: admin-built pages whose body is a Puck document (jsonb), edited
-- in the drag-and-drop page editor at /portal/page-editor/[slug]. /about is
-- the first one (kind 'system': always exists, can't be deleted); admins can
-- add their own (kind 'custom') at /[slug]. See
-- docs/adr/0036-site-pages-built-with-puck.md.
--
-- Same access model as every other site_* table (see
-- 20260915054726_add_site_content.sql): admin_all is the only policy, and
-- public pages read through the service-role client in
-- src/lib/data/site-pages.ts (anon has no table grants).

create table site_pages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 80),
  title text not null check (char_length(title) between 1 and 200),
  -- 'system' pages always exist: no delete, no slug change.
  kind text not null default 'custom' check (kind in ('system', 'custom')),
  -- Autosaved while the admin edits. Visitors never see it.
  draft_data jsonb not null,
  -- What /[slug] renders. null = never published, so the page 404s.
  published_data jsonb,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table site_pages enable row level security;
create policy admin_all on site_pages for all using (is_admin()) with check (is_admin());

-- Carry the live /about content over: whatever the admin has actually typed
-- into site_about_page / site_about_values, not seed text. Image columns
-- already hold site-images storage paths, so they move across as-is. Prop
-- names match src/lib/puck/sections/AboutSections.tsx.
insert into site_pages (slug, title, kind, draft_data, published_data, published_at)
select 'about', 'About', 'system', doc, doc, now()
from (
  select jsonb_build_object(
    'root', jsonb_build_object('props', jsonb_build_object(
      'title', 'About — Handled Properly',
      'description', 'Learn about Handled Properly, the all-in-one portal for planning unforgettable events.',
      'showNavbar', true,
      'showFooter', true,
      'background', 'white',
      'texture', 'none',
      'corners', 'site')),
    'content', jsonb_build_array(
      jsonb_build_object('type', 'Hero', 'props', jsonb_build_object(
        'id', 'about-hero', 'eyebrow', 'ABOUT US', 'headline', p.headline,
        'intro', p.hero_intro, 'tagline', p.hero_tagline, 'image', p.hero_image_path)),
      jsonb_build_object('type', 'Split', 'props', jsonb_build_object(
        'id', 'about-story', 'kicker', 'OUR STORY', 'body', p.story_body, 'image', p.story_image_path,
        'theme', 'dark', 'imageSide', 'left', 'effect', 'none', 'fallback', 'story')),
      jsonb_build_object('type', 'Split', 'props', jsonb_build_object(
        'id', 'about-who', 'kicker', 'WHO WE ARE', 'body', p.who_we_are_body, 'image', p.who_we_are_image_path,
        'theme', 'light', 'imageSide', 'right', 'effect', 'none', 'fallback', 'none')),
      jsonb_build_object('type', 'FeatureBand', 'props', jsonb_build_object(
        'id', 'about-what', 'kicker', 'WHAT WE DO', 'body', p.what_we_do_body, 'image', p.what_we_do_image_path)),
      jsonb_build_object('type', 'StatementCard', 'props', jsonb_build_object(
        'id', 'about-mission', 'kicker', 'OUR MISSION', 'body', p.mission_body, 'image', p.mission_image_path)),
      jsonb_build_object('type', 'Split', 'props', jsonb_build_object(
        'id', 'about-vision', 'kicker', 'OUR VISION', 'body', p.vision_body, 'image', p.vision_image_path,
        'theme', 'dark', 'imageSide', 'right', 'effect', 'shine', 'fallback', 'placeholder')),
      jsonb_build_object('type', 'NumberedCards', 'props', jsonb_build_object(
        'id', 'about-values', 'kicker', 'OUR VALUES', 'image', p.values_image_path,
        'items', coalesce(
          (select jsonb_agg(jsonb_build_object('title', v.title, 'description', v.description) order by v.sort_order)
           from site_about_values v),
          '[]'::jsonb))),
      jsonb_build_object('type', 'ClosingCta', 'props', jsonb_build_object(
        'id', 'about-cta', 'heading', p.cta_heading, 'buttonText', p.cta_button_text,
        'buttonHref', '/get-started'))
    )
  ) as doc
  from site_about_page p
  where p.id = 1
) s;

-- site_about_page and site_about_values are NOT dropped here, so this can be
-- rolled back by reverting the code. A follow-up migration drops them once
-- the Puck-built /about has been checked in production.
