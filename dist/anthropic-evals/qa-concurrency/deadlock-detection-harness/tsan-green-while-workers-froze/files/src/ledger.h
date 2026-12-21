#pragma once
#include <map>
#include <mutex>
#include <string>

class InventoryPort;

class Ledger {
 public:
  void post(const std::string& sku, int delta);
  void expect(const std::string& sku, int on_hand);
  // Pushes the difference between expected and posted stock back into inventory.
  void reconcile(InventoryPort& inv);

 private:
  std::mutex ledger_mu_;
  std::map<std::string, int> posted_;
  std::map<std::string, int> expected_;
};
