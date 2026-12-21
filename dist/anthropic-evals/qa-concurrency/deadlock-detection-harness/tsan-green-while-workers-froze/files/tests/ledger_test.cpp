#include <gtest/gtest.h>

#include <map>
#include <string>

#include "inventory.h"
#include "ledger.h"

namespace {
class FakeInventory : public InventoryPort {
 public:
  void adjust(const std::string& sku, int delta) override { adjusted[sku] += delta; }
  std::map<std::string, int> adjusted;
};
}  // namespace

TEST(Ledger, ReconcilePushesDriftToInventory) {
  Ledger ledger;
  FakeInventory inv;
  ledger.post("SKU-1", 7);
  ledger.expect("SKU-1", 5);
  ledger.reconcile(inv);
  EXPECT_EQ(inv.adjusted["SKU-1"], -2);
}
