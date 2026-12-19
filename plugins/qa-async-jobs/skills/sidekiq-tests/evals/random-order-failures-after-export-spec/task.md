# Random spec failures since the export job spec was merged

## Problem Description

Since `spec/sidekiq/export_job_spec.rb` was merged last week, CI fails about one run
in three, each time somewhere else. Today it was the signup spec:

```
expected `WelcomeEmailJob.jobs.size` to have changed by 1, but was changed by 0
```

Yesterday it was a different spec in `spec/services`. Every spec passes when run on
its own, e.g. `bundle exec rspec spec/services/signup_spec.rb`. We run in random
order.

Please find the cause and fix it. While you're in there I also need the spec we
skipped for the export job's failure path: when `CsvExporter` raises, the export is
marked `failed`, the error still reaches Sidekiq (so it retries), and no email goes
out.

## Output Specification

Fix the specs under `spec/` (and `spec/rails_helper.rb` if needed) and add the
failure-path example to `spec/sidekiq/export_job_spec.rb`. Don't change app code.

## Input Files

Extract the following files before beginning.

=============== FILE: Gemfile ===============
source "https://rubygems.org"

gem "rails", "~> 8.0.2"
gem "pg", "~> 1.5"
gem "sidekiq", "~> 7.3"

group :test do
  gem "rspec-rails", "~> 7.1"
end

=============== FILE: spec/rails_helper.rb ===============
require "spec_helper"
ENV["RAILS_ENV"] ||= "test"
require_relative "../config/environment"
require "rspec/rails"
require "sidekiq/testing"

RSpec.configure do |config|
  config.use_transactional_fixtures = true
  config.order = :random
  config.before(:each) do
    Sidekiq::Worker.clear_all
    ActionMailer::Base.deliveries.clear
  end
end

=============== FILE: app/services/signup.rb ===============
class Signup
  def self.call(email:, password:)
    user = User.create!(email: email, password: password)
    WelcomeEmailJob.perform_async(user.id)
    user
  end
end

=============== FILE: app/sidekiq/export_job.rb ===============
class ExportJob
  include Sidekiq::Job
  sidekiq_options queue: :exports, retry: 3

  def perform(export_id)
    export = Export.find(export_id)
    csv = CsvExporter.new(export).call
    export.file.attach(io: StringIO.new(csv), filename: "#{export.kind}.csv")
    export.update!(status: "ready")
    ExportDeliveryJob.perform_async(export.id)
  rescue CsvExporter::Error
    export&.update!(status: "failed")
    raise
  end
end

=============== FILE: app/sidekiq/export_delivery_job.rb ===============
class ExportDeliveryJob
  include Sidekiq::Job

  def perform(export_id)
    export = Export.find(export_id)
    ExportMailer.with(export: export).ready.deliver_now
  end
end

=============== FILE: spec/services/signup_spec.rb ===============
require "rails_helper"

RSpec.describe Signup do
  it "enqueues the welcome email" do
    expect { described_class.call(email: "new@example.test", password: "pw-123456") }
      .to change(WelcomeEmailJob.jobs, :size).by(1)
  end
end

=============== FILE: spec/sidekiq/export_job_spec.rb ===============
require "rails_helper"

RSpec.describe ExportJob do
  before { Sidekiq::Testing.inline! }

  it "builds the CSV and emails it" do
    export = create(:export, kind: "orders")

    ExportJob.perform_async(export.id)

    expect(export.reload.status).to eq("ready")
    expect(export.file).to be_attached
    expect(ActionMailer::Base.deliveries.last.to).to eq([export.account.owner_email])
  end
end
