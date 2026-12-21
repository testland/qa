ALTER TABLE payouts ADD COLUMN account_id bigint;
ALTER TABLE payouts ADD CONSTRAINT fk_payouts_account
  FOREIGN KEY (account_id) REFERENCES accounts (id);
CREATE INDEX idx_payouts_created_at ON payouts (created_at);
ALTER TABLE accounts ADD COLUMN payout_hold boolean NOT NULL DEFAULT false;
