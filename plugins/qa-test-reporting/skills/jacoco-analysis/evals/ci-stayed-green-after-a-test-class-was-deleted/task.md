# CI coverage check passed a PR that deleted a whole test class

## Problem Description

`invoice-service` is a single-module Maven project. The coverage rules live in
`pom.xml` (JaCoCo: 80% of instructions and 70% of branches for the bundle), and
the CI job runs `ci/build.sh`.

MR !1342 lost `RefundPolicyTest` in a bad rebase. Nobody noticed in CI: pipeline
5521 went green, and the reviewer only caught it by reading the diff. I checked
the branch out and ran `./mvnw verify` locally, and the coverage check fails on
it exactly as it should (local output attached). So the rules work and CI is not
applying them.

I need CI to enforce the same rules a local `verify` does, and I want to
understand why 5521 was green rather than red, so we can stop this class of
problem rather than this one instance. The CI job is a little under six minutes
since the tuning in !1288 and I would like it to stay roughly there.

## Output Specification

- Change whatever needs changing (`ci/build.sh`, `pom.xml`, or both) and give
  the final version of each file you change.
- Write `docs/ci-coverage-gap.md`: why pipeline 5521 passed, which flag or
  setting caused it, and why the coverage check reported success instead of
  failing.
- Do not change the coverage thresholds.

## Input Files

Extract the following files before beginning.

=============== FILE: ci/build.sh ===============
#!/usr/bin/env bash
set -euo pipefail

# CI build for invoice-service. Flags tuned in !1288 to keep the job under 6 min.
./mvnw -B -T 1C \
  -Dmaven.repo.local=.m2/repository \
  -DforkCount=0 \
  -Dsurefire.printSummary=true \
  -Dorg.slf4j.simpleLogger.log.org.apache.maven.cli.transfer.Slf4jMavenTransferListener=warn \
  verify

=============== FILE: pom.xml ===============
<project xmlns="http://maven.apache.org/POM/4.0.0">
  <modelVersion>4.0.0</modelVersion>
  <groupId>com.acme.billing</groupId>
  <artifactId>invoice-service</artifactId>
  <version>4.2.0-SNAPSHOT</version>

  <properties>
    <maven.compiler.release>21</maven.compiler.release>
    <project.build.sourceEncoding>UTF-8</project.build.sourceEncoding>
  </properties>

  <dependencies>
    <dependency>
      <groupId>org.junit.jupiter</groupId>
      <artifactId>junit-jupiter</artifactId>
      <version>5.11.3</version>
      <scope>test</scope>
    </dependency>
  </dependencies>

  <build>
    <plugins>
      <plugin>
        <groupId>org.apache.maven.plugins</groupId>
        <artifactId>maven-surefire-plugin</artifactId>
        <version>3.5.2</version>
        <configuration>
          <argLine>@{argLine} -Xmx1g -Duser.timezone=UTC</argLine>
        </configuration>
      </plugin>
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
                    <limit>
                      <counter>BRANCH</counter>
                      <value>COVEREDRATIO</value>
                      <minimum>0.70</minimum>
                    </limit>
                  </limits>
                </rule>
              </rules>
            </configuration>
          </execution>
        </executions>
      </plugin>
    </plugins>
  </build>
</project>

=============== FILE: ci/logs/pipeline-5521.txt ===============
$ ci/build.sh
[INFO] Scanning for projects...
[INFO] Using the MultiThreadedBuilder implementation with a thread count of 4
[INFO] ----------------< com.acme.billing:invoice-service >----------------
[INFO] Building invoice-service 4.2.0-SNAPSHOT
[INFO] --- jacoco:0.8.13:prepare-agent (prepare-agent) @ invoice-service ---
[INFO] argLine set to -javaagent:/builds/billing/invoice-service/.m2/repository/org/jacoco/org.jacoco.agent/0.8.13/org.jacoco.agent-0.8.13-runtime.jar=destfile=/builds/billing/invoice-service/target/jacoco.exec
[INFO] --- compiler:3.13.0:compile (default-compile) @ invoice-service ---
[INFO] --- compiler:3.13.0:testCompile (default-testCompile) @ invoice-service ---
[INFO] --- surefire:3.5.2:test (default-test) @ invoice-service ---
[INFO] Using auto detected provider org.apache.maven.surefire.junitplatform.JUnitPlatformProvider
[INFO] Tests run: 187, Failures: 0, Errors: 0, Skipped: 0
[INFO] --- jar:3.4.2:jar (default-jar) @ invoice-service ---
[INFO] --- jacoco:0.8.13:report (report) @ invoice-service ---
[INFO] Skipping JaCoCo execution due to missing execution data file.
[INFO] --- jacoco:0.8.13:check (check) @ invoice-service ---
[INFO] Skipping JaCoCo execution due to missing execution data file:/builds/billing/invoice-service/target/jacoco.exec
[INFO] BUILD SUCCESS
[INFO] Total time:  01:12 min (Wall Clock)

=============== FILE: ci/logs/local-verify-mr-1342.txt ===============
$ ./mvnw verify
[INFO] --- surefire:3.5.2:test (default-test) @ invoice-service ---
[INFO] Tests run: 187, Failures: 0, Errors: 0, Skipped: 0
[INFO] --- jacoco:0.8.13:report (report) @ invoice-service ---
[INFO] Loading execution data file /work/invoice-service/target/jacoco.exec
[INFO] Analyzed bundle 'invoice-service' with 64 classes
[INFO] --- jacoco:0.8.13:check (check) @ invoice-service ---
[INFO] Loading execution data file /work/invoice-service/target/jacoco.exec
[INFO] Analyzed bundle 'invoice-service' with 64 classes
[WARNING] Rule violated for bundle invoice-service: branches covered ratio is 0.64, but expected minimum is 0.70
[INFO] BUILD FAILURE
[ERROR] Failed to execute goal org.jacoco:jacoco-maven-plugin:0.8.13:check (check) on project invoice-service: Coverage checks have not been met. See log for details.
