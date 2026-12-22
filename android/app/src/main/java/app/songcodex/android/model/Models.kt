package app.songcodex.android.model

import com.google.firebase.Timestamp

object ValidationLimits {
    const val MAX_TITLE_CHARS = 200
    const val MAX_IDEA_DETAILS_CHARS = 20_000
    const val MAX_DESCRIPTION_CHARS = 10_000
    const val MAX_STYLES_CHARS = 10_000
    const val MAX_LYRICS_CHARS = 50_000
    const val MAX_IMAGE_CHARS = 200_000
    const val MAX_ARTIST_MEMBERS = 20
    const val MAX_MEMBER_FIELD_CHARS = 120
    const val MAX_ID_CHARS = 128
    const val MAX_CONTACT_NAME_CHARS = 120
    const val MAX_CONTACT_EMAIL_CHARS = 200
    const val MAX_CONTACT_SUBJECT_CHARS = 200
    const val MAX_CONTACT_MESSAGE_CHARS = 5_000
}

private val DATA_IMAGE_REGEX = Regex("^data:image/(png|jpeg);base64,[A-Za-z0-9+/=]+$")

fun isValidImageInput(raw: String): Boolean {
    val trimmed = raw.trim()
    if (trimmed.isEmpty()) return true
    if (trimmed.length > ValidationLimits.MAX_IMAGE_CHARS) return false
    return trimmed.startsWith("https://") ||
        trimmed.startsWith("http://") ||
        DATA_IMAGE_REGEX.matches(trimmed)
}

data class Idea(
    val id: String = "",
    val userId: String = "",
    val title: String = "",
    val details: String = "",
    val archived: Boolean = false,
    val createdAt: Timestamp? = null,
    val updatedAt: Timestamp? = null,
)

data class IdeaInput(
    val title: String = "",
    val details: String = "",
) {
    fun normalized(): IdeaInput = IdeaInput(
        title = title.trim().take(ValidationLimits.MAX_TITLE_CHARS),
        details = details.take(ValidationLimits.MAX_IDEA_DETAILS_CHARS),
    )
}

data class ArtistMember(
    val name: String = "",
    val title: String = "",
)

data class Artist(
    val id: String = "",
    val userId: String = "",
    val artistName: String = "",
    val artistImage: String = "",
    val members: List<ArtistMember> = emptyList(),
    val createdDate: Timestamp? = null,
    val modifiedDate: Timestamp? = null,
)

data class ArtistInput(
    val artistName: String = "",
    val artistImage: String = "",
    val members: List<ArtistMember> = emptyList(),
) {
    fun normalized(): ArtistInput = ArtistInput(
        artistName = artistName.trim().take(ValidationLimits.MAX_TITLE_CHARS),
        artistImage = artistImage.trim().take(ValidationLimits.MAX_IMAGE_CHARS),
        members = members
            .map {
                ArtistMember(
                    name = it.name.trim().take(ValidationLimits.MAX_MEMBER_FIELD_CHARS),
                    title = it.title.trim().take(ValidationLimits.MAX_MEMBER_FIELD_CHARS),
                )
            }
            .filter { it.name.isNotEmpty() }
            .take(ValidationLimits.MAX_ARTIST_MEMBERS),
    )
}

data class Album(
    val id: String = "",
    val userId: String = "",
    val title: String = "",
    val description: String = "",
    val image: String = "",
    val artistId: String = "",
    val createdAt: Timestamp? = null,
    val updatedAt: Timestamp? = null,
)

data class AlbumInput(
    val title: String = "",
    val description: String = "",
    val image: String = "",
    val artistId: String = "",
) {
    fun normalized(): AlbumInput = AlbumInput(
        title = title.trim().take(ValidationLimits.MAX_TITLE_CHARS),
        description = description.take(ValidationLimits.MAX_DESCRIPTION_CHARS),
        image = image.trim().take(ValidationLimits.MAX_IMAGE_CHARS),
        artistId = artistId.trim().take(ValidationLimits.MAX_ID_CHARS),
    )
}

data class Song(
    val id: String = "",
    val userId: String = "",
    val title: String = "",
    val description: String = "",
    val image: String = "",
    val lyrics: String = "",
    val styles: String = "",
    val artistId: String = "",
    val albumId: String = "",
    val createdAt: Timestamp? = null,
    val updatedAt: Timestamp? = null,
)

data class SongInput(
    val title: String = "",
    val description: String = "",
    val image: String = "",
    val lyrics: String = "",
    val styles: String = "",
    val artistId: String = "",
    val albumId: String = "",
) {
    fun normalized(): SongInput = SongInput(
        title = title.trim().take(ValidationLimits.MAX_TITLE_CHARS),
        description = description.take(ValidationLimits.MAX_DESCRIPTION_CHARS),
        image = image.trim().take(ValidationLimits.MAX_IMAGE_CHARS),
        lyrics = lyrics.take(ValidationLimits.MAX_LYRICS_CHARS),
        styles = styles.take(ValidationLimits.MAX_STYLES_CHARS),
        artistId = artistId.trim().take(ValidationLimits.MAX_ID_CHARS),
        albumId = albumId.trim().take(ValidationLimits.MAX_ID_CHARS),
    )
}

data class SongRevision(
    val id: String = "",
    val songId: String = "",
    val userId: String = "",
    val versionNumber: Int = 1,
    val note: String = "",
    val title: String = "",
    val description: String = "",
    val image: String = "",
    val lyrics: String = "",
    val styles: String = "",
    val artistId: String = "",
    val albumId: String = "",
    val createdAt: Timestamp? = null,
) {
    fun toSongInput(): SongInput = SongInput(
        title = title,
        description = description,
        image = image,
        lyrics = lyrics,
        styles = styles,
        artistId = artistId,
        albumId = albumId,
    )
}

/** Resolves displayed artwork for a song, falling back to the assigned artist image if song image is blank. */
fun resolveSongDisplayImage(songImage: String, artistImage: String?): String {
    val trimmed = songImage.trim()
    if (trimmed.isNotEmpty()) return trimmed
    return artistImage?.trim().orEmpty()
}

/** Computes changed field labels between a saved revision and the active editor draft. */
fun computeChangedFields(revision: SongRevision, draft: SongInput): List<String> {
    val diffs = mutableListOf<String>()
    if (revision.title != draft.title) diffs.add("Title")
    if (revision.artistId != draft.artistId) diffs.add("Artist")
    if (revision.albumId != draft.albumId) diffs.add("Album")
    if (revision.image != draft.image) diffs.add("Image")
    if (revision.description != draft.description) diffs.add("Description")
    if (revision.styles != draft.styles) diffs.add("Styles")
    if (revision.lyrics != draft.lyrics) diffs.add("Lyrics")
    return diffs
}

enum class ContactCategory(val firestoreValue: String, val label: String) {
    GENERAL("general", "General Question"),
    FEATURE("feature", "Feature Request"),
    BUG("bug", "Bug Report"),
    ACCOUNT("account", "Account & Sync"),
}

data class ContactMessageInput(
    val name: String = "",
    val email: String = "",
    val category: ContactCategory = ContactCategory.GENERAL,
    val subject: String = "",
    val message: String = "",
)
