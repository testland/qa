# Grid host

- VM: 4 vCPU, 8 GB RAM, Ubuntu 24.04, Docker Engine 27
- Runs the hub and both browser nodes from grid/docker-compose.yml
- Reachable from CI runners as grid-host-1.ci.internal (ports 4442-4444 open)
- A second VM of the same size (grid-host-2.ci.internal) can be provisioned
