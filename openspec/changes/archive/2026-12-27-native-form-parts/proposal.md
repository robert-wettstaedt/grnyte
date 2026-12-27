# Form parts that every edit form needs

## Why

The ascent form built for itself what the area form (#1647), and after it the block and route forms, need unchanged. It moves
to the shared form code first, on its own, so that the area form's pull request holds only the area form.

## What Changes

- `forms/row/useFormRow.ts` from `useAscentRoute`: the row a form is about. It takes the form's read and the stream that brings the
  row. New: it reads again when the connection comes or goes and tells the read which it is, because an area's read waits for the
  server's copy only while the device is not offline.
- `forms/row/FormNotice.tsx` from `RouteNotFound`, with its icon and texts as props, and `forms/row/FormWaiting.tsx` from
  `AscentScreen`: the title, and "Loading…" after half a second.
- `forms/fields/page/TextStep.tsx` from `AscentNotes`: a long text on its own page that keeps it until Done.
- `forms/fields/page/useOpenStep.ts` from `AscentForm`: it opens such a page and says for a moment that it is on its way, so that a save
  pressed together with it does not close the page over what is typed.

The ascent form uses them and looks and works as before. Nothing that shows changes, so no motion changes.

## Non-goals

- The area form itself, and the line above the ascent form's fields (#1594).
