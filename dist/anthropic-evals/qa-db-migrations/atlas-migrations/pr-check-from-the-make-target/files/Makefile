DEV_URL ?= docker://postgres/16/dev?search_path=public
MIGRATIONS := file://migrations

.PHONY: db-check db-new

db-check: ## run before pushing anything under migrations/
	atlas migrate validate --dir $(MIGRATIONS) --dev-url "$(DEV_URL)"
	atlas migrate lint --dir $(MIGRATIONS) --dev-url "$(DEV_URL)" --latest 1

db-new: ## make db-new name=add_something
	atlas migrate new $(name) --dir $(MIGRATIONS)
