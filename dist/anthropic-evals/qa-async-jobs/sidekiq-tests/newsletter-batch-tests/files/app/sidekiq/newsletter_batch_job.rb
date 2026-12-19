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
