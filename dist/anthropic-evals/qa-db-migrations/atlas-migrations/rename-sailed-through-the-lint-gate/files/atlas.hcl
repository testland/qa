# Fail the build on anything dangerous (added after INC-2291).
lint {
  destructive {
    error = true
  }
}

env "ci" {
  src = "file://schema.sql"
  dev = "docker://postgres/16/dev?search_path=public"
  migration {
    dir = "file://migrations"
  }
}

env "prod" {
  url = getenv("DATABASE_URL")
  migration {
    dir = "file://migrations"
  }
}
