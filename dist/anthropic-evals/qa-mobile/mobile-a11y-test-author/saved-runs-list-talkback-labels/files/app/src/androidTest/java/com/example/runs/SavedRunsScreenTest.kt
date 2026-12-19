package com.example.runs

import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.assertIsDisplayed
import org.junit.Rule
import org.junit.Test

class SavedRunsScreenTest {

    @get:Rule
    val composeRule = createComposeRule()

    private val runs = listOf(
        SavedRun("r1", "Morning loop", 5.2),
        SavedRun("r2", "Canal 10k", 10.0),
        SavedRun("r3", "Hill repeats", 7.4),
    )

    @Test
    fun showsEveryRun() {
        composeRule.setContent { SavedRunsScreen(runs, onShare = {}, onDelete = {}) }
        composeRule.onNodeWithText("Morning loop").assertIsDisplayed()
        composeRule.onNodeWithText("Canal 10k").assertIsDisplayed()
        composeRule.onNodeWithText("Hill repeats").assertIsDisplayed()
    }
}
