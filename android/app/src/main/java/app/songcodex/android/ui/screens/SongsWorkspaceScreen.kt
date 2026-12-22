package app.songcodex.android.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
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
import androidx.compose.material.icons.automirrored.outlined.ListAlt
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.ContentCopy
import androidx.compose.material.icons.outlined.History
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material3.Button
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ExposedDropdownMenuBox
import androidx.compose.material3.ExposedDropdownMenuDefaults
import androidx.compose.material3.FilledTonalButton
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
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import app.songcodex.android.data.FirestoreRepository
import app.songcodex.android.model.Album
import app.songcodex.android.model.Artist
import app.songcodex.android.model.Song
import app.songcodex.android.model.SongInput
import app.songcodex.android.model.SongRevision
import app.songcodex.android.model.ValidationLimits
import app.songcodex.android.model.isValidImageInput
import app.songcodex.android.model.resolveSongDisplayImage
import app.songcodex.android.ui.components.EditorFooterBar
import app.songcodex.android.ui.components.FeedbackBanner
import app.songcodex.android.ui.components.FirestoreErrorCard
import app.songcodex.android.ui.components.ImagePickerField
import app.songcodex.android.ui.components.SongCodexImage
import app.songcodex.android.ui.theme.LocalSongCodexColors
import app.songcodex.android.util.formatTimestamp
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

@OptIn(ExperimentalMaterial3Api::class, ExperimentalLayoutApi::class)
@Composable
fun SongsWorkspaceScreen(
    userId: String,
    songs: List<Song>,
    artists: List<Artist>,
    albums: List<Album>,
    firestoreError: String?,
    onRetry: () -> Unit,
    firestoreRepository: FirestoreRepository,
) {
    val scope = rememberCoroutineScope()
    val clipboard = LocalClipboardManager.current
    val ext = LocalSongCodexColors.current

    val artistsById = remember(artists) { artists.associateBy { it.id } }
    val albumsById = remember(albums) { albums.associateBy { it.id } }

    var searchQuery by remember { mutableStateOf("") }
    var artistFilter by remember { mutableStateOf("all") }
    var albumFilter by remember { mutableStateOf("all") }
    var artistFilterExpanded by remember { mutableStateOf(false) }
    var albumFilterExpanded by remember { mutableStateOf(false) }

    var selectedSongId by remember { mutableStateOf<String?>(null) }
    var isCreating by remember { mutableStateOf(false) }
    var showMobileEditor by remember { mutableStateOf(false) }

    var draft by remember { mutableStateOf(SongInput()) }
    var artistPickerExpanded by remember { mutableStateOf(false) }
    var albumPickerExpanded by remember { mutableStateOf(false) }
    var saving by remember { mutableStateOf(false) }
    var deleting by remember { mutableStateOf(false) }
    var confirmDelete by remember { mutableStateOf(false) }
    var feedback by remember { mutableStateOf<Pair<Boolean, String>?>(null) }
    var copiedField by remember { mutableStateOf<String?>(null) }

    // Revisions state
    var revisions by remember { mutableStateOf<List<SongRevision>>(emptyList()) }
    var revisionsError by remember { mutableStateOf<String?>(null) }
    var revisionsOpen by remember { mutableStateOf(false) }
    var revisionsRetryToken by remember { mutableStateOf(0) }

    val filteredSongs = remember(songs, searchQuery, artistFilter, albumFilter, artistsById, albumsById) {
        val q = searchQuery.trim().lowercase()
        songs.filter { song ->
            val matchesArtist = when (artistFilter) {
                "all" -> true
                "unassigned" -> song.artistId.isEmpty()
                else -> song.artistId == artistFilter
            }
            if (!matchesArtist) return@filter false

            val matchesAlbum = when (albumFilter) {
                "all" -> true
                "unassigned" -> song.albumId.isEmpty()
                else -> song.albumId == albumFilter
            }
            if (!matchesAlbum) return@filter false

            if (q.isEmpty()) return@filter true
            val artistName = artistsById[song.artistId]?.artistName.orEmpty()
            val albumTitle = albumsById[song.albumId]?.title.orEmpty()
            song.title.lowercase().contains(q) ||
                song.description.lowercase().contains(q) ||
                song.styles.lowercase().contains(q) ||
                song.lyrics.lowercase().contains(q) ||
                artistName.lowercase().contains(q) ||
                albumTitle.lowercase().contains(q)
        }
    }

    val selectedSong = remember(songs, selectedSongId) {
        songs.firstOrNull { it.id == selectedSongId }
    }

    LaunchedEffect(filteredSongs, isCreating, selectedSongId) {
        if (!isCreating && (selectedSongId == null || filteredSongs.none { it.id == selectedSongId })) {
            selectedSongId = filteredSongs.firstOrNull()?.id
        }
    }

    LaunchedEffect(isCreating, selectedSong) {
        confirmDelete = false
        draft = if (isCreating || selectedSong == null) {
            SongInput()
        } else {
            SongInput(
                title = selectedSong.title,
                description = selectedSong.description,
                image = selectedSong.image,
                lyrics = selectedSong.lyrics,
                styles = selectedSong.styles,
                artistId = selectedSong.artistId,
                albumId = selectedSong.albumId,
            )
        }
    }

    LaunchedEffect(copiedField) {
        if (copiedField != null) {
            delay(2000)
            copiedField = null
        }
    }

    // Observe revisions for selected saved song
    LaunchedEffect(selectedSong?.id, isCreating, revisionsRetryToken) {
        val song = selectedSong
        if (song == null || isCreating) {
            revisions = emptyList()
            revisionsError = null
            revisionsOpen = false
            return@LaunchedEffect
        }
        firestoreRepository.observeSongRevisions(song.id, userId).collect { result ->
            result.onSuccess {
                revisions = it
                revisionsError = null
            }.onFailure { err ->
                revisionsError = err.message ?: "Failed to load revisions."
            }
        }
    }

    val isDirty = remember(draft, isCreating, selectedSong) {
        if (isCreating || selectedSong == null) {
            draft.title.isNotEmpty() ||
                draft.description.isNotEmpty() ||
                draft.image.isNotEmpty() ||
                draft.styles.isNotEmpty() ||
                draft.lyrics.isNotEmpty() ||
                draft.artistId.isNotEmpty() ||
                draft.albumId.isNotEmpty()
        } else {
            draft.title != selectedSong.title ||
                draft.description != selectedSong.description ||
                draft.image != selectedSong.image ||
                draft.styles != selectedSong.styles ||
                draft.lyrics != selectedSong.lyrics ||
                draft.artistId != selectedSong.artistId ||
                draft.albumId != selectedSong.albumId
        }
    }

    fun startNewSong() {
        isCreating = true
        selectedSongId = null
        confirmDelete = false
        feedback = null
        draft = SongInput()
        showMobileEditor = true
    }

    fun saveCurrent() {
        if (draft.title.trim().isEmpty()) {
            feedback = true to "Please enter a song title before saving."
            return
        }
        if (!isValidImageInput(draft.image)) {
            feedback = true to "Song image must be a valid http(s) URL or JPG/PNG image under 200KB."
            return
        }
        scope.launch {
            saving = true
            feedback = null
            try {
                if (isCreating || selectedSong == null) {
                    val id = firestoreRepository.createSong(userId, draft)
                    isCreating = false
                    selectedSongId = id
                    feedback = false to "Song created and synced."
                } else {
                    firestoreRepository.updateSong(selectedSong.id, draft)
                    val nextVersion = (revisions.maxOfOrNull { it.versionNumber } ?: 0) + 1
                    firestoreRepository.createSongRevision(
                        songId = selectedSong.id,
                        userId = userId,
                        input = draft,
                        versionNumber = nextVersion,
                        note = "Saved changes",
                    )
                    feedback = false to "Changes saved (Revision v$nextVersion recorded)."
                }
            } catch (err: Throwable) {
                feedback = true to (err.message ?: "Failed to save song.")
            } finally {
                saving = false
            }
        }
    }

    fun deleteCurrent() {
        val target = selectedSong ?: return
        scope.launch {
            deleting = true
            feedback = null
            try {
                firestoreRepository.deleteSong(target.id, userId)
                confirmDelete = false
                val remaining = songs.filter { it.id != target.id }
                selectedSongId = remaining.firstOrNull()?.id
                if (remaining.isEmpty()) isCreating = true
                showMobileEditor = false
                feedback = false to "Song deleted."
            } catch (err: Throwable) {
                feedback = true to (err.message ?: "Failed to delete song.")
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
                        Text("Songs", style = MaterialTheme.typography.titleLarge)
                        Text(
                            text = "${songs.size} ${if (songs.size == 1) "song" else "songs"} saved",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                    Button(onClick = ::startNewSong) {
                        Icon(Icons.Outlined.Add, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(4.dp))
                        Text("New Song")
                    }
                }

                TextField(
                    value = searchQuery,
                    onValueChange = { searchQuery = it },
                    placeholder = { Text("Search songs, styles, lyrics...") },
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

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    ExposedDropdownMenuBox(
                        expanded = artistFilterExpanded,
                        onExpandedChange = { artistFilterExpanded = it },
                        modifier = Modifier.weight(1f),
                    ) {
                        val artistFilterLabel = when (artistFilter) {
                            "all" -> "All Artists"
                            "unassigned" -> "No Artist"
                            else -> artistsById[artistFilter]?.artistName ?: "All Artists"
                        }
                        OutlinedTextField(
                            value = artistFilterLabel,
                            onValueChange = {},
                            readOnly = true,
                            singleLine = true,
                            label = { Text("Artist") },
                            trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded = artistFilterExpanded) },
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier
                                .menuAnchor(MenuAnchorType.PrimaryNotEditable)
                                .fillMaxWidth(),
                        )
                        ExposedDropdownMenu(
                            expanded = artistFilterExpanded,
                            onDismissRequest = { artistFilterExpanded = false },
                        ) {
                            DropdownMenuItem(
                                text = { Text("All Artists") },
                                onClick = {
                                    artistFilter = "all"
                                    artistFilterExpanded = false
                                },
                            )
                            DropdownMenuItem(
                                text = { Text("No Artist") },
                                onClick = {
                                    artistFilter = "unassigned"
                                    artistFilterExpanded = false
                                },
                            )
                            artists.forEach { artist ->
                                DropdownMenuItem(
                                    text = { Text(artist.artistName) },
                                    onClick = {
                                        artistFilter = artist.id
                                        artistFilterExpanded = false
                                    },
                                )
                            }
                        }
                    }

                    ExposedDropdownMenuBox(
                        expanded = albumFilterExpanded,
                        onExpandedChange = { albumFilterExpanded = it },
                        modifier = Modifier.weight(1f),
                    ) {
                        val albumFilterLabel = when (albumFilter) {
                            "all" -> "All Albums"
                            "unassigned" -> "No Album"
                            else -> albumsById[albumFilter]?.title ?: "All Albums"
                        }
                        OutlinedTextField(
                            value = albumFilterLabel,
                            onValueChange = {},
                            readOnly = true,
                            singleLine = true,
                            label = { Text("Album") },
                            trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded = albumFilterExpanded) },
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier
                                .menuAnchor(MenuAnchorType.PrimaryNotEditable)
                                .fillMaxWidth(),
                        )
                        ExposedDropdownMenu(
                            expanded = albumFilterExpanded,
                            onDismissRequest = { albumFilterExpanded = false },
                        ) {
                            DropdownMenuItem(
                                text = { Text("All Albums") },
                                onClick = {
                                    albumFilter = "all"
                                    albumFilterExpanded = false
                                },
                            )
                            DropdownMenuItem(
                                text = { Text("No Album") },
                                onClick = {
                                    albumFilter = "unassigned"
                                    albumFilterExpanded = false
                                },
                            )
                            albums.forEach { album ->
                                DropdownMenuItem(
                                    text = { Text(album.title) },
                                    onClick = {
                                        albumFilter = album.id
                                        albumFilterExpanded = false
                                    },
                                )
                            }
                        }
                    }
                }

                if (searchQuery.isNotBlank() || artistFilter != "all" || albumFilter != "all") {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text(
                            text = "Showing ${filteredSongs.size} of ${songs.size}",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                        TextButton(
                            onClick = {
                                searchQuery = ""
                                artistFilter = "all"
                                albumFilter = "all"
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
                        FirestoreErrorCard(error = err, collectionName = "songs", onRetry = onRetry)
                    }
                }

                if (filteredSongs.isEmpty()) {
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
                                    Icons.AutoMirrored.Outlined.ListAlt,
                                    contentDescription = null,
                                    tint = MaterialTheme.colorScheme.primary,
                                )
                                Text(
                                    text = if (songs.isEmpty()) "No songs yet" else "No matching songs",
                                    style = MaterialTheme.typography.titleSmall,
                                )
                            }
                        }
                    }
                } else {
                    items(filteredSongs, key = { it.id }) { song ->
                        val active = !isCreating && selectedSongId == song.id
                        val linkedArtist = artistsById[song.artistId]
                        val linkedAlbum = albumsById[song.albumId]
                        val displayImage = resolveSongDisplayImage(song.image, linkedArtist?.artistImage)
                        val subtitle = listOfNotNull(
                            linkedArtist?.artistName,
                            linkedAlbum?.title,
                        ).joinToString(" • ").ifEmpty { "Unassigned" }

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
                                    selectedSongId = song.id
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
                                    imageSource = displayImage,
                                    contentDescription = song.title,
                                    fallbackIcon = Icons.AutoMirrored.Outlined.ListAlt,
                                    modifier = Modifier.size(48.dp),
                                )
                                Column(modifier = Modifier.weight(1f)) {
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                    ) {
                                        Text(
                                            text = song.title,
                                            style = MaterialTheme.typography.titleSmall,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis,
                                            modifier = Modifier.weight(1f),
                                        )
                                        Text(
                                            text = formatTimestamp(song.updatedAt),
                                            style = MaterialTheme.typography.labelSmall,
                                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                                        )
                                    }
                                    Text(
                                        text = subtitle,
                                        style = MaterialTheme.typography.labelMedium,
                                        color = MaterialTheme.colorScheme.primary,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis,
                                    )
                                    if (song.styles.isNotBlank()) {
                                        Text(
                                            text = song.styles,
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
        val selectedArtist = artistsById[draft.artistId]
        val effectivePreviewImage = resolveSongDisplayImage(draft.image, selectedArtist?.artistImage)
        val usingArtistFallback = draft.image.trim().isEmpty() && !selectedArtist?.artistImage.isNullOrBlank()

        Column(modifier = Modifier.fillMaxSize()) {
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
                                text = if (isCreating || selectedSong == null) "New Song" else "Editing Song",
                                style = MaterialTheme.typography.labelMedium,
                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp),
                            )
                        }
                        if (isDirty) {
                            Text("• Unsaved", style = MaterialTheme.typography.labelMedium, color = ext.warning)
                        }
                    }

                    if (!isCreating && selectedSong != null) {
                        OutlinedButton(onClick = { revisionsOpen = true }) {
                            Icon(Icons.Outlined.History, contentDescription = null, modifier = Modifier.size(15.dp))
                            Spacer(Modifier.width(4.dp))
                            Text("Revisions (${revisions.size})")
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
                        Row(
                            horizontalArrangement = Arrangement.spacedBy(14.dp),
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Column(
                                horizontalAlignment = Alignment.CenterHorizontally,
                                verticalArrangement = Arrangement.spacedBy(6.dp),
                            ) {
                                SongCodexImage(
                                    imageSource = effectivePreviewImage,
                                    contentDescription = draft.title.ifBlank { "Song preview" },
                                    fallbackIcon = Icons.AutoMirrored.Outlined.ListAlt,
                                    modifier = Modifier.size(88.dp),
                                )
                                if (usingArtistFallback) {
                                    Surface(
                                        shape = CircleShape,
                                        color = MaterialTheme.colorScheme.secondaryContainer,
                                    ) {
                                        Text(
                                            "Artist image",
                                            style = MaterialTheme.typography.labelSmall,
                                            color = MaterialTheme.colorScheme.onSecondaryContainer,
                                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 2.dp),
                                        )
                                    }
                                }
                            }

                            OutlinedTextField(
                                value = draft.title,
                                onValueChange = {
                                    if (it.length <= ValidationLimits.MAX_TITLE_CHARS) {
                                        draft = draft.copy(title = it)
                                    }
                                },
                                label = { Text("Title") },
                                placeholder = { Text("Enter song title...") },
                                singleLine = true,
                                shape = RoundedCornerShape(12.dp),
                                modifier = Modifier.weight(1f),
                            )
                        }

                        // Artist & Album Pickers
                        ExposedDropdownMenuBox(
                            expanded = artistPickerExpanded,
                            onExpandedChange = { artistPickerExpanded = it },
                        ) {
                            val label = when {
                                draft.artistId.isEmpty() -> "No artist selected"
                                else -> selectedArtist?.artistName ?: "Unavailable artist (${draft.artistId})"
                            }
                            OutlinedTextField(
                                value = label,
                                onValueChange = {},
                                readOnly = true,
                                label = { Text("Artist (Optional)") },
                                trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded = artistPickerExpanded) },
                                shape = RoundedCornerShape(12.dp),
                                modifier = Modifier
                                    .menuAnchor(MenuAnchorType.PrimaryNotEditable)
                                    .fillMaxWidth(),
                            )
                            ExposedDropdownMenu(
                                expanded = artistPickerExpanded,
                                onDismissRequest = { artistPickerExpanded = false },
                            ) {
                                DropdownMenuItem(
                                    text = { Text("No artist selected") },
                                    onClick = {
                                        draft = draft.copy(artistId = "")
                                        artistPickerExpanded = false
                                    },
                                )
                                artists.forEach { artist ->
                                    DropdownMenuItem(
                                        text = { Text(artist.artistName) },
                                        onClick = {
                                            draft = draft.copy(artistId = artist.id)
                                            artistPickerExpanded = false
                                        },
                                    )
                                }
                            }
                        }

                        ExposedDropdownMenuBox(
                            expanded = albumPickerExpanded,
                            onExpandedChange = { albumPickerExpanded = it },
                        ) {
                            val selectedAlbum = albumsById[draft.albumId]
                            val label = when {
                                draft.albumId.isEmpty() -> "No album selected"
                                else -> selectedAlbum?.title ?: "Unavailable album (${draft.albumId})"
                            }
                            OutlinedTextField(
                                value = label,
                                onValueChange = {},
                                readOnly = true,
                                label = { Text("Album (Optional)") },
                                trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded = albumPickerExpanded) },
                                shape = RoundedCornerShape(12.dp),
                                modifier = Modifier
                                    .menuAnchor(MenuAnchorType.PrimaryNotEditable)
                                    .fillMaxWidth(),
                            )
                            ExposedDropdownMenu(
                                expanded = albumPickerExpanded,
                                onDismissRequest = { albumPickerExpanded = false },
                            ) {
                                DropdownMenuItem(
                                    text = { Text("No album selected") },
                                    onClick = {
                                        draft = draft.copy(albumId = "")
                                        albumPickerExpanded = false
                                    },
                                )
                                albums.forEach { album ->
                                    val albumArtist = artistsById[album.artistId]?.artistName
                                    val display = if (albumArtist != null) "${album.title} ($albumArtist)" else album.title
                                    DropdownMenuItem(
                                        text = { Text(display) },
                                        onClick = {
                                            draft = draft.copy(albumId = album.id)
                                            albumPickerExpanded = false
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
                            placeholder = { Text("Describe the song's concept, mood, or inspiration...") },
                            supportingText = {
                                Text("${draft.description.length} / ${ValidationLimits.MAX_DESCRIPTION_CHARS} chars")
                            },
                            minLines = 3,
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier.fillMaxWidth(),
                        )

                        // Styles + Copy button
                        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.End,
                            ) {
                                FilledTonalButton(
                                    enabled = draft.styles.isNotEmpty(),
                                    onClick = {
                                        clipboard.setText(AnnotatedString(draft.styles))
                                        copiedField = "styles"
                                        feedback = false to "Styles copied to clipboard."
                                    },
                                ) {
                                    Icon(
                                        imageVector = if (copiedField == "styles") Icons.Outlined.Check else Icons.Outlined.ContentCopy,
                                        contentDescription = null,
                                        modifier = Modifier.size(14.dp),
                                    )
                                    Spacer(Modifier.width(4.dp))
                                    Text(if (copiedField == "styles") "Copied Styles" else "Copy Styles")
                                }
                            }
                            OutlinedTextField(
                                value = draft.styles,
                                onValueChange = {
                                    if (it.length <= ValidationLimits.MAX_STYLES_CHARS) {
                                        draft = draft.copy(styles = it)
                                    }
                                },
                                label = { Text("Styles") },
                                placeholder = { Text("e.g. Indie Folk, Acoustic Guitar, 92 BPM, Warm harmonies...") },
                                supportingText = {
                                    Text("${draft.styles.length} / ${ValidationLimits.MAX_STYLES_CHARS} chars")
                                },
                                minLines = 3,
                                shape = RoundedCornerShape(12.dp),
                                modifier = Modifier.fillMaxWidth(),
                            )
                        }

                        // Lyrics + Copy button
                        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.End,
                            ) {
                                FilledTonalButton(
                                    enabled = draft.lyrics.isNotEmpty(),
                                    onClick = {
                                        clipboard.setText(AnnotatedString(draft.lyrics))
                                        copiedField = "lyrics"
                                        feedback = false to "Lyrics copied to clipboard."
                                    },
                                ) {
                                    Icon(
                                        imageVector = if (copiedField == "lyrics") Icons.Outlined.Check else Icons.Outlined.ContentCopy,
                                        contentDescription = null,
                                        modifier = Modifier.size(14.dp),
                                    )
                                    Spacer(Modifier.width(4.dp))
                                    Text(if (copiedField == "lyrics") "Copied Lyrics" else "Copy Lyrics")
                                }
                            }
                            OutlinedTextField(
                                value = draft.lyrics,
                                onValueChange = {
                                    if (it.length <= ValidationLimits.MAX_LYRICS_CHARS) {
                                        draft = draft.copy(lyrics = it)
                                    }
                                },
                                label = { Text("Lyrics") },
                                placeholder = { Text("[Verse 1]\nWrite your lyrics, sections, and vocal phrasing...") },
                                supportingText = {
                                    Text("${draft.lyrics.length} / ${ValidationLimits.MAX_LYRICS_CHARS} chars")
                                },
                                minLines = 10,
                                shape = RoundedCornerShape(12.dp),
                                modifier = Modifier.fillMaxWidth(),
                            )
                        }

                        if (selectedSong != null && !isCreating) {
                            Text(
                                text = "Created ${formatTimestamp(selectedSong.createdAt)} • Updated ${formatTimestamp(selectedSong.updatedAt)}",
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                    }
                }
            }

            EditorFooterBar(
                entityName = "Song",
                isCreating = isCreating || selectedSong == null,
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
            if (showMobileEditor || (songs.isEmpty() && firestoreError == null)) {
                editorContent(true)
            } else {
                listContent()
            }
        }
    }

    if (revisionsOpen && selectedSong != null && !isCreating) {
        SongRevisionsDialog(
            songTitle = draft.title.ifBlank { selectedSong.title },
            currentDraft = draft,
            revisions = revisions,
            error = revisionsError,
            onRetry = { revisionsRetryToken += 1 },
            onDismiss = { revisionsOpen = false },
            onRestoreRevision = { rev ->
                draft = rev.toSongInput()
                revisionsOpen = false
                feedback = false to "Loaded revision v${rev.versionNumber} into editor. Tap Save Changes to keep it."
            },
            onDeleteRevision = { revisionId ->
                firestoreRepository.deleteSongRevision(selectedSong.id, revisionId)
            },
            artistsById = artistsById,
            albumsById = albumsById,
        )
    }
}
