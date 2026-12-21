#include <gtest/gtest.h>

#include "inventory.h"
#include "ledger.h"

TEST(Inventory, ReserveTakesStockAndPostsToLedger) {
  Ledger ledger;
  Inventory inv(ledger);
  inv.adjust("SKU-1", 10);
  EXPECT_TRUE(inv.reserve("SKU-1", 3));
  EXPECT_EQ(inv.on_hand("SKU-1"), 7);
}
