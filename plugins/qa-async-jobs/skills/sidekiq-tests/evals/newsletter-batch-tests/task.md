# Tests for newsletter dispatch batching

## Problem Description

`NewsletterDispatch` splits an issue's audience into batches of 500 and schedules
one `NewsletterBatchJob` per batch, 30 seconds apart, so we stay under the mail
provider's rate limit. The provider complained last month that we burst, and I
want the batching pinned down by tests before anyone touches it again.

For the `december` issue (weekly segment: 1,200 active subscribers and 3 who
unsubscribed) the tests should show:

- three jobs, with 500, 500 and 200 subscriber ids;
- no unsubscribed subscriber in any batch, and no subscriber in two batches;
- each job's arguments are the issue id and that batch's ids;
- the first batch goes out right away, the second 30 seconds later, the third 60
  seconds later;
- the issue is marked dispatched.

We use Minitest. The test suite runs in parallel processes, each in random order.

## Output Specification

Add the tests to `test/services/newsletter_dispatch_test.rb`. Change
`test/test_helper.rb` if needed. Don't change app code.

## Input Files

Extract the following files before beginning.

=============== FILE: Gemfile ===============
source "https://rubygems.org"

gem "rails", "~> 8.0.2"
gem "pg", "~> 1.5"
gem "sidekiq", "~> 7.3"

=============== FILE: test/test_helper.rb ===============
ENV["RAILS_ENV"] ||= "test"
require_relative "../config/environment"
require "rails/test_help"
require "sidekiq/testing"

class ActiveSupport::TestCase
  parallelize(workers: :number_of_processors)
  fixtures :all
end

=============== FILE: app/services/newsletter_dispatch.rb ===============
class NewsletterDispatch
  BATCH_SIZE = 500
  SPACING = 30.seconds

  def initialize(issue)
    @issue = issue
  end

  def call
    @issue.segment.subscribers.active.order(:id).in_batches(of: BATCH_SIZE).each_with_index do |batch, index|
      NewsletterBatchJob.perform_in(index * SPACING, @issue.id, batch.ids)
    end
    @issue.update!(dispatched_at: Time.current)
  end
end

=============== FILE: app/sidekiq/newsletter_batch_job.rb ===============
class NewsletterBatchJob
  include Sidekiq::Job
  sidekiq_options queue: :newsletters, retry: 10

  def perform(issue_id, subscriber_ids)
    issue = Issue.find(issue_id)
    Subscriber.where(id: subscriber_ids).find_each do |subscriber|
      MailProvider.deliver(issue.render_for(subscriber), to: subscriber.email)
    end
  end
end

=============== FILE: app/controllers/issues_controller.rb ===============
class IssuesController < ApplicationController
  def dispatch_issue
    issue = Issue.find(params[:id])
    NewsletterDispatch.new(issue).call
    redirect_to issue, notice: "Dispatch scheduled"
  end
end

=============== FILE: test/controllers/issues_controller_test.rb ===============
require "test_helper"

class IssuesControllerTest < ActionDispatch::IntegrationTest
  test "dispatch schedules the newsletter" do
    post dispatch_issue_issue_url(issues(:december))

    assert_redirected_to issue_url(issues(:december))
    assert_equal 3, NewsletterBatchJob.jobs.size
  end
end

=============== FILE: test/services/newsletter_dispatch_test.rb ===============
require "test_helper"

class NewsletterDispatchTest < ActiveSupport::TestCase
  test "marks the issue dispatched" do
    issue = issues(:december)

    NewsletterDispatch.new(issue).call

    assert issue.reload.dispatched_at
  end
end

=============== FILE: test/fixtures/issues.yml ===============
december:
  title: December digest
  segment: weekly

=============== FILE: test/fixtures/segments.yml ===============
weekly:
  name: Weekly readers

=============== FILE: test/fixtures/subscribers.yml ===============
<% 1200.times do |i| %>
active_<%= i %>:
  segment: weekly
  email: reader<%= i %>@example.test
  status: active
<% end %>
<% 3.times do |i| %>
gone_<%= i %>:
  segment: weekly
  email: gone<%= i %>@example.test
  status: unsubscribed
<% end %>
