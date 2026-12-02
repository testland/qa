# Tighten the coverage rules so a gutted test class fails the build

## Problem Description

`billing-core` gates coverage with the JaCoCo check goal in `pom.xml`. Today the
only rule is 80% of instructions across the whole module.

MR !2231 rewrote `RefundPolicyTest` and, by accident, dropped most of its edge
cases. `RefundPolicy` decides how much of an invoice we give back, so it is one of
the last classes I want untested, yet the MR's pipeline stayed green at about 82%
and it was merged. We reverted it this morning.

I want the rules tightened so that an MR like !2231 fails the build. The catch: I
cannot merge a rule that turns main red, so whatever you propose has to pass on
main as it is today. Both CSV reports are attached: main's, and the one from
!2231's pipeline. JaCoCo and Maven are not available in this sandbox, so work
from the CSVs.

## Output Specification

- Give the final JaCoCo plugin block for `pom.xml` (the `check` execution must be
  complete and valid).
- Write `docs/coverage-rules.md` with, for every limit you configure, the value on
  main, the value on !2231, and whether each passes. Show enough of the arithmetic
  that I can check it against the CSVs.

## Input Files

Extract the following files before beginning.

=============== FILE: pom.xml ===============
<!-- excerpt: build/plugins only -->
<plugin>
  <groupId>org.jacoco</groupId>
  <artifactId>jacoco-maven-plugin</artifactId>
  <version>0.8.13</version>
  <executions>
    <execution>
      <id>prepare-agent</id>
      <goals><goal>prepare-agent</goal></goals>
    </execution>
    <execution>
      <id>report</id>
      <phase>verify</phase>
      <goals><goal>report</goal></goals>
    </execution>
    <execution>
      <id>check</id>
      <phase>verify</phase>
      <goals><goal>check</goal></goals>
      <configuration>
        <rules>
          <rule>
            <element>BUNDLE</element>
            <limits>
              <limit>
                <counter>INSTRUCTION</counter>
                <value>COVEREDRATIO</value>
                <minimum>0.80</minimum>
              </limit>
            </limits>
          </rule>
        </rules>
      </configuration>
    </execution>
  </executions>
</plugin>

=============== FILE: coverage/main/jacoco.csv ===============
GROUP,PACKAGE,CLASS,INSTRUCTION_MISSED,INSTRUCTION_COVERED,BRANCH_MISSED,BRANCH_COVERED,LINE_MISSED,LINE_COVERED,COMPLEXITY_MISSED,COMPLEXITY_COVERED,METHOD_MISSED,METHOD_COVERED
billing-core,com.acme.billing.api,InvoiceController,178,1302,22,74,34,276,16,66,2,32
billing-core,com.acme.billing.api,InvoiceRequest,12,198,0,0,2,46,1,21,1,21
billing-core,com.acme.billing.api,InvoiceResponse,8,172,0,0,1,40,1,18,1,18
billing-core,com.acme.billing.domain,Invoice,215,1935,49,211,34,368,30,160,3,57
billing-core,com.acme.billing.domain,InvoiceLine,46,714,9,55,8,142,7,51,1,25
billing-core,com.acme.billing.domain,RefundPolicy,32,368,4,36,7,81,4,28,0,10
billing-core,com.acme.billing.domain,TaxCalculator,132,1188,38,172,21,224,27,101,0,18
billing-core,com.acme.billing.domain,Money,11,509,2,32,2,102,2,38,0,23
billing-core,com.acme.billing.persistence,JdbcInvoiceRepository,264,1626,40,140,44,316,32,88,3,27
billing-core,com.acme.billing.persistence,InvoiceRowMapper,26,404,4,26,4,78,3,22,0,6
billing-core,com.acme.billing.export,LegacyCsvExport,676,304,108,12,129,61,58,16,8,6
billing-core,com.acme.billing.export,PdfRenderer,210,1210,36,130,35,245,22,80,2,23
billing-core,com.acme.billing.config,BillingConfig,90,250,0,0,18,52,4,12,4,12

=============== FILE: coverage/mr-2231/jacoco.csv ===============
GROUP,PACKAGE,CLASS,INSTRUCTION_MISSED,INSTRUCTION_COVERED,BRANCH_MISSED,BRANCH_COVERED,LINE_MISSED,LINE_COVERED,COMPLEXITY_MISSED,COMPLEXITY_COVERED,METHOD_MISSED,METHOD_COVERED
billing-core,com.acme.billing.api,InvoiceController,178,1302,22,74,34,276,16,66,2,32
billing-core,com.acme.billing.api,InvoiceRequest,12,198,0,0,2,46,1,21,1,21
billing-core,com.acme.billing.api,InvoiceResponse,8,172,0,0,1,40,1,18,1,18
billing-core,com.acme.billing.domain,Invoice,215,1935,49,211,34,368,30,160,3,57
billing-core,com.acme.billing.domain,InvoiceLine,46,714,9,55,8,142,7,51,1,25
billing-core,com.acme.billing.domain,RefundPolicy,248,152,32,8,54,34,23,9,4,6
billing-core,com.acme.billing.domain,TaxCalculator,132,1188,38,172,21,224,27,101,0,18
billing-core,com.acme.billing.domain,Money,11,509,2,32,2,102,2,38,0,23
billing-core,com.acme.billing.persistence,JdbcInvoiceRepository,264,1626,40,140,44,316,32,88,3,27
billing-core,com.acme.billing.persistence,InvoiceRowMapper,26,404,4,26,4,78,3,22,0,6
billing-core,com.acme.billing.export,LegacyCsvExport,676,304,108,12,129,61,58,16,8,6
billing-core,com.acme.billing.export,PdfRenderer,210,1210,36,130,35,245,22,80,2,23
billing-core,com.acme.billing.config,BillingConfig,90,250,0,0,18,52,4,12,4,12
