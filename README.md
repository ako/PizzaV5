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

See `RUN/delivery-notes.md` for operating it, `FINDINGS.md` for what we learned on the way,
and `docs/brain/` for decisions and the plan.
