#include "inventory.h"
#include "ledger.h"

bool Inventory::reserve(const std::string& sku, int qty) {
  std::lock_guard<std::mutex> g(stock_mu_);
  int& have = stock_[sku];
  if (have < qty) return false;
  have -= qty;
  ledger_.post(sku, -qty);  // record the movement while the stock is still locked
  return true;
}

void Inventory::adjust(const std::string& sku, int delta) {
  std::lock_guard<std::mutex> g(stock_mu_);
  stock_[sku] += delta;
}

int Inventory::on_hand(const std::string& sku) {
  std::lock_guard<std::mutex> g(stock_mu_);
  return stock_[sku];
}
