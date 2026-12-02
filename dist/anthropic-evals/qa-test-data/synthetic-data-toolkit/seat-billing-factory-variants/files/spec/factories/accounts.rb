FactoryBot.define do
  factory :account do
    name { Faker::Company.name }
    plan { "starter" }
  end
end
