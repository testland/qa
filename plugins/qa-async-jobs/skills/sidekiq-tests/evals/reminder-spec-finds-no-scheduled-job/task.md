# Reminder spec says nothing is scheduled, but staging shows the reminder

## Problem Description

`spec/services/appointment_booker_spec.rb` fails in CI's unit job with
`RedisClient::CannotConnectError`. On my laptop, with Redis running, it fails too:

```
expected: 1
     got: 0
```

The booker itself works: on staging I booked an appointment three days out and the
reminder shows up under Scheduled in the Sidekiq dashboard for exactly 24 hours
before the start. So the spec is wrong, not the code.

Please fix the spec, and add one for the other branch: an appointment booked less
than 24 hours ahead gets its reminder right away. The unit job deliberately has no
Redis (see the workflow); only the system job has one.

## Output Specification

Change `spec/services/appointment_booker_spec.rb`. Don't change the app code or
the CI workflow.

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

=============== FILE: app/services/appointment_booker.rb ===============
class AppointmentBooker
  REMINDER_LEAD = 24.hours

  def book(patient_id:, starts_at:)
    appointment = Appointment.create!(patient_id: patient_id, starts_at: starts_at)
    remind_at = starts_at - REMINDER_LEAD
    if remind_at > Time.current
      AppointmentReminderJob.perform_at(remind_at, appointment.id)
    else
      AppointmentReminderJob.perform_async(appointment.id)
    end
    appointment
  end
end

=============== FILE: app/sidekiq/appointment_reminder_job.rb ===============
class AppointmentReminderJob
  include Sidekiq::Job
  sidekiq_options queue: :reminders, retry: 5

  def perform(appointment_id)
    appointment = Appointment.find_by(id: appointment_id)
    return if appointment.nil? || appointment.cancelled?

    ReminderMailer.with(appointment: appointment).upcoming.deliver_now
  end
end

=============== FILE: spec/rails_helper.rb ===============
require "spec_helper"
ENV["RAILS_ENV"] ||= "test"
require_relative "../config/environment"
require "rspec/rails"
require "sidekiq/testing"

RSpec.configure do |config|
  config.use_transactional_fixtures = true
  config.include ActiveSupport::Testing::TimeHelpers
  config.before(:each) { Sidekiq::Worker.clear_all }
end

=============== FILE: spec/services/appointment_booker_spec.rb ===============
require "rails_helper"

RSpec.describe AppointmentBooker do
  it "schedules a reminder 24 hours before the appointment" do
    travel_to Time.zone.parse("2026-12-01 09:00") do
      appointment = described_class.new.book(patient_id: 7, starts_at: 3.days.from_now)

      reminders = Sidekiq::ScheduledSet.new.select { |entry| entry.klass == "AppointmentReminderJob" }
      expect(reminders.size).to eq(1)
      expect(reminders.first.args).to eq([appointment.id])
      expect(reminders.first.at).to be_within(1.second).of(appointment.starts_at - 24.hours)
    end
  end
end

=============== FILE: .github/workflows/ci.yml ===============
name: ci
on: [push, pull_request]
jobs:
  unit:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:17
        env: { POSTGRES_PASSWORD: postgres }
        ports: ["5432:5432"]
    env:
      DATABASE_URL: postgres://postgres:postgres@localhost:5432/clinic_test
    steps:
      - uses: actions/checkout@v4
      - uses: ruby/setup-ruby@v1
        with: { bundler-cache: true }
      - run: bin/rails db:prepare
      - run: bundle exec rspec spec/models spec/services spec/sidekiq
  system:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:17
        env: { POSTGRES_PASSWORD: postgres }
        ports: ["5432:5432"]
      redis:
        image: redis:7
        ports: ["6379:6379"]
    env:
      DATABASE_URL: postgres://postgres:postgres@localhost:5432/clinic_test
      REDIS_URL: redis://localhost:6379/0
    steps:
      - uses: actions/checkout@v4
      - uses: ruby/setup-ruby@v1
        with: { bundler-cache: true }
      - run: bin/rails db:prepare
      - run: bundle exec rspec spec/system
