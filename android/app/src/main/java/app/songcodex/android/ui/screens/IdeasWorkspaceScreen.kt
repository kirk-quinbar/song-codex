package app.songcodex.android.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.Archive
import androidx.compose.material.icons.outlined.AutoAwesome
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material.icons.outlined.Unarchive
import androidx.compose.material3.Button
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextField
import androidx.compose.material3.TextFieldDefaults
import androidx.compose.material3.VerticalDivider
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import app.songcodex.android.data.FirestoreRepository
import app.songcodex.android.model.Idea
import app.songcodex.android.model.IdeaInput
import app.songcodex.android.model.ValidationLimits
import app.songcodex.android.ui.components.EditorFooterBar
import app.songcodex.android.ui.components.FeedbackBanner
import app.songcodex.android.ui.components.FirestoreErrorCard
import app.songcodex.android.ui.theme.LocalSongCodexColors
import app.songcodex.android.util.formatTimestamp
import kotlinx.coroutines.launch

private enum class IdeaFilterMode { ACTIVE, ARCHIVED }

@Composable
fun IdeasWorkspaceScreen(
    userId: String,
    ideas: List<Idea>,
    firestoreError: String?,
    onRetry: () -> Unit,
    firestoreRepository: FirestoreRepository,
) {
    val scope = rememberCoroutineScope()
    val ext = LocalSongCodexColors.current

    var viewMode by remember { mutableStateOf(IdeaFilterMode.ACTIVE) }
    var searchQuery by remember { mutableStateOf("") }
    var selectedIdeaId by remember { mutableStateOf<String?>(null) }
    var isCreating by remember { mutableStateOf(false) }
    var showMobileEditor by remember { mutableStateOf(false) }

    var draft by remember { mutableStateOf(IdeaInput()) }
    var saving by remember { mutableStateOf(false) }
    var deleting by remember { mutableStateOf(false) }
    var archiving by remember { mutableStateOf(false) }
    var confirmDelete by remember { mutableStateOf(false) }
    var feedback by remember { mutableStateOf<Pair<Boolean, String>?>(null) }

    val activeIdeas = remember(ideas) { ideas.filter { !it.archived } }
    val archivedIdeas = remember(ideas) { ideas.filter { it.archived } }
    val visiblePool = if (viewMode == IdeaFilterMode.ACTIVE) activeIdeas else archivedIdeas

    val filteredIdeas = remember(visiblePool, searchQuery) {
        val q = searchQuery.trim().lowercase()
        if (q.isEmpty()) visiblePool
        else visiblePool.filter {
            it.title.lowercase().contains(q) || it.details.lowercase().contains(q)
        }
    }

    val selectedIdea = remember(ideas, selectedIdeaId) {
        ideas.firstOrNull { it.id == selectedIdeaId }
    }

    LaunchedEffect(visiblePool, isCreating, selectedIdeaId) {
        if (!isCreating && (selectedIdeaId == null || visiblePool.none { it.id == selectedIdeaId })) {
            selectedIdeaId = visiblePool.firstOrNull()?.id
        }
    }

    LaunchedEffect(isCreating, selectedIdea) {
        confirmDelete = false
        draft = if (isCreating || selectedIdea == null) {
            IdeaInput()
        } else {
            IdeaInput(title = selectedIdea.title, details = selectedIdea.details)
        }
    }

    val isDirty = remember(draft, isCreating, selectedIdea) {
        if (isCreating || selectedIdea == null) {
            draft.title.isNotEmpty() || draft.details.isNotEmpty()
        } else {
            draft.title != selectedIdea.title || draft.details != selectedIdea.details
        }
    }

    fun startNewIdea() {
        viewMode = IdeaFilterMode.ACTIVE
        isCreating = true
        selectedIdeaId = null
        confirmDelete = false
        feedback = null
        draft = IdeaInput()
        showMobileEditor = true
    }

    fun toggleArchive(target: Idea) {
        scope.launch {
            archiving = true
            feedback = null
            try {
                val nextArchived = !target.archived
                firestoreRepository.setIdeaArchived(target.id, nextArchived)
                confirmDelete = false
                feedback = false to if (nextArchived) "Idea archived." else "Idea restored to active ideas."
            } catch (err: Throwable) {
                feedback = true to (err.message ?: "Failed to update archive status.")
            } finally {
                archiving = false
            }
        }
    }

    fun saveCurrent() {
        val trimmedTitle = draft.title.trim()
        if (trimmedTitle.isEmpty()) {
            feedback = true to "Please enter a title before saving."
            return
        }
        scope.launch {
            saving = true
            feedback = null
            try {
                if (isCreating || selectedIdea == null) {
                    val newId = firestoreRepository.createIdea(userId, draft)
                    isCreating = false
                    selectedIdeaId = newId
                    feedback = false to "Idea created and synced."
                } else {
                    firestoreRepository.updateIdea(selectedIdea.id, draft, selectedIdea.archived)
                    feedback = false to "Changes saved."
                }
            } catch (err: Throwable) {
                feedback = true to (err.message ?: "Failed to save idea.")
            } finally {
                saving = false
            }
        }
    }

    fun deleteCurrent() {
        val target = selectedIdea ?: return
        scope.launch {
            deleting = true
            feedback = null
            try {
                firestoreRepository.deleteIdea(target.id)
                confirmDelete = false
                val remaining = visiblePool.filter { it.id != target.id }
                selectedIdeaId = remaining.firstOrNull()?.id
                if (remaining.isEmpty() && viewMode == IdeaFilterMode.ACTIVE) {
                    isCreating = true
                }
                showMobileEditor = false
                feedback = false to "Idea deleted."
            } catch (err: Throwable) {
                feedback = true to (err.message ?: "Failed to delete idea.")
            } finally {
                deleting = false
            }
        }
    }

    BackHandler(enabled = showMobileEditor) {
        showMobileEditor = false
    }

    val listContent: @Composable () -> Unit = {
        Column(modifier = Modifier.fillMaxSize()) {
            Column(
                modifier = Modifier.padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column {
                        Text("Ideas", style = MaterialTheme.typography.titleLarge)
                        Text(
                            text = "${activeIdeas.size} active" +
                                if (archivedIdeas.isNotEmpty()) " • ${archivedIdeas.size} archived" else "",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                    Button(onClick = ::startNewIdea) {
                        Icon(Icons.Outlined.Add, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(4.dp))
                        Text("New Idea")
                    }
                }

                SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
                    SegmentedButton(
                        selected = viewMode == IdeaFilterMode.ACTIVE,
                        onClick = {
                            viewMode = IdeaFilterMode.ACTIVE
                            isCreating = false
                        },
                        shape = SegmentedButtonDefaults.itemShape(index = 0, count = 2),
                    ) {
                        Text("Active (${activeIdeas.size})")
                    }
                    SegmentedButton(
                        selected = viewMode == IdeaFilterMode.ARCHIVED,
                        onClick = {
                            viewMode = IdeaFilterMode.ARCHIVED
                            isCreating = false
                        },
                        shape = SegmentedButtonDefaults.itemShape(index = 1, count = 2),
                    ) {
                        Text("Archived (${archivedIdeas.size})")
                    }
                }

                TextField(
                    value = searchQuery,
                    onValueChange = { searchQuery = it },
                    placeholder = {
                        Text(
                            if (viewMode == IdeaFilterMode.ACTIVE) "Search active ideas..."
                            else "Search archived ideas..."
                        )
                    },
                    leadingIcon = { Icon(Icons.Outlined.Search, contentDescription = null) },
                    trailingIcon = {
                        if (searchQuery.isNotEmpty()) {
                            IconButton(onClick = { searchQuery = "" }) {
                                Icon(Icons.Outlined.Close, contentDescription = "Clear")
                            }
                        }
                    },
                    singleLine = true,
                    shape = CircleShape,
                    colors = TextFieldDefaults.colors(
                        focusedContainerColor = MaterialTheme.colorScheme.surfaceContainerHigh,
                        unfocusedContainerColor = MaterialTheme.colorScheme.surfaceContainerHigh,
                        focusedIndicatorColor = Color.Transparent,
                        unfocusedIndicatorColor = Color.Transparent,
                    ),
                    modifier = Modifier.fillMaxWidth(),
                )
            }

            HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)

            LazyColumn(
                modifier = Modifier
                    .weight(1f)
                    .padding(12.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                firestoreError?.let { err ->
                    item {
                        FirestoreErrorCard(error = err, collectionName = "ideas", onRetry = onRetry)
                    }
                }

                if (filteredIdeas.isEmpty()) {
                    item {
                        Surface(
                            shape = RoundedCornerShape(20.dp),
                            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                            color = MaterialTheme.colorScheme.surfaceContainerLow,
                            modifier = Modifier.fillMaxWidth(),
                        ) {
                            Column(
                                modifier = Modifier.padding(24.dp),
                                horizontalAlignment = Alignment.CenterHorizontally,
                                verticalArrangement = Arrangement.spacedBy(6.dp),
                            ) {
                                Icon(
                                    imageVector = if (viewMode == IdeaFilterMode.ARCHIVED) {
                                        Icons.Outlined.Archive
                                    } else {
                                        Icons.Outlined.AutoAwesome
                                    },
                                    contentDescription = null,
                                    tint = MaterialTheme.colorScheme.primary,
                                )
                                Text(
                                    text = if (visiblePool.isEmpty()) {
                                        if (viewMode == IdeaFilterMode.ARCHIVED) "No archived ideas"
                                        else "No active ideas yet"
                                    } else {
                                        "No matching ideas"
                                    },
                                    style = MaterialTheme.typography.titleSmall,
                                )
                            }
                        }
                    }
                } else {
                    items(filteredIdeas, key = { it.id }) { idea ->
                        val active = !isCreating && selectedIdeaId == idea.id
                        Surface(
                            shape = RoundedCornerShape(16.dp),
                            color = if (active) {
                                MaterialTheme.colorScheme.secondaryContainer
                            } else {
                                MaterialTheme.colorScheme.surfaceContainerLow
                            },
                            border = if (active) null else BorderStroke(
                                1.dp,
                                MaterialTheme.colorScheme.outlineVariant.copy(alpha = 0.55f),
                            ),
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable {
                                    isCreating = false
                                    selectedIdeaId = idea.id
                                    feedback = null
                                    showMobileEditor = true
                                },
                        ) {
                            Column(
                                modifier = Modifier.padding(14.dp),
                                verticalArrangement = Arrangement.spacedBy(6.dp),
                            ) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically,
                                ) {
                                    Text(
                                        text = idea.title,
                                        style = MaterialTheme.typography.titleSmall,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis,
                                        modifier = Modifier.weight(1f),
                                    )
                                    Spacer(Modifier.width(8.dp))
                                    Text(
                                        text = formatTimestamp(idea.updatedAt),
                                        style = MaterialTheme.typography.labelSmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                                    )
                                }
                                Text(
                                    text = idea.details.ifBlank { "No details added" },
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                    maxLines = 2,
                                    overflow = TextOverflow.Ellipsis,
                                )
                                if (idea.archived) {
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                        verticalAlignment = Alignment.CenterVertically,
                                    ) {
                                        Surface(
                                            shape = CircleShape,
                                            color = MaterialTheme.colorScheme.surfaceContainerHigh,
                                        ) {
                                            Text(
                                                "Archived",
                                                style = MaterialTheme.typography.labelSmall,
                                                modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp),
                                            )
                                        }
                                        FilledTonalButton(
                                            enabled = !archiving,
                                            onClick = { toggleArchive(idea) },
                                        ) {
                                            Icon(
                                                Icons.Outlined.Unarchive,
                                                contentDescription = null,
                                                modifier = Modifier.size(14.dp),
                                            )
                                            Spacer(Modifier.width(4.dp))
                                            Text("Restore")
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    val editorContent: @Composable (showBackButton: Boolean) -> Unit = { showBackButton ->
        val showForm = viewMode == IdeaFilterMode.ACTIVE || isCreating || selectedIdea != null

        Column(modifier = Modifier.fillMaxSize()) {
            if (!showForm) {
                Column(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(24.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.Center,
                ) {
                    Icon(
                        Icons.Outlined.Archive,
                        contentDescription = null,
                        tint = MaterialTheme.colorScheme.onSurfaceVariant,
                        modifier = Modifier.size(36.dp),
                    )
                    Spacer(Modifier.height(10.dp))
                    Text("No archived ideas selected", style = MaterialTheme.typography.titleMedium)
                    Spacer(Modifier.height(8.dp))
                    Button(onClick = { viewMode = IdeaFilterMode.ACTIVE }) {
                        Text("View Active Ideas")
                    }
                }
            } else {
                // Toolbar
                Surface(color = MaterialTheme.colorScheme.surfaceContainerLow) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 16.dp, vertical = 10.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            if (showBackButton) {
                                OutlinedButton(onClick = { showMobileEditor = false }) {
                                    Icon(
                                        Icons.AutoMirrored.Outlined.ArrowBack,
                                        contentDescription = null,
                                        modifier = Modifier.size(15.dp),
                                    )
                                    Spacer(Modifier.width(4.dp))
                                    Text("List")
                                }
                            }
                            Surface(
                                shape = CircleShape,
                                color = MaterialTheme.colorScheme.surfaceContainerHigh,
                            ) {
                                Text(
                                    text = if (isCreating || selectedIdea == null) "New Idea" else "Editing Idea",
                                    style = MaterialTheme.typography.labelMedium,
                                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp),
                                )
                            }
                            if (selectedIdea?.archived == true && !isCreating) {
                                Surface(shape = CircleShape, color = ext.warningContainer) {
                                    Text(
                                        text = "Archived",
                                        style = MaterialTheme.typography.labelMedium,
                                        color = ext.onWarningContainer,
                                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp),
                                    )
                                }
                            }
                            if (isDirty) {
                                Text(
                                    text = "• Unsaved",
                                    style = MaterialTheme.typography.labelMedium,
                                    color = ext.warning,
                                )
                            }
                        }
                    }
                }
                HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)

                feedback?.let { (isErr, msg) ->
                    FeedbackBanner(
                        message = msg,
                        isError = isErr,
                        modifier = Modifier.padding(horizontal = 16.dp, vertical = 8.dp),
                    )
                }

                Column(
                    modifier = Modifier
                        .weight(1f)
                        .verticalScroll(rememberScrollState())
                        .padding(16.dp),
                ) {
                    Surface(
                        shape = RoundedCornerShape(24.dp),
                        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                        color = MaterialTheme.colorScheme.surfaceContainerLow,
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Column(
                            modifier = Modifier.padding(18.dp),
                            verticalArrangement = Arrangement.spacedBy(16.dp),
                        ) {
                            OutlinedTextField(
                                value = draft.title,
                                onValueChange = {
                                    if (it.length <= ValidationLimits.MAX_TITLE_CHARS) {
                                        draft = draft.copy(title = it)
                                    }
                                },
                                label = { Text("Title") },
                                placeholder = { Text("Enter a title for your idea...") },
                                singleLine = true,
                                shape = RoundedCornerShape(12.dp),
                                modifier = Modifier.fillMaxWidth(),
                            )

                            OutlinedTextField(
                                value = draft.details,
                                onValueChange = {
                                    if (it.length <= ValidationLimits.MAX_IDEA_DETAILS_CHARS) {
                                        draft = draft.copy(details = it)
                                    }
                                },
                                label = { Text("Details") },
                                placeholder = { Text("Write lyrics, hooks, chord progressions, or notes...") },
                                supportingText = {
                                    Text("${draft.details.length} / ${ValidationLimits.MAX_IDEA_DETAILS_CHARS} chars")
                                },
                                minLines = 10,
                                shape = RoundedCornerShape(12.dp),
                                modifier = Modifier.fillMaxWidth(),
                            )

                            if (selectedIdea != null && !isCreating) {
                                Text(
                                    text = "Created ${formatTimestamp(selectedIdea.createdAt)} • Updated ${formatTimestamp(selectedIdea.updatedAt)}",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                )
                            }
                        }
                    }
                }

                EditorFooterBar(
                    entityName = "Idea",
                    isCreating = isCreating || selectedIdea == null,
                    saving = saving,
                    deleting = deleting,
                    confirmDelete = confirmDelete,
                    onRequestDelete = { confirmDelete = true },
                    onConfirmDelete = ::deleteCurrent,
                    onCancelDelete = { confirmDelete = false },
                    onSave = ::saveCurrent,
                    isArchived = selectedIdea?.archived == true,
                    archiving = archiving,
                    onToggleArchive = selectedIdea?.let { target -> { toggleArchive(target) } },
                )
            }
        }
    }

    BoxWithConstraints(modifier = Modifier.fillMaxSize()) {
        if (maxWidth >= 840.dp) {
            Row(modifier = Modifier.fillMaxSize()) {
                Box(modifier = Modifier.width(340.dp).fillMaxHeight()) { listContent() }
                VerticalDivider(color = MaterialTheme.colorScheme.outlineVariant)
                Box(modifier = Modifier.weight(1f).fillMaxHeight()) { editorContent(false) }
            }
        } else {
            if (showMobileEditor || (viewMode == IdeaFilterMode.ACTIVE && activeIdeas.isEmpty() && firestoreError == null)) {
                editorContent(true)
            } else {
                listContent()
            }
        }
    }
}
