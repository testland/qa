class IssuesController < ApplicationController
  def dispatch_issue
    issue = Issue.find(params[:id])
    NewsletterDispatch.new(issue).call
    redirect_to issue, notice: "Dispatch scheduled"
  end
end
