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
