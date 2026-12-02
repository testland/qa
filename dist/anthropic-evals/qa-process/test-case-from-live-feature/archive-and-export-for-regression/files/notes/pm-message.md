From: Hana (PM), 2026-11-26

Can QA have test cases for both bulk archive and CSV export by Friday? Then the
regression pass can start Monday.

Export should be easy: it exports all projects you can see, columns name,
owner, created, status. Up to 10k rows it downloads straight away; above that
we email a link. Eng says it lands next sprint.
