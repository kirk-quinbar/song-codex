package app.songcodex.android

import app.songcodex.android.model.ArtistInput
import app.songcodex.android.model.ArtistMember
import app.songcodex.android.model.IdeaInput
import app.songcodex.android.model.SongInput
import app.songcodex.android.model.SongRevision
import app.songcodex.android.model.ValidationLimits
import app.songcodex.android.model.computeChangedFields
import app.songcodex.android.model.isValidImageInput
import app.songcodex.android.model.resolveSongDisplayImage
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class ModelsTest {
    @Test
    fun resolveSongDisplayImage_fallsBackToArtistImageWhenSongImageBlank() {
        assertEquals(
            "https://example.com/artist.jpg",
            resolveSongDisplayImage("", "https://example.com/artist.jpg")
        )
        assertEquals(
            "https://example.com/song.png",
            resolveSongDisplayImage("https://example.com/song.png", "https://example.com/artist.jpg")
        )
        assertEquals("", resolveSongDisplayImage("   ", null))
    }

    @Test
    fun computeChangedFields_detectsModifiedSongProperties() {
        val rev = SongRevision(
            title = "Midnight Echo",
            description = "Dream pop track",
            styles = "Synthwave",
            lyrics = "Verse 1",
            artistId = "artist-1",
            albumId = "album-1",
        )
        val matchingDraft = rev.toSongInput()
        assertTrue(computeChangedFields(rev, matchingDraft).isEmpty())

        val editedDraft = matchingDraft.copy(title = "Midnight Echo v2", lyrics = "Verse 1 updated")
        assertEquals(listOf("Title", "Lyrics"), computeChangedFields(rev, editedDraft))
    }

    @Test
    fun artistNormalization_capsMembersAtTwentyAndDropsBlankNames() {
        val members = (1..25).map { idx ->
            ArtistMember(name = if (idx == 1) "   " else "Member $idx", title = "Role $idx")
        }
        val normalized = ArtistInput(artistName = "  The Echoes  ", members = members).normalized()
        assertEquals("The Echoes", normalized.artistName)
        assertEquals(ValidationLimits.MAX_ARTIST_MEMBERS, normalized.members.size)
        assertEquals("Member 2", normalized.members.first().name)
    }

    @Test
    fun ideaAndSongNormalization_enforcesSchemaMaxLengths() {
        val longTitle = "A".repeat(300)
        val longStyles = "S".repeat(15_000)
        val idea = IdeaInput(title = longTitle, details = "Details").normalized()
        val song = SongInput(title = longTitle, styles = longStyles).normalized()

        assertEquals(ValidationLimits.MAX_TITLE_CHARS, idea.title.length)
        assertEquals(ValidationLimits.MAX_STYLES_CHARS, song.styles.length)
    }

    @Test
    fun imageValidation_matchesFirestoreSecurityRules() {
        assertTrue(isValidImageInput(""))
        assertTrue(isValidImageInput("https://songcodex.app/cover.jpg"))
        assertTrue(isValidImageInput("http://example.com/art.png"))
        assertTrue(isValidImageInput("data:image/jpeg;base64,ABC123=="))
        assertTrue(isValidImageInput("data:image/png;base64,ABC123=="))
        assertFalse(isValidImageInput("ftp://example.com/bad.jpg"))
        assertFalse(isValidImageInput("data:image/svg+xml;base64,ABC123=="))
    }
}
