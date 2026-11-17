# @linguella/overlay

The inline editing UI of Linguella.

`@linguella/overlay` is the panel, popups, edit card and translation table that builds with inline editing add to the page. It renders with Preact into its own shadow root, so your app's styles don't affect it.

The framework packages load it when inline editing is enabled. Don't install or import it yourself. To enable inline editing, see [`@linguella/vite`](https://github.com/enXess-ag/linguella-js/tree/main/packages/vite), [`@linguella/next`](https://github.com/enXess-ag/linguella-js/tree/main/packages/next) or [`@linguella/next14`](https://github.com/enXess-ag/linguella-js/tree/main/packages/next14).

## Panel

A **Linguella** button, in the bottom-right corner by default, opens the panel. The button can be dragged to another position. The panel has these settings:

- **Show keys** replaces every message with its key.
- **Show popups** shows a popup with the key when hovering a text. With **Show keys** on, the popup lists the text in every locale instead.
- **Language** switches the locale.

With a connection to a Linguella project, the panel also has **Sign in** and, once signed in, **Edit texts** and **Open table**. With unsaved changes, **Open table** becomes **Review**, which opens the table with only the edited keys. The button's position, the panel's open state, the table's open state and the **Show popups** setting are kept in `localStorage`.

While the overlay has focus, <kbd>Escape</kbd> closes the edit card, then the panel.

## Editing

Sign in, then turn on **Edit texts** and click a text, or <kbd>Alt</kbd>/<kbd>⌥</kbd>+click a text at any time. The edit card shows the message in every locale.

- Edits are drafts. The page previews them in place, with a dashed underline, and the button shows how many there are.
- Drafts are kept in the tab's `sessionStorage`. They survive reloads, but not closing the tab.
- **Submit**, at the bottom of the table, sends all drafts to the Linguella project in one change. **Discard** drops them. Like in the web app, Submit only shows once every edited key was seen in the **Edited** filter; until then the button is **Review**, which switches to it.
- If someone else submitted in the meantime, their changes are loaded and the drafts are kept, so they can be checked and submitted again.
- While signed in, the page shows the texts saved on Linguella, which can be newer than the ones the app was built with. After signing out, it shows the app's own texts, and the drafts are kept for the next sign-in.

The edit card lists the variables the message was rendered with, and warns about variables that are missing from a draft or unknown to the message.

## Translation table

**Open table** in the panel opens every key of the project in every locale, in a drawer on the right that looks like the table in the Linguella web app. Its cells edit the same drafts as the edit card, and it's where drafts are reviewed and submitted.

- Click a cell to edit it. <kbd>Enter</kbd> keeps the text, <kbd>Shift</kbd>+<kbd>Enter</kbd> adds a line, <kbd>Escape</kbd> cancels.
- **Search** matches keys and texts. The filters show **All** keys, the ones **Missing** a text in some locale, the ones with **Duplicates** (the same text as another key, as Linguella reports it) or the **Edited** ones.
- Each locale's header counts its missing texts and duplicates. Rows missing a text are tinted. A duplicate marker lists the other keys with the same text and jumps to them.
- Edited cells have an **Undo** button. Keys rendered with `<Message>` on the current page are underlined; clicking one opens the edit card next to its text.
- Values that aren't plain text, such as plural objects, show as "Variants" and can't be edited.

## AI translation

Users whose Linguella role allows AI translation get **Translate with AI** in the edit card, for the selected key, and in the table, for every key of the project. It fills the empty locales of these keys as drafts, marked "AI translation" in the edit card and "AI" in the table until they're edited. Nothing is saved until **Submit**.

- The source is the key's English text if it has one, otherwise the text of the first locale that has one, alphabetically.
- Texts typed while the translation runs are kept.
- The translated characters count against the AI translation limit of the organization's plan. The table shows an estimate and asks before it starts.

## Finding texts

Texts rendered with `<Message>` are tagged, so the overlay finds them directly. Strings rendered with `t()` are found in the `placeholder`, `aria-label` and `title` attributes of the control under the pointer, by their text.

A message can't be edited inline when:

| Edit card shows  | Reason                                                                                       |
| ---------------- | -------------------------------------------------------------------------------------------- |
| "Not plain text" | The key's value in the translation file isn't a string, for example a nested object.         |
| "Has variants"   | The file has no value for the key itself, only variants such as `key_one` (i18next plurals). |
| "No file"        | The project has no translation file for that locale.                                         |
| "Could not load" | Loading the translations failed. **Retry** in the panel loads them again.                    |

Texts rendered with message functions that don't come from `m` are ignored by the overlay.

## License

MIT
