#include "ledger.h"
#include "inventory.h"

void Ledger::post(const std::string& sku, int delta) {
  std::lock_guard<std::mutex> g(ledger_mu_);
  posted_[sku] += delta;
}

void Ledger::expect(const std::string& sku, int on_hand) {
  std::lock_guard<std::mutex> g(ledger_mu_);
  expected_[sku] = on_hand;
}

void Ledger::reconcile(InventoryPort& inv) {
  std::lock_guard<std::mutex> g(ledger_mu_);
  for (auto& [sku, want] : expected_) {
    int drift = want - posted_[sku];
    if (drift != 0) {
      inv.adjust(sku, drift);
      posted_[sku] += drift;
    }
  }
}
