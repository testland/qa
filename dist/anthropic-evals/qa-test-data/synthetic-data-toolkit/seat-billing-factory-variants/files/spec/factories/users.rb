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
