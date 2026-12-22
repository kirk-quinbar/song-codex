package app.songcodex.android.ui.components

import android.content.Intent
import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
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
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Archive
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.DeleteOutline
import androidx.compose.material.icons.outlined.Email
import androidx.compose.material.icons.outlined.ErrorOutline
import androidx.compose.material.icons.outlined.Refresh
import androidx.compose.material.icons.outlined.Save
import androidx.compose.material.icons.outlined.Unarchive
import androidx.compose.material.icons.outlined.Upload
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.songcodex.android.ui.theme.LocalSongCodexColors
import app.songcodex.android.util.decodeDataUrlBitmap
import app.songcodex.android.util.resizeGalleryImageToDataUrl
import coil.compose.AsyncImage
import java.util.Calendar

@Composable
fun SongCodexLogo(
    modifier: Modifier = Modifier,
    size: Dp = 24.dp,
    tint: Color = MaterialTheme.colorScheme.onPrimary,
    sparkleColor: Color = Color(0xFFFCD34D),
) {
    Canvas(modifier = modifier.size(size)) {
        val w = this.size.width
        val h = this.size.height
        fun sx(x: Float) = ((x - 4f) / 58f) * w
        fun sy(y: Float) = ((y - 6f) / 50f) * h

        val strokeWidth = (w * 0.06f).coerceAtLeast(1.8f)

        // Open codex cover base
        val coverPath = Path().apply {
            moveTo(sx(10.5f), sy(27.5f))
            lineTo(sx(8.2f), sy(49.2f))
            lineTo(sx(27.2f), sy(49.2f))
            cubicTo(sx(28.8f), sy(52.2f), sx(35.2f), sy(52.2f), sx(36.8f), sy(49.2f))
            lineTo(sx(55.8f), sy(49.2f))
            lineTo(sx(53.5f), sy(27.5f))
        }
        drawPath(
            path = coverPath,
            color = tint,
            style = Stroke(width = strokeWidth, cap = StrokeCap.Round, join = StrokeJoin.Round),
        )

        // Left & Right pages
        val leftPage = Path().apply {
            moveTo(sx(13.5f), sy(24.8f))
            cubicTo(sx(19.5f), sy(22.2f), sx(26f), sy(23.2f), sx(30.4f), sy(26.8f))
            lineTo(sx(30.4f), sy(46.2f))
            cubicTo(sx(25.2f), sy(43.2f), sx(18.2f), sy(42.6f), sx(12f), sy(45.2f))
            close()
        }
        val rightPage = Path().apply {
            moveTo(sx(50.5f), sy(24.8f))
            cubicTo(sx(44.5f), sy(22.2f), sx(38f), sy(23.2f), sx(33.6f), sy(26.8f))
            lineTo(sx(33.6f), sy(46.2f))
            cubicTo(sx(38.8f), sy(43.2f), sx(45.8f), sy(42.6f), sx(52f), sy(45.2f))
            close()
        }
        drawPath(leftPage, color = tint.copy(alpha = 0.88f))
        drawPath(rightPage, color = tint.copy(alpha = 0.88f))

        // Beamed double eighth note
        drawOval(
            color = tint,
            topLeft = Offset(sx(26.9f), sy(31.7f)),
            size = Size(sx(9.2f) - sx(0f), sy(7f) - sy(0f)),
        )
        drawOval(
            color = tint,
            topLeft = Offset(sx(38.7f), sy(28.3f)),
            size = Size(sx(9.2f) - sx(0f), sy(7f) - sy(0f)),
        )
        drawLine(
            color = tint,
            start = Offset(sx(34.6f), sy(34.4f)),
            end = Offset(sx(34.6f), sy(18.0f)),
            strokeWidth = strokeWidth,
            cap = StrokeCap.Round,
        )
        drawLine(
            color = tint,
            start = Offset(sx(46.4f), sy(31.0f)),
            end = Offset(sx(46.4f), sy(14.6f)),
            strokeWidth = strokeWidth,
            cap = StrokeCap.Round,
        )
        val beamPath = Path().apply {
            moveTo(sx(33.0f), sy(16.6f))
            lineTo(sx(48.0f), sy(12.2f))
            lineTo(sx(48.0f), sy(16.8f))
            lineTo(sx(33.0f), sy(21.2f))
            close()
        }
        drawPath(beamPath, color = tint)

        // Warm gold sparkle
        val sparkle = Path().apply {
            moveTo(sx(54.8f), sy(11.2f))
            quadraticTo(sx(55.2f), sy(15.4f), sx(59.4f), sy(15.8f))
            quadraticTo(sx(55.2f), sy(16.2f), sx(54.8f), sy(20.4f))
            quadraticTo(sx(54.4f), sy(16.2f), sx(50.2f), sy(15.8f))
            quadraticTo(sx(54.4f), sy(15.4f), sx(54.8f), sy(11.2f))
            close()
        }
        drawPath(sparkle, color = sparkleColor)
    }
}

@Composable
fun BetaTag(
    glass: Boolean = false,
    modifier: Modifier = Modifier,
) {
    Surface(
        modifier = modifier,
        shape = CircleShape,
        color = if (glass) Color.White.copy(alpha = 0.16f) else MaterialTheme.colorScheme.surfaceContainerHigh,
        border = BorderStroke(
            width = 1.dp,
            color = if (glass) Color.White.copy(alpha = 0.25f) else MaterialTheme.colorScheme.outlineVariant,
        ),
    ) {
        Text(
            text = "BETA",
            modifier = Modifier.padding(horizontal = 8.dp, vertical = 2.dp),
            style = MaterialTheme.typography.labelSmall.copy(
                fontSize = 10.sp,
                fontWeight = FontWeight.Medium,
                letterSpacing = 0.8.sp,
            ),
            color = if (glass) Color.White else MaterialTheme.colorScheme.onSurfaceVariant,
        )
    }
}

@Composable
fun BetaBadgeCard(
    onClick: (() -> Unit)? = null,
    glass: Boolean = false,
    modifier: Modifier = Modifier,
) {
    val bgColor = if (glass) {
        Color.White.copy(alpha = 0.10f)
    } else {
        MaterialTheme.colorScheme.surfaceContainerHigh
    }
    val borderColor = if (glass) {
        Color.White.copy(alpha = 0.25f)
    } else {
        MaterialTheme.colorScheme.outlineVariant
    }
    val headingColor = if (glass) Color.White else MaterialTheme.colorScheme.onSurface
    val bodyColor = if (glass) Color.White.copy(alpha = 0.85f) else MaterialTheme.colorScheme.onSurfaceVariant

    Surface(
        modifier = modifier
            .fillMaxWidth()
            .then(if (onClick != null) Modifier.clickable(onClick = onClick) else Modifier),
        shape = RoundedCornerShape(16.dp),
        color = bgColor,
        border = BorderStroke(1.dp, borderColor),
    ) {
        Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                BetaTag(glass = glass)
                Text(
                    text = "Early Preview",
                    style = MaterialTheme.typography.labelMedium,
                    color = headingColor,
                )
            }
            Text(
                text = "This app is in beta. Contact us with suggestions!",
                style = MaterialTheme.typography.bodySmall,
                color = bodyColor,
            )
        }
    }
}

@Composable
fun SongCodexImage(
    imageSource: String,
    contentDescription: String,
    fallbackIcon: ImageVector,
    modifier: Modifier = Modifier,
    shape: RoundedCornerShape = RoundedCornerShape(16.dp),
) {
    val trimmed = imageSource.trim()
    val dataBitmap = remember(trimmed) {
        if (trimmed.startsWith("data:image/")) decodeDataUrlBitmap(trimmed) else null
    }

    Box(
        modifier = modifier
            .clip(shape)
            .background(MaterialTheme.colorScheme.primaryContainer)
            .border(1.dp, MaterialTheme.colorScheme.outlineVariant, shape),
        contentAlignment = Alignment.Center,
    ) {
        when {
            dataBitmap != null -> {
                Image(
                    bitmap = dataBitmap,
                    contentDescription = contentDescription,
                    contentScale = ContentScale.Crop,
                    modifier = Modifier.fillMaxSize(),
                )
            }
            trimmed.startsWith("http://") || trimmed.startsWith("https://") -> {
                AsyncImage(
                    model = trimmed,
                    contentDescription = contentDescription,
                    contentScale = ContentScale.Crop,
                    modifier = Modifier.fillMaxSize(),
                )
            }
            else -> {
                Icon(
                    imageVector = fallbackIcon,
                    contentDescription = contentDescription,
                    tint = MaterialTheme.colorScheme.onPrimaryContainer,
                    modifier = Modifier.size(26.dp),
                )
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun ImagePickerField(
    label: String,
    value: String,
    onValueChange: (String) -> Unit,
    onError: (String) -> Unit,
    placeholder: String = "(Optional) Paste a JPG/PNG URL or upload artwork",
) {
    val context = LocalContext.current
    val launcher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.PickVisualMedia()
    ) { uri: Uri? ->
        if (uri == null) return@rememberLauncherForActivityResult
        try {
            val encoded = resizeGalleryImageToDataUrl(context, uri)
            onValueChange(encoded)
        } catch (err: Throwable) {
            onError(err.message ?: "Failed to load image.")
        }
    }

    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        OutlinedTextField(
            value = value,
            onValueChange = onValueChange,
            label = { Text(label) },
            placeholder = { Text(placeholder) },
            singleLine = true,
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(12.dp),
        )
        FlowRow(
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            FilledTonalButton(
                onClick = {
                    launcher.launch(
                        PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)
                    )
                },
            ) {
                Icon(Icons.Outlined.Upload, contentDescription = null, modifier = Modifier.size(16.dp))
                Spacer(Modifier.width(6.dp))
                Text("Upload JPG / PNG")
            }
            if (value.isNotEmpty()) {
                OutlinedButton(onClick = { onValueChange("") }) {
                    Icon(Icons.Outlined.Close, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(4.dp))
                    Text("Clear")
                }
            }
        }
    }
}

@Composable
fun FeedbackBanner(
    message: String,
    isError: Boolean,
    modifier: Modifier = Modifier,
) {
    val ext = LocalSongCodexColors.current
    val bg = if (isError) MaterialTheme.colorScheme.errorContainer else ext.successContainer
    val fg = if (isError) MaterialTheme.colorScheme.onErrorContainer else ext.onSuccessContainer
    val icon = if (isError) Icons.Outlined.ErrorOutline else Icons.Outlined.CheckCircle

    Surface(
        modifier = modifier.fillMaxWidth(),
        shape = RoundedCornerShape(16.dp),
        color = bg,
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Icon(icon, contentDescription = null, tint = fg, modifier = Modifier.size(18.dp))
            Text(message, style = MaterialTheme.typography.bodyMedium, color = fg)
        }
    }
}

@Composable
fun FirestoreErrorCard(
    error: String,
    collectionName: String,
    onRetry: () -> Unit,
) {
    Surface(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(16.dp),
        color = MaterialTheme.colorScheme.errorContainer,
        border = BorderStroke(1.dp, MaterialTheme.colorScheme.error.copy(alpha = 0.4f)),
    ) {
        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    Icon(
                        Icons.Outlined.ErrorOutline,
                        contentDescription = null,
                        tint = MaterialTheme.colorScheme.onErrorContainer,
                        modifier = Modifier.size(18.dp),
                    )
                    Text(
                        text = "Firestore Sync Error ($collectionName)",
                        style = MaterialTheme.typography.labelLarge,
                        color = MaterialTheme.colorScheme.onErrorContainer,
                    )
                }
                OutlinedButton(onClick = onRetry) {
                    Icon(Icons.Outlined.Refresh, contentDescription = null, modifier = Modifier.size(14.dp))
                    Spacer(Modifier.width(4.dp))
                    Text("Retry")
                }
            }
            Text(
                text = error,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onErrorContainer,
            )
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun EditorFooterBar(
    entityName: String,
    isCreating: Boolean,
    saving: Boolean,
    deleting: Boolean,
    confirmDelete: Boolean,
    onRequestDelete: () -> Unit,
    onConfirmDelete: () -> Unit,
    onCancelDelete: () -> Unit,
    onSave: () -> Unit,
    isArchived: Boolean = false,
    archiving: Boolean = false,
    onToggleArchive: (() -> Unit)? = null,
) {
    Surface(
        color = MaterialTheme.colorScheme.surfaceContainerLow,
        tonalElevation = 1.dp,
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column {
            HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
            FlowRow(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp, vertical = 10.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp, Alignment.End),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                if (!isCreating && onToggleArchive != null) {
                    if (isArchived) {
                        FilledTonalButton(enabled = !archiving, onClick = onToggleArchive) {
                            Icon(Icons.Outlined.Unarchive, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(6.dp))
                            Text(if (archiving) "..." else "Restore")
                        }
                    } else {
                        OutlinedButton(enabled = !archiving, onClick = onToggleArchive) {
                            Icon(Icons.Outlined.Archive, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(6.dp))
                            Text(if (archiving) "..." else "Archive")
                        }
                    }
                }

                if (!isCreating) {
                    if (!confirmDelete) {
                        OutlinedButton(
                            onClick = onRequestDelete,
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
                                    enabled = !deleting,
                                    onClick = onConfirmDelete,
                                    colors = ButtonDefaults.buttonColors(
                                        containerColor = MaterialTheme.colorScheme.error,
                                        contentColor = MaterialTheme.colorScheme.onError,
                                    ),
                                ) {
                                    Text(if (deleting) "..." else "Confirm")
                                }
                                TextButton(onClick = onCancelDelete) {
                                    Text(
                                        "Cancel",
                                        color = MaterialTheme.colorScheme.onErrorContainer,
                                    )
                                }
                            }
                        }
                    }
                }

                Button(
                    enabled = !saving,
                    onClick = onSave,
                ) {
                    Icon(Icons.Outlined.Save, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(6.dp))
                    Text(
                        when {
                            saving -> "Saving..."
                            isCreating -> "Create $entityName"
                            else -> "Save Changes"
                        }
                    )
                }
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun SiteFooter(modifier: Modifier = Modifier) {
    val context = LocalContext.current
    val year = remember { Calendar.getInstance().get(Calendar.YEAR) }
    val ext = LocalSongCodexColors.current

    Surface(
        modifier = modifier.fillMaxWidth(),
        color = MaterialTheme.colorScheme.surfaceContainerLow,
    ) {
        Column {
            HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp, vertical = 10.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    text = "© $year SongCodex. All rights reserved.",
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.weight(1f),
                )
                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(12.dp, Alignment.End),
                    verticalArrangement = Arrangement.spacedBy(4.dp),
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(4.dp),
                        modifier = Modifier.clickable {
                            val intent = Intent(
                                Intent.ACTION_VIEW,
                                Uri.parse("https://www.facebook.com/songcodex")
                            )
                            context.startActivity(intent)
                        },
                    ) {
                        Text(
                            text = "Follow us",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                        FacebookBadgeIcon(tint = ext.facebookBlue)
                    }
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(4.dp),
                        modifier = Modifier.clickable {
                            val intent = Intent(
                                Intent.ACTION_SENDTO,
                                Uri.parse("mailto:support@songcodex.app")
                            )
                            context.startActivity(intent)
                        },
                    ) {
                        Icon(
                            Icons.Outlined.Email,
                            contentDescription = "Email support",
                            tint = MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier.size(14.dp),
                        )
                        Text(
                            text = "support@songcodex.app",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun FacebookBadgeIcon(tint: Color) {
    Surface(
        shape = CircleShape,
        color = tint,
        modifier = Modifier.size(16.dp),
    ) {
        Box(contentAlignment = Alignment.Center) {
            Text(
                text = "f",
                color = MaterialTheme.colorScheme.onPrimary,
                fontSize = 11.sp,
                fontWeight = FontWeight.Bold,
            )
        }
    }
}
