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
