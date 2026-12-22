#!/bin/sh
# run.sh file.py : render one art script headless. TP_RAW = folder for the raw PNGs.
cd "$(dirname "$0")" && PYTHONDONTWRITEBYTECODE=1 PYTHONPATH="$PWD" "${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}" -b --python-use-system-env -P "$1" 2>&1 | grep -iE "error|line [0-9]|Traceback"
