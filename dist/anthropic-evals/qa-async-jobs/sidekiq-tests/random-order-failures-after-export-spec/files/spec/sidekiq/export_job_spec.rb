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
