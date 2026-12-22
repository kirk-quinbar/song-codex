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
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.DeleteOutline
import androidx.compose.material.icons.outlined.Group
import androidx.compose.material.icons.outlined.PersonAdd
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material3.Button
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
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
import app.songcodex.android.model.Artist
import app.songcodex.android.model.ArtistInput
import app.songcodex.android.model.ArtistMember
import app.songcodex.android.model.ValidationLimits
import app.songcodex.android.model.isValidImageInput
import app.songcodex.android.ui.components.EditorFooterBar
import app.songcodex.android.ui.components.FeedbackBanner
import app.songcodex.android.ui.components.FirestoreErrorCard
import app.songcodex.android.ui.components.ImagePickerField
import app.songcodex.android.ui.components.SongCodexImage
import app.songcodex.android.ui.theme.LocalSongCodexColors
import app.songcodex.android.util.formatTimestamp
import kotlinx.coroutines.launch

@Composable
fun ArtistsWorkspaceScreen(
    userId: String,
    artists: List<Artist>,
    firestoreError: String?,
    onRetry: () -> Unit,
    firestoreRepository: FirestoreRepository,
) {
    val scope = rememberCoroutineScope()
    val ext = LocalSongCodexColors.current

    var searchQuery by remember { mutableStateOf("") }
    var selectedArtistId by remember { mutableStateOf<String?>(null) }
    var isCreating by remember { mutableStateOf(false) }
    var showMobileEditor by remember { mutableStateOf(false) }

    var draft by remember { mutableStateOf(ArtistInput()) }
    var saving by remember { mutableStateOf(false) }
    var deleting by remember { mutableStateOf(false) }
    var confirmDelete by remember { mutableStateOf(false) }
    var feedback by remember { mutableStateOf<Pair<Boolean, String>?>(null) }

    val filteredArtists = remember(artists, searchQuery) {
        val q = searchQuery.trim().lowercase()
        if (q.isEmpty()) artists
        else artists.filter { artist ->
            artist.artistName.lowercase().contains(q) ||
                artist.members.any {
                    it.name.lowercase().contains(q) || it.title.lowercase().contains(q)
                }
        }
    }

    val selectedArtist = remember(artists, selectedArtistId) {
        artists.firstOrNull { it.id == selectedArtistId }
    }

    LaunchedEffect(artists, isCreating, selectedArtistId) {
        if (!isCreating && (selectedArtistId == null || artists.none { it.id == selectedArtistId })) {
            selectedArtistId = artists.firstOrNull()?.id
        }
    }

    LaunchedEffect(isCreating, selectedArtist) {
        confirmDelete = false
        draft = if (isCreating || selectedArtist == null) {
            ArtistInput()
        } else {
            ArtistInput(
                artistName = selectedArtist.artistName,
                artistImage = selectedArtist.artistImage,
                members = selectedArtist.members,
            )
        }
    }

    val isDirty = remember(draft, isCreating, selectedArtist) {
        if (isCreating || selectedArtist == null) {
            draft.artistName.isNotEmpty() || draft.artistImage.isNotEmpty() || draft.members.isNotEmpty()
        } else {
            draft.artistName != selectedArtist.artistName ||
                draft.artistImage != selectedArtist.artistImage ||
                draft.members != selectedArtist.members
        }
    }

    fun startNewArtist() {
        isCreating = true
        selectedArtistId = null
        confirmDelete = false
        feedback = null
        draft = ArtistInput()
        showMobileEditor = true
    }

    fun saveCurrent() {
        if (draft.artistName.trim().isEmpty()) {
            feedback = true to "Please enter an artist name before saving."
            return
        }
        if (!isValidImageInput(draft.artistImage)) {
            feedback = true to "Artist image must be a valid http(s) URL or JPG/PNG image under 200KB."
            return
        }
        scope.launch {
            saving = true
            feedback = null
            try {
                if (isCreating || selectedArtist == null) {
                    val id = firestoreRepository.createArtist(userId, draft)
                    isCreating = false
                    selectedArtistId = id
                    feedback = false to "Artist created."
                } else {
                    firestoreRepository.updateArtist(selectedArtist.id, draft)
                    feedback = false to "Artist saved."
                }
            } catch (err: Throwable) {
                feedback = true to (err.message ?: "Failed to save artist.")
            } finally {
                saving = false
            }
        }
    }

    fun deleteCurrent() {
        val target = selectedArtist ?: return
        scope.launch {
            deleting = true
            feedback = null
            try {
                firestoreRepository.deleteArtist(target.id)
                confirmDelete = false
                val remaining = artists.filter { it.id != target.id }
                selectedArtistId = remaining.firstOrNull()?.id
                if (remaining.isEmpty()) isCreating = true
                showMobileEditor = false
                feedback = false to "Artist deleted."
            } catch (err: Throwable) {
                feedback = true to (err.message ?: "Failed to delete artist.")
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
                        Text("Artists", style = MaterialTheme.typography.titleLarge)
                        Text(
                            text = "${artists.size} ${if (artists.size == 1) "artist" else "artists"} saved",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                    Button(onClick = ::startNewArtist) {
                        Icon(Icons.Outlined.Add, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(4.dp))
                        Text("New Artist")
                    }
                }

                TextField(
                    value = searchQuery,
                    onValueChange = { searchQuery = it },
                    placeholder = { Text("Search artists or members...") },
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
                        FirestoreErrorCard(error = err, collectionName = "artists", onRetry = onRetry)
                    }
                }

                if (filteredArtists.isEmpty()) {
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
                                Icon(Icons.Outlined.Group, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                                Text(
                                    text = if (artists.isEmpty()) "No artists yet" else "No matching artists",
                                    style = MaterialTheme.typography.titleSmall,
                                )
                            }
                        }
                    }
                } else {
                    items(filteredArtists, key = { it.id }) { artist ->
                        val active = !isCreating && selectedArtistId == artist.id
                        val memberSummary = if (artist.members.isNotEmpty()) {
                            artist.members.joinToString(", ") { it.name }
                        } else {
                            "No members listed"
                        }

                        Surface(
                            shape = RoundedCornerShape(16.dp),
                            color = if (active) MaterialTheme.colorScheme.secondaryContainer else MaterialTheme.colorScheme.surfaceContainerLow,
                            border = if (active) null else BorderStroke(
                                1.dp,
                                MaterialTheme.colorScheme.outlineVariant.copy(alpha = 0.55f),
                            ),
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable {
                                    isCreating = false
                                    selectedArtistId = artist.id
                                    feedback = null
                                    showMobileEditor = true
                                },
                        ) {
                            Row(
                                modifier = Modifier.padding(12.dp),
                                horizontalArrangement = Arrangement.spacedBy(12.dp),
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                SongCodexImage(
                                    imageSource = artist.artistImage,
                                    contentDescription = artist.artistName,
                                    fallbackIcon = Icons.Outlined.Group,
                                    modifier = Modifier.size(48.dp),
                                )
                                Column(modifier = Modifier.weight(1f)) {
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                        verticalAlignment = Alignment.CenterVertically,
                                    ) {
                                        Text(
                                            text = artist.artistName,
                                            style = MaterialTheme.typography.titleSmall,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis,
                                            modifier = Modifier.weight(1f),
                                        )
                                        Surface(
                                            shape = CircleShape,
                                            color = MaterialTheme.colorScheme.surfaceContainerHigh,
                                        ) {
                                            Text(
                                                text = "${artist.members.size}",
                                                style = MaterialTheme.typography.labelSmall,
                                                modifier = Modifier.padding(horizontal = 8.dp, vertical = 2.dp),
                                            )
                                        }
                                    }
                                    Text(
                                        text = memberSummary,
                                        style = MaterialTheme.typography.bodySmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis,
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    val editorContent: @Composable (showBackButton: Boolean) -> Unit = { showBackButton ->
        Column(modifier = Modifier.fillMaxSize()) {
            Surface(color = MaterialTheme.colorScheme.surfaceContainerLow) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 16.dp, vertical = 10.dp),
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
                            text = if (isCreating || selectedArtist == null) "New Artist" else "Editing Artist",
                            style = MaterialTheme.typography.labelMedium,
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp),
                        )
                    }
                    if (isDirty) {
                        Text("• Unsaved", style = MaterialTheme.typography.labelMedium, color = ext.warning)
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
                        Row(
                            horizontalArrangement = Arrangement.spacedBy(14.dp),
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            SongCodexImage(
                                imageSource = draft.artistImage,
                                contentDescription = draft.artistName.ifBlank { "Artist preview" },
                                fallbackIcon = Icons.Outlined.Group,
                                modifier = Modifier.size(84.dp),
                            )
                            OutlinedTextField(
                                value = draft.artistName,
                                onValueChange = {
                                    if (it.length <= ValidationLimits.MAX_TITLE_CHARS) {
                                        draft = draft.copy(artistName = it)
                                    }
                                },
                                label = { Text("Artist Name") },
                                placeholder = { Text("Enter artist or band name...") },
                                singleLine = true,
                                shape = RoundedCornerShape(12.dp),
                                modifier = Modifier.weight(1f),
                            )
                        }

                        ImagePickerField(
                            label = "Artist Image (Optional, JPG or PNG)",
                            value = draft.artistImage,
                            onValueChange = { draft = draft.copy(artistImage = it) },
                            onError = { msg -> feedback = true to msg },
                        )

                        HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = "Members (${draft.members.size})",
                                    style = MaterialTheme.typography.titleSmall,
                                )
                                Text(
                                    text = "Add band members or collaborators with name and title/role.",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                )
                            }
                            FilledTonalButton(
                                enabled = draft.members.size < ValidationLimits.MAX_ARTIST_MEMBERS,
                                onClick = {
                                    draft = draft.copy(members = draft.members + ArtistMember())
                                },
                            ) {
                                Icon(Icons.Outlined.PersonAdd, contentDescription = null, modifier = Modifier.size(16.dp))
                                Spacer(Modifier.width(6.dp))
                                Text("Add Member")
                            }
                        }

                        if (draft.members.isEmpty()) {
                            Surface(
                                shape = RoundedCornerShape(16.dp),
                                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                                color = MaterialTheme.colorScheme.surfaceContainer,
                                modifier = Modifier.fillMaxWidth(),
                            ) {
                                Text(
                                    text = "No members added yet. Tap \"Add Member\" above.",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                    modifier = Modifier.padding(16.dp),
                                )
                            }
                        } else {
                            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                                draft.members.forEachIndexed { index, member ->
                                    Surface(
                                        shape = RoundedCornerShape(16.dp),
                                        color = MaterialTheme.colorScheme.surfaceContainer,
                                        modifier = Modifier.fillMaxWidth(),
                                    ) {
                                        Row(
                                            modifier = Modifier.padding(12.dp),
                                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                                            verticalAlignment = Alignment.CenterVertically,
                                        ) {
                                            Column(
                                                modifier = Modifier.weight(1f),
                                                verticalArrangement = Arrangement.spacedBy(8.dp),
                                            ) {
                                                OutlinedTextField(
                                                    value = member.name,
                                                    onValueChange = { value ->
                                                        if (value.length <= ValidationLimits.MAX_MEMBER_FIELD_CHARS) {
                                                            val updated = draft.members.toMutableList()
                                                            updated[index] = member.copy(name = value)
                                                            draft = draft.copy(members = updated)
                                                        }
                                                    },
                                                    label = { Text("Name") },
                                                    placeholder = { Text("Member name...") },
                                                    singleLine = true,
                                                    shape = RoundedCornerShape(12.dp),
                                                    modifier = Modifier.fillMaxWidth(),
                                                )
                                                OutlinedTextField(
                                                    value = member.title,
                                                    onValueChange = { value ->
                                                        if (value.length <= ValidationLimits.MAX_MEMBER_FIELD_CHARS) {
                                                            val updated = draft.members.toMutableList()
                                                            updated[index] = member.copy(title = value)
                                                            draft = draft.copy(members = updated)
                                                        }
                                                    },
                                                    label = { Text("Title / Role") },
                                                    placeholder = { Text("e.g. Lead Vocals, Producer...") },
                                                    singleLine = true,
                                                    shape = RoundedCornerShape(12.dp),
                                                    modifier = Modifier.fillMaxWidth(),
                                                )
                                            }
                                            IconButton(
                                                onClick = {
                                                    val updated = draft.members.toMutableList()
                                                    updated.removeAt(index)
                                                    draft = draft.copy(members = updated)
                                                }
                                            ) {
                                                Icon(
                                                    Icons.Outlined.DeleteOutline,
                                                    contentDescription = "Remove member",
                                                    tint = MaterialTheme.colorScheme.error,
                                                )
                                            }
                                        }
                                    }
                                }
                            }
                        }

                        if (selectedArtist != null && !isCreating) {
                            Text(
                                text = "Created ${formatTimestamp(selectedArtist.createdDate)} • Modified ${formatTimestamp(selectedArtist.modifiedDate)}",
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                    }
                }
            }

            EditorFooterBar(
                entityName = "Artist",
                isCreating = isCreating || selectedArtist == null,
                saving = saving,
                deleting = deleting,
                confirmDelete = confirmDelete,
                onRequestDelete = { confirmDelete = true },
                onConfirmDelete = ::deleteCurrent,
                onCancelDelete = { confirmDelete = false },
                onSave = ::saveCurrent,
            )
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
            if (showMobileEditor || (artists.isEmpty() && firestoreError == null)) {
                editorContent(true)
            } else {
                listContent()
            }
        }
    }
}
