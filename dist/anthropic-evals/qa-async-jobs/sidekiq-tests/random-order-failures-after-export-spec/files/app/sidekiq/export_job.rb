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
