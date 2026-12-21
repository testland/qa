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
