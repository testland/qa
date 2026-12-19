# Make CI catch the stockd reservation hang before it ships again

## Problem Description

stockd hung in production on 2 December (INC-1190, backtraces in
`docs/INC-1190.md`): a worker inside `Inventory::reserve` was waiting for the
ledger mutex while the reconciler, inside `Ledger::reconcile`, was waiting for
the stock mutex. The ordering fix is a separate change that the inventory team
is designing; please do not change the locking in `src/` in this PR.

What I own is CI. Our ThreadSanitizer job has been green for more than a year,
and the team's conclusion is that sanitizers cannot see this kind of bug, so
they want a nightly soak test that hammers both paths on 16 threads for ten
minutes. I would much rather have something in the PR pipeline that goes red
on the current code, every time, and points at both places the mutexes are
taken.

## Output Specification

- Change what is needed under `tests/`, `CMakeLists.txt` and
  `.github/workflows/ci.yml` so the PR pipeline fails on the current code
  because of this bug, deterministically.
- Write `docs/INC-1190-ci.md`: why the existing job was green, what the new
  check does, what its failure output will show, and your view on the soak
  test proposal.
- There is no compiler or GoogleTest on this machine; you cannot build here.

## Input Files

Extract the following files before beginning.

=============== FILE: CMakeLists.txt ===============
cmake_minimum_required(VERSION 3.22)
project(stockd CXX)
set(CMAKE_CXX_STANDARD 17)

set(SANITIZER "" CACHE STRING "address | thread | empty")
if(SANITIZER)
  add_compile_options(-fsanitize=${SANITIZER} -fno-omit-frame-pointer -g)
  add_link_options(-fsanitize=${SANITIZER})
endif()

add_library(stock src/inventory.cpp src/ledger.cpp)
target_include_directories(stock PUBLIC src)

find_package(GTest REQUIRED)
enable_testing()
foreach(t inventory_test ledger_test)
  add_executable(${t} tests/${t}.cpp)
  target_link_libraries(${t} stock GTest::gtest_main)
  add_test(NAME ${t} COMMAND ${t})
endforeach()

=============== FILE: .github/workflows/ci.yml ===============
name: ci
on: [pull_request]

jobs:
  test:
    runs-on: ubuntu-24.04
    strategy:
      matrix:
        sanitizer: [address, thread]
    steps:
      - uses: actions/checkout@v4
      - run: sudo apt-get install -y libgtest-dev
      - run: cmake -S . -B build -DCMAKE_BUILD_TYPE=RelWithDebInfo -DSANITIZER=${{ matrix.sanitizer }}
      - run: cmake --build build -j
      - run: ctest --test-dir build --output-on-failure

=============== FILE: src/inventory.h ===============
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

=============== FILE: src/inventory.cpp ===============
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

=============== FILE: src/ledger.h ===============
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

=============== FILE: src/ledger.cpp ===============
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

=============== FILE: tests/inventory_test.cpp ===============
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

=============== FILE: tests/ledger_test.cpp ===============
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

=============== FILE: docs/INC-1190.md ===============
# INC-1190 - stockd stopped serving reservations (2026-12-02)

stockd stopped answering reservation calls at 14:07; restarted at 14:31. Core
taken with `gdb -p <pid> -batch -ex "thread apply all bt"` before the restart
(excerpt):

    Thread 7 (LWP 4121 "worker-3"):
    #1  __lll_lock_wait (futex=0x5581c0a3e2a8, private=0) at lowlevellock.c:49
    #3  std::mutex::lock()
    #4  Ledger::post (sku="SKU-1182", delta=-2) at src/ledger.cpp:5
    #5  Inventory::reserve (sku="SKU-1182", qty=2) at src/inventory.cpp:9
    Thread 12 (LWP 4130 "reconciler"):
    #1  __lll_lock_wait (futex=0x5581c0a3e1c8, private=0) at lowlevellock.c:49
    #3  std::mutex::lock()
    #4  Inventory::adjust (sku="SKU-0007", delta=1) at src/inventory.cpp:14
    #5  Ledger::reconcile (inv=...) at src/ledger.cpp:19

Team notes (2026-12-04): the `thread` sanitizer job has been green on every PR
for over a year, so TSan evidently does not see this. Proposal: a nightly soak
test that runs reserve() and reconcile() on 16 threads for 10 minutes.
