# Findings

Surprises, and how each was verified. Newest last.

## 2026-12-31 — Bootstrap

- **Quality baseline of the blank project**: 93.3/100 (Security 96, Quality 88, Architecture 99,
  Performance 100, Naming 99, Design 70). Lint 27 findings (0 errors, 11 warnings, 16 info), all in
  Atlas/marketplace modules. `mx check`: 0 errors, 16 warnings. Recorded in `verify-baseline/`.
- **The binding specification repository is not available to this build.** Only the public story page
  and the prototype were used. Seed data the stories reference but neither source defines is invented,
  and listed in `RUN/delivery-notes.md`.
- **`illustrations/no-results.png` is a 404 on the prototype site**; the prototype itself shows an
  "IMAGE_PENDING" placeholder there. We do the same.

## 2026-12-31 — Building the stories

Each was found by a failing build or browser test, and the fix is covered by one.

**mxcli and the model**

- `show page X (Param = 'text')` as a widget action passes the current object instead (CE1571). Links with a parameter go
  through the nanoflows `Storefront.NF_Go_*`.
- An empty text for a widget attribute gives CE0463; `word.word` in a fixed text is read as an attribute path (CE0402).
- `exec` refuses references to what does not exist yet, so mutually dependent flows need a stub first.
- Changing the entity that a data source returns means running the scripts of its pages again (CE1365).
- Every user role needs access to the home page (CE2729). `90-security.mdl` is generated from the pages for that reason.
- Attribute names in `@expect` go without quotes.
- `alt=""` on decorative pictures gives an mx warning. It is right: a screen reader must skip them.
- The `{{appicons}}` tag puts icons with the Mendix logo before our own. US-006 allows the own brand only, so warning CW6910 stays.

**The browser client**

- Mendix sets the `type` of an input again at every render, and changing it loses the caret of somebody who is typing.
  Use `inputmode`.
- A text box saves a moment after the click on a button, so a button can overtake it. `gitpizza.js` waits for the last edit.
- `change … refresh` in a nanoflow does not run nested microflow data sources again. A microflow that refreshes does.
- Watch mode sometimes keeps serving the old client. `./mxcli run restart` helps.
- A trial licence admits six sessions; above that `/xas/` answers 402. The tests sign out for that reason.

**Data**

- Two requests of one guest at the same time change the same session row. All writes lock it first
  (`Ordering.Session_GetForUpdate`, `Ordering.Order_Lock`), and a unit test must read an order again before every step.
- A text that is too long for its attribute raises an error at commit; check the longest case, such as a pizza with every topping removed.

**Tests**

- Playwright `--update-snapshots` keeps an old picture that is within tolerance. Use `--update-snapshots=all`.
- `networkidle` returns at once when it was reached before, and `requestfinished` may never fire. `settled()` in `lib.js` counts requests.
- One statement that updates an order and its courier deadlocks with the clock. Tests update one table per statement.
