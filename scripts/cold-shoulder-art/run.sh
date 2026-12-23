#!/bin/sh
# Renders Cold Shoulder's art headless into $TP_RAW, then packs it: TP_RAW=/tmp/raw scripts/cold-shoulder-art/run.sh [parts, e.g. cast foes bg]
# Parts are independent, so three Blenders run side by side.
cd "$(dirname "$0")"; export B="${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}" PYTHONDONTWRITEBYTECODE=1 PYTHONPATH="$PWD:$PWD/../thunder-post-art"
[ $# -eq 0 ] && set -- cast bg bosses foes items tiles logo
printf '%s\n' "$@" | xargs -P 3 -I{} sh -c 'ONLY={} "$B" -b --python-use-system-env -P art.py 2>&1 | grep -E "Error|error|line [0-9]|Traceback" | sed "s/^/{}: /"'
"$B" -b --python-use-system-env -P pack.py 2>&1 | grep -E "Error|line [0-9]|Traceback|KB"
