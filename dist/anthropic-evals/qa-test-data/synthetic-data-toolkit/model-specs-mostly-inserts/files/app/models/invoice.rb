class Invoice < ApplicationRecord
  belongs_to :account

  scope :overdue, ->(today = Date.current) { where(paid_at: nil).where("due_on < ?", today) }

  def number
    format("INV-%06d", id)
  end

  def total_cents
    subtotal_cents + (subtotal_cents * tax_rate).round
  end

  def overdue?(today = Date.current)
    paid_at.nil? && due_on < today
  end
end
