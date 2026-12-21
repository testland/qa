require "test_helper"

class IssuesControllerTest < ActionDispatch::IntegrationTest
  test "dispatch schedules the newsletter" do
    post dispatch_issue_issue_url(issues(:december))

    assert_redirected_to issue_url(issues(:december))
    assert_equal 3, NewsletterBatchJob.jobs.size
  end
end
