// Registers the site's own "image" field type with Puck (supported since
// 0.24.1). The shared config can then say `{ type: "image" }` as plain
// data, and only the editor supplies the upload widget that renders it
// (overrides.fieldTypes in Editor.tsx).
//
// Why bother: a `custom` field's render function would import a client
// component, and through it Puck's full editor build, into the shared
// config. The config is imported by every public page, so every visitor
// would download the editor. Measured on a production
// build: about 143 KB of compressed Puck/Tiptap code on /about, gone with
// this change.
export type ImageFieldDef = { type: "image"; emptyLabel?: string };

// A date picker (the browser's own), stored as "YYYY-MM-DD" or "". Used by
// Events Blog posts for the event date. Same deal as "image": plain data
// here, the widget lives in the editor.
export type DateFieldDef = { type: "date" };

declare module "@puckeditor/core" {
  interface FieldTypes {
    image: ImageFieldDef;
    date: DateFieldDef;
  }
}
