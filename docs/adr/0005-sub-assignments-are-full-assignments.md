---
status: accepted
---

> **Note**: "Sub-assignment" was later renamed "Subtask" and capped at one level of nesting (see [`0012`](./0012-subtasks-cannot-have-subtasks.md)). Assignment Tags were removed entirely (`20260901220000_drop_assignment_tags.sql`), so "same Tags" below no longer applies. The rest of the decision stands.

# Sub-assignments are full Assignment rows via a self-referential parent link

We considered a lighter-weight checklist-item entity for sub-assignments (title + checkbox, no independent status/assignees/tags), since that's the more common pattern for "subtask." We rejected it: the requirement is that a sub-assignment can be picked up, worked, and tracked through the same 4-stage board as any other Assignment, by staff who may not be the same people working the parent. A checklist item can't carry that.

So a sub-assignment is just an Assignment with `parent_assignment_id` set — same Status enum, same Tags, same assignees, same Pickup Setting. A reader seeing sub-assignments with full kanban behavior might expect a separate, simpler model; this note is here so they don't "simplify" it into one.
