require "test_helper"

class NewsletterDispatchTest < ActiveSupport::TestCase
  test "marks the issue dispatched" do
    issue = issues(:december)

    NewsletterDispatch.new(issue).call

    assert issue.reload.dispatched_at
  end
end
