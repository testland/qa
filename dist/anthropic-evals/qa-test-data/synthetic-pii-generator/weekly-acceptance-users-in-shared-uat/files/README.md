# people-directory

Staff directory and org chart for mid-size companies.

## Environments

- **production**: customers.
- **uat**: shared. Our first enterprise customer is running its pilot here
  until go-live in March: about 400 of their real staff accounts live in UAT
  and their HR team uses it daily. QA also runs the acceptance pack here every
  week.

## Importing users

`npm run uat:import` posts `uat/users.json` to the admin import API. Imports
upsert by `externalId`: a row whose `externalId` already exists updates that
user, any other row creates a new user. Imported users never expire.
