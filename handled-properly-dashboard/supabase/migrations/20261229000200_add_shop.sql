-- The Shop: Shop Categories and Shop Items, managed at
-- /portal/admin/website/shop, and the /shop Site Page that shows them.
-- See docs/adr/0037-shop-catalog-in-tables-layout-in-puck.md.
--
-- The catalog lives in these tables, not in the page document. The page's
-- "Shop categories" and "Shop items" blocks store only how to show things
-- (style, columns, which category); the rows are read when the page renders
-- (src/lib/data/shop.ts), so a price or photo edited in the admin shows on
-- the site without re-publishing the page.
--
-- Same access model as every other site_* table (see
-- 20260915054726_add_site_content.sql): admin_all is the only policy, and
-- public pages read through the service-role client (anon has no grants).
--
-- No sample products here: those are in seed.sql, for local databases only.

create table shop_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  -- /shop?category=<slug>. Follows the name; unique so links stay unambiguous.
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 80),
  description text not null default '' check (char_length(description) <= 500),
  -- A site-images storage path, or a bundled /public file.
  image_path text,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table shop_items (
  id uuid primary key default gen_random_uuid(),
  -- Deleting a category keeps its items, with no category.
  category_id uuid references shop_categories (id) on delete set null,
  name text not null check (char_length(name) between 1 and 200),
  -- Whole cents, so prices add up exactly. $100,000 cap catches typos.
  price_cents int not null check (price_cents between 0 and 10000000),
  -- One line on the item's card.
  description text not null default '' check (char_length(description) <= 300),
  -- The longer text in the item's details modal; blank line = new paragraph.
  details text not null default '' check (char_length(details) <= 5000),
  image_path text,
  -- "Show in shop". Hidden items stay in the admin but never reach the site.
  is_visible boolean not null default true,
  -- Still shown, marked Sold out, and can't be added to the cart.
  is_sold_out boolean not null default false,
  -- Order within its category.
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index shop_items_category_idx on shop_items (category_id, sort_order);

alter table shop_categories enable row level security;
alter table shop_items enable row level security;
create policy admin_all on shop_categories for all using (is_admin()) with check (is_admin());
create policy admin_all on shop_items for all using (is_admin()) with check (is_admin());

-- The /shop page itself: a system Site Page (always exists, can't be
-- deleted or renamed, since the navbar links to it), published so the link
-- works straight away. A heading, the categories as photo tiles, and the
-- items in a grid that follows the category a visitor clicks. Prop names
-- match src/lib/puck/registry/shop.tsx and registry/defaults.ts.
-- An existing page at /shop (one an admin made) is left alone.
insert into site_pages (slug, title, kind, draft_data, published_data, published_at)
select 'shop', 'Shop', 'system', doc, doc, now()
from (
  select jsonb_build_object(
    'root', jsonb_build_object('props', jsonb_build_object(
      'title', 'Shop — Handled Properly',
      'description', '',
      'showNavbar', true,
      'showFooter', true,
      'background', 'white',
      'texture', 'none',
      'corners', 'site')),
    'content', jsonb_build_array(
      jsonb_build_object('type', 'Heading', 'props', jsonb_build_object(
        'id', 'Heading-shop',
        'eyebrow', 'SHOP', 'eyebrowLine', 'on', 'text', 'Shop', 'mutedText', '',
        'level', 'h1', 'size', 'xl', 'align', 'left', 'maxWidth', 'none',
        'placement', p.placement,
        'advanced', p.advanced || jsonb_build_object('paddingTop', 'xl', 'paddingBottom', 'm'))),
      jsonb_build_object('type', 'ShopCategories', 'props', jsonb_build_object(
        'id', 'ShopCategories-shop',
        'style', 'tiles', 'which', 'all', 'picks', '[]'::jsonb, 'columns', 4,
        'count', 'on', 'allOption', 'on', 'empty', 'hide', 'action', 'filter',
        'placement', p.placement,
        'advanced', p.advanced || jsonb_build_object('paddingBottom', 'l'))),
      jsonb_build_object('type', 'ShopItems', 'props', jsonb_build_object(
        'id', 'ShopItems-shop',
        'source', 'follow', 'category', '', 'picks', '[]'::jsonb, 'sort', 'admin', 'limit', 0,
        'style', 'grid', 'columns', 3, 'title', 'on',
        'showPrice', 'on', 'showCategory', 'on', 'showDescription', 'on',
        'buttonLabel', 'Add to cart', 'emptyText', 'Nothing here yet. Check back soon.',
        'placement', p.placement,
        'advanced', p.advanced || jsonb_build_object('paddingBottom', 'xl')))
    )
  ) as doc
  from (
    select
      '{"colSpan": 1, "rowSpan": 1, "basis": "auto", "alignSelf": "auto"}'::jsonb as placement,
      '{"paddingTop": "auto", "paddingBottom": "auto", "hideOn": "none", "anchor": "", "reveal": "on"}'::jsonb as advanced
  ) p
) s
on conflict (slug) do nothing;
