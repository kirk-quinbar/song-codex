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
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowForward
import androidx.compose.material.icons.automirrored.outlined.ListAlt
import androidx.compose.material.icons.outlined.Album
import androidx.compose.material.icons.outlined.AutoAwesome
import androidx.compose.material.icons.outlined.ContentCopy
import androidx.compose.material.icons.outlined.DarkMode
import androidx.compose.material.icons.outlined.Group
import androidx.compose.material.icons.outlined.Lightbulb
import androidx.compose.material.icons.outlined.Shield
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.unit.dp
import app.songcodex.android.ui.components.SongCodexLogo
import app.songcodex.android.ui.theme.LocalSongCodexColors

enum class StudioDestination {
    HOME,
    IDEAS,
    ARTISTS,
    ALBUMS,
    SONGS,
    SETTINGS,
    CONTACT,
}

private data class WorkspaceSummaryModule(
    val destination: StudioDestination,
    val title: String,
    val countLabel: String,
    val description: String,
    val icon: ImageVector,
    val containerColor: Color,
    val contentColor: Color,
)

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun HomeScreen(
    activeIdeaCount: Int,
    archivedIdeaCount: Int,
    artistCount: Int,
    albumCount: Int,
    songCount: Int,
    onNavigate: (StudioDestination) -> Unit,
) {
    val ext = LocalSongCodexColors.current

    val modules = listOf(
        WorkspaceSummaryModule(
            destination = StudioDestination.IDEAS,
            title = "Ideas",
            countLabel = if (archivedIdeaCount > 0) "$activeIdeaCount active • $archivedIdeaCount archived" else "$activeIdeaCount active",
            description = "Capture raw lyrical lines, hooks, chord progressions, and concepts with Title and Details. Archive finished sparks and restore them whenever inspiration strikes.",
            icon = Icons.Outlined.Lightbulb,
            containerColor = ext.warningContainer,
            contentColor = ext.onWarningContainer,
        ),
        WorkspaceSummaryModule(
            destination = StudioDestination.ARTISTS,
            title = "Artists",
            countLabel = "$artistCount ${if (artistCount == 1) "artist" else "artists"}",
            description = "Keep profiles for solo acts, bands, and collaborators—complete with multiple members (name and title/role) and optional JPG or PNG imagery.",
            icon = Icons.Outlined.Group,
            containerColor = MaterialTheme.colorScheme.secondaryContainer,
            contentColor = MaterialTheme.colorScheme.onSecondaryContainer,
        ),
        WorkspaceSummaryModule(
            destination = StudioDestination.ALBUMS,
            title = "Albums",
            countLabel = "$albumCount ${if (albumCount == 1) "album" else "albums"}",
            description = "Group projects and releases with a title, description, optional cover art, and an optional link to any artist in your studio.",
            icon = Icons.Outlined.Album,
            containerColor = MaterialTheme.colorScheme.tertiaryContainer,
            contentColor = MaterialTheme.colorScheme.onTertiaryContainer,
        ),
        WorkspaceSummaryModule(
            destination = StudioDestination.SONGS,
            title = "Songs",
            countLabel = "$songCount ${if (songCount == 1) "song" else "songs"}",
            description = "Write full tracks with descriptions, detailed musical styles, lyrics, optional artist and album links, filtering, and one-click clipboard copy.",
            icon = Icons.AutoMirrored.Outlined.ListAlt,
            containerColor = MaterialTheme.colorScheme.primaryContainer,
            contentColor = MaterialTheme.colorScheme.onPrimaryContainer,
        ),
    )

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(20.dp),
    ) {
        // M3 Primary Hero Container
        Surface(
            shape = RoundedCornerShape(24.dp),
            color = Color(0xFF4F378B),
            modifier = Modifier.fillMaxWidth(),
        ) {
            Column(
                modifier = Modifier.padding(22.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                Surface(
                    shape = CircleShape,
                    color = Color.White.copy(alpha = 0.14f),
                    border = BorderStroke(1.dp, Color.White.copy(alpha = 0.2f)),
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 5.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        SongCodexLogo(size = 16.dp)
                        Text(
                            text = "SongCodex — Songwriting Studio",
                            style = MaterialTheme.typography.labelMedium,
                            color = Color.White,
                        )
                    }
                }

                Text(
                    text = "One focused studio for your songwriting catalog.",
                    style = MaterialTheme.typography.headlineMedium,
                    color = Color.White,
                )

                Text(
                    text = "SongCodex helps songwriters organize their creative process from initial spark to finished track. Capture quick ideas, manage artists and band members, structure albums, and write lyrics and styles—all synced to the cloud.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = Color(0xFFEADDFF),
                )

                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Button(
                        onClick = { onNavigate(StudioDestination.IDEAS) },
                        colors = ButtonDefaults.buttonColors(
                            containerColor = Color(0xFFEADDFF),
                            contentColor = Color(0xFF21005D),
                        ),
                    ) {
                        Icon(Icons.Outlined.AutoAwesome, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(6.dp))
                        Text("Go to Ideas")
                    }
                    OutlinedButton(
                        onClick = { onNavigate(StudioDestination.SONGS) },
                        border = BorderStroke(1.dp, Color.White.copy(alpha = 0.35f)),
                        colors = ButtonDefaults.outlinedButtonColors(contentColor = Color.White),
                    ) {
                        Icon(Icons.AutoMirrored.Outlined.ListAlt, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(6.dp))
                        Text("Browse Songs")
                    }
                }
            }
        }

        Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Text(
                text = "What's Inside SongCodex",
                style = MaterialTheme.typography.titleMedium,
            )
            Text(
                text = "Tap any workspace below or open the navigation drawer to start creating.",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }

        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
            modules.forEach { module ->
                Surface(
                    shape = RoundedCornerShape(24.dp),
                    border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                    color = MaterialTheme.colorScheme.surfaceContainerLow,
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable { onNavigate(module.destination) },
                ) {
                    Column(
                        modifier = Modifier.padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(12.dp),
                            ) {
                                Surface(
                                    shape = RoundedCornerShape(14.dp),
                                    color = module.containerColor,
                                    modifier = Modifier.size(44.dp),
                                ) {
                                    Box(contentAlignment = Alignment.Center) {
                                        Icon(
                                            module.icon,
                                            contentDescription = null,
                                            tint = module.contentColor,
                                            modifier = Modifier.size(22.dp),
                                        )
                                    }
                                }
                                Column {
                                    Text(module.title, style = MaterialTheme.typography.titleMedium)
                                    Text(
                                        module.countLabel,
                                        style = MaterialTheme.typography.labelMedium,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                                    )
                                }
                            }
                            Icon(
                                Icons.AutoMirrored.Outlined.ArrowForward,
                                contentDescription = null,
                                tint = MaterialTheme.colorScheme.primary,
                                modifier = Modifier.size(18.dp),
                            )
                        }
                        Text(
                            module.description,
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                }
            }
        }

        val highlights = listOf(
            Triple(
                Icons.Outlined.Shield,
                "Private & Cloud-Synced",
                "Every idea, artist, album, and song is stored in Cloud Firestore and secured exclusively to your authenticated account."
            ),
            Triple(
                Icons.Outlined.ContentCopy,
                "Built for Songwriting",
                "Filter songs by artist or album, copy styles or lyrics in one tap, and inspect automatic saved song revisions."
            ),
            Triple(
                Icons.Outlined.DarkMode,
                "Light & Dark Studio Modes",
                "Switch seamlessly between crisp daylight and low-glare dark mode from the navigation drawer or Settings."
            ),
        )
        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
            highlights.forEach { (icon, title, body) ->
                Surface(
                    shape = RoundedCornerShape(24.dp),
                    border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                    color = MaterialTheme.colorScheme.surfaceContainerLow,
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Row(
                        modifier = Modifier.padding(16.dp),
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                        verticalAlignment = Alignment.Top,
                    ) {
                        Surface(
                            shape = RoundedCornerShape(12.dp),
                            color = MaterialTheme.colorScheme.secondaryContainer,
                            modifier = Modifier.size(38.dp),
                        ) {
                            Box(contentAlignment = Alignment.Center) {
                                Icon(
                                    icon,
                                    contentDescription = null,
                                    tint = MaterialTheme.colorScheme.onSecondaryContainer,
                                    modifier = Modifier.size(18.dp),
                                )
                            }
                        }
                        Column(verticalArrangement = Arrangement.spacedBy(3.dp)) {
                            Text(title, style = MaterialTheme.typography.titleSmall)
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
    }
}
