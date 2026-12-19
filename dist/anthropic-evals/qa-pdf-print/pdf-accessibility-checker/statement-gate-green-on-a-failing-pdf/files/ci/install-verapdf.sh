#!/usr/bin/env bash
# Installs veraPDF 1.30 from the installer cached in the runner image and puts it on PATH.
set -euo pipefail
unzip -q /opt/cache/verapdf-greenfield-1.30.2-installer.zip -d "$RUNNER_TEMP"
"$RUNNER_TEMP"/verapdf-greenfield-1.30.2/verapdf-install ci/verapdf-auto-install.xml
echo "$HOME/verapdf" >> "$GITHUB_PATH"
