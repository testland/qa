# Agents with the `linux` label

| Agent | OS | `node` on PATH | System time zone | Docker Engine |
|---|---|---|---|---|
| lnx-build-03 | Ubuntu 24.04 | 22.11.0 | UTC | 27.3 |
| lnx-build-05 | Debian 12 | 18.19.0 (Debian package) | Europe/Berlin | 27.3 |
| lnx-build-07 | Ubuntu 22.04 | 20.18.1 | UTC | 27.3 |

lnx-build-05 keeps Debian's Node and the Berlin time zone for the warehouse
team's legacy jobs.

Pipeline-related plugins on the controller (full list): Pipeline, Pipeline:
Declarative, Docker Pipeline, Git, JUnit, Timestamper, Credentials Binding,
Lockable Resources.
