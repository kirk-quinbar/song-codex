package app.songcodex.android

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.background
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
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ListAlt
import androidx.compose.material.icons.automirrored.outlined.Logout
import androidx.compose.material.icons.outlined.Album
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.DarkMode
import androidx.compose.material.icons.outlined.Email
import androidx.compose.material.icons.outlined.Group
import androidx.compose.material.icons.outlined.Home
import androidx.compose.material.icons.outlined.LightMode
import androidx.compose.material.icons.outlined.Lightbulb
import androidx.compose.material.icons.outlined.Menu
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.material3.DrawerValue
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalDrawerSheet
import androidx.compose.material3.ModalNavigationDrawer
import androidx.compose.material3.NavigationDrawerItem
import androidx.compose.material3.NavigationDrawerItemDefaults
import androidx.compose.material3.PermanentDrawerSheet
import androidx.compose.material3.PermanentNavigationDrawer
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.material3.rememberDrawerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.unit.dp
import app.songcodex.android.data.AuthRepository
import app.songcodex.android.data.FirestoreRepository
import app.songcodex.android.data.ThemePreferences
import app.songcodex.android.model.Album
import app.songcodex.android.model.Artist
import app.songcodex.android.model.Idea
import app.songcodex.android.model.Song
import app.songcodex.android.ui.components.BetaBadgeCard
import app.songcodex.android.ui.components.BetaTag
import app.songcodex.android.ui.components.SiteFooter
import app.songcodex.android.ui.components.SongCodexLogo
import app.songcodex.android.ui.screens.AlbumsWorkspaceScreen
import app.songcodex.android.ui.screens.ArtistsWorkspaceScreen
import app.songcodex.android.ui.screens.AuthScreen
import app.songcodex.android.ui.screens.ContactScreen
import app.songcodex.android.ui.screens.HomeScreen
import app.songcodex.android.ui.screens.IdeasWorkspaceScreen
import app.songcodex.android.ui.screens.LandingScreen
import app.songcodex.android.ui.screens.SettingsScreen
import app.songcodex.android.ui.screens.SongsWorkspaceScreen
import app.songcodex.android.ui.screens.StudioDestination
import app.songcodex.android.ui.theme.SongCodexTheme
import coil.compose.AsyncImage
import kotlinx.coroutines.launch

private enum class TopLevelRoute {
    LANDING,
    LOGIN,
    STUDIO,
}

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()

        val themePreferences = ThemePreferences(applicationContext)
        val authRepository = AuthRepository()
        val firestoreRepository = FirestoreRepository()

        setContent {
            val isDarkTheme by themePreferences.isDarkMode.collectAsState(initial = true)
            val scope = rememberCoroutineScope()

            SongCodexTheme(darkTheme = isDarkTheme) {
                SongCodexRoot(
                    authRepository = authRepository,
                    firestoreRepository = firestoreRepository,
                    isDarkTheme = isDarkTheme,
                    onSetDarkTheme = { dark -> scope.launch { themePreferences.setDarkMode(dark) } },
                )
            }
        }
    }
}

@Composable
private fun SongCodexRoot(
    authRepository: AuthRepository,
    firestoreRepository: FirestoreRepository,
    isDarkTheme: Boolean,
    onSetDarkTheme: (Boolean) -> Unit,
) {
    val currentUser by authRepository.authState.collectAsState(initial = authRepository.currentUser)

    // Landing page is the default route whether authenticated or not.
    var topRoute by rememberSaveable { mutableStateOf(TopLevelRoute.LANDING) }
    var activeDestination by rememberSaveable { mutableStateOf(StudioDestination.HOME) }
    var wasSignedOut by remember { mutableStateOf(currentUser == null) }

    LaunchedEffect(currentUser) {
        val user = currentUser
        if (user == null) {
            wasSignedOut = true
            if (topRoute == TopLevelRoute.STUDIO) {
                topRoute = TopLevelRoute.LANDING
            }
        } else {
            if (wasSignedOut || topRoute == TopLevelRoute.LOGIN) {
                wasSignedOut = false
                activeDestination = StudioDestination.HOME
                topRoute = TopLevelRoute.STUDIO
            }
        }
    }

    when (topRoute) {
        TopLevelRoute.LANDING -> {
            LandingScreen(
                isAuthenticated = currentUser != null,
                userLabel = currentUser?.displayName?.takeIf { it.isNotBlank() } ?: currentUser?.email,
                isDarkTheme = isDarkTheme,
                onToggleTheme = { onSetDarkTheme(!isDarkTheme) },
                onGoToLogin = { topRoute = TopLevelRoute.LOGIN },
                onGoToStudio = {
                    activeDestination = StudioDestination.HOME
                    topRoute = TopLevelRoute.STUDIO
                },
                onSwitchAccount = {
                    authRepository.signOut()
                    topRoute = TopLevelRoute.LOGIN
                },
            )
        }

        TopLevelRoute.LOGIN -> {
            AuthScreen(
                authRepository = authRepository,
                isDarkTheme = isDarkTheme,
                onToggleTheme = { onSetDarkTheme(!isDarkTheme) },
                onBackToLanding = { topRoute = TopLevelRoute.LANDING },
            )
        }

        TopLevelRoute.STUDIO -> {
            val user = currentUser
            if (user == null) {
                LandingScreen(
                    isAuthenticated = false,
                    userLabel = null,
                    isDarkTheme = isDarkTheme,
                    onToggleTheme = { onSetDarkTheme(!isDarkTheme) },
                    onGoToLogin = { topRoute = TopLevelRoute.LOGIN },
                    onGoToStudio = { topRoute = TopLevelRoute.LOGIN },
                    onSwitchAccount = { topRoute = TopLevelRoute.LOGIN },
                )
            } else {
                StudioShell(
                    userId = user.uid,
                    userDisplayName = user.displayName.orEmpty(),
                    userEmail = user.email.orEmpty(),
                    userPhotoUrl = user.photoUrl?.toString(),
                    activeDestination = activeDestination,
                    onSelectDestination = { activeDestination = it },
                    onGoToLanding = { topRoute = TopLevelRoute.LANDING },
                    isDarkTheme = isDarkTheme,
                    onSetDarkTheme = onSetDarkTheme,
                    onSignOut = {
                        authRepository.signOut()
                        topRoute = TopLevelRoute.LANDING
                    },
                    authRepository = authRepository,
                    firestoreRepository = firestoreRepository,
                )
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun StudioShell(
    userId: String,
    userDisplayName: String,
    userEmail: String,
    userPhotoUrl: String?,
    activeDestination: StudioDestination,
    onSelectDestination: (StudioDestination) -> Unit,
    onGoToLanding: () -> Unit,
    isDarkTheme: Boolean,
    onSetDarkTheme: (Boolean) -> Unit,
    onSignOut: () -> Unit,
    authRepository: AuthRepository,
    firestoreRepository: FirestoreRepository,
) {
    val scope = rememberCoroutineScope()
    val drawerState = rememberDrawerState(DrawerValue.Closed)

    var ideas by remember { mutableStateOf<List<Idea>>(emptyList()) }
    var ideasError by remember { mutableStateOf<String?>(null) }
    var ideasRetry by remember { mutableStateOf(0) }

    var artists by remember { mutableStateOf<List<Artist>>(emptyList()) }
    var artistsError by remember { mutableStateOf<String?>(null) }
    var artistsRetry by remember { mutableStateOf(0) }

    var albums by remember { mutableStateOf<List<Album>>(emptyList()) }
    var albumsError by remember { mutableStateOf<String?>(null) }
    var albumsRetry by remember { mutableStateOf(0) }

    var songs by remember { mutableStateOf<List<Song>>(emptyList()) }
    var songsError by remember { mutableStateOf<String?>(null) }
    var songsRetry by remember { mutableStateOf(0) }

    LaunchedEffect(userId, ideasRetry) {
        firestoreRepository.observeIdeas(userId).collect { res ->
            res.onSuccess {
                ideas = it
                ideasError = null
            }.onFailure { ideasError = it.message ?: "Failed to load ideas." }
        }
    }

    LaunchedEffect(userId, artistsRetry) {
        firestoreRepository.observeArtists(userId).collect { res ->
            res.onSuccess {
                artists = it
                artistsError = null
            }.onFailure { artistsError = it.message ?: "Failed to load artists." }
        }
    }

    LaunchedEffect(userId, albumsRetry) {
        firestoreRepository.observeAlbums(userId).collect { res ->
            res.onSuccess {
                albums = it
                albumsError = null
            }.onFailure { albumsError = it.message ?: "Failed to load albums." }
        }
    }

    LaunchedEffect(userId, songsRetry) {
        firestoreRepository.observeSongs(userId).collect { res ->
            res.onSuccess {
                songs = it
                songsError = null
            }.onFailure { songsError = it.message ?: "Failed to load songs." }
        }
    }

    val activeIdeaCount = remember(ideas) { ideas.count { !it.archived } }
    val archivedIdeaCount = remember(ideas) { ideas.count { it.archived } }

    val drawerBody: @Composable (closeDrawer: () -> Unit) -> Unit = { closeDrawer ->
        StudioDrawerContent(
            activeDestination = activeDestination,
            activeIdeaCount = activeIdeaCount,
            artistCount = artists.size,
            albumCount = albums.size,
            songCount = songs.size,
            userDisplayName = userDisplayName,
            userEmail = userEmail,
            userPhotoUrl = userPhotoUrl,
            isDarkTheme = isDarkTheme,
            onToggleTheme = { onSetDarkTheme(!isDarkTheme) },
            onSelectDestination = { dest ->
                onSelectDestination(dest)
                closeDrawer()
            },
            onGoToLanding = {
                closeDrawer()
                onGoToLanding()
            },
            onSignOut = {
                closeDrawer()
                onSignOut()
            },
        )
    }

    val scaffoldContent: @Composable (showMenuButton: Boolean) -> Unit = { showMenuButton ->
        Scaffold(
            containerColor = MaterialTheme.colorScheme.surface,
            topBar = {
                TopAppBar(
                    colors = TopAppBarDefaults.topAppBarColors(
                        containerColor = MaterialTheme.colorScheme.surfaceContainerLow,
                    ),
                    navigationIcon = {
                        if (showMenuButton) {
                            IconButton(onClick = { scope.launch { drawerState.open() } }) {
                                Icon(Icons.Outlined.Menu, contentDescription = "Open menu")
                            }
                        }
                    },
                    title = {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            Text(
                                text = when (activeDestination) {
                                    StudioDestination.HOME -> "SongCodex"
                                    StudioDestination.IDEAS -> "Ideas"
                                    StudioDestination.ARTISTS -> "Artists"
                                    StudioDestination.ALBUMS -> "Albums"
                                    StudioDestination.SONGS -> "Songs"
                                    StudioDestination.SETTINGS -> "Settings"
                                    StudioDestination.CONTACT -> "Contact Us"
                                },
                                style = MaterialTheme.typography.titleMedium,
                            )
                            BetaTag()
                        }
                    },
                    actions = {
                        IconButton(onClick = { onSetDarkTheme(!isDarkTheme) }) {
                            Icon(
                                imageVector = if (isDarkTheme) Icons.Outlined.LightMode else Icons.Outlined.DarkMode,
                                contentDescription = "Toggle theme",
                                tint = MaterialTheme.colorScheme.primary,
                            )
                        }
                    },
                )
            },
            bottomBar = { SiteFooter() },
        ) { innerPadding ->
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(innerPadding)
            ) {
                when (activeDestination) {
                    StudioDestination.HOME -> HomeScreen(
                        activeIdeaCount = activeIdeaCount,
                        archivedIdeaCount = archivedIdeaCount,
                        artistCount = artists.size,
                        albumCount = albums.size,
                        songCount = songs.size,
                        onNavigate = onSelectDestination,
                    )

                    StudioDestination.IDEAS -> IdeasWorkspaceScreen(
                        userId = userId,
                        ideas = ideas,
                        firestoreError = ideasError,
                        onRetry = { ideasRetry += 1 },
                        firestoreRepository = firestoreRepository,
                    )

                    StudioDestination.ARTISTS -> ArtistsWorkspaceScreen(
                        userId = userId,
                        artists = artists,
                        firestoreError = artistsError,
                        onRetry = { artistsRetry += 1 },
                        firestoreRepository = firestoreRepository,
                    )

                    StudioDestination.ALBUMS -> AlbumsWorkspaceScreen(
                        userId = userId,
                        albums = albums,
                        artists = artists,
                        firestoreError = albumsError,
                        onRetry = { albumsRetry += 1 },
                        firestoreRepository = firestoreRepository,
                    )

                    StudioDestination.SONGS -> SongsWorkspaceScreen(
                        userId = userId,
                        songs = songs,
                        artists = artists,
                        albums = albums,
                        firestoreError = songsError,
                        onRetry = { songsRetry += 1 },
                        firestoreRepository = firestoreRepository,
                    )

                    StudioDestination.SETTINGS -> SettingsScreen(
                        authRepository = authRepository,
                        userDisplayName = userDisplayName,
                        userEmail = userEmail,
                        isDarkTheme = isDarkTheme,
                        onSetDarkTheme = onSetDarkTheme,
                        onSignOut = onSignOut,
                    )

                    StudioDestination.CONTACT -> ContactScreen(
                        userId = userId,
                        defaultName = userDisplayName,
                        defaultEmail = userEmail,
                        firestoreRepository = firestoreRepository,
                    )
                }
            }
        }
    }

    BoxWithConstraints(modifier = Modifier.fillMaxSize()) {
        if (maxWidth >= 840.dp) {
            PermanentNavigationDrawer(
                drawerContent = {
                    PermanentDrawerSheet(
                        modifier = Modifier.width(280.dp),
                        drawerContainerColor = MaterialTheme.colorScheme.surfaceContainerLow,
                    ) {
                        drawerBody {}
                    }
                },
            ) {
                scaffoldContent(false)
            }
        } else {
            ModalNavigationDrawer(
                drawerState = drawerState,
                drawerContent = {
                    ModalDrawerSheet(
                        modifier = Modifier.width(296.dp),
                        drawerContainerColor = MaterialTheme.colorScheme.surfaceContainerLow,
                    ) {
                        drawerBody { scope.launch { drawerState.close() } }
                    }
                },
            ) {
                scaffoldContent(true)
            }
        }
    }
}

@Composable
private fun StudioDrawerContent(
    activeDestination: StudioDestination,
    activeIdeaCount: Int,
    artistCount: Int,
    albumCount: Int,
    songCount: Int,
    userDisplayName: String,
    userEmail: String,
    userPhotoUrl: String?,
    isDarkTheme: Boolean,
    onToggleTheme: () -> Unit,
    onSelectDestination: (StudioDestination) -> Unit,
    onGoToLanding: () -> Unit,
    onSignOut: () -> Unit,
) {
    val initials = (userDisplayName.ifBlank { userEmail }.ifBlank { "U" })
        .split(" ", "@")
        .filter { it.isNotBlank() }
        .take(2)
        .joinToString("") { it.first().uppercaseChar().toString() }

    Column(
        modifier = Modifier
            .fillMaxHeight()
            .verticalScroll(rememberScrollState())
            .padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(4.dp),
    ) {
        // Brand Header (clickable to revisit public Landing screen)
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(10.dp),
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(16.dp))
                .clickable(onClick = onGoToLanding)
                .padding(horizontal = 8.dp, vertical = 10.dp),
        ) {
            Surface(
                shape = RoundedCornerShape(14.dp),
                color = MaterialTheme.colorScheme.primary,
                modifier = Modifier.size(40.dp),
            ) {
                Box(contentAlignment = Alignment.Center) {
                    SongCodexLogo(size = 24.dp)
                }
            }
            Column {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    Text("SongCodex", style = MaterialTheme.typography.titleMedium)
                    BetaTag()
                }
                Text(
                    text = "Songwriting Studio",
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }

        HorizontalDivider(
            modifier = Modifier.padding(vertical = 4.dp),
            color = MaterialTheme.colorScheme.outlineVariant,
        )

        DrawerNavItem(
            label = "Home",
            icon = Icons.Outlined.Home,
            selected = activeDestination == StudioDestination.HOME,
            badgeText = null,
            onClick = { onSelectDestination(StudioDestination.HOME) },
        )

        HorizontalDivider(
            modifier = Modifier.padding(horizontal = 8.dp, vertical = 6.dp),
            color = MaterialTheme.colorScheme.outlineVariant,
        )

        Text(
            text = "WORKSPACES",
            style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.padding(horizontal = 16.dp, vertical = 4.dp),
        )

        DrawerNavItem(
            label = "Ideas",
            icon = Icons.Outlined.Lightbulb,
            selected = activeDestination == StudioDestination.IDEAS,
            badgeText = activeIdeaCount.toString(),
            onClick = { onSelectDestination(StudioDestination.IDEAS) },
        )
        DrawerNavItem(
            label = "Artists",
            icon = Icons.Outlined.Group,
            selected = activeDestination == StudioDestination.ARTISTS,
            badgeText = artistCount.toString(),
            onClick = { onSelectDestination(StudioDestination.ARTISTS) },
        )
        DrawerNavItem(
            label = "Albums",
            icon = Icons.Outlined.Album,
            selected = activeDestination == StudioDestination.ALBUMS,
            badgeText = albumCount.toString(),
            onClick = { onSelectDestination(StudioDestination.ALBUMS) },
        )
        DrawerNavItem(
            label = "Songs",
            icon = Icons.AutoMirrored.Outlined.ListAlt,
            selected = activeDestination == StudioDestination.SONGS,
            badgeText = songCount.toString(),
            onClick = { onSelectDestination(StudioDestination.SONGS) },
        )

        Spacer(Modifier.weight(1f))
        HorizontalDivider(
            modifier = Modifier.padding(vertical = 8.dp),
            color = MaterialTheme.colorScheme.outlineVariant,
        )

        BetaBadgeCard(
            onClick = { onSelectDestination(StudioDestination.CONTACT) },
            modifier = Modifier.padding(bottom = 6.dp),
        )

        // Material 3 Mode Selector Switch
        Surface(
            shape = CircleShape,
            color = MaterialTheme.colorScheme.surfaceContainer,
            modifier = Modifier
                .fillMaxWidth()
                .padding(bottom = 4.dp)
                .clickable(onClick = onToggleTheme),
        ) {
            Row(
                modifier = Modifier.padding(horizontal = 14.dp, vertical = 6.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    Icon(
                        imageVector = if (isDarkTheme) Icons.Outlined.DarkMode else Icons.Outlined.LightMode,
                        contentDescription = null,
                        tint = MaterialTheme.colorScheme.primary,
                        modifier = Modifier.size(18.dp),
                    )
                    Text(
                        text = if (isDarkTheme) "Dark Mode" else "Light Mode",
                        style = MaterialTheme.typography.labelLarge,
                    )
                }
                Switch(
                    checked = isDarkTheme,
                    onCheckedChange = { onToggleTheme() },
                    thumbContent = if (isDarkTheme) {
                        {
                            Icon(
                                Icons.Outlined.Check,
                                contentDescription = null,
                                modifier = Modifier.size(SwitchDefaults.IconSize),
                            )
                        }
                    } else null,
                )
            }
        }

        DrawerNavItem(
            label = "Settings",
            icon = Icons.Outlined.Settings,
            selected = activeDestination == StudioDestination.SETTINGS,
            badgeText = null,
            onClick = { onSelectDestination(StudioDestination.SETTINGS) },
        )
        DrawerNavItem(
            label = "Contact Us",
            icon = Icons.Outlined.Email,
            selected = activeDestination == StudioDestination.CONTACT,
            badgeText = null,
            onClick = { onSelectDestination(StudioDestination.CONTACT) },
        )

        Spacer(Modifier.height(6.dp))

        // User Card
        Surface(
            shape = RoundedCornerShape(16.dp),
            color = MaterialTheme.colorScheme.surfaceContainerHigh,
            modifier = Modifier.fillMaxWidth(),
        ) {
            Row(
                modifier = Modifier.padding(10.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                if (!userPhotoUrl.isNullOrBlank()) {
                    AsyncImage(
                        model = userPhotoUrl,
                        contentDescription = "User avatar",
                        modifier = Modifier
                            .size(36.dp)
                            .clip(CircleShape),
                    )
                } else {
                    Box(
                        modifier = Modifier
                            .size(36.dp)
                            .clip(CircleShape)
                            .background(MaterialTheme.colorScheme.primary),
                        contentAlignment = Alignment.Center,
                    ) {
                        Text(
                            text = initials,
                            style = MaterialTheme.typography.labelMedium,
                            color = MaterialTheme.colorScheme.onPrimary,
                        )
                    }
                }
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = userDisplayName.ifBlank { "Songwriter" },
                        style = MaterialTheme.typography.labelLarge,
                        maxLines = 1,
                    )
                    Text(
                        text = userEmail,
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        maxLines = 1,
                    )
                }
                IconButton(onClick = onSignOut) {
                    Icon(
                        Icons.AutoMirrored.Outlined.Logout,
                        contentDescription = "Sign out",
                        tint = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }
        }
    }
}

@Composable
private fun DrawerNavItem(
    label: String,
    icon: ImageVector,
    selected: Boolean,
    badgeText: String?,
    onClick: () -> Unit,
) {
    NavigationDrawerItem(
        label = { Text(label) },
        selected = selected,
        onClick = onClick,
        icon = { Icon(icon, contentDescription = null) },
        badge = badgeText?.let { count -> { Text(count) } },
        colors = NavigationDrawerItemDefaults.colors(
            selectedContainerColor = MaterialTheme.colorScheme.primaryContainer,
            selectedIconColor = MaterialTheme.colorScheme.onPrimaryContainer,
            selectedTextColor = MaterialTheme.colorScheme.onPrimaryContainer,
            selectedBadgeColor = MaterialTheme.colorScheme.onPrimaryContainer,
        ),
        modifier = Modifier.height(48.dp),
    )
}
