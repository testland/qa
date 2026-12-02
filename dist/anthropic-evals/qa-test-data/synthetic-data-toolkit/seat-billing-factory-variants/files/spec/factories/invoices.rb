FactoryBot.define do
  factory :invoice do
    account
    amount_cents { 4_900 }
    status { "draft" }
    due_on { 30.days.from_now.to_date }
  end
end
