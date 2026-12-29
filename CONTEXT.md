# Handled Properly

An events-staffing business's public website plus its portal. An admin manages Clients, Events, Event Staff, Vendors, Assignments, mass email, fillable Forms, and the website's content. Event Staff, Clients, and Vendors each log into their own portal view of the Events they're part of. In-event messaging (Conversations) is built but currently switched off by a feature flag. How it's built: [`docs/architecture.md`](./docs/architecture.md).

## Language

### Identity & roles

**Contact**:
The base identity record for any real person the system knows about: name, email (unique, case-insensitive), phone, plus an open-ended `metadata` bag of extra details (from a bulk import or typed by the admin, shown as "Additional details"). Every person, however they relate to the business, is exactly one Contact. Roles are mutually exclusive across sides: a Contact who is a Client cannot also be Event Staff or a Vendor, and vice versa, enforced server-side.
_Avoid_: Person, User (User is a Supabase Auth concept, not a domain term)

**Client**:
A role attached to a Contact: someone who hires Handled Properly to staff an Event. A Client can have many Events. Logs into the Client Portal via admin invite, mirroring the Event Staff invite/set-password flow — see [`0013-clients-can-log-in`](./docs/adr/0013-clients-can-log-in.md).
_Avoid_: Customer, Account

**Client Application**:
A prospective client's request to hire Handled Properly, submitted through the public "/get-started" intake page before any Client record exists. Captures contact details and a fixed set of event questions (date, guest count, location, budget, a free-text description), plus a cached AI-generated summary shown when the admin opens it. The admin reviews an Application and can convert it into a Client, or decline it. A dedicated table, not a standalone Form/Submission — see [`0011-client-applications-are-not-forms`](./docs/adr/0011-client-applications-are-not-forms.md).
_Avoid_: Inquiry (the public page and its confirmation copy call it an inquiry — that's the same record from the submitter's side, not a different concept), Lead, Submission (Submission is reserved for Form answers)

**Event Staff**:
A role attached to a Contact: someone the admin can add to an Event's Roster and assign work to. Logs in via admin invite. One flat permission level, with no supervisor/lead tier (a Roster Entry Title is a display label only). The admin can keep private free-text notes on each staff member.
_Avoid_: Staff member, Team member, Vendor, Employee

**Attendee**:
Not a stored role. A Contact is "an attendee of Event X" purely by having an Event Attendance record for that Event. A Contact can be an Attendee of many Events over time. Legacy: see Event Attendance for why no new Attendees are currently created.
_Avoid_: Guest, Registrant

**Admin**:
The operator account with unrestricted access: manages Clients, Events, Event Staff, Vendors, Assignments, mass email, Forms, and website content, and can read/post in every Conversation. Not a Contact role: the admin is an operator of the system, not a person the system tracks relationships with. In practice there's one admin, but that's a convention; the `admins` table doesn't enforce a singleton.

### Events

**Event**:
A single occurrence of work for a Client. Owns its own Roster, Assignments, Conversations, Event Tasks, Requests, Documentation, Event Vendor List, an optional header image, and per-Event settings (staff-conversation flag, Vendor Needs Deadline). Once Completed it shows up in the admin's Event History view. May span multiple consecutive days (a date range) rather than a single instant — see [`0015-multi-day-events-as-a-date-range`](./docs/adr/0015-multi-day-events-as-a-date-range.md). Recurring events are not linked to one another; each is created and tracked independently — see [`0003-event-series-as-independent-occurrences`](./docs/adr/0003-event-series-as-independent-occurrences.md) (superseded: the Event Series grouping that ADR describes has since been removed).
_Avoid_: Job, Gig, Booking

**Roster**:
The explicit set of Event Staff added to an Event by the admin. Roster membership, not Assignment assignment, determines which staff can see the Event, be added to its Conversations, and be assigned/pick up its Assignments. The Event's Client can also see its Roster (names and contact details).
_Avoid_: Team, Assigned staff

**Roster Entry Title**:
An optional free-text label the admin gives one staff member on one Event (e.g. "Modeling Director"), stored on the roster entry. Display only; it grants no permissions. Not the removed Roster Category feature ([`0007`](./docs/adr/0007-roster-category-is-per-event.md), superseded).

**Active** (Event status):
The literal, default `event_status` an Event holds from creation until the admin manually marks it Completed — not a separate concept, just the not-yet-Completed state. This is what the Client Portal's "active events" list filters on.
_Avoid_: In Progress (that's an Event Task/Assignment Status, not an Event status)

**Completed** (Event status):
The terminal state an admin manually sets once an Event's work is done. One-way: there is no reopen. A Completed Event is presented read-only in the UI and appears in Event History. Server-side, only Assignment and Roster add/remove actions refuse changes to a Completed Event; other edits rely on the UI lock.
_Avoid_: Closed, Archived (Archived describes the *view*, Completed is the *state* that produces it)

**Event History**:
The admin's list of Completed Events (`/portal/admin/event-tracker/history`), ordered by completion. A filtered view, not a stored record.

**Event Attendance**:
A record linking a Contact to a specific Event as an attendee. It was created automatically when someone submitted a Form scoped to that Event (or one of its Assignments). Form scoping has since been retired ([`0014`](./docs/adr/0014-forms-no-longer-scoped-to-event-or-assignment.md)) and there is no manual-entry UI, so in practice no new records are created. Existing ones are still shown on Contacts and usable as a mass-email filter ("attendees of Event X").

### Assignments

**Assignment**:
A unit of work belonging to exactly one Event. Has a title, description, Status, a due date, a Pickup Setting, and zero or more assignees drawn from the Event's Roster. Created and content-edited by the admin only. May have Assignment Dependencies and Assignment Comments. Can be linked to Event Tasks (`event_task_assignments`, many-to-many, admin-set from either side) and to Vendor Needs (`vendor_need_assignments`). Both links are informational only and don't gate Status. They exist so staff can see the Event Task or vendor request behind a piece of work.
_Avoid_: Task, Ticket, To-do

**Subtask**:
An Assignment whose `parent_assignment_id` points at another Assignment. Not a distinct kind of record — a Subtask has every field a top-level Assignment has (its own Status, assignees, Pickup Setting). A Subtask cannot itself have Subtasks: nesting is capped at one level below a top-level Assignment. Anyone assigned to a parent is automatically also assigned to its Subtasks (downward, additive only).
_Avoid_: Sub-assignment, Checklist item

**Status**:
An Assignment's position in its 4-stage lifecycle: Not Started (default), In Progress, Blocked, Done. Only the admin edits an Assignment's content. Staff move Status through the `set_assignment_status` RPC, which allows any Roster member, though the staff UI only offers it on Assignments they're assigned to. Moving into In Progress or Done is refused while an Assignment Dependency is unmet.

**Assignment Dependency**:
An admin-configured link saying an Assignment waits on another Assignment in the same Event (`assignment_dependencies`). While any dependency isn't Done, the Assignment can't move into In Progress or Done. The transition is blocked rather than Status being forced to Blocked. Enforced on the staff path (RPC + UI); the admin's own status edit isn't gated server-side.
_Avoid_: Request Dependency (the Event-Task-to-Request equivalent)

**Assignment Comment**:
A timestamped note on an Assignment, authored by either the admin or a Roster member of its Event. Dual-author, chronological, append-only, exactly one author per comment.

**Pickup Setting**:
A per-Assignment flag: either only the admin may assign it to chosen Event Staff, or any Roster member may Pick it up.

**Pickup**:
The act of a Roster member self-assigning to an Assignment whose Pickup Setting allows it. Instant, no approval step. There's no cap: any number of Roster members may pick up the same open-pickup Assignment. Picking up a parent also assigns its Subtasks.
_Avoid_: Claim, Self-assign

### Messaging

> Conversations (including Staff Chat, `/portal/staff/chat`, and the Event conversation setting) are fully built but **currently disabled** by `CHAT_ENABLED = false` in `src/lib/feature-flags.ts`. Routes return 404 and entry points are hidden until the flag is flipped.

**Conversation**:
A message thread scoped to one Event, with an explicit, chosen set of participants drawn from that Event's Roster. Never auto-created. Started by the admin always, or by a Roster member only if the Event's staff-conversation setting allows it.
_Avoid_: Chat, Thread, Channel

**Event conversation setting**:
A per-Event flag controlling whether Roster members may start new Conversations for that Event (the admin can always start one, and can always read and post in any Conversation regardless of this setting).

### Contacts & mass email

**Category**:
An admin-managed, reusable tag in the Contact taxonomy (e.g. "VIP"). The admin creates and deletes Categories (there's no rename); a Contact can carry several. Roles (Client, Event Staff, Vendor) are not Categories. They're shown as separate badges and aren't implied as Categories.
_Avoid_: Segment

**Email Send**:
A record of one mass-email dispatch by the admin to a filtered set of Contacts: subject, HTML body, recipients, timestamp, and any number of attached Forms. Recipients are Contacts matching the chosen Categories AND, optionally, one Event's Roster or Attendees, resolved and snapshotted at send time. The body is written in the editor or uploaded as an HTML export designed elsewhere (e.g. Canva); its images are hosted in the public `email-assets` bucket. Sent via AWS SES, one message per recipient. Composed fresh each time — there is no saved, reusable Email Template. See [`0009-no-saved-email-templates`](./docs/adr/0009-no-saved-email-templates.md).
_Avoid_: Campaign, Blast, Email Template, Template (no separate reusable-template concept — see ADR above)

**Email Button Mapping**:
An AI-assisted step when Forms are attached to an Email Send whose HTML already has buttons/links. Claude suggests which existing button should link to each Form's fill-link; the admin reviews and can override before anything is rewritten. Forms left unmapped get a plain "Fill out …" link appended. (There is no AI drafting of the email body itself.)

### Forms

**Form**:
A named, admin-authored form definition — an ordered list of fields (each with a type, label, description, required flag, and styling) plus theme settings — that always has exactly one public fill-link. A Form is created once and is either standalone (not yet placed anywhere, or intentionally general-purpose) or attached to any number of Email Sends (including zero, one, or many) — the same Form may be reused across several Email Sends. A Form can no longer be scoped to a single Event or Assignment — that capability was removed; see [`0008-forms-are-not-reusable-templates`](./docs/adr/0008-forms-are-not-reusable-templates.md), [`0010-forms-can-email-send-multi-attach`](./docs/adr/0010-forms-can-email-send-multi-attach.md), and [`0014-forms-no-longer-scoped-to-event-or-assignment`](./docs/adr/0014-forms-no-longer-scoped-to-event-or-assignment.md).
The legacy `forms.target_type`/`target_id`/`staff_visible` columns still exist in the schema but the admin UI no longer sets them. A Form can be generated from a plain-language prompt (AI Form Design) and then edited before saving.
_Avoid_: Form Template, Template (there is no separate reusable-template concept — reuse means creating another Form), Event/Assignment scope (retired — see 0014)

**AI Form Design**:
The admin describes a Form in plain language and Claude generates its fields and theme, optionally with a banner image found via web search. The result opens in the Form builder for the admin to edit; it's never published unreviewed.

**Form Results**:
The admin's table of a Form's Submissions and answers, with file downloads (`/portal/admin/form/results/[formId]`). A staff-facing version exists at `/portal/staff/form-results/[formId]` but nothing currently links to it.

**Submission**:
One person's filled-out answers to a Form, made through a public, no-login-required link. Name and email are always collected alongside the Form's own fields. May include uploaded files. If the submitter's email doesn't match an existing Contact (case-insensitive), it creates one.
_Avoid_: Response, Entry

### Client Portal

**Event Task**:
An admin-authored unit of client-visible work on an Event: a title, a description, and a Status. Distinct from Assignment — an Event Task has no assignee (Assignment's assignees are drawn from the Event Roster, which Clients aren't part of) and none of Assignment's staff-only fields (e.g. Pickup Setting). Only the admin creates an Event Task and moves its Status (there's currently no edit/delete of its title or description); the Client sees it and its Updates read-only, and a rostered Event Staff member sees the same read-only view (plus which Assignments are associated with it) for Events they're on.
_Avoid_: Assignment (reserved for staff-facing work — see above), Task (too generic; always say "Event Task")

**Event Task Status**:
An Event Task's position in its 4-stage lifecycle: Not Started (default), In Progress, Blocked, Done. Distinct from Assignment's Status (same shape, same 4 stages) — a separate enum, because Event Task has no admin/staff split in who moves it: only the admin does, via the `set_event_task_status` RPC, which enforces Request Dependencies.

**Event Task Update**:
A timestamped, admin-authored note posted to an Event Task, visible to the Client. Mirrors Assignment Comment's shape (chronological, append-only) but single-author (admin only) rather than dual-author, since Clients don't post to their own Event Tasks.
_Avoid_: Assignment Comment (reserved for the Assignment-facing equivalent — see above)

**Request**:
An admin-authored ask directed at a Client, scoped to one Event. Has a title, an optional description, sometimes a due date, and a Request Type governing what the Client must do to satisfy it. The Client's analog of an Assignment, but a separate table — Assignment's Roster-drawn assignee model doesn't fit a Client, and a Request needs a Request Type and a Fulfillment Setting Assignment doesn't have. Has no Status field — a Request is either fulfilled or not, tracked by Fulfilled At.
_Avoid_: Assignment (reserved for staff-facing work — see above), Task (reserved for Event Task — see above)

**Request Type**:
A per-Request flag the admin sets when creating a Request, fixed for the Request's lifetime: File (the Client uploads a file), Text (the Client types and submits a response), or Checkbox (the Client just checks it off — no data entered). Governs which single client-facing action a Request's detail page shows.

**Fulfillment Setting**:
A per-Request flag the admin sets when creating a Request, applying uniformly across every Request Type: either the Client's action (uploading, submitting text, or checking off) sets Fulfilled At immediately, or the admin must review it and mark it fulfilled by hand. Mirrors how Pickup Setting is a per-Assignment flag governing how an Assignment moves, not the movement itself.

**Fulfilled At**:
The timestamp marking a Request as satisfied — set automatically on the Client's action (if the Request's Fulfillment Setting allows it) or manually by the admin, who can also clear it again. Null means outstanding. Gates any Event Task that depends on the Request via a Request Dependency.

**Request Comment**:
A timestamped note posted to a Request, authored by either the admin or the Request's Client. Mirrors Assignment Comment's dual-author shape (chronological, append-only, exactly one author) rather than Event Task Update's admin-only shape, since a Request is two-way: the Client is expected to act on it and may need to ask a question back.
_Avoid_: Event Task Update (reserved for the Event-Task-facing, admin-only equivalent — see above)

**Request Dependency**:
A structural link from an Event Task to a Request it's blocked on, admin-configured. While the linked Request's Fulfilled At is null, the Event Task's Status cannot move into In Progress or Done — mirroring how `assignment_dependencies` gates an Assignment's Status, blocking the transition rather than silently forcing the Event Task's Status to Blocked. One-directional only: a Request can block an Event Task, but Event Tasks don't depend on each other (unlike Assignments, which can).
_Avoid_: Assignment Dependency (reserved for the Assignment-to-Assignment equivalent)

**Documentation**:
An admin-uploaded file made visible to a Client, with a title and a description, scoped to exactly one Event — never reused across Events (unlike Form, which can attach to several Email Sends).
_Avoid_: Document (fine informally, but "Documentation" is the record name), Attachment (reserved for the Form-to-Email-Send relationship — see above)

**Vendor**:
A role attached to a Contact: an external party (caterer, photographer, DJ, ...) the admin makes visible to an Event's Client by adding them to that Event's Event Vendor List (`event_vendors`). May optionally log into the Vendor Portal — admin invite, mirroring the Client/Event Staff invite/set-password flow — to see that Event's Vendor Event Detail. Unlike Event Staff/Client, a Vendor's login isn't necessarily permanent: the admin can flag a given Event's access to auto-expire once that Event is Completed or its end date has passed, and can revoke/restore a Vendor's login entirely (global, across all Events). See [`0016-vendors-can-log-in`](./docs/adr/0016-vendors-can-log-in.md).
_Avoid_: Event Staff (Vendor is external, never on a Roster, never assigned Assignments), Contact (a Vendor is a Contact playing this role on a given Event, not the base identity itself)

**Event Vendor List**:
The explicit set of Contacts the admin has added as Vendors to a specific Event (`event_vendors`), visible to that Event's Client. Configured per Event only — never at Client Application acceptance, since accepting an Application creates just a Client record, before any Event exists. Managed entirely from the Event's own Edit Vendors modal: search existing Contacts by name to add them, or create a brand new Contact on the spot — there's no standalone Vendors admin page.
_Avoid_: Roster (reserved for Event Staff — see above)

**Vendor Event Detail**:
The admin-authored record of what one Vendor needs to know for one Event: arrival time and location, an optional setup time/location and a photo of where to set up, parking instructions, the admin's own notes (never shown to the Vendor in the UI, but visible to that Event's Roster), and the per-Event access-expiry flag. One per Event Vendor List entry — mirrors how Request is Client's per-Event, admin-authored ask. Read-only from the Vendor's side; the Vendor's own equivalent going the other direction is Vendor Need, below.
_Avoid_: Request (reserved for the Client-facing equivalent — see above), Notes (reserved informally for the admin_notes field alone, which is never Vendor-visible but is Roster-visible)

**Vendor Need**:
A free-text item a Vendor tells the admin they need for an Event (e.g. "2 six-foot tables", "power outlet nearby") — Vendor-authored, the reverse direction of Vendor Event Detail. A Vendor adds or removes their own Needs from the Vendor Portal, until the Event's optional Vendor Needs Deadline passes (Needs already added stay visible and removable after that point — only adding new ones is blocked). The admin sees every Vendor's Needs on that Event's Vendor Details card and can turn selected Needs into a new Assignment or attach them to an existing one (`vendor_need_assignments`); rostered staff see them as "Vendor Requested Items". One row per item, not one text blob, so removing a single fulfilled item doesn't require retyping the rest.
_Avoid_: Request (reserved for the Client-facing, admin-authored equivalent — see above), Vendor Event Detail (reserved for the admin-authored arrival/setup/parking record — see above)

**Vendor Needs Deadline**:
An optional, admin-set cutoff (`events.vendor_needs_due_date`) after which Vendors can no longer add new Vendor Needs to that Event. Null means no deadline. A plain Event-level setting, like `header_image_path` or the staff-conversation flag — not its own table — since it applies to the Event as a whole, not any one Vendor.
_Avoid_: Due Date (reserved informally for Assignment/Request's per-item due dates, a different concept)

### Public website content

Admin-managed content shown on the public marketing site (`/`, `/about`, any admin-created Site Page at `/[slug]`, `/about-and-connect`, `/events`, `/events/[slug]`; `/contact` is static and not admin-editable), edited from `/portal/admin/website`. Read by public pages via the service-role client, not a per-session one — see [`0017-blog-posts-are-not-linked-to-events`](./docs/adr/0017-blog-posts-are-not-linked-to-events.md).

**Blog Post**:
An admin-authored write-up of a past event, shown on the public `/events` page and (when Featured) on the homepage. Has a title, slug, category, event date, summary (excerpt), cover image and Featured flag, plus a body laid out in the page editor, like a Site Page's, from a post-specific set of sections. Like a Site Page it has a Draft and a Published version; a new post starts unpublished and isn't on `/events` until the admin publishes it, and the list on `/events` and the homepage shows each post's details as of its last publish. Posts written before the page editor had a body of Content Blocks; those still show as before, in one column under the cover, and open in the editor as if they'd been built there. Not linked to an Event — see [`0017-blog-posts-are-not-linked-to-events`](./docs/adr/0017-blog-posts-are-not-linked-to-events.md).
_Avoid_: Event (reserved for the internal staffing occurrence — see above), Event Story, Case Study, Portfolio Piece

**Site Page**:
One page of the public site whose layout the admin builds and rearranges in the page editor, from the site's own sections and blocks, and which lives at `/[slug]`. Either a *system* page (`/about`, and `/shop`, which the navbar links to), which always exists and can't be deleted, or a *custom* page the admin creates (starting blank) and can delete. Slugs used by the app's own routes (`events`, `portal`, `contact`, …) can't be taken. Each Site Page has a **Draft** (what the editor shows, saved as the admin works) and a **Published** version (what visitors see); a page with no Published version doesn't exist publicly. "Changes not published yet" means the Draft differs from the Published version. See [`0036-site-pages-built-with-puck`](./docs/adr/0036-site-pages-built-with-puck.md).
_Avoid_: Page (alone: too vague, every route is a page), Custom Page (for both kinds: `/about` is a Site Page too), Template, Layout

**Featured** (Blog Post):
A per-Blog-Post admin flag controlling whether it appears in the homepage's featured grid, in addition to always appearing on `/events`.

**Trusted Partner**:
An admin-managed entry (name + optional logo) shown in the homepage's "Trusted By" strip. Not a Client, Vendor, or any other Contact role — purely display copy, with no login, no relationship to any real Event or Contact record.
_Avoid_: Client, Vendor (both are Contact roles tied to real people/companies the system tracks relationships with; a Trusted Partner is just a name and logo for display)

**About Content**:
The `site_about_content` table — a singleton row (exactly one, not a list) holding the public `/about-and-connect` page's editable headshot photo (`headshot_path`), about-section text (`about_body`, plain text), and page background (`background_color`, `background_image_path`, and and `profile_fade_intensity`, 0–100: how dark the gradient over the bottom of the headshot is, which keeps the white text over it legible). Not read by `/about` — that's a different page with its own separate table, About Page Content below. `/about-and-connect` is bespoke JSX, not Content-Block-driven, but reads this row directly, along with Social Link and Featured Item below — see [`0032-about-page-editable-landing-page`](./docs/adr/0032-about-page-editable-landing-page.md) and [`0033-about-and-connect-is-a-separate-page`](./docs/adr/0033-about-and-connect-is-a-separate-page.md).
_Avoid_: About Page Content (that's `/about`'s own singleton row — a different table, a different page, a different shape of content)

**Social Link**:
An admin-managed icon button shown on `/about-and-connect`, opening an external URL in a new tab. Icon is admin-uploaded (any platform, not a fixed set), same reasoning as Trusted Partner's logo.
_Avoid_: Contact (Social Link has no relationship to any person/company record the system tracks — it's just an icon and a URL)

**Featured Item**:
An admin-managed thing shown on `/about-and-connect` that the admin sells or wants to promote — a title, description, optional image, and optional outbound link. Not a Blog Post (no date/category/slug, and About & Connect isn't `/events`) and not a Trusted Partner (has a description and a link; Trusted Partner has neither).
_Avoid_: Shop Item (a Featured Item is a link out to promote something, with no price, category or cart)

**Shop Category**:
An admin-managed group that Shop Items are sorted into (a name, short description and optional photo), managed at Website › Shop and shown by the "Shop categories" block. A visitor clicking one sees just its items, at `?category=<slug>` (the slug follows the name). Deleting one keeps its items, with no category. See [`0037-shop-catalog-in-tables-layout-in-puck`](./docs/adr/0037-shop-catalog-in-tables-layout-in-puck.md).
_Avoid_: Category (alone: that's the Contact tag above)

**Shop Item**:
One thing for sale in the Shop: a name, price (stored in whole cents), optional Shop Category, one-line description, longer details (shown in the item's modal when a visitor opens it), optional photo, and two switches: *Show in shop* (off = hidden from the site, kept in the admin) and *Sold out* (still shown, but can't be added to the Cart). Shown by the "Shop items" block on any Site Page; an admin edit shows on the site at once, with no re-publish. See [`0037-shop-catalog-in-tables-layout-in-puck`](./docs/adr/0037-shop-catalog-in-tables-layout-in-puck.md).
_Avoid_: Product, Featured Item (different thing, on `/about-and-connect`)

**Cart**:
The Shop Items a visitor has added, with a quantity each, kept in their own browser only (no account, nothing on the server). The navbar's cart icon appears once the Cart has something in it. Checkout isn't built yet.
_Avoid_: Order (nothing has been bought; an Order would exist only once checkout takes payment)

**About Page Content** (superseded):
No longer read: `/about` is now a Site Page, and its content was copied from this row into it. Kept only until it's dropped. It was the `site_about_page` table — a singleton row holding the text and one image for each of `/about`'s seven named sections (Hero/Introduction, Our Story, Who We Are, What We Do, Our Mission, Our Vision, Our Values) plus its closing CTA: `headline`/`hero_intro`/`hero_tagline`/`hero_image_path`, `story_body`/`story_image_path`, `who_we_are_body`/`who_we_are_image_path`, `what_we_do_body`/`what_we_do_image_path`, `mission_body`/`mission_image_path`, `vision_body`/`vision_image_path`, `values_image_path` (the Values section's one banner photo — the individual cards are Value, below), and `cta_heading`/`cta_button_text`. Body fields with multiple paragraphs use a blank line as the separator; `headline` uses one line break per line (last line always shown muted). Hero and Our Story fall back to the bundled `/about/hero.png`/`/about/story.png` placeholders when unset; every other image field just renders without an image, or (Our Mission/Our Vision) a plain placeholder box, until the admin uploads one. `/about` stays bespoke, hand-coded JSX (see [`0031`](./docs/adr/0031-about-page-hand-coded-not-block-driven.md)) — this table makes its specific text/images admin-editable without moving it onto Content Blocks or onto About Content's shape. See [`0034-about-page-editable-fields-not-blocks`](./docs/adr/0034-about-page-editable-fields-not-blocks.md) and [`0035-about-page-seven-sections`](./docs/adr/0035-about-page-seven-sections.md).
_Avoid_: About Content (that's `/about-and-connect`'s singleton row, a different table/page)

**Value** (superseded):
No longer read: the values are now cards inside `/about`'s Site Page, copied from these rows. It was one "Our Values" card on `/about` — a title and short explanation, admin-managed (add/edit/remove/reorder) like Social Link and Featured Item rather than a fixed count (the content spec calls for 3–6). Stored in `site_about_values`, ordered by `sort_order`; the card's displayed number (01, 02, …) is computed from position at render time, not stored. Renamed from "Differentiator" (a "what makes us different" grid) once `/about` grew a dedicated Values section — see [`0035-about-page-seven-sections`](./docs/adr/0035-about-page-seven-sections.md).
_Avoid_: Featured Item (Value has no image or link, and lives on `/about`, not `/about-and-connect`)

**Content Block** (legacy):
The body format of Blog Posts written before the page editor. No new ones are created: those posts still show unchanged and open in the page editor converted, and saving one there gives it a page-editor body instead (see [`0036`](./docs/adr/0036-site-pages-built-with-puck.md)). It was one reusable, admin-stacked section of a page's content — a Blog Post's body (About Content used to be block-composed too, and briefly again; it isn't anymore, see [`0032-about-page-editable-landing-page`](./docs/adr/0032-about-page-editable-landing-page.md) and [`0033`](./docs/adr/0033-about-and-connect-is-a-separate-page.md)). Eight types: `title` (plain text heading — optionally a second muted-gray line, and optionally a short side-by-side supporting paragraph with a divider between them), `paragraph` (rich text, italic only), `image` (a single image with an optional caption and an optional grayscale filter), `image_text` (image + rich text side by side, bold/italic toolbar, optionally styled as a dark "statement" banner), `gallery` (a grid of images with titles/captions, or a `carousel` display mode with arrows/dots and optional pausable autoplay), `divider` (a plain horizontal rule with no fields), `features` (a numbered grid of short title+description items, numbers computed at render time from position), and `cta` (a full-width heading + single button banner, light or dark). All eight render and edit, but only six can be *added* as new blocks: Features and CTA were removed from the add menu, so existing ones keep working without new ones being created. Every block has its own top/bottom spacing as a percentage ([`0027`](./docs/adr/0027-percentage-based-block-spacing.md)). Image & Text has an adjustable media height ([`0026`](./docs/adr/0026-image-text-exact-halves-and-height-control.md), [`0028`](./docs/adr/0028-default-image-text-media-height.md)). Stored as an ordered JSON array (`blocks`), edited via the admin's `BlockEditor` (add/delete, reorder by dragging a handle or by Move Up/Down buttons) and, for rich-text blocks, a `RichTextEditor` whose toolbar varies by block type. See [`0018-four-content-block-types`](./docs/adr/0018-four-content-block-types.md) for why the type list started small, [`0019-sanitize-block-html-server-side`](./docs/adr/0019-sanitize-block-html-server-side.md) for why block HTML is sanitized before storage, [`0023-title-and-paragraph-replace-text`](./docs/adr/0023-title-and-paragraph-replace-text.md) for why Title and Paragraph are separate types rather than one generic Text block, [`0024-remove-highlight-and-narrow-image-text-toolbar`](./docs/adr/0024-remove-highlight-and-narrow-image-text-toolbar.md) for why there's no highlight anywhere and Image & Text has no headings, [`0025-drag-to-reorder-blocks`](./docs/adr/0025-drag-to-reorder-blocks.md) for why dragging was added back alongside the buttons rather than replacing them, and [`0030-heading-and-features-and-cta-blocks`](./docs/adr/0030-heading-and-features-and-cta-blocks.md) for Title's muted/supporting text and the Features/CTA additions.
_Avoid_: Section, Widget, Component (Component is a React/code term, not a domain one)
