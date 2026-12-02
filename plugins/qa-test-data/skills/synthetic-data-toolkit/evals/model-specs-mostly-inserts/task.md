# Model specs spend seven minutes writing rows they never read

## Problem Description

Our model and lib specs take about seven minutes on CI, and the profile is
almost entirely INSERT statements. A single `create(:user)` here is four
writes (the organization, the account, the account's billing contact, then
the user), and `create_list(:user, 101)` in the paginator spec is over four
hundred.

I want the database writes in these three spec files cut as far as they can
go without weakening anything the specs check. Some of these examples
genuinely need rows in the database; most do not.

## Output Specification

1. Update `spec/models/invoice_spec.rb`, `spec/models/user_spec.rb` and
   `spec/lib/paginator_spec.rb`. You may change `spec/factories/all.rb`.
2. Every example must still assert the same behaviour it asserts today.
3. Do not change anything under `app/` or `lib/`.
4. In your answer, list each example and say how many rows it writes now
   versus before.

## Input Files

Extract the following files before beginning.

=============== FILE: app/models/invoice.rb ===============
class Invoice < ApplicationRecord
  belongs_to :account

  scope :overdue, ->(today = Date.current) { where(paid_at: nil).where("due_on < ?", today) }

  def number
    format("INV-%06d", id)
  end

  def total_cents
    subtotal_cents + (subtotal_cents * tax_rate).round
  end

  def overdue?(today = Date.current)
    paid_at.nil? && due_on < today
  end
end

=============== FILE: app/models/user.rb ===============
class User < ApplicationRecord
  belongs_to :account
  validates :email, presence: true, uniqueness: { case_sensitive: false }

  def display_name
    [first_name, last_name].compact.join(" ")
  end
end

=============== FILE: lib/paginator.rb ===============
class Paginator
  def initialize(items, per_page:)
    @items = items
    @per_page = per_page
  end

  def page_count
    (@items.size.to_f / @per_page).ceil
  end

  def page(n)
    @items.slice((n - 1) * @per_page, @per_page) || []
  end
end

=============== FILE: spec/factories/all.rb ===============
FactoryBot.define do
  factory :organization do
    name { Faker::Company.name }
  end

  factory :account do
    organization
    name { Faker::Company.name }
    after(:create) { |account| create(:user, account: account) } # billing contact
  end

  factory :user do
    account
    first_name { Faker::Name.first_name }
    last_name { Faker::Name.last_name }
    sequence(:email) { |n| "user#{n}@example.com" }
  end

  factory :invoice do
    account
    subtotal_cents { 10_000 }
    tax_rate { 0.2 }
    due_on { 14.days.from_now.to_date }
    paid_at { nil }
  end
end

=============== FILE: spec/models/invoice_spec.rb ===============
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

=============== FILE: spec/models/user_spec.rb ===============
require "rails_helper"

RSpec.describe User do
  it "joins first and last name" do
    expect(create(:user, first_name: "Ada", last_name: "Lovelace").display_name).to eq("Ada Lovelace")
  end

  it "rejects an email that differs only in case" do
    create(:user, email: "sam@example.com")
    expect(build(:user, email: "SAM@example.com")).not_to be_valid
  end
end

=============== FILE: spec/lib/paginator_spec.rb ===============
require "rails_helper"

RSpec.describe Paginator do
  it "splits 101 users into 5 pages of 25" do
    users = create_list(:user, 101)
    paginator = Paginator.new(users, per_page: 25)
    expect(paginator.page_count).to eq(5)
    expect(paginator.page(5).size).to eq(1)
  end
end
