class User < ApplicationRecord
  belongs_to :account
  validates :email, presence: true, uniqueness: { case_sensitive: false }

  def display_name
    [first_name, last_name].compact.join(" ")
  end
end
