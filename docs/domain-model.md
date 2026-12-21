# Domain Model

Formal entity/relationship model for the Handled Properly app. Terms here follow [`CONTEXT.md`](../CONTEXT.md), so read that first for definitions. This document is the schema-shaped complement to that glossary: implementation detail belongs here, not there. For how the app is put together, see [`architecture.md`](./architecture.md).

**Source of truth:** `handled-properly-dashboard/supabase/migrations/` (applied in order) and the generated `handled-properly-dashboard/src/lib/supabase/database.types.ts`. Table names below are the real Postgres names. Every table has `id` (uuid) unless noted, and timestamps are `timestamptz`.

## Identity & roles

### `contacts`
The base identity for any real person. See [`0002-contact-as-base-identity`](./adr/0002-contact-as-base-identity.md).
- `id`, `name`, `email` (unique), `phone`, `metadata` (jsonb: extra imported fields, shown as "Additional details"), `name_starts_with_letter` (bool, used to sort lettered names first), `created_at`
- ⚠️ `metadata` and `name_starts_with_letter` exist in the hosted database and `database.types.ts` but **no migration creates them**. They were added out-of-band, so a fresh local stack won't have them until a migration is written.

### `categories` / `contact_categories` (join)
Admin-managed taxonomy applied to Contacts.
- `categories`: `id`, `name` (unique), `created_at`
- `contact_categories`: `contact_id` → contacts, `category_id` → categories

### `admins`
Operator account(s), not a Contact. The admin is an auth identity with unrestricted access, not a person the system tracks business relationships with.
- `id`, `auth_user_id` (Supabase Auth)

### `clients` (role)
- `id`, `contact_id` → contacts (unique, 1:1), `company_name`, `notes`, `auth_user_id` (nullable until invited), `invite_status` (`invited` | `active` | `revoked`), `invited_at`, `created_at`

### `event_staff` (role)
- `id`, `contact_id` → contacts (unique, 1:1), `auth_user_id`, `invite_status` (`invited` | `active` | `revoked`), `invited_at`, `notes` (admin's free-text notes)

### `vendors` (role, login only)
Exists only for Vendors who have been invited to log in. Which Events a Vendor is on is tracked by `event_vendors`, keyed on the Contact, not on this table. See [`0016-vendors-can-log-in`](./adr/0016-vendors-can-log-in.md).
- `id`, `contact_id` → contacts (unique), `auth_user_id`, `invite_status` (`invited` | `active` | `revoked`), `invited_at`, `created_at`

A Supabase Auth user maps to at most one of `admins` / `event_staff` / `clients` / `vendors`.

### `client_applications`
Public intake from `/get-started`. Not a Form/Submission. See [`0011`](./adr/0011-client-applications-are-not-forms.md).
- `id`, `name`, `email`, `phone`, `company_name`, `event_date`, `guest_count`, `location`, `budget`, `message`, `ai_summary` (cached), `status` (`pending` | `converted` | `declined`), `contact_id` → contacts (set once converted), `submitted_at`

## Events

### `events`
- `id`, `client_id` → clients, `name`, `starts_at`, `ends_at` (nullable; multi-day, see [`0015`](./adr/0015-multi-day-events-as-a-date-range.md)), `location`, `status` (`active` | `completed`), `completed_at`, `staff_can_start_conversations` (bool), `header_image_path`, `vendor_needs_due_date`, `created_at`

### `roster_entries` (join)
Event ↔ Event Staff. See [`0004-explicit-event-roster`](./adr/0004-explicit-event-roster.md).
- `event_id` → events, `event_staff_id` → event_staff, `title` (optional per-event role label, e.g. "Lead"), `added_at`

### `event_attendance` (join)
Event ↔ Contact as an attendee.
- `id`, `event_id` → events, `contact_id` → contacts, `source` (`manual` | `form_submission`), `created_at`

## Assignments (staff-facing work)

### `assignments`
Subtasks are rows with `parent_assignment_id` set, capped at one level by the `prevent_nested_subtasks` trigger. See [`0005`](./adr/0005-sub-assignments-are-full-assignments.md) and [`0012`](./adr/0012-subtasks-cannot-have-subtasks.md).
- `id`, `event_id` → events, `parent_assignment_id` → assignments (nullable), `title`, `description`, `status` (`not_started` | `in_progress` | `blocked` | `done`), `due_date`, `pickup_setting` (`admin_only` | `open_pickup`), `created_at`

### `assignment_assignees` (join)
Assignees are copied down to Subtasks by the `cascade_assignee_to_subtasks` trigger.
- `assignment_id` → assignments, `event_staff_id` → event_staff, `assigned_via` (`admin` | `pickup`), `assigned_at`

### `assignment_dependencies`
Assignment → Assignment it is blocked on. Enforced by the `set_assignment_status` RPC.
- `assignment_id` → assignments, `depends_on_assignment_id` → assignments, `created_at`

### `assignment_comments`
Exactly one author set.
- `id`, `assignment_id` → assignments, `author_admin_id` → admins | `author_event_staff_id` → event_staff, `body`, `created_at`

## Messaging (built, currently disabled by `CHAT_ENABLED = false`)

### `conversations`
Created through the `create_conversation` RPC. Exactly one creator FK set.
- `id`, `event_id` → events, `created_by_admin_id` → admins | `created_by_event_staff_id` → event_staff, `created_at`

### `conversation_participants` (join)
Explicit participants from the Event's Roster. The admin isn't stored here, because admin access is a permission rule, not membership.
- `conversation_id` → conversations, `event_staff_id` → event_staff

### `messages`
Realtime-enabled. Exactly one sender FK set.
- `id`, `conversation_id` → conversations, `sender_admin_id` → admins | `sender_event_staff_id` → event_staff, `body`, `created_at`

## Client portal

### `event_tasks`
- `id`, `event_id` → events, `title`, `description`, `status` (`not_started` | `in_progress` | `blocked` | `done`), `created_at`

### `event_task_updates`
Admin-only author.
- `id`, `event_task_id` → event_tasks, `author_admin_id` → admins, `body`, `created_at`

### `event_task_assignments` (join)
Informational link from an Event Task to the Assignment(s) doing the work.
- `event_task_id` → event_tasks, `assignment_id` → assignments, `created_at`

### `requests`
- `id`, `event_id` → events, `title`, `description`, `due_date`, `request_type` (`file` | `text` | `checkbox`), `fulfillment_setting` (`auto` | `manual_review`), `fulfilled_at`, `file_path` (File response), `response_text` (Text response), `checked_at` (Checkbox response, set when the Client checks it off; distinct from `fulfilled_at` under manual review), `created_at`

### `request_dependencies`
Event Task → Request it is blocked on. Enforced by the `set_event_task_status` RPC.
- `event_task_id` → event_tasks, `request_id` → requests, `created_at`

### `request_comments`
Exactly one author set.
- `id`, `request_id` → requests, `author_admin_id` → admins | `author_client_id` → clients, `body`, `created_at`

### `documentation`
- `id`, `event_id` → events, `title`, `description`, `file_path` (bucket `documentation-files`), `created_at`

## Vendors

### `event_vendors` (join): the Event Vendor List
- `event_id` → events, `contact_id` → contacts, `added_at`

### `vendor_event_details`
One per Event Vendor List entry.
- `id`, `event_id` → events, `contact_id` → contacts, `arrival_time`, `arrival_location`, `setup_time`, `setup_location`, `location_photo_path` (bucket `vendor-location-photos`), `parking_instructions`, `admin_notes` (Roster-visible, never Vendor-visible), `access_expires_after_event` (bool), `created_at`, `updated_at`

### `vendor_needs`
- `id`, `event_id` → events, `contact_id` → contacts (the Vendor), `item`, `created_at`

### `vendor_need_assignments` (join)
Links a Vendor Need to the Assignment(s) handling it.
- `vendor_need_id` → vendor_needs, `assignment_id` → assignments, `created_at`

## Mass email & forms

### `email_sends`
- `id`, `subject`, `body_html` (final HTML as sent, with Form fill links folded in), `sent_at`

### `email_recipients` (join)
Snapshot of who a send actually went to. Filters are evaluated at send time, not stored.
- `email_send_id` → email_sends, `contact_id` → contacts

### `email_send_forms` (join)
Forms attached to a send (many-to-many). See [`0010`](./adr/0010-forms-can-email-send-multi-attach.md).
- `email_send_id` → email_sends, `form_id` → forms

### `forms`
- `id`, `name`, `theme` (jsonb), `staff_visible` (bool), `target_type` (`event` | `assignment` | `email_send`, nullable), `target_id` (nullable), `created_at`
- `target_type` / `target_id` are legacy scoping columns. See [`0014`](./adr/0014-forms-no-longer-scoped-to-event-or-assignment.md); Email Send attachment now goes through `email_send_forms`.

### `form_fields`
- `id`, `form_id` → forms, `position`, `label`, `description`, `field_type` (`text` | `email` | `tel` | `number` | `date` | `textarea` | `select` | `file`), `required` (bool), `styling` (jsonb)

### `submissions`
- `id`, `form_id` → forms, `contact_id` → contacts (nullable; matched or created by email), `submitted_at`

### `submission_answers`
- `id`, `submission_id` → submissions, `form_field_id` → form_fields, `value`, `file_ref` (nullable, bucket `form-submissions`)

## Public website content

### `site_blog_posts`
- `id`, `title`, `slug` (unique), `category`, `event_date`, `excerpt`, `cover_image_path`, `is_featured` (bool), `blocks` (jsonb array of Content Blocks, see `src/lib/blocks.ts`), `created_at`

### `site_trusted_partners`
- `id`, `name`, `logo_path`, `created_at`

### `site_about_content` (singleton, `id` = 1): `/about-and-connect`
- `headshot_path`, `about_body`, `background_color`, `background_image_path`, `profile_fade_intensity`, `updated_at`

### `site_social_links` / `site_featured_items`: `/about-and-connect`
- `site_social_links`: `id`, `icon_path`, `url`, `sort_order`, `created_at`
- `site_featured_items`: `id`, `title`, `description`, `image_path`, `link_url`, `sort_order`, `created_at`

### `site_about_page` (singleton, `id` = 1): `/about`
- `headline`, `hero_intro`, `hero_tagline`, `hero_image_path`, `story_body`, `story_image_path`, `who_we_are_body`, `who_we_are_image_path`, `what_we_do_body`, `what_we_do_image_path`, `mission_body`, `mission_image_path`, `vision_body`, `vision_image_path`, `values_image_path`, `cta_heading`, `cta_button_text`, `updated_at`

### `site_about_values`: `/about` "Our Values" cards
- `id`, `title`, `description`, `sort_order`, `created_at`

## Relationships (cardinality)

```
Contact          1 ── 0/1  Client / EventStaff / Vendor(login)
Contact          * ── *    Category            (contact_categories)
Contact          * ── *    Event               (event_attendance, as attendee)
Contact          * ── *    Event               (event_vendors, as Vendor)

Client           1 ── *    Event
ClientApplication * ── 0/1 Contact             (once converted)

Event            * ── *    EventStaff          (roster_entries)
Event            1 ── *    Assignment / Conversation / EventTask / Request / Documentation / VendorNeed

Assignment       0/1 ── *  Assignment          (parent/subtasks, one level)
Assignment       * ── *    EventStaff          (assignment_assignees, subset of Roster)
Assignment       * ── *    Assignment          (assignment_dependencies)
Assignment       1 ── *    AssignmentComment

EventTask        1 ── *    EventTaskUpdate
EventTask        * ── *    Assignment          (event_task_assignments)
EventTask        * ── *    Request             (request_dependencies)
Request          1 ── *    RequestComment

(Event, Contact) 1 ── 0/1  VendorEventDetail
VendorNeed       * ── *    Assignment          (vendor_need_assignments)

Conversation     * ── *    EventStaff          (conversation_participants, subset of Roster)
Conversation     1 ── *    Message

EmailSend        * ── *    Contact             (email_recipients, snapshot at send time)
EmailSend        * ── *    Form                (email_send_forms)
Form             1 ── *    FormField
Form             1 ── *    Submission
Submission       1 ── *    SubmissionAnswer
Submission       * ── 0/1  Contact
```

## Notes on modeling choices

- **Polymorphic authors are a nullable pair of FKs with exactly one set** (`sender_admin_id` / `sender_event_staff_id`, `author_admin_id` / `author_client_id`, etc.), enforced by check constraints.
- **"Assignee/participant must be on the Roster"** is enforced in RLS policies and RPCs (`pickup_assignment`, `create_conversation`, `is_on_roster`), not by a composite foreign key.
- **Status transitions that depend on other rows** (Assignment/Request Dependencies) go through `set_assignment_status` / `set_event_task_status` so the check and the write are atomic.
- **Vendor membership is keyed on `contact_id`, not `vendors.id`**, so a Contact can be on an Event's Vendor List without ever being invited to log in.
