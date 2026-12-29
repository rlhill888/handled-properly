-- Events Blog posts are now built in the same drag-and-drop page editor as
-- Site Pages (docs/adr/0036-site-pages-built-with-puck.md). A post's body
-- becomes a Puck document, with a draft the admin autosaves and a published
-- copy visitors see.
--
-- Existing posts keep their Content Blocks in `blocks`, untouched: the app
-- converts them to a Puck document when they're read
-- (src/lib/puck/legacy-blocks.ts), and the first save in the editor writes
-- draft_data. Nothing here rewrites post content, so reverting the code
-- puts every post back exactly as it was. `blocks` is dropped in a later
-- migration once production has been checked.
--
-- title, category, event_date, excerpt, cover_image_path and is_featured
-- stay real columns: Publish copies them out of the document's side-panel
-- fields, so /events and the homepage's Featured Events keep querying
-- plain columns.

alter table site_blog_posts
  -- null = a post written before this change (render its `blocks`).
  add column draft_data jsonb,
  -- What /events/[slug] renders once the post has been through the editor.
  add column published_data jsonb,
  add column published_at timestamptz,
  add column updated_at timestamptz not null default now(),
  -- Every existing post is live today, so they all start published. A new
  -- post starts unpublished and only appears on /events, the homepage and
  -- its own URL once the admin presses Publish.
  add column is_published boolean not null default true;

create index site_blog_posts_published_idx on site_blog_posts (is_published, event_date desc);
