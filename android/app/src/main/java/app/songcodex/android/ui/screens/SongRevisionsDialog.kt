package app.songcodex.android.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ListAlt
import androidx.compose.material.icons.outlined.Album
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.ContentCopy
import androidx.compose.material.icons.outlined.DeleteOutline
import androidx.compose.material.icons.outlined.Group
import androidx.compose.material.icons.outlined.History
import androidx.compose.material.icons.outlined.Restore
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import app.songcodex.android.model.Album
import app.songcodex.android.model.Artist
import app.songcodex.android.model.SongInput
import app.songcodex.android.model.SongRevision
import app.songcodex.android.model.computeChangedFields
import app.songcodex.android.model.resolveSongDisplayImage
import app.songcodex.android.ui.components.FirestoreErrorCard
import app.songcodex.android.ui.components.SongCodexImage
import app.songcodex.android.ui.theme.LocalSongCodexColors
import app.songcodex.android.util.formatTimestamp
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

@OptIn(ExperimentalMaterial3Api::class, ExperimentalLayoutApi::class)
@Composable
fun SongRevisionsDialog(
    songTitle: String,
    currentDraft: SongInput,
    revisions: List<SongRevision>,
    error: String?,
    onRetry: () -> Unit,
    onDismiss: () -> Unit,
    onRestoreRevision: (SongRevision) -> Unit,
    onDeleteRevision: suspend (String) -> Unit,
    artistsById: Map<String, Artist>,
    albumsById: Map<String, Album>,
) {
    val clipboard = LocalClipboardManager.current
    val scope = rememberCoroutineScope()
    val ext = LocalSongCodexColors.current

    var selectedId by remember { mutableStateOf<String?>(null) }
    var confirmDeleteId by remember { mutableStateOf<String?>(null) }
    var deletingId by remember { mutableStateOf<String?>(null) }
    var copiedField by remember { mutableStateOf<String?>(null) }

    LaunchedEffect(revisions) {
        if (revisions.isNotEmpty() && revisions.none { it.id == selectedId }) {
            selectedId = revisions.first().id
        } else if (revisions.isEmpty()) {
            selectedId = null
        }
    }

    LaunchedEffect(copiedField) {
        if (copiedField != null) {
            delay(2000)
            copiedField = null
        }
    }

    val selectedRevision = remember(revisions, selectedId) {
        revisions.firstOrNull { it.id == selectedId }
    }

    Dialog(
        onDismissRequest = onDismiss,
        properties = DialogProperties(usePlatformDefaultWidth = false),
    ) {
        Scaffold(
            containerColor = MaterialTheme.colorScheme.surface,
            topBar = {
                TopAppBar(
                    colors = TopAppBarDefaults.topAppBarColors(
                        containerColor = MaterialTheme.colorScheme.surfaceContainerLow,
                    ),
                    title = {
                        Column {
                            Text(
                                text = "Revisions — ${songTitle.ifBlank { "Untitled Song" }}",
                                style = MaterialTheme.typography.titleMedium,
                            )
                            Text(
                                text = "Inspect or restore previous saved versions.",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                    },
                    actions = {
                        IconButton(onClick = onDismiss) {
                            Icon(Icons.Outlined.Close, contentDescription = "Close")
                        }
                    },
                )
            },
        ) { innerPadding ->
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(innerPadding)
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                error?.let {
                    FirestoreErrorCard(error = it, collectionName = "revisions", onRetry = onRetry)
                }

                if (revisions.isEmpty()) {
                    Surface(
                        shape = RoundedCornerShape(24.dp),
                        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                        color = MaterialTheme.colorScheme.surfaceContainerLow,
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Column(
                            modifier = Modifier.padding(28.dp),
                            horizontalAlignment = Alignment.CenterHorizontally,
                            verticalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            Icon(
                                Icons.Outlined.History,
                                contentDescription = null,
                                tint = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                            Text("No revisions saved yet", style = MaterialTheme.typography.titleSmall)
                            Text(
                                text = "A new revision snapshot is saved automatically whenever you save changes to this song.",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                    }
                } else {
                    Text(
                        text = "Saved Versions (${revisions.size})",
                        style = MaterialTheme.typography.labelMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )

                    LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        items(revisions, key = { it.id }) { rev ->
                            val active = rev.id == selectedId
                            Surface(
                                shape = RoundedCornerShape(16.dp),
                                color = if (active) {
                                    MaterialTheme.colorScheme.secondaryContainer
                                } else {
                                    MaterialTheme.colorScheme.surfaceContainerLow
                                },
                                border = if (active) null else BorderStroke(
                                    1.dp,
                                    MaterialTheme.colorScheme.outlineVariant,
                                ),
                                modifier = Modifier.clickable {
                                    selectedId = rev.id
                                    confirmDeleteId = null
                                },
                            ) {
                                Column(
                                    modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp),
                                    verticalArrangement = Arrangement.spacedBy(4.dp),
                                ) {
                                    Surface(
                                        shape = CircleShape,
                                        color = MaterialTheme.colorScheme.primaryContainer,
                                    ) {
                                        Text(
                                            text = "v${rev.versionNumber}",
                                            style = MaterialTheme.typography.labelSmall,
                                            color = MaterialTheme.colorScheme.onPrimaryContainer,
                                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 2.dp),
                                        )
                                    }
                                    Text(
                                        text = formatTimestamp(rev.createdAt),
                                        style = MaterialTheme.typography.labelSmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                                    )
                                }
                            }
                        }
                    }

                    selectedRevision?.let { rev ->
                        val revArtist = artistsById[rev.artistId]
                        val revAlbum = albumsById[rev.albumId]
                        val displayImage = resolveSongDisplayImage(rev.image, revArtist?.artistImage)
                        val changedFields = remember(rev, currentDraft) {
                            computeChangedFields(rev, currentDraft)
                        }

                        FlowRow(
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                            verticalArrangement = Arrangement.spacedBy(8.dp),
                            modifier = Modifier.fillMaxWidth(),
                        ) {
                            Button(onClick = { onRestoreRevision(rev) }) {
                                Icon(Icons.Outlined.Restore, contentDescription = null, modifier = Modifier.size(16.dp))
                                Spacer(Modifier.width(6.dp))
                                Text("Restore into Editor")
                            }

                            if (confirmDeleteId != rev.id) {
                                OutlinedButton(
                                    onClick = { confirmDeleteId = rev.id },
                                    colors = ButtonDefaults.outlinedButtonColors(
                                        contentColor = MaterialTheme.colorScheme.error
                                    ),
                                ) {
                                    Icon(Icons.Outlined.DeleteOutline, contentDescription = null, modifier = Modifier.size(16.dp))
                                    Spacer(Modifier.width(6.dp))
                                    Text("Delete")
                                }
                            } else {
                                Surface(
                                    shape = CircleShape,
                                    color = MaterialTheme.colorScheme.errorContainer,
                                    border = BorderStroke(1.dp, MaterialTheme.colorScheme.error),
                                ) {
                                    Row(
                                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                                    ) {
                                        Text(
                                            "Delete?",
                                            style = MaterialTheme.typography.labelMedium,
                                            color = MaterialTheme.colorScheme.onErrorContainer,
                                        )
                                        Button(
                                            enabled = deletingId != rev.id,
                                            onClick = {
                                                scope.launch {
                                                    deletingId = rev.id
                                                    try {
                                                        onDeleteRevision(rev.id)
                                                        confirmDeleteId = null
                                                    } finally {
                                                        deletingId = null
                                                    }
                                                }
                                            },
                                            colors = ButtonDefaults.buttonColors(
                                                containerColor = MaterialTheme.colorScheme.error,
                                                contentColor = MaterialTheme.colorScheme.onError,
                                            ),
                                        ) {
                                            Text("Confirm")
                                        }
                                        TextButton(onClick = { confirmDeleteId = null }) {
                                            Text("Cancel", color = MaterialTheme.colorScheme.onErrorContainer)
                                        }
                                    }
                                }
                            }
                        }

                        HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)

                        Column(
                            modifier = Modifier
                                .weight(1f)
                                .verticalScroll(rememberScrollState()),
                            verticalArrangement = Arrangement.spacedBy(14.dp),
                        ) {
                            if (rev.note.isNotBlank()) {
                                Surface(
                                    shape = RoundedCornerShape(14.dp),
                                    color = MaterialTheme.colorScheme.secondaryContainer,
                                    modifier = Modifier.fillMaxWidth(),
                                ) {
                                    Text(
                                        text = "Revision note: ${rev.note}",
                                        style = MaterialTheme.typography.bodySmall,
                                        color = MaterialTheme.colorScheme.onSecondaryContainer,
                                        modifier = Modifier.padding(12.dp),
                                    )
                                }
                            }

                            FlowRow(
                                horizontalArrangement = Arrangement.spacedBy(6.dp),
                                verticalArrangement = Arrangement.spacedBy(6.dp),
                            ) {
                                Text(
                                    "Compared to current editor:",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                    modifier = Modifier.align(Alignment.CenterVertically),
                                )
                                if (changedFields.isEmpty()) {
                                    Surface(shape = CircleShape, color = ext.successContainer) {
                                        Text(
                                            "Matches current editor",
                                            style = MaterialTheme.typography.labelSmall,
                                            color = ext.onSuccessContainer,
                                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp),
                                        )
                                    }
                                } else {
                                    changedFields.forEach { field ->
                                        Surface(shape = CircleShape, color = ext.warningContainer) {
                                            Text(
                                                "$field differs",
                                                style = MaterialTheme.typography.labelSmall,
                                                color = ext.onWarningContainer,
                                                modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp),
                                            )
                                        }
                                    }
                                }
                            }

                            Surface(
                                shape = RoundedCornerShape(20.dp),
                                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                                color = MaterialTheme.colorScheme.surfaceContainerLow,
                                modifier = Modifier.fillMaxWidth(),
                            ) {
                                Row(
                                    modifier = Modifier.padding(14.dp),
                                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                ) {
                                    SongCodexImage(
                                        imageSource = displayImage,
                                        contentDescription = rev.title,
                                        fallbackIcon = Icons.AutoMirrored.Outlined.ListAlt,
                                        modifier = Modifier.size(64.dp),
                                    )
                                    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                        Text(rev.title, style = MaterialTheme.typography.titleMedium)
                                        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                            Row(
                                                verticalAlignment = Alignment.CenterVertically,
                                                horizontalArrangement = Arrangement.spacedBy(4.dp),
                                            ) {
                                                Icon(Icons.Outlined.Group, contentDescription = null, modifier = Modifier.size(14.dp))
                                                Text(
                                                    revArtist?.artistName ?: "No artist",
                                                    style = MaterialTheme.typography.bodySmall,
                                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                                )
                                            }
                                            Row(
                                                verticalAlignment = Alignment.CenterVertically,
                                                horizontalArrangement = Arrangement.spacedBy(4.dp),
                                            ) {
                                                Icon(Icons.Outlined.Album, contentDescription = null, modifier = Modifier.size(14.dp))
                                                Text(
                                                    revAlbum?.title ?: "No album",
                                                    style = MaterialTheme.typography.bodySmall,
                                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                                )
                                            }
                                        }
                                    }
                                }
                            }

                            RevisionTextSection(
                                title = "DESCRIPTION",
                                text = rev.description,
                                emptyPlaceholder = "No description in this revision",
                                copyable = false,
                                copied = false,
                                onCopy = {},
                            )

                            RevisionTextSection(
                                title = "STYLES",
                                text = rev.styles,
                                emptyPlaceholder = "No styles in this revision",
                                copyable = true,
                                copied = copiedField == "styles",
                                onCopy = {
                                    clipboard.setText(AnnotatedString(rev.styles))
                                    copiedField = "styles"
                                },
                            )

                            RevisionTextSection(
                                title = "LYRICS",
                                text = rev.lyrics,
                                emptyPlaceholder = "No lyrics in this revision",
                                copyable = true,
                                copied = copiedField == "lyrics",
                                onCopy = {
                                    clipboard.setText(AnnotatedString(rev.lyrics))
                                    copiedField = "lyrics"
                                },
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun RevisionTextSection(
    title: String,
    text: String,
    emptyPlaceholder: String,
    copyable: Boolean,
    copied: Boolean,
    onCopy: () -> Unit,
) {
    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                title,
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            if (copyable) {
                FilledTonalButton(enabled = text.isNotEmpty(), onClick = onCopy) {
                    Icon(
                        imageVector = if (copied) Icons.Outlined.Check else Icons.Outlined.ContentCopy,
                        contentDescription = null,
                        modifier = Modifier.size(14.dp),
                    )
                    Spacer(Modifier.width(4.dp))
                    Text(if (copied) "Copied" else "Copy")
                }
            }
        }
        Surface(
            shape = RoundedCornerShape(16.dp),
            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
            color = MaterialTheme.colorScheme.surfaceContainerLow,
            modifier = Modifier.fillMaxWidth(),
        ) {
            Text(
                text = text.ifBlank { emptyPlaceholder },
                style = MaterialTheme.typography.bodyMedium,
                color = if (text.isBlank()) MaterialTheme.colorScheme.onSurfaceVariant else MaterialTheme.colorScheme.onSurface,
                modifier = Modifier.padding(14.dp),
            )
        }
    }
}
