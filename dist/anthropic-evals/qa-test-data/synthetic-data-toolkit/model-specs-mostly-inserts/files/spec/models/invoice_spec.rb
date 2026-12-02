require "rails_helper"

RSpec.describe Invoice do
  it "formats the number from the id" do
    invoice = create(:invoice)
    expect(invoice.number).to eq(format("INV-%06d", invoice.id))
  end

  it "adds tax to the subtotal" do
    expect(create(:invoice, subtotal_cents: 12_345, tax_rate: 0.2).total_cents).to eq(14_814)
  end

  it "is overdue once the due date has passed and it is unpaid" do
    expect(create(:invoice, due_on: Date.yesterday).overdue?).to be(true)
    expect(create(:invoice, due_on: Date.yesterday, paid_at: Time.current).overdue?).to be(false)
  end

  it "scopes overdue invoices" do
    late = create(:invoice, due_on: 3.days.ago.to_date)
    create(:invoice, due_on: 3.days.from_now.to_date)
    create(:invoice, due_on: 3.days.ago.to_date, paid_at: Time.current)
    expect(Invoice.overdue).to contain_exactly(late)
  end
end
