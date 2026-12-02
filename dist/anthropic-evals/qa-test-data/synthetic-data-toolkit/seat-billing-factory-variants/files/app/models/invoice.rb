class Invoice < ApplicationRecord
  belongs_to :account
  validates :status, inclusion: { in: %w[draft open paid void] }
end
