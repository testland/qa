#pragma once
#include <map>
#include <mutex>
#include <string>

class Ledger;

// Narrow interface so the ledger can correct stock without depending on Inventory.
class InventoryPort {
 public:
  virtual ~InventoryPort() = default;
  virtual void adjust(const std::string& sku, int delta) = 0;
};

class Inventory : public InventoryPort {
 public:
  explicit Inventory(Ledger& ledger) : ledger_(ledger) {}
  bool reserve(const std::string& sku, int qty);
  void adjust(const std::string& sku, int delta) override;
  int on_hand(const std::string& sku);

 private:
  std::mutex stock_mu_;
  std::map<std::string, int> stock_;
  Ledger& ledger_;
};
