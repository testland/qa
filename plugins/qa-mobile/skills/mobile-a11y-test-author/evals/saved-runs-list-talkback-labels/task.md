# TalkBack review of the Saved runs list failed

## Problem Description

Our accessibility consultant went through the Saved runs screen with TalkBack and
sent the notes in `docs/talkback-review.md`. The screen is
`SavedRunsScreen.kt`, a Compose list of the user's saved runs with share and
delete actions on each row.

Product has also asked, in the same thread, that we "add a content description to
everything in the row, including the run name and distance, so TalkBack reads all
of it". Use your judgement on that.

We have Compose UI tests for this screen but none of them look at what TalkBack
would announce.

## Output Specification

- Fix the labelling problems in `app/src/main/java/com/example/runs/SavedRunsScreen.kt`
  (add strings to `strings.xml` as needed).
- Add Compose UI tests to
  `app/src/androidTest/java/com/example/runs/SavedRunsScreenTest.kt` that would fail
  if these labelling problems came back.
- In your answer, say what you did with Product's request and why.

## Input Files

Extract the following files before beginning.

=============== FILE: app/src/main/java/com/example/runs/SavedRunsScreen.kt ===============
package com.example.runs

import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Share
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource

data class SavedRun(val id: String, val name: String, val distanceKm: Double)

@Composable
fun SavedRunsScreen(
    runs: List<SavedRun>,
    onShare: (SavedRun) -> Unit,
    onDelete: (SavedRun) -> Unit,
) {
    LazyColumn {
        items(runs, key = { it.id }) { run ->
            Column {
                Row {
                    Column(Modifier.weight(1f)) {
                        Text(run.name)
                        Text(stringResource(R.string.distance_km, run.distanceKm))
                    }
                    IconButton(onClick = { onShare(run) }) {
                        Icon(Icons.Filled.Share, contentDescription = "Share button")
                    }
                    IconButton(onClick = { onDelete(run) }) {
                        Icon(Icons.Filled.Delete, contentDescription = null)
                    }
                }
                Image(
                    painter = painterResource(R.drawable.row_divider),
                    contentDescription = "divider line",
                )
            }
        }
    }
}

=============== FILE: app/src/main/res/values/strings.xml ===============
<resources>
    <string name="app_name">Runs</string>
    <string name="distance_km">%1$.1f km</string>
</resources>

=============== FILE: app/src/androidTest/java/com/example/runs/SavedRunsScreenTest.kt ===============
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

=============== FILE: docs/talkback-review.md ===============
# TalkBack review - Saved runs (Pixel 8, TalkBack 15)

Swiping through a list of 3 saved runs:

1. "Morning loop" - fine.
2. "5.2 km" - fine.
3. "Share button, button" - on every row.
4. "Unlabelled, button" - the delete action, on every row.
5. "divider line" - between every row.

Result: fail. Retest after fixes.
