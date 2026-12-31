#!/bin/sh
# Compiles the screens in ui/ to MDL. Usage: tools/build-ui.sh [name ...]; without a name, all of them.
# The order is the order of execution: snippets that others call come first.
cd "$(dirname "$0")/.." || exit 1
for pair in 50:menu 51:cart 52:shell 53:home 54:configure 55:checkout 56:order 57:lookup 58:receipt 59:errors; do
  name=${pair#*:}
  [ -f "ui/$name.mxhtml" ] || continue
  if [ $# -gt 0 ]; then case " $* " in *" $name "*) ;; *) continue ;; esac; fi
  python3 tools/mxhtml.py "ui/$name.mxhtml" > "mdlsource/${pair%%:*}-ui-$name.mdl" || exit 1
done
