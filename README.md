# Git Pizza MxDev

Order a pizza the way you ship code. A Mendix 11.18.0 storefront demo: menu, pizza
configurator, cart, checkout, simulated payment, live kitchen and courier tracking.
No real pizza, no real payment.

- Requirements: <https://mxbench.mecowhy.dev/stories.html> (111 stories, 12 epics)
- Visual reference: <https://gitpizza.mecowhy.dev>
- Built with [mxcli](https://www.mxcli.org); model scripts live in `mdlsource/` and are
  written in **MDL v1** (every file starts with `mdl 1;`).

## Run it

```bash
.claude/bootstrap-mxcli.sh                                  # fetches ./mxcli
./mxcli run --local --setup --ensure-db -p GitPizza.mpr     # once
./mxcli run --local --watch --detach -p GitPizza.mpr        # http://localhost:8080
```

## Test it

```bash
./mxcli test tests/unit/ -p GitPizza.mpr --local --require-assertions   # microflow tests; restart the app afterwards
cd tests/e2e                                                            # the app must be running
playwright test --project=journeys                 # every story, and two whole orders
playwright test --project=alone --workers=1        # stock, traffic, couriers and reset: these touch everybody's data
playwright test --project=desktop --project=tablet --project=phone      # pixel comparison with the prototype
```

`speed` checks the timings on an app that runs ten times as fast, with a database of its own:

```bash
./mxcli run --local --detach --db-name gitpizza_fast --ensure-db --constant Simulation.SpeedFactor=10 -p GitPizza.mpr
cd tests/e2e && DB_NAME=gitpizza_fast playwright test --project=speed --workers=4
```

`TARGET=prototype playwright test pixel --update-snapshots=all` photographs the prototype again.
Keep to three workers: a trial licence admits six sessions.

Quality reports are in `RUN/reports/`. For coverage and performance, run the app with
`--trace-otlp http://127.0.0.1:4318`, then:

```bash
./mxcli report tests -p GitPizza.mpr --journeys-cmd "cd tests/e2e && playwright test --project=journeys" -o tests.html
./mxcli report performance -p GitPizza.mpr --journeys-cmd "node tests/perf/journeys.js" -o perf.html
```

## Change it

Pages are written in `ui/*.mxhtml` and turned into `mdlsource/5x-ui-*.mdl` by `tools/build-ui.sh`.
After adding a page, flow, entity or attribute, run `python3 tools/build-security.py` and execute `mdlsource/90-security.mdl`:
the guest gets exactly the access that the pages need. Every script can be executed again; a second run writes nothing.

See `RUN/delivery-notes.md` for operating it, `FINDINGS.md` for what we learned on the way,
and `docs/brain/` for decisions and the plan.
