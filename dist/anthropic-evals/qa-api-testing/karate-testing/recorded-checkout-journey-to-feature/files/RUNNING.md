# Running the API features

    mvn test -Dapi.url=https://api.staging.shop.example -Dapi.token=$STAGING_API_TOKEN

The nightly job sets STAGING_API_TOKEN from the repository secret of the same name.
