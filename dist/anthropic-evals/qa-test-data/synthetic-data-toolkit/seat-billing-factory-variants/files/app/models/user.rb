class User < ApplicationRecord
  ROLES = %w[member admin billing_admin].freeze
  STATUSES = %w[active suspended].freeze

  belongs_to :account

  validates :email, presence: true, uniqueness: true
  validates :role, inclusion: { in: ROLES }
  validates :status, inclusion: { in: STATUSES }
end
