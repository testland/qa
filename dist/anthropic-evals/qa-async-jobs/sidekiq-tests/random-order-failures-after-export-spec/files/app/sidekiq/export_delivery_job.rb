class ExportDeliveryJob
  include Sidekiq::Job

  def perform(export_id)
    export = Export.find(export_id)
    ExportMailer.with(export: export).ready.deliver_now
  end
end
