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
