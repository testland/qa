# Environments

| Name       | Where                                   | Card gateway             | Toxiproxy |
|------------|-----------------------------------------|--------------------------|-----------|
| ci         | docker compose on the runner            | simulator (sim/)         | yes, docker-compose.chaos.yml |
| staging    | payments.staging.internal (k8s)         | provider sandbox         | no        |
| production | payments.prod.internal (k8s)            | provider live            | no        |

Production deploys go out from main through the release pipeline; nothing
else in this repo has production credentials.
