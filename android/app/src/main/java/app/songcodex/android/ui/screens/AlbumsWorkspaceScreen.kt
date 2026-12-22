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
import androidx.compose.material.icons.outlined.Album
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material3.Button
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ExposedDropdownMenuBox
import androidx.compose.material3.ExposedDropdownMenuDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.MenuAnchorType
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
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
import app.songcodex.android.model.Album
import app.songcodex.android.model.AlbumInput
import app.songcodex.android.model.Artist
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

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AlbumsWorkspaceScreen(
    userId: String,
    albums: List<Album>,
    artists: List<Artist>,
    firestoreError: String?,
    onRetry: () -> Unit,
    firestoreRepository: FirestoreRepository,
) {
    val scope = rememberCoroutineScope()
    val ext = LocalSongCodexColors.current
    val artistsById = remember(artists) { artists.associateBy { it.id } }

    var searchQuery by remember { mutableStateOf("") }
    var artistFilter by remember { mutableStateOf("all") }
    var filterMenuExpanded by remember { mutableStateOf(false) }

    var selectedAlbumId by remember { mutableStateOf<String?>(null) }
    var isCreating by remember { mutableStateOf(false) }
    var showMobileEditor by remember { mutableStateOf(false) }

    var draft by remember { mutableStateOf(AlbumInput()) }
    var pickerExpanded by remember { mutableStateOf(false) }
    var saving by remember { mutableStateOf(false) }
    var deleting by remember { mutableStateOf(false) }
    var confirmDelete by remember { mutableStateOf(false) }
    var feedback by remember { mutableStateOf<Pair<Boolean, String>?>(null) }

    val filteredAlbums = remember(albums, searchQuery, artistFilter, artistsById) {
        val q = searchQuery.trim().lowercase()
        albums.filter { album ->
            val matchesFilter = when (artistFilter) {
                "all" -> true
                "unassigned" -> album.artistId.isEmpty()
                else -> album.artistId == artistFilter
            }
            if (!matchesFilter) return@filter false
            if (q.isEmpty()) return@filter true
            val artistName = artistsById[album.artistId]?.artistName.orEmpty()
            album.title.lowercase().contains(q) ||
                album.description.lowercase().contains(q) ||
                artistName.lowercase().contains(q)
        }
    }

    val selectedAlbum = remember(albums, selectedAlbumId) {
        albums.firstOrNull { it.id == selectedAlbumId }
    }

    LaunchedEffect(filteredAlbums, isCreating, selectedAlbumId) {
        if (!isCreating && (selectedAlbumId == null || filteredAlbums.none { it.id == selectedAlbumId })) {
            selectedAlbumId = filteredAlbums.firstOrNull()?.id
        }
    }

    LaunchedEffect(isCreating, selectedAlbum) {
        confirmDelete = false
        draft = if (isCreating || selectedAlbum == null) {
            AlbumInput()
        } else {
            AlbumInput(
                title = selectedAlbum.title,
                description = selectedAlbum.description,
                image = selectedAlbum.image,
                artistId = selectedAlbum.artistId,
            )
        }
    }

    val isDirty = remember(draft, isCreating, selectedAlbum) {
        if (isCreating || selectedAlbum == null) {
            draft.title.isNotEmpty() || draft.description.isNotEmpty() || draft.image.isNotEmpty() || draft.artistId.isNotEmpty()
        } else {
            draft.title != selectedAlbum.title ||
                draft.description != selectedAlbum.description ||
                draft.image != selectedAlbum.image ||
                draft.artistId != selectedAlbum.artistId
        }
    }

    fun startNewAlbum() {
        isCreating = true
        selectedAlbumId = null
        confirmDelete = false
        feedback = null
        draft = AlbumInput()
        showMobileEditor = true
    }

    fun saveCurrent() {
        if (draft.title.trim().isEmpty()) {
            feedback = true to "Please enter an album title before saving."
            return
        }
        if (!isValidImageInput(draft.image)) {
            feedback = true to "Album image must be a valid http(s) URL or JPG/PNG image under 200KB."
            return
        }
        scope.launch {
            saving = true
            feedback = null
            try {
                if (isCreating || selectedAlbum == null) {
                    val id = firestoreRepository.createAlbum(userId, draft)
                    isCreating = false
                    selectedAlbumId = id
                    feedback = false to "Album created."
                } else {
                    firestoreRepository.updateAlbum(selectedAlbum.id, draft)
                    feedback = false to "Album saved."
                }
            } catch (err: Throwable) {
                feedback = true to (err.message ?: "Failed to save album.")
            } finally {
                saving = false
            }
        }
    }

    fun deleteCurrent() {
        val target = selectedAlbum ?: return
        scope.launch {
            deleting = true
            feedback = null
            try {
                firestoreRepository.deleteAlbum(target.id)
                confirmDelete = false
                val remaining = albums.filter { it.id != target.id }
                selectedAlbumId = remaining.firstOrNull()?.id
                if (remaining.isEmpty()) isCreating = true
                showMobileEditor = false
                feedback = false to "Album deleted."
            } catch (err: Throwable) {
                feedback = true to (err.message ?: "Failed to delete album.")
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
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column {
                        Text("Albums", style = MaterialTheme.typography.titleLarge)
                        Text(
                            text = "${albums.size} ${if (albums.size == 1) "album" else "albums"} saved",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                    Button(onClick = ::startNewAlbum) {
                        Icon(Icons.Outlined.Add, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(4.dp))
                        Text("New Album")
                    }
                }

                TextField(
                    value = searchQuery,
                    onValueChange = { searchQuery = it },
                    placeholder = { Text("Search albums or artists...") },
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

                ExposedDropdownMenuBox(
                    expanded = filterMenuExpanded,
                    onExpandedChange = { filterMenuExpanded = it },
                ) {
                    val filterLabel = when (artistFilter) {
                        "all" -> "All Artists"
                        "unassigned" -> "No Artist"
                        else -> artistsById[artistFilter]?.artistName ?: "All Artists"
                    }
                    OutlinedTextField(
                        value = filterLabel,
                        onValueChange = {},
                        readOnly = true,
                        label = { Text("Filter by Artist") },
                        trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded = filterMenuExpanded) },
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier
                            .menuAnchor(MenuAnchorType.PrimaryNotEditable)
                            .fillMaxWidth(),
                    )
                    ExposedDropdownMenu(
                        expanded = filterMenuExpanded,
                        onDismissRequest = { filterMenuExpanded = false },
                    ) {
                        DropdownMenuItem(
                            text = { Text("All Artists") },
                            onClick = {
                                artistFilter = "all"
                                filterMenuExpanded = false
                            },
                        )
                        DropdownMenuItem(
                            text = { Text("No Artist") },
                            onClick = {
                                artistFilter = "unassigned"
                                filterMenuExpanded = false
                            },
                        )
                        artists.forEach { artist ->
                            DropdownMenuItem(
                                text = { Text(artist.artistName) },
                                onClick = {
                                    artistFilter = artist.id
                                    filterMenuExpanded = false
                                },
                            )
                        }
                    }
                }

                if (searchQuery.isNotBlank() || artistFilter != "all") {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text(
                            text = "Showing ${filteredAlbums.size} of ${albums.size}",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                        TextButton(
                            onClick = {
                                searchQuery = ""
                                artistFilter = "all"
                            }
                        ) {
                            Text("Clear filters")
                        }
                    }
                }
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
                        FirestoreErrorCard(error = err, collectionName = "albums", onRetry = onRetry)
                    }
                }

                if (filteredAlbums.isEmpty()) {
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
                                Icon(Icons.Outlined.Album, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                                Text(
                                    text = if (albums.isEmpty()) "No albums yet" else "No matching albums",
                                    style = MaterialTheme.typography.titleSmall,
                                )
                            }
                        }
                    }
                } else {
                    items(filteredAlbums, key = { it.id }) { album ->
                        val active = !isCreating && selectedAlbumId == album.id
                        val linkedArtist = artistsById[album.artistId]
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
                                    selectedAlbumId = album.id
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
                                    imageSource = album.image,
                                    contentDescription = album.title,
                                    fallbackIcon = Icons.Outlined.Album,
                                    modifier = Modifier.size(48.dp),
                                )
                                Column(modifier = Modifier.weight(1f)) {
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                    ) {
                                        Text(
                                            text = album.title,
                                            style = MaterialTheme.typography.titleSmall,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis,
                                            modifier = Modifier.weight(1f),
                                        )
                                        Text(
                                            text = formatTimestamp(album.updatedAt),
                                            style = MaterialTheme.typography.labelSmall,
                                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                                        )
                                    }
                                    Text(
                                        text = linkedArtist?.artistName ?: "No artist assigned",
                                        style = MaterialTheme.typography.labelMedium,
                                        color = MaterialTheme.colorScheme.primary,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis,
                                    )
                                    if (album.description.isNotBlank()) {
                                        Text(
                                            text = album.description,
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
                            text = if (isCreating || selectedAlbum == null) "New Album" else "Editing Album",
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
                                imageSource = draft.image,
                                contentDescription = draft.title.ifBlank { "Album preview" },
                                fallbackIcon = Icons.Outlined.Album,
                                modifier = Modifier.size(88.dp),
                            )
                            Column(
                                modifier = Modifier.weight(1f),
                                verticalArrangement = Arrangement.spacedBy(10.dp),
                            ) {
                                OutlinedTextField(
                                    value = draft.title,
                                    onValueChange = {
                                        if (it.length <= ValidationLimits.MAX_TITLE_CHARS) {
                                            draft = draft.copy(title = it)
                                        }
                                    },
                                    label = { Text("Title") },
                                    placeholder = { Text("Enter album title...") },
                                    singleLine = true,
                                    shape = RoundedCornerShape(12.dp),
                                    modifier = Modifier.fillMaxWidth(),
                                )
                            }
                        }

                        ExposedDropdownMenuBox(
                            expanded = pickerExpanded,
                            onExpandedChange = { pickerExpanded = it },
                        ) {
                            val selectedArtistLabel = when {
                                draft.artistId.isEmpty() -> "No artist selected"
                                else -> artistsById[draft.artistId]?.artistName
                                    ?: "Unavailable artist (${draft.artistId})"
                            }
                            OutlinedTextField(
                                value = selectedArtistLabel,
                                onValueChange = {},
                                readOnly = true,
                                label = { Text("Artist (Optional)") },
                                trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded = pickerExpanded) },
                                shape = RoundedCornerShape(12.dp),
                                modifier = Modifier
                                    .menuAnchor(MenuAnchorType.PrimaryNotEditable)
                                    .fillMaxWidth(),
                            )
                            ExposedDropdownMenu(
                                expanded = pickerExpanded,
                                onDismissRequest = { pickerExpanded = false },
                            ) {
                                DropdownMenuItem(
                                    text = { Text("No artist selected") },
                                    onClick = {
                                        draft = draft.copy(artistId = "")
                                        pickerExpanded = false
                                    },
                                )
                                artists.forEach { artist ->
                                    DropdownMenuItem(
                                        text = { Text(artist.artistName) },
                                        onClick = {
                                            draft = draft.copy(artistId = artist.id)
                                            pickerExpanded = false
                                        },
                                    )
                                }
                            }
                        }

                        ImagePickerField(
                            label = "Image (Optional, JPG or PNG)",
                            value = draft.image,
                            onValueChange = { draft = draft.copy(image = it) },
                            onError = { msg -> feedback = true to msg },
                        )

                        OutlinedTextField(
                            value = draft.description,
                            onValueChange = {
                                if (it.length <= ValidationLimits.MAX_DESCRIPTION_CHARS) {
                                    draft = draft.copy(description = it)
                                }
                            },
                            label = { Text("Description") },
                            placeholder = { Text("Describe the album concept, tracklist ideas, mood...") },
                            supportingText = {
                                Text("${draft.description.length} / ${ValidationLimits.MAX_DESCRIPTION_CHARS} chars")
                            },
                            minLines = 6,
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier.fillMaxWidth(),
                        )

                        if (selectedAlbum != null && !isCreating) {
                            Text(
                                text = "Created ${formatTimestamp(selectedAlbum.createdAt)} • Updated ${formatTimestamp(selectedAlbum.updatedAt)}",
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                    }
                }
            }

            EditorFooterBar(
                entityName = "Album",
                isCreating = isCreating || selectedAlbum == null,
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
            if (showMobileEditor || (albums.isEmpty() && firestoreError == null)) {
                editorContent(true)
            } else {
                listContent()
            }
        }
    }
}
