# PR coverage comment should list coverage per changed Kotlin file

## Problem Description

`orders-service` is a Kotlin service built with Gradle. Our PR bot currently posts
one number, the module's total instruction coverage, which tells a reviewer nothing
about the files in front of them.

I want the comment to list every file the PR changes, with its line coverage and
branch coverage, so a reviewer can see at a glance that, say, the new service
method came in untested. The data comes from the JaCoCo XML report the build
already writes (`build/reports/jacoco/test/jacocoTestReport.xml`, attached from
the PR's pipeline). The list of changed paths comes from `git diff --name-only`
against the target branch (attached as `pr-changed-files.txt`).

Python 3 standard library only; the bot image has nothing else installed. The
comment should be honest about anything it cannot measure rather than inventing a
number for it.

## Output Specification

- Write `scripts/pr_coverage.py`, run as
  `python3 scripts/pr_coverage.py <jacoco-xml> <changed-files-list>`, printing a
  Markdown table: one row per changed path with line % and branch %.
- Run it on the attached files and include the exact output in your answer.
- Do not edit the attached report or file list.

## Input Files

Extract the following files before beginning.

=============== FILE: build.gradle.kts ===============
plugins {
    kotlin("jvm") version "2.1.0"
    jacoco
}

tasks.test {
    useJUnitPlatform()
    finalizedBy(tasks.jacocoTestReport)
}

tasks.jacocoTestReport {
    dependsOn(tasks.test)
    reports {
        xml.required = true
        html.required = true
    }
}

=============== FILE: pr-changed-files.txt ===============
README.md
src/main/kotlin/com/acme/orders/Order.kt
src/main/kotlin/com/acme/orders/OrderExtensions.kt
src/main/kotlin/com/acme/orders/OrderService.kt
src/test/kotlin/com/acme/orders/OrderServiceTest.kt

=============== FILE: build/reports/jacoco/test/jacocoTestReport.xml ===============
<?xml version="1.0" encoding="UTF-8" standalone="yes"?><!DOCTYPE report PUBLIC "-//JACOCO//DTD Report 1.1//EN" "report.dtd"><report name="orders-service">
<sessioninfo id="ci-runner-7f3c-3a1e9b20" start="1764590400123" dump="1764590431877"/>
<package name="com/acme/orders">
<class name="com/acme/orders/Order" sourcefilename="Order.kt">
<method name="&lt;init&gt;" desc="(Ljava/lang/String;Ljava/util/List;Lcom/acme/orders/OrderStatus;)V" line="5"><counter type="INSTRUCTION" missed="0" covered="14"/><counter type="LINE" missed="0" covered="1"/><counter type="COMPLEXITY" missed="0" covered="1"/><counter type="METHOD" missed="0" covered="1"/></method>
<method name="total" desc="()J" line="8"><counter type="INSTRUCTION" missed="0" covered="15"/><counter type="BRANCH" missed="0" covered="2"/><counter type="LINE" missed="0" covered="2"/><counter type="COMPLEXITY" missed="0" covered="2"/><counter type="METHOD" missed="0" covered="1"/></method>
<method name="isEmpty" desc="()Z" line="11"><counter type="INSTRUCTION" missed="0" covered="7"/><counter type="BRANCH" missed="0" covered="2"/><counter type="LINE" missed="0" covered="1"/><counter type="COMPLEXITY" missed="0" covered="2"/><counter type="METHOD" missed="0" covered="1"/></method>
<counter type="INSTRUCTION" missed="0" covered="36"/><counter type="BRANCH" missed="0" covered="4"/><counter type="LINE" missed="0" covered="4"/><counter type="COMPLEXITY" missed="0" covered="5"/><counter type="METHOD" missed="0" covered="3"/><counter type="CLASS" missed="0" covered="1"/></class>
<class name="com/acme/orders/Order$Companion" sourcefilename="Order.kt">
<method name="fromRow" desc="(Ljava/util/Map;)Lcom/acme/orders/Order;" line="15"><counter type="INSTRUCTION" missed="3" covered="25"/><counter type="BRANCH" missed="1" covered="1"/><counter type="LINE" missed="1" covered="3"/><counter type="COMPLEXITY" missed="1" covered="1"/><counter type="METHOD" missed="0" covered="1"/></method>
<counter type="INSTRUCTION" missed="3" covered="25"/><counter type="BRANCH" missed="1" covered="1"/><counter type="LINE" missed="1" covered="3"/><counter type="COMPLEXITY" missed="1" covered="1"/><counter type="METHOD" missed="0" covered="1"/><counter type="CLASS" missed="0" covered="1"/></class>
<class name="com/acme/orders/OrderStatus" sourcefilename="Order.kt">
<method name="&lt;clinit&gt;" desc="()V" line="23"><counter type="INSTRUCTION" missed="0" covered="30"/><counter type="LINE" missed="0" covered="1"/><counter type="COMPLEXITY" missed="0" covered="1"/><counter type="METHOD" missed="0" covered="1"/></method>
<method name="isTerminal" desc="()Z" line="26"><counter type="INSTRUCTION" missed="0" covered="9"/><counter type="BRANCH" missed="1" covered="3"/><counter type="LINE" missed="0" covered="1"/><counter type="COMPLEXITY" missed="1" covered="2"/><counter type="METHOD" missed="0" covered="1"/></method>
<counter type="INSTRUCTION" missed="0" covered="39"/><counter type="BRANCH" missed="1" covered="3"/><counter type="LINE" missed="0" covered="2"/><counter type="COMPLEXITY" missed="1" covered="3"/><counter type="METHOD" missed="0" covered="2"/><counter type="CLASS" missed="0" covered="1"/></class>
<class name="com/acme/orders/OrderExtensionsKt" sourcefilename="OrderExtensions.kt">
<method name="formatTotal" desc="(Lcom/acme/orders/Order;)Ljava/lang/String;" line="6"><counter type="INSTRUCTION" missed="0" covered="12"/><counter type="LINE" missed="0" covered="1"/><counter type="COMPLEXITY" missed="0" covered="1"/><counter type="METHOD" missed="0" covered="1"/></method>
<method name="toCsvRow" desc="(Lcom/acme/orders/Order;)Ljava/lang/String;" line="9"><counter type="INSTRUCTION" missed="21" covered="0"/><counter type="LINE" missed="2" covered="0"/><counter type="COMPLEXITY" missed="1" covered="0"/><counter type="METHOD" missed="1" covered="0"/></method>
<counter type="INSTRUCTION" missed="21" covered="12"/><counter type="LINE" missed="2" covered="1"/><counter type="COMPLEXITY" missed="1" covered="1"/><counter type="METHOD" missed="1" covered="1"/><counter type="CLASS" missed="0" covered="1"/></class>
<class name="com/acme/orders/OrderService" sourcefilename="OrderService.kt">
<method name="&lt;init&gt;" desc="(Lcom/acme/orders/OrderRepository;)V" line="9"><counter type="INSTRUCTION" missed="0" covered="6"/><counter type="LINE" missed="0" covered="1"/><counter type="COMPLEXITY" missed="0" covered="1"/><counter type="METHOD" missed="0" covered="1"/></method>
<method name="place" desc="(Lcom/acme/orders/Order;)Lcom/acme/orders/Order;" line="11"><counter type="INSTRUCTION" missed="0" covered="25"/><counter type="BRANCH" missed="1" covered="3"/><counter type="LINE" missed="0" covered="4"/><counter type="COMPLEXITY" missed="1" covered="2"/><counter type="METHOD" missed="0" covered="1"/></method>
<method name="cancel" desc="(Ljava/lang/String;)V" line="20"><counter type="INSTRUCTION" missed="22" covered="0"/><counter type="BRANCH" missed="4" covered="0"/><counter type="LINE" missed="4" covered="0"/><counter type="COMPLEXITY" missed="3" covered="0"/><counter type="METHOD" missed="1" covered="0"/></method>
<counter type="INSTRUCTION" missed="22" covered="31"/><counter type="BRANCH" missed="5" covered="3"/><counter type="LINE" missed="4" covered="5"/><counter type="COMPLEXITY" missed="4" covered="3"/><counter type="METHOD" missed="1" covered="2"/><counter type="CLASS" missed="0" covered="1"/></class>
<class name="com/acme/orders/OrderService$place$1" sourcefilename="OrderService.kt">
<method name="invoke" desc="(Lcom/acme/orders/Order;)Ljava/lang/Boolean;" line="16"><counter type="INSTRUCTION" missed="0" covered="8"/><counter type="BRANCH" missed="0" covered="2"/><counter type="LINE" missed="0" covered="1"/><counter type="COMPLEXITY" missed="0" covered="2"/><counter type="METHOD" missed="0" covered="1"/></method>
<counter type="INSTRUCTION" missed="0" covered="8"/><counter type="BRANCH" missed="0" covered="2"/><counter type="LINE" missed="0" covered="1"/><counter type="COMPLEXITY" missed="0" covered="2"/><counter type="METHOD" missed="0" covered="1"/><counter type="CLASS" missed="0" covered="1"/></class>
<sourcefile name="Order.kt"><line nr="5" mi="0" ci="14" mb="0" cb="0"/><line nr="8" mi="0" ci="9" mb="0" cb="0"/><line nr="9" mi="0" ci="6" mb="0" cb="2"/><line nr="11" mi="0" ci="7" mb="0" cb="2"/><line nr="16" mi="0" ci="8" mb="0" cb="0"/><line nr="17" mi="0" ci="6" mb="1" cb="1"/><line nr="18" mi="3" ci="0" mb="0" cb="0"/><line nr="19" mi="0" ci="11" mb="0" cb="0"/><line nr="23" mi="0" ci="30" mb="0" cb="0"/><line nr="26" mi="0" ci="9" mb="1" cb="3"/>
<counter type="INSTRUCTION" missed="3" covered="100"/><counter type="BRANCH" missed="2" covered="8"/><counter type="LINE" missed="1" covered="9"/><counter type="COMPLEXITY" missed="2" covered="9"/><counter type="METHOD" missed="0" covered="6"/><counter type="CLASS" missed="0" covered="3"/></sourcefile>
<sourcefile name="OrderExtensions.kt"><line nr="6" mi="0" ci="12" mb="0" cb="0"/><line nr="9" mi="15" ci="0" mb="0" cb="0"/><line nr="10" mi="6" ci="0" mb="0" cb="0"/>
<counter type="INSTRUCTION" missed="21" covered="12"/><counter type="LINE" missed="2" covered="1"/><counter type="COMPLEXITY" missed="1" covered="1"/><counter type="METHOD" missed="1" covered="1"/><counter type="CLASS" missed="0" covered="1"/></sourcefile>
<sourcefile name="OrderService.kt"><line nr="9" mi="0" ci="6" mb="0" cb="0"/><line nr="12" mi="0" ci="5" mb="1" cb="3"/><line nr="13" mi="0" ci="4" mb="0" cb="0"/><line nr="15" mi="0" ci="9" mb="0" cb="0"/><line nr="16" mi="0" ci="8" mb="0" cb="2"/><line nr="17" mi="0" ci="7" mb="0" cb="0"/><line nr="21" mi="6" ci="0" mb="0" cb="0"/><line nr="22" mi="5" ci="0" mb="4" cb="0"/><line nr="23" mi="4" ci="0" mb="0" cb="0"/><line nr="25" mi="7" ci="0" mb="0" cb="0"/>
<counter type="INSTRUCTION" missed="22" covered="39"/><counter type="BRANCH" missed="5" covered="5"/><counter type="LINE" missed="4" covered="6"/><counter type="COMPLEXITY" missed="4" covered="5"/><counter type="METHOD" missed="1" covered="3"/><counter type="CLASS" missed="0" covered="2"/></sourcefile>
<counter type="INSTRUCTION" missed="46" covered="151"/><counter type="BRANCH" missed="7" covered="13"/><counter type="LINE" missed="7" covered="16"/><counter type="COMPLEXITY" missed="7" covered="15"/><counter type="METHOD" missed="2" covered="10"/><counter type="CLASS" missed="0" covered="6"/></package>
<counter type="INSTRUCTION" missed="46" covered="151"/><counter type="BRANCH" missed="7" covered="13"/><counter type="LINE" missed="7" covered="16"/><counter type="COMPLEXITY" missed="7" covered="15"/><counter type="METHOD" missed="2" covered="10"/><counter type="CLASS" missed="0" covered="6"/></report>
