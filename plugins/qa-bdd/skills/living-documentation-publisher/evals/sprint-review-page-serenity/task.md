# Sprint-review page should show only this sprint's work, and never a red run

## Problem Description

We publish our Serenity report to GitHub Pages from `main`
(`.github/workflows/living-docs.yml`) and the product owner uses its
Requirements tab as living documentation. Two requests came out of the last
review, in `notes/po-requests.md`.

The scenarios are Cucumber 7 features under `src/test/resources/features/`,
grouped by capability folder, and run through the JUnit Platform engine during
`mvn verify`. Scenarios delivered in a sprint carry a tag such as `@sprint-24`.

## Output Specification

- Change the build and/or workflow so the published page meets both requests in
  `notes/po-requests.md`.
- The full regression suite must still run on every push to `main` and decide
  whether anything is published.
- Do not delete, untag or edit scenarios to shape the page.
- Deliver the final content of every file you change.

## Input Files

Extract the following files before beginning.

=============== FILE: notes/po-requests.md ===============
1. For the sprint review on Friday the page should cover only the requirements
   we worked on in sprint 24, the scenarios tagged @sprint-24. At the moment the
   Requirements tab lists every capability we have ever built, and people spend
   the review scrolling.

2. Last Thursday the page showed six failing refund scenarios. The test
   environment was down; nothing was actually broken, but finance saw the page
   before we did and escalated. The page must only ever show a run in which
   every scenario passed. If main is red, leave the previous page up.

=============== FILE: pom.xml ===============
<project xmlns="http://maven.apache.org/POM/4.0.0">
  <modelVersion>4.0.0</modelVersion>
  <groupId>com.example.checkout</groupId>
  <artifactId>checkout-acceptance</artifactId>
  <version>1.0.0</version>

  <properties>
    <serenity.version>4.2.34</serenity.version>
    <maven.compiler.release>17</maven.compiler.release>
  </properties>

  <dependencies>
    <dependency>
      <groupId>net.serenity-bdd</groupId>
      <artifactId>serenity-cucumber</artifactId>
      <version>${serenity.version}</version>
      <scope>test</scope>
    </dependency>
    <dependency>
      <groupId>org.junit.platform</groupId>
      <artifactId>junit-platform-suite</artifactId>
      <version>1.11.4</version>
      <scope>test</scope>
    </dependency>
  </dependencies>

  <build>
    <plugins>
      <plugin>
        <artifactId>maven-failsafe-plugin</artifactId>
        <version>3.5.2</version>
        <configuration>
          <!-- keep going so the Serenity report is always generated -->
          <testFailureIgnore>true</testFailureIgnore>
        </configuration>
        <executions>
          <execution>
            <goals>
              <goal>integration-test</goal>
              <goal>verify</goal>
            </goals>
          </execution>
        </executions>
      </plugin>
      <plugin>
        <groupId>net.serenity-bdd.maven.plugins</groupId>
        <artifactId>serenity-maven-plugin</artifactId>
        <version>${serenity.version}</version>
        <executions>
          <execution>
            <id>serenity-reports</id>
            <phase>post-integration-test</phase>
            <goals>
              <goal>aggregate</goal>
            </goals>
          </execution>
        </executions>
      </plugin>
    </plugins>
  </build>
</project>

=============== FILE: .github/workflows/living-docs.yml ===============
name: living-docs

on:
  push:
    branches: [main]

permissions:
  contents: read
  pages: write
  id-token: write

jobs:
  publish:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-java@v5
        with:
          distribution: temurin
          java-version: 17
          cache: maven
      - name: Run acceptance suite
        run: mvn -B clean verify
      - uses: actions/upload-pages-artifact@v4
        with:
          path: target/site/serenity
      - uses: actions/deploy-pages@v4

=============== FILE: src/test/resources/features/refunds/partial_refunds.feature ===============
Feature: Partial refunds

  @sprint-24
  Scenario: A partial refund goes back to the card
    Given a captured payment of 80.00
    When 30.00 is refunded
    Then the card is credited 30.00

  Scenario: A refund cannot exceed the capture
    Given a captured payment of 80.00
    When 95.00 is refunded
    Then the refund is refused

=============== FILE: src/test/resources/features/payments/card_payments.feature ===============
Feature: Card payments

  Scenario: A valid card is charged
    Given a basket worth 42.00
    When the customer pays with a valid card
    Then the card is charged 42.00
