# Factories for the seat billing specs

## Problem Description

Seat billing ships next sprint and I'm writing the model specs for it. The
two methods under test are `Account#billable_seats` (active users only) and
`Account#past_due?` (an open invoice whose due date has passed), both in
`app/models/account.rb`.

The specs need data our factories can't make yet:

- enterprise accounts (today every factory account is starter);
- an enterprise account with three users on it: one admin, one suspended
  member, one ordinary member;
- users with the new `billing_admin` role, and a suspended billing admin;
- an account with a past-due invoice, and one whose open invoice is not yet
  due.

Our factories are in `spec/factories/`, and `spec/models/user_spec.rb` uses
the ones that exist today.

## Output Specification

1. Update `spec/factories/` so the specs can build everything above.
2. Write `spec/models/account_billing_spec.rb` covering `billable_seats` and
   `past_due?` with those records.
3. `spec/models/user_spec.rb` must keep working.
4. Do not change anything under `app/`.

## Input Files

Extract the following files before beginning.

=============== FILE: app/models/account.rb ===============
class Account < ApplicationRecord
  PLANS = %w[starter pro enterprise].freeze

  has_many :users
  has_many :invoices

  validates :plan, inclusion: { in: PLANS }

  def billable_seats
    users.where(status: "active").count
  end

  def past_due?(today = Date.current)
    invoices.where(status: "open").where("due_on < ?", today).exists?
  end
end

=============== FILE: app/models/user.rb ===============
class User < ApplicationRecord
  ROLES = %w[member admin billing_admin].freeze
  STATUSES = %w[active suspended].freeze

  belongs_to :account

  validates :email, presence: true, uniqueness: true
  validates :role, inclusion: { in: ROLES }
  validates :status, inclusion: { in: STATUSES }
end

=============== FILE: app/models/invoice.rb ===============
class Invoice < ApplicationRecord
  belongs_to :account
  validates :status, inclusion: { in: %w[draft open paid void] }
end

=============== FILE: spec/factories/accounts.rb ===============
FactoryBot.define do
  factory :account do
    name { Faker::Company.name }
    plan { "starter" }
  end
end

=============== FILE: spec/factories/users.rb ===============
FactoryBot.define do
  factory :user do
    account
    name { Faker::Name.name }
    sequence(:email) { |n| "user#{n}@example.com" }
    role { "member" }
    status { "active" }
  end

  factory :admin_user, class: "User" do
    account
    name { Faker::Name.name }
    sequence(:email) { |n| "admin#{n}@example.com" }
    role { "admin" }
    status { "active" }
  end

  factory :suspended_user, class: "User" do
    account
    name { Faker::Name.name }
    sequence(:email) { |n| "suspended#{n}@example.com" }
    role { "member" }
    status { "suspended" }
    suspended_at { 3.days.ago }
  end

  factory :suspended_admin_user, class: "User" do
    account
    name { Faker::Name.name }
    sequence(:email) { |n| "suspended-admin#{n}@example.com" }
    role { "admin" }
    status { "suspended" }
    suspended_at { 3.days.ago }
  end
end

=============== FILE: spec/factories/invoices.rb ===============
FactoryBot.define do
  factory :invoice do
    account
    amount_cents { 4_900 }
    status { "draft" }
    due_on { 30.days.from_now.to_date }
  end
end

=============== FILE: spec/models/user_spec.rb ===============
require "rails_helper"

RSpec.describe User do
  it "accepts an admin" do
    expect(create(:admin_user)).to be_valid
  end

  it "keeps the suspension timestamp" do
    expect(create(:suspended_user).suspended_at).to be_present
  end

  it "rejects a duplicate email" do
    existing = create(:user)
    expect(build(:user, email: existing.email)).not_to be_valid
  end
end
