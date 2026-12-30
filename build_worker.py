#!/usr/bin/env python3
"""Fleet chassis v1.1.1 build (adopted 2026-12-28, missing-items WS2).
Regenerates tools.js from datalayer.jsfrag + data.js + tools.jsfrag
(so refresh.py data re-pulls keep flowing), then builds worker.js
from the single-source fleet chassis. Old splice build kept as
build_worker.py.pre-v110 rollback.
"""
import subprocess, sys, os
HERE = os.path.dirname(os.path.abspath(__file__))
FLEET_BUILD = "/home/hatch/workspace/mcp-fleet/solve-for-all-2026-12-28/chassis/fleet-chassis/build.py"
data_js = open(os.path.join(HERE, "data.js")).read().strip()
datalayer = open(os.path.join(HERE, "datalayer.jsfrag")).read().replace("// __DATA_JS__", data_js)
tools = open(os.path.join(HERE, "tools.jsfrag")).read()
open(os.path.join(HERE, "tools.js"), "w").write(datalayer + "\n\n" + tools + "\n")
r = subprocess.run([sys.executable, FLEET_BUILD, os.path.join(HERE, "config.json"),
                    os.path.join(HERE, "tools.js"), HERE])
sys.exit(r.returncode)
