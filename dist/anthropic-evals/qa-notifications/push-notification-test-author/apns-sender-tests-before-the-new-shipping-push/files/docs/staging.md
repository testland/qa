# Staging data

The staging database is restored every night at 02:00 from the latest
production snapshot. Names, emails, phone numbers and street addresses are
scrubbed during the restore; everything else is copied as is.
