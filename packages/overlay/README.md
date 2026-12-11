# @linguella/overlay

The inline editing UI of Linguella.

`@linguella/overlay` is the panel, popups and edit card that builds with inline editing add to the page. It renders with Preact into its own shadow root, so your app's styles don't affect it.

The framework packages load it when inline editing is enabled. Don't install or import it yourself. To enable inline editing, see [`@linguella/vite`](https://github.com/enXess-ag/linguella-js/tree/main/packages/vite), [`@linguella/next`](https://github.com/enXess-ag/linguella-js/tree/main/packages/next) or [`@linguella/next14`](https://github.com/enXess-ag/linguella-js/tree/main/packages/next14).

## Panel

A **Linguella** button, in the bottom-right corner by default, opens the panel. The button can be dragged to another position. The panel has these settings:

- **Show keys** replaces every message with its key.
- **Show popups** shows a popup with the key when hovering a text. With **Show keys** on, the popup lists the text in every locale instead.
- **Language** switches the locale.

With a connection to a Linguella project, the panel also has **Sign in** and, once signed in, the editing controls. The button's position, the panel's open state and the **Show popups** setting are kept in `localStorage`.

While the overlay has focus, <kbd>Escape</kbd> closes the edit card, then the panel.

## Editing

Sign in, then turn on **Edit texts** and click a text, or <kbd>Alt</kbd>/<kbd>⌥</kbd>+click a text at any time. The edit card shows the message in every locale.

- Edits are drafts. The page previews them in place, with a dashed underline, and the button shows how many there are.
- Drafts are kept in the tab's `sessionStorage`. They survive reloads, but not closing the tab.
- **Save** sends all drafts to the Linguella project as one draft there, for review. **Discard** drops them.
- With permission to push, **Save and push** also pushes all of your saved drafts to the repository as one change, and **Push** does so for drafts saved earlier.
- While signed in, the page shows the texts saved on Linguella, with your own saved drafts applied, which can be newer than the ones the app was built with. Other people's drafts don't show until they're pushed. After signing out, it shows the app's own texts, and the drafts are kept for the next sign-in.

The edit card lists the variables the message was rendered with, and warns about variables that are missing from a draft or unknown to the message.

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
