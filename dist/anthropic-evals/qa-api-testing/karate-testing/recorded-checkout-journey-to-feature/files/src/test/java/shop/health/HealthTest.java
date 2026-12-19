package shop.health;

import com.intuit.karate.junit5.Karate;

class HealthTest {

    @Karate.Test
    Karate health() {
        return Karate.run("health").relativeTo(getClass());
    }
}
