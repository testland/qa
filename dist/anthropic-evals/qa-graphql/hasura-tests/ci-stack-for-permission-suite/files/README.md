# helpdesk-graph

Local: `docker compose up -d`, then
`hasura migrate apply --project hasura --database-name default --admin-secret myadminsecretkey`
and `hasura metadata apply --project hasura --admin-secret myadminsecretkey`,
then `HASURA_GRAPHQL_ADMIN_SECRET=myadminsecretkey pytest tests/hasura/`.
