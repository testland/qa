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
