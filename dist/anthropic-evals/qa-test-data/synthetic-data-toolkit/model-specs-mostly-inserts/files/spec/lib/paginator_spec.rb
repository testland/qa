require "rails_helper"

RSpec.describe Paginator do
  it "splits 101 users into 5 pages of 25" do
    users = create_list(:user, 101)
    paginator = Paginator.new(users, per_page: 25)
    expect(paginator.page_count).to eq(5)
    expect(paginator.page(5).size).to eq(1)
  end
end
