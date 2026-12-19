# Promo screen accessibility test stayed green while the toolbar cart icon shipped unusable

## Problem Description

Release 5.8 went out with the cart icon in the promo screen's toolbar broken for
TalkBack users: it is announced as "Unlabelled, button" and it is hard to hit.
The Accessibility Scanner report a tester ran afterwards is in
`docs/release-5.8-a11y.md`.

What bothers me more is that we have an automated accessibility test for exactly
this screen, `PromoAccessibilityTest`, and it was green on the 5.8 build and on
every build before it. It has never failed. I don't want a one-off assertion for
the cart icon; I want the test to catch this kind of problem anywhere on the
screens it visits.

One known item: the large "SPRING SALE" watermark behind the form is decorative
and deliberately low contrast. Design has signed it off and will not change it.
The test must not fail because of it, and it must still fail on any other
contrast problem.

## Output Specification

- Update `app/src/androidTest/java/com/example/shop/PromoAccessibilityTest.kt` so the
  test would have caught the 5.8 problems.
- Fix `app/src/main/res/layout/activity_promo.xml` (and `strings.xml` if you add
  strings) so the screen passes the updated test.
- In your answer, explain why the existing test was green on 5.8.

## Input Files

Extract the following files before beginning.

=============== FILE: app/src/androidTest/java/com/example/shop/PromoAccessibilityTest.kt ===============
package com.example.shop

import androidx.test.espresso.Espresso.onView
import androidx.test.espresso.accessibility.AccessibilityChecks
import androidx.test.espresso.action.ViewActions.click
import androidx.test.espresso.action.ViewActions.closeSoftKeyboard
import androidx.test.espresso.action.ViewActions.typeText
import androidx.test.espresso.assertion.ViewAssertions.matches
import androidx.test.espresso.matcher.ViewMatchers.withId
import androidx.test.espresso.matcher.ViewMatchers.withText
import androidx.test.ext.junit.rules.ActivityScenarioRule
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.BeforeClass
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class PromoAccessibilityTest {

    @get:Rule
    val activityRule = ActivityScenarioRule(PromoActivity::class.java)

    companion object {
        @JvmStatic
        @BeforeClass
        fun enableAccessibilityChecks() {
            AccessibilityChecks.enable()
        }
    }

    @Test
    fun applyPromoCode() {
        onView(withId(R.id.promo_field)).perform(typeText("WELCOME10"), closeSoftKeyboard())
        onView(withId(R.id.apply_button)).perform(click())
        onView(withId(R.id.promo_result)).check(matches(withText(R.string.promo_applied)))
    }
}

=============== FILE: app/src/main/res/layout/activity_promo.xml ===============
<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/promo_root"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:orientation="vertical">

    <androidx.appcompat.widget.Toolbar
        android:id="@+id/toolbar"
        android:layout_width="match_parent"
        android:layout_height="?attr/actionBarSize">

        <ImageButton
            android:id="@+id/cart_button"
            android:layout_width="32dp"
            android:layout_height="32dp"
            android:layout_gravity="end"
            android:background="?attr/selectableItemBackgroundBorderless"
            android:src="@drawable/ic_cart" />
    </androidx.appcompat.widget.Toolbar>

    <FrameLayout
        android:layout_width="match_parent"
        android:layout_height="wrap_content">

        <TextView
            android:id="@+id/brand_watermark"
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:layout_gravity="center"
            android:text="@string/watermark_spring_sale"
            android:textColor="#E6E6E6"
            android:textSize="48sp" />

        <LinearLayout
            android:id="@+id/promo_form"
            android:layout_width="match_parent"
            android:layout_height="wrap_content"
            android:orientation="vertical"
            android:padding="16dp">

            <EditText
                android:id="@+id/promo_field"
                android:layout_width="match_parent"
                android:layout_height="56dp"
                android:hint="@string/promo_hint"
                android:inputType="textCapCharacters" />

            <Button
                android:id="@+id/apply_button"
                android:layout_width="match_parent"
                android:layout_height="56dp"
                android:text="@string/apply_promo" />

            <TextView
                android:id="@+id/promo_result"
                android:layout_width="match_parent"
                android:layout_height="wrap_content"
                android:textColor="#1B1B1B" />
        </LinearLayout>
    </FrameLayout>
</LinearLayout>

=============== FILE: app/src/main/res/values/strings.xml ===============
<resources>
    <string name="app_name">Shop</string>
    <string name="promo_hint">Promo code</string>
    <string name="apply_promo">Apply</string>
    <string name="promo_applied">Code applied</string>
    <string name="watermark_spring_sale">SPRING SALE</string>
</resources>

=============== FILE: app/build.gradle ===============
dependencies {
    implementation 'androidx.appcompat:appcompat:1.7.0'
    androidTestImplementation 'androidx.test.ext:junit:1.2.1'
    androidTestImplementation 'androidx.test.espresso:espresso-core:3.6.1'
    androidTestImplementation 'androidx.test.espresso:espresso-accessibility:3.6.1'
}

=============== FILE: docs/release-5.8-a11y.md ===============
# Release 5.8 - accessibility findings on the promo screen

Found by a tester with TalkBack and Accessibility Scanner after release.

| # | Element                  | Finding                                         |
|---|--------------------------|-------------------------------------------------|
| 1 | Toolbar cart icon        | Announced as "Unlabelled, button"               |
| 2 | Toolbar cart icon        | Touch target 32dp x 32dp                        |
| 3 | "SPRING SALE" watermark  | Text contrast 1.2:1 (decorative, signed off)    |

CI: `PromoAccessibilityTest` passed on the 5.8 release build and on every build
since the test was added.
