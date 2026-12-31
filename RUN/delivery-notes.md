# Delivery notes

How to operate Git Pizza MxDev, and the choices the requirements left to the builder.

## Settings

| Constant | Default | Meaning |
|---|---|---|
| `Simulation.SpeedFactor` | 1 | Speed of the simulated world: 1, 2, 5 or 10. Every duration is divided by it. |
| `Simulation.ResetOnStartup` | false | true restores the demo data at every start, before the app accepts requests. An empty database is always filled. |

Locally: `./mxcli run --local --constant Simulation.SpeedFactor=10 -p GitPizza.mpr`.

The app needs one runtime instance: the clock that moves orders and couriers runs inside it, once a second.

## Sessions

- **Inactivity timeout: 10 minutes**, the Mendix default (`SessionTimeout` 600000 ms). It counts from the moment the
  last tab is closed; an open tab asks for news every 5 seconds and so stays signed in.
- After that a guest continues in a new session with an empty cart. If a cart was lost, a message says so.
  Orders stay reachable by their tracking link or by order number and e-mail address.
- **A Mendix trial licence admits about six sessions at a time.** Above that the runtime answers 402 and guests see the
  connection message. Production needs a licence that covers its anonymous users.

## Showing the error screen (SCR-41)

Open **`/p/fault`**. The page fails on purpose with a division by zero in a microflow, and the app shows
`ERROR 500 // SEG_FAULT` with an incident code. The same code is in the server log, on the node `Storefront`:
`INCIDENT ERR-… shown to a guest`. The page is reachable by everybody who knows the address and changes nothing.
To leave it out of production, revoke the page `Storefront.Fault` from the role.

## Server log

| Line | Node |
|---|---|
| `ORDER <number> <FROM> -> <TO> by <actor>` | `Simulation` |
| `COURIER <code> <FROM> -> <TO>` | `Simulation` |
| `SPAWN <number> <type> <zip or COUNTER> items=<n>` | `Simulation` |
| `RESET start by <startup, scheduled or initial-seed>` and `RESET end orders=<n> duration=<s>s` | `Simulation` |
| `INCIDENT <code> shown to a guest` | `Storefront` |

## What runs by itself

- **Daily reset** at 04:00 store time (America/Los_Angeles): all orders, carts and couriers go back to the demo data.
  **This also deletes the orders of guests.** It is what US-270 asks of a demo; it must go before the app takes real orders.
- **Housekeeping** every 10 minutes: removes simulated orders and events that ended over 24 hours ago, and abandoned sessions.
- **Traffic**: simulated customers place orders, so that the kitchen is alive.

## Demo data

Menu, prices, recipes, allergens, delivery zones, coupons and the 20 older orders of Jordan Lee come from the prototype
and the stories. The files are in `resources/seed/`.

Orders to look up with `jordan.lee@example.com`: 1001–1018, 1023, 1025, 1040 and 1044. 1040 and 1044 are still open, in
the oven and with a failed payment. After a reset, new orders start at MX-1047.

The specification package that belongs to the stories was not available to this build. **These values are therefore our own
and need a check by the owner:**

- the 12 simulated customers (names, phones, addresses, all `example.com`);
- the simulated orders 1026–1036, 1038, 1039, 1041 and 1046, and the contents of 1044;
- two couriers (Priya, Ben), and the full names and plates of all but Marek;
- the display name of the second oven;
- the alternative texts of the sides, drinks and desserts, and the allergens of a few of those products.

The order numbers 1019–1022, 1024, 1037, 1042, 1043 and 1045 are not used.

## Where the app differs from the prototype

A user story goes before the prototype where they disagree. The pixel test (`tests/e2e/pixel.spec.js`) replaces those texts
in its reference pictures or hides those parts on both sides, each with the number of its story:

- labels of the price summary (US-076, US-166), spice chips (US-021, US-026), `SOLD_OUT` on extras (US-051),
  the test card hint (US-101), the text of a declined payment (US-105), the ZIP message (US-083), empty search (US-027);
- the search box in the header of a tablet (US-001), the grouping of search results (US-027), the diet filter (US-033),
  every price line in the configurator (US-052), the real-world name (US-061), the close button of the payment sheet (US-110),
  amounts and address on the tracking page (US-131), the paid time on the receipt (US-166).

Order numbers, hashes, clock times and live kitchen figures are masked. The generated code panel of the configurator is
compared for size, not for text. Of pages longer than 3000 pixels the first 3000 are compared. At most 0.05 % of the pixels may differ.

## Security

Guests are anonymous. They have no access to carts, orders, sessions or payments as data; only microflows reach those, and
each checks that the session placed the order, looked it up or opened its tracking link. The database access of the guest role
is the published menu.

- The administrator account has a random password that is not stored. Set your own (`M2EE_ADMIN_PASS` / cloud portal).
- Wrong order lookups are limited per session. Somebody who starts a new session starts counting again, so put a limit
  per address in front of a public installation.
- No payment data is entered or stored: the cards are fixed test cards.
