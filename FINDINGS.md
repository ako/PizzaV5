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

**Measuring**

- `mxcli test`, `run --db-name` and the normal app write to the same runtime log. Tests read only what follows the last start or reset.
- A helper that waited for requests of the page before added ten seconds to many tests. Quick tests then filled the six oven
  slots, so an order counts as left behind when its test ends.

## 2026-12-31 — Quality at delivery

`mx check`: 0 errors, 43 warnings. `mxcli lint`: 0 errors, 195 warnings, 344 info. Score **28/100** (Security 18, Quality 48,
Architecture 0, Performance 93, Naming 0, Design 0, Other 0); it was 18 before the fixes below and 93 for the empty project.
The score takes points off per finding, whatever the size of the app, and a category stops at 0. Read the findings:

| Rule | Findings | Judgement |
|---|---|---|
| SEC001, SEC006 no access rules | 25 | On purpose, and stricter: no role reaches this data; microflows check the session. |
| SEC004 guest access | 1 | On purpose: a shop without accounts. |
| CONV010 logic in `ACT_` flows | 66 | Convention not followed: short retrieves stand in the action itself. Open. |
| CONV013 Java error handling | 40 | On purpose: a failure rolls everything back and shows the error screen. |
| DESIGN001 more than 10 attributes | 19 | On purpose: orders are snapshots, view objects are flat. |
| ARCH002, ARCH003 | 22 | Reference data written by the seed only; child rows without a code of their own. |
| MPR017 constant decisions | 11 | False: the seed sets these attributes from Java, which the rule cannot see. |
| CONV002–005, CUSTOM002 names and defaults | 264 info | Our names do not follow these prefixes. Open; no effect on behaviour. |

Fixed on the way: unique codes and order numbers with messages, indexes on the tables that grow, 33 double writes,
documentation on every entity, enumeration, page and module, three unused documents.

**Performance**, with 50,000 orders completed today and 750,000 log lines: the figures on the home page took 345 ms of server time,
because every order of the day was read into memory, twice. Now the database counts them, once: 60 ms. Every other page answers
in under 0.7 s in the browser. The first page of a new guest takes about 250 ms extra, in which Mendix creates the anonymous user.

**Coverage**: the tests reach 209 of 210 microflows; the other one runs only at startup or on a schedule.

**Marketplace modules** came with the project template: six of the seven are behind their newest version. No known vulnerabilities in
Java libraries. Not updated, because Atlas decides how the pages look; update it together with the pixel test.
