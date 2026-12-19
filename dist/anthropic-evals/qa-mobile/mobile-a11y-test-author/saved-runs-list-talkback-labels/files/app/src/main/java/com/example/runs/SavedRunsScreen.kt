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
