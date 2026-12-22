package app.songcodex.android.ui.screens

import androidx.annotation.DrawableRes
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowForward
import androidx.compose.material.icons.automirrored.outlined.ListAlt
import androidx.compose.material.icons.automirrored.outlined.Login
import androidx.compose.material.icons.outlined.Album
import androidx.compose.material.icons.outlined.AutoAwesome
import androidx.compose.material.icons.outlined.ChevronLeft
import androidx.compose.material.icons.outlined.ChevronRight
import androidx.compose.material.icons.outlined.ContentCopy
import androidx.compose.material.icons.outlined.DarkMode
import androidx.compose.material.icons.outlined.Group
import androidx.compose.material.icons.outlined.History
import androidx.compose.material.icons.outlined.LightMode
import androidx.compose.material.icons.outlined.Lightbulb
import androidx.compose.material.icons.outlined.Pause
import androidx.compose.material.icons.outlined.PlayArrow
import androidx.compose.material.icons.outlined.Shield
import androidx.compose.material3.Button
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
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
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import app.songcodex.android.R
import app.songcodex.android.ui.components.BetaBadgeCard
import app.songcodex.android.ui.components.BetaTag
import app.songcodex.android.ui.components.SiteFooter
import app.songcodex.android.ui.components.SongCodexLogo
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

private data class WorkspaceBannerSlide(
    val title: String,
    val eyebrow: String,
    val headline: String,
    val description: String,
    @DrawableRes val imageRes: Int,
    val icon: ImageVector,
    val highlights: List<String>,
)

private val BANNER_SLIDES = listOf(
    WorkspaceBannerSlide(
        title = "Ideas",
        eyebrow = "Workspace 01 • Capture Sparks",
        headline = "Never lose a lyric, riff, or late-night hook.",
        description = "Keep raw creative sparks focused with fast Title and Details notes. Archive ideas once they evolve into full tracks and restore them anytime.",
        imageRes = R.drawable.ideas_banner,
        icon = Icons.Outlined.Lightbulb,
        highlights = listOf("Title & Details editor", "Archive & restore", "Cloud sync"),
    ),
    WorkspaceBannerSlide(
        title = "Artists",
        eyebrow = "Workspace 02 • Manage Collaborators",
        headline = "Build profiles for every solo project and band.",
        description = "Track artist identities, optional JPG or PNG imagery, and full multi-member lineups with member names and creative titles or roles.",
        imageRes = R.drawable.artists_banner,
        icon = Icons.Outlined.Group,
        highlights = listOf("Multi-member rosters", "Role & title tracking", "Optional artwork"),
    ),
    WorkspaceBannerSlide(
        title = "Albums",
        eyebrow = "Workspace 03 • Curate Releases",
        headline = "Shape EPs, LPs, and thematic collections.",
        description = "Organize upcoming releases with titles, descriptions, optional cover art, and optional artist links—plus instant filtering across your catalog.",
        imageRes = R.drawable.albums_banner,
        icon = Icons.Outlined.Album,
        highlights = listOf("Cover art & notes", "Optional artist link", "Filter by artist"),
    ),
    WorkspaceBannerSlide(
        title = "Songs",
        eyebrow = "Workspace 04 • Craft & Version Tracks",
        headline = "Write lyrics and production styles with full history.",
        description = "Compose descriptions, detailed style prompts, and lyrics with one-click clipboard copy, artist/album filters, and automatic saved revisions.",
        imageRes = R.drawable.songs_banner,
        icon = Icons.AutoMirrored.Outlined.ListAlt,
        highlights = listOf("Styles & Lyrics copy", "Auto revision history", "Artist & album filters"),
    ),
)

@OptIn(ExperimentalMaterial3Api::class, ExperimentalLayoutApi::class)
@Composable
fun LandingScreen(
    isAuthenticated: Boolean,
    userLabel: String?,
    isDarkTheme: Boolean,
    onToggleTheme: () -> Unit,
    onGoToLogin: () -> Unit,
    onGoToStudio: () -> Unit,
    onSwitchAccount: () -> Unit,
) {
    val pagerState = rememberPagerState(pageCount = { BANNER_SLIDES.size })
    val scope = rememberCoroutineScope()
    var isAutoPlaying by remember { mutableStateOf(true) }

    LaunchedEffect(isAutoPlaying, pagerState.currentPage) {
        if (!isAutoPlaying) return@LaunchedEffect
        delay(6000)
        val next = (pagerState.currentPage + 1) % BANNER_SLIDES.size
        pagerState.animateScrollToPage(next)
    }

    Scaffold(
        containerColor = MaterialTheme.colorScheme.surface,
        topBar = {
            TopAppBar(
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = MaterialTheme.colorScheme.surfaceContainerLow,
                ),
                title = {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        Surface(
                            shape = RoundedCornerShape(12.dp),
                            color = MaterialTheme.colorScheme.primary,
                            modifier = Modifier.size(36.dp),
                        ) {
                            Box(contentAlignment = Alignment.Center) {
                                SongCodexLogo(size = 22.dp)
                            }
                        }
                        Column {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(6.dp),
                            ) {
                                Text(
                                    text = "SongCodex",
                                    style = MaterialTheme.typography.titleMedium,
                                )
                                BetaTag()
                            }
                            Text(
                                text = "Songwriting Studio",
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                    }
                },
                actions = {
                    IconButton(onClick = onToggleTheme) {
                        Icon(
                            imageVector = if (isDarkTheme) Icons.Outlined.LightMode else Icons.Outlined.DarkMode,
                            contentDescription = "Toggle theme",
                            tint = MaterialTheme.colorScheme.primary,
                        )
                    }
                    if (isAuthenticated) {
                        Button(
                            onClick = onGoToStudio,
                            contentPadding = PaddingValues(horizontal = 14.dp, vertical = 8.dp),
                            modifier = Modifier.padding(end = 8.dp),
                        ) {
                            Text("Open Studio")
                        }
                    } else {
                        Button(
                            onClick = onGoToLogin,
                            contentPadding = PaddingValues(horizontal = 14.dp, vertical = 8.dp),
                            modifier = Modifier.padding(end = 8.dp),
                        ) {
                            Icon(
                                Icons.AutoMirrored.Outlined.Login,
                                contentDescription = null,
                                modifier = Modifier.size(16.dp),
                            )
                            Spacer(Modifier.width(6.dp))
                            Text("Log In")
                        }
                    }
                },
            )
        },
        bottomBar = { SiteFooter() },
    ) { innerPadding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 16.dp, vertical = 20.dp),
            verticalArrangement = Arrangement.spacedBy(24.dp),
        ) {
            // Hero Section
            Column(
                modifier = Modifier.fillMaxWidth(),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                Surface(
                    shape = CircleShape,
                    color = MaterialTheme.colorScheme.secondaryContainer,
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 14.dp, vertical = 6.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        Icon(
                            Icons.Outlined.AutoAwesome,
                            contentDescription = null,
                            tint = MaterialTheme.colorScheme.onSecondaryContainer,
                            modifier = Modifier.size(15.dp),
                        )
                        Text(
                            text = "SongCodex — Songwriting Studio",
                            style = MaterialTheme.typography.labelMedium,
                            color = MaterialTheme.colorScheme.onSecondaryContainer,
                        )
                    }
                }

                Text(
                    text = "Capture, organize, and compose your entire songwriting catalog.",
                    style = MaterialTheme.typography.headlineMedium,
                    textAlign = TextAlign.Center,
                    color = MaterialTheme.colorScheme.onSurface,
                )

                Text(
                    text = "SongCodex brings every stage of songwriting into one calm, cloud-synced workspace. Jot down raw ideas, manage artists and band members, curate albums, and craft songs with styles, lyrics, and automatic version history.",
                    style = MaterialTheme.typography.bodyMedium,
                    textAlign = TextAlign.Center,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )

                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(10.dp, Alignment.CenterHorizontally),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    if (isAuthenticated) {
                        Button(onClick = onGoToStudio) {
                            Text(if (!userLabel.isNullOrBlank()) "Enter Studio ($userLabel)" else "Enter Studio")
                            Spacer(Modifier.width(6.dp))
                            Icon(
                                Icons.AutoMirrored.Outlined.ArrowForward,
                                contentDescription = null,
                                modifier = Modifier.size(16.dp),
                            )
                        }
                        OutlinedButton(onClick = onSwitchAccount) {
                            Icon(
                                Icons.AutoMirrored.Outlined.Login,
                                contentDescription = null,
                                modifier = Modifier.size(16.dp),
                            )
                            Spacer(Modifier.width(6.dp))
                            Text("Go to Login Page")
                        }
                    } else {
                        Button(onClick = onGoToLogin) {
                            Icon(
                                Icons.AutoMirrored.Outlined.Login,
                                contentDescription = null,
                                modifier = Modifier.size(16.dp),
                            )
                            Spacer(Modifier.width(6.dp))
                            Text("Sign In / Get Started")
                            Spacer(Modifier.width(6.dp))
                            Icon(
                                Icons.AutoMirrored.Outlined.ArrowForward,
                                contentDescription = null,
                                modifier = Modifier.size(16.dp),
                            )
                        }
                    }
                }
            }

            // Workspace Chips + Auto-Play Toggle
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    LazyRow(
                        modifier = Modifier.weight(1f),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        itemsIndexed(BANNER_SLIDES) { index, slide ->
                            FilterChip(
                                selected = pagerState.currentPage == index,
                                onClick = { scope.launch { pagerState.animateScrollToPage(index) } },
                                label = { Text(slide.title) },
                                leadingIcon = {
                                    Icon(
                                        slide.icon,
                                        contentDescription = null,
                                        modifier = Modifier.size(16.dp),
                                    )
                                },
                            )
                        }
                    }
                    IconButton(onClick = { isAutoPlaying = !isAutoPlaying }) {
                        Icon(
                            imageVector = if (isAutoPlaying) Icons.Outlined.Pause else Icons.Outlined.PlayArrow,
                            contentDescription = if (isAutoPlaying) "Pause rotation" else "Play rotation",
                            tint = MaterialTheme.colorScheme.primary,
                        )
                    }
                }

                // 4-Banner Carousel Stage
                Surface(
                    shape = RoundedCornerShape(24.dp),
                    border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                    color = MaterialTheme.colorScheme.surfaceContainerLow,
                ) {
                    Column {
                        Box(
                            modifier = Modifier
                                .fillMaxWidth()
                                .aspectRatio(16f / 10f),
                        ) {
                            HorizontalPager(
                                state = pagerState,
                                modifier = Modifier.fillMaxSize(),
                            ) { page ->
                                val slide = BANNER_SLIDES[page]
                                Box(modifier = Modifier.fillMaxSize()) {
                                    Image(
                                        painter = painterResource(slide.imageRes),
                                        contentDescription = "${slide.title} workspace banner",
                                        contentScale = ContentScale.Crop,
                                        modifier = Modifier.fillMaxSize(),
                                    )
                                    Box(
                                        modifier = Modifier
                                            .fillMaxSize()
                                            .background(
                                                Brush.verticalGradient(
                                                    colors = listOf(
                                                        Color(0x22141218),
                                                        Color(0xBB141218),
                                                        Color(0xF5141218),
                                                    )
                                                )
                                            )
                                    )
                                    Column(
                                        modifier = Modifier
                                            .align(Alignment.BottomStart)
                                            .padding(18.dp),
                                        verticalArrangement = Arrangement.spacedBy(6.dp),
                                    ) {
                                        Surface(
                                            shape = CircleShape,
                                            color = Color(0xD94F378B),
                                            border = BorderStroke(1.dp, Color.White.copy(alpha = 0.25f)),
                                        ) {
                                            Row(
                                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp),
                                                verticalAlignment = Alignment.CenterVertically,
                                                horizontalArrangement = Arrangement.spacedBy(6.dp),
                                            ) {
                                                Icon(
                                                    slide.icon,
                                                    contentDescription = null,
                                                    tint = Color(0xFFEADDFF),
                                                    modifier = Modifier.size(14.dp),
                                                )
                                                Text(
                                                    text = slide.eyebrow,
                                                    style = MaterialTheme.typography.labelSmall,
                                                    color = Color(0xFFEADDFF),
                                                )
                                            }
                                        }
                                        Text(
                                            text = "${slide.title} — ${slide.headline}",
                                            style = MaterialTheme.typography.titleLarge,
                                            color = Color.White,
                                        )
                                        Text(
                                            text = slide.description,
                                            style = MaterialTheme.typography.bodySmall,
                                            color = Color(0xFFE6E0E9),
                                        )
                                        FlowRow(
                                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                                            verticalArrangement = Arrangement.spacedBy(6.dp),
                                        ) {
                                            slide.highlights.forEach { tag ->
                                                Surface(
                                                    shape = RoundedCornerShape(8.dp),
                                                    color = Color(0xB31D1B20),
                                                    border = BorderStroke(1.dp, Color.White.copy(alpha = 0.2f)),
                                                ) {
                                                    Text(
                                                        text = tag,
                                                        style = MaterialTheme.typography.labelSmall,
                                                        color = Color(0xFFE6E0E9),
                                                        modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp),
                                                    )
                                                }
                                            }
                                        }
                                    }
                                }
                            }

                            // Prev / Next buttons
                            Surface(
                                shape = CircleShape,
                                color = Color(0xB01D1B20),
                                border = BorderStroke(1.dp, Color.White.copy(alpha = 0.25f)),
                                modifier = Modifier
                                    .align(Alignment.CenterStart)
                                    .padding(start = 8.dp)
                                    .size(36.dp)
                                    .clickable {
                                        val prev = (pagerState.currentPage - 1 + BANNER_SLIDES.size) % BANNER_SLIDES.size
                                        scope.launch { pagerState.animateScrollToPage(prev) }
                                    },
                            ) {
                                Box(contentAlignment = Alignment.Center) {
                                    Icon(Icons.Outlined.ChevronLeft, contentDescription = "Previous", tint = Color.White)
                                }
                            }

                            Surface(
                                shape = CircleShape,
                                color = Color(0xB01D1B20),
                                border = BorderStroke(1.dp, Color.White.copy(alpha = 0.25f)),
                                modifier = Modifier
                                    .align(Alignment.CenterEnd)
                                    .padding(end = 8.dp)
                                    .size(36.dp)
                                    .clickable {
                                        val next = (pagerState.currentPage + 1) % BANNER_SLIDES.size
                                        scope.launch { pagerState.animateScrollToPage(next) }
                                    },
                            ) {
                                Box(contentAlignment = Alignment.Center) {
                                    Icon(Icons.Outlined.ChevronRight, contentDescription = "Next", tint = Color.White)
                                }
                            }
                        }

                        HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .background(MaterialTheme.colorScheme.surfaceContainer)
                                .padding(horizontal = 16.dp, vertical = 10.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Text(
                                text = "${pagerState.currentPage + 1} / ${BANNER_SLIDES.size} — ${BANNER_SLIDES[pagerState.currentPage].title} Workspace",
                                style = MaterialTheme.typography.labelMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                BANNER_SLIDES.forEachIndexed { idx, _ ->
                                    val active = pagerState.currentPage == idx
                                    Box(
                                        modifier = Modifier
                                            .height(8.dp)
                                            .width(if (active) 24.dp else 8.dp)
                                            .clip(CircleShape)
                                            .background(
                                                if (active) MaterialTheme.colorScheme.primary
                                                else MaterialTheme.colorScheme.outline.copy(alpha = 0.45f)
                                            )
                                            .clickable {
                                                scope.launch { pagerState.animateScrollToPage(idx) }
                                            },
                                    )
                                }
                            }
                        }
                    }
                }
            }

            // Feature Cards
            val features = listOf(
                Triple(
                    Icons.Outlined.Shield,
                    "Private Cloud Workspace",
                    "Sign in with Google or Email & Password. Every idea, artist, album, and song is stored securely and synced in real time."
                ),
                Triple(
                    Icons.Outlined.History,
                    "Automatic Song Revisions",
                    "Every save captures a snapshot of your song so you can compare earlier lyrics, styles, and descriptions without fear of losing a draft."
                ),
                Triple(
                    Icons.Outlined.ContentCopy,
                    "Fast Production Utilities",
                    "Copy musical styles or full lyrics in one click, filter songs by artist or album, and toggle light or dark studio themes."
                ),
            )
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                features.forEach { (icon, title, body) ->
                    Surface(
                        shape = RoundedCornerShape(24.dp),
                        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                        color = MaterialTheme.colorScheme.surfaceContainerLow,
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Row(
                            modifier = Modifier.padding(16.dp),
                            horizontalArrangement = Arrangement.spacedBy(14.dp),
                            verticalAlignment = Alignment.Top,
                        ) {
                            Surface(
                                shape = RoundedCornerShape(14.dp),
                                color = MaterialTheme.colorScheme.primaryContainer,
                                modifier = Modifier.size(42.dp),
                            ) {
                                Box(contentAlignment = Alignment.Center) {
                                    Icon(
                                        icon,
                                        contentDescription = null,
                                        tint = MaterialTheme.colorScheme.onPrimaryContainer,
                                        modifier = Modifier.size(20.dp),
                                    )
                                }
                            }
                            Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                Text(title, style = MaterialTheme.typography.titleMedium)
                                Text(
                                    body,
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                )
                            }
                        }
                    }
                }
            }

            // Bottom Beta CTA
            Surface(
                shape = RoundedCornerShape(24.dp),
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                color = MaterialTheme.colorScheme.surfaceContainerLow,
                modifier = Modifier.fillMaxWidth(),
            ) {
                Column(
                    modifier = Modifier.padding(18.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    BetaBadgeCard()
                    Text(
                        text = "Ready to organize your next project?",
                        style = MaterialTheme.typography.titleMedium,
                    )
                    Text(
                        text = "Sign in with your Google account or email to open your private SongCodex studio.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                    Button(
                        onClick = if (isAuthenticated) onGoToStudio else onGoToLogin,
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Text(if (isAuthenticated) "Open Your Studio" else "Go to Login Page")
                    }
                }
            }
        }
    }
}
