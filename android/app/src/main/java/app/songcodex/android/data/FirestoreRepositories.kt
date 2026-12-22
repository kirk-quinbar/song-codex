package app.songcodex.android.data

import app.songcodex.android.model.Album
import app.songcodex.android.model.AlbumInput
import app.songcodex.android.model.Artist
import app.songcodex.android.model.ArtistInput
import app.songcodex.android.model.ArtistMember
import app.songcodex.android.model.ContactMessageInput
import app.songcodex.android.model.Idea
import app.songcodex.android.model.IdeaInput
import app.songcodex.android.model.Song
import app.songcodex.android.model.SongInput
import app.songcodex.android.model.SongRevision
import app.songcodex.android.model.ValidationLimits
import com.google.firebase.Firebase
import com.google.firebase.firestore.FieldValue
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.firestore
import kotlinx.coroutines.channels.awaitClose
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.callbackFlow
import kotlinx.coroutines.tasks.await
import kotlin.math.max

class FirestoreRepository(
    private val db: FirebaseFirestore = Firebase.firestore,
) {
    // -------------------------------------------------------------------------
    // Ideas
    // -------------------------------------------------------------------------

    fun observeIdeas(userId: String): Flow<Result<List<Idea>>> = callbackFlow {
        val registration = db.collection(IDEAS_COLLECTION)
            .whereEqualTo("userId", userId)
            .addSnapshotListener { snapshot, error ->
                if (error != null) {
                    trySend(Result.failure(error))
                    return@addSnapshotListener
                }
                val items = snapshot?.documents.orEmpty().map { doc ->
                    Idea(
                        id = doc.id,
                        userId = doc.getString("userId") ?: userId,
                        title = doc.getString("title") ?: "Untitled Idea",
                        details = doc.getString("details") ?: doc.getString("content") ?: "",
                        archived = doc.getBoolean("archived") ?: false,
                        createdAt = doc.getTimestamp("createdAt"),
                        updatedAt = doc.getTimestamp("updatedAt"),
                    )
                }.sortedByDescending {
                    it.updatedAt?.toDate()?.time ?: it.createdAt?.toDate()?.time ?: 0L
                }
                trySend(Result.success(items))
            }
        awaitClose { registration.remove() }
    }

    suspend fun createIdea(userId: String, input: IdeaInput): String {
        val normalized = input.normalized()
        require(normalized.title.isNotEmpty()) { "Idea title is required." }

        val data = hashMapOf(
            "userId" to userId,
            "title" to normalized.title,
            "details" to normalized.details,
            "archived" to false,
            "createdAt" to FieldValue.serverTimestamp(),
            "updatedAt" to FieldValue.serverTimestamp(),
        )
        val docRef = db.collection(IDEAS_COLLECTION).add(data).await()
        return docRef.id
    }

    suspend fun updateIdea(ideaId: String, input: IdeaInput, archived: Boolean) {
        val normalized = input.normalized()
        require(normalized.title.isNotEmpty()) { "Idea title is required." }

        db.collection(IDEAS_COLLECTION).document(ideaId).update(
            mapOf(
                "title" to normalized.title,
                "details" to normalized.details,
                "archived" to archived,
                "updatedAt" to FieldValue.serverTimestamp(),
            )
        ).await()
    }

    suspend fun setIdeaArchived(ideaId: String, archived: Boolean) {
        db.collection(IDEAS_COLLECTION).document(ideaId).update(
            mapOf(
                "archived" to archived,
                "updatedAt" to FieldValue.serverTimestamp(),
            )
        ).await()
    }

    suspend fun deleteIdea(ideaId: String) {
        db.collection(IDEAS_COLLECTION).document(ideaId).delete().await()
    }

    // -------------------------------------------------------------------------
    // Artists
    // -------------------------------------------------------------------------

    fun observeArtists(userId: String): Flow<Result<List<Artist>>> = callbackFlow {
        val registration = db.collection(ARTISTS_COLLECTION)
            .whereEqualTo("userId", userId)
            .addSnapshotListener { snapshot, error ->
                if (error != null) {
                    trySend(Result.failure(error))
                    return@addSnapshotListener
                }
                val items = snapshot?.documents.orEmpty().map { doc ->
                    val rawMembers = doc.get("members") as? List<*> ?: emptyList<Any>()
                    val members = rawMembers.mapNotNull { entry ->
                        val map = entry as? Map<*, *> ?: return@mapNotNull null
                        ArtistMember(
                            name = (map["name"] as? String).orEmpty(),
                            title = (map["title"] as? String).orEmpty(),
                        )
                    }
                    Artist(
                        id = doc.id,
                        userId = doc.getString("userId") ?: userId,
                        artistName = doc.getString("artistName")
                            ?: doc.getString("artistname")
                            ?: "Untitled Artist",
                        artistImage = doc.getString("artistImage")
                            ?: doc.getString("artistimage")
                            ?: "",
                        members = members,
                        createdDate = doc.getTimestamp("createdDate")
                            ?: doc.getTimestamp("createddate"),
                        modifiedDate = doc.getTimestamp("modifiedDate")
                            ?: doc.getTimestamp("modifieddate"),
                    )
                }.sortedByDescending {
                    it.modifiedDate?.toDate()?.time ?: it.createdDate?.toDate()?.time ?: 0L
                }
                trySend(Result.success(items))
            }
        awaitClose { registration.remove() }
    }

    suspend fun createArtist(userId: String, input: ArtistInput): String {
        val normalized = input.normalized()
        require(normalized.artistName.isNotEmpty()) { "Artist name is required." }

        val membersPayload = normalized.members.map {
            mapOf("name" to it.name, "title" to it.title)
        }
        val data = hashMapOf(
            "userId" to userId,
            "artistName" to normalized.artistName,
            "artistImage" to normalized.artistImage,
            "members" to membersPayload,
            "createdDate" to FieldValue.serverTimestamp(),
            "modifiedDate" to FieldValue.serverTimestamp(),
        )
        val docRef = db.collection(ARTISTS_COLLECTION).add(data).await()
        return docRef.id
    }

    suspend fun updateArtist(artistId: String, input: ArtistInput) {
        val normalized = input.normalized()
        require(normalized.artistName.isNotEmpty()) { "Artist name is required." }

        val membersPayload = normalized.members.map {
            mapOf("name" to it.name, "title" to it.title)
        }
        db.collection(ARTISTS_COLLECTION).document(artistId).update(
            mapOf(
                "artistName" to normalized.artistName,
                "artistImage" to normalized.artistImage,
                "members" to membersPayload,
                "modifiedDate" to FieldValue.serverTimestamp(),
            )
        ).await()
    }

    suspend fun deleteArtist(artistId: String) {
        db.collection(ARTISTS_COLLECTION).document(artistId).delete().await()
    }

    // -------------------------------------------------------------------------
    // Albums
    // -------------------------------------------------------------------------

    fun observeAlbums(userId: String): Flow<Result<List<Album>>> = callbackFlow {
        val registration = db.collection(ALBUMS_COLLECTION)
            .whereEqualTo("userId", userId)
            .addSnapshotListener { snapshot, error ->
                if (error != null) {
                    trySend(Result.failure(error))
                    return@addSnapshotListener
                }
                val items = snapshot?.documents.orEmpty().map { doc ->
                    Album(
                        id = doc.id,
                        userId = doc.getString("userId") ?: userId,
                        title = doc.getString("title") ?: "Untitled Album",
                        description = doc.getString("description") ?: "",
                        image = doc.getString("image") ?: "",
                        artistId = doc.getString("artistId") ?: "",
                        createdAt = doc.getTimestamp("createdAt"),
                        updatedAt = doc.getTimestamp("updatedAt"),
                    )
                }.sortedByDescending {
                    it.updatedAt?.toDate()?.time ?: it.createdAt?.toDate()?.time ?: 0L
                }
                trySend(Result.success(items))
            }
        awaitClose { registration.remove() }
    }

    suspend fun createAlbum(userId: String, input: AlbumInput): String {
        val normalized = input.normalized()
        require(normalized.title.isNotEmpty()) { "Album title is required." }

        val data = hashMapOf(
            "userId" to userId,
            "title" to normalized.title,
            "description" to normalized.description,
            "image" to normalized.image,
            "artistId" to normalized.artistId,
            "createdAt" to FieldValue.serverTimestamp(),
            "updatedAt" to FieldValue.serverTimestamp(),
        )
        val docRef = db.collection(ALBUMS_COLLECTION).add(data).await()
        return docRef.id
    }

    suspend fun updateAlbum(albumId: String, input: AlbumInput) {
        val normalized = input.normalized()
        require(normalized.title.isNotEmpty()) { "Album title is required." }

        db.collection(ALBUMS_COLLECTION).document(albumId).update(
            mapOf(
                "title" to normalized.title,
                "description" to normalized.description,
                "image" to normalized.image,
                "artistId" to normalized.artistId,
                "updatedAt" to FieldValue.serverTimestamp(),
            )
        ).await()
    }

    suspend fun deleteAlbum(albumId: String) {
        db.collection(ALBUMS_COLLECTION).document(albumId).delete().await()
    }

    // -------------------------------------------------------------------------
    // Songs & Revisions
    // -------------------------------------------------------------------------

    fun observeSongs(userId: String): Flow<Result<List<Song>>> = callbackFlow {
        val registration = db.collection(SONGS_COLLECTION)
            .whereEqualTo("userId", userId)
            .addSnapshotListener { snapshot, error ->
                if (error != null) {
                    trySend(Result.failure(error))
                    return@addSnapshotListener
                }
                val items = snapshot?.documents.orEmpty().map { doc ->
                    Song(
                        id = doc.id,
                        userId = doc.getString("userId") ?: userId,
                        title = doc.getString("title") ?: "Untitled Song",
                        description = doc.getString("description") ?: "",
                        image = doc.getString("image") ?: "",
                        lyrics = doc.getString("lyrics") ?: "",
                        styles = doc.getString("styles") ?: "",
                        artistId = doc.getString("artistId") ?: "",
                        albumId = doc.getString("albumId") ?: "",
                        createdAt = doc.getTimestamp("createdAt"),
                        updatedAt = doc.getTimestamp("updatedAt"),
                    )
                }.sortedByDescending {
                    it.updatedAt?.toDate()?.time ?: it.createdAt?.toDate()?.time ?: 0L
                }
                trySend(Result.success(items))
            }
        awaitClose { registration.remove() }
    }

    suspend fun createSong(userId: String, input: SongInput): String {
        val normalized = input.normalized()
        require(normalized.title.isNotEmpty()) { "Song title is required." }

        val data = hashMapOf(
            "userId" to userId,
            "title" to normalized.title,
            "description" to normalized.description,
            "image" to normalized.image,
            "lyrics" to normalized.lyrics,
            "styles" to normalized.styles,
            "artistId" to normalized.artistId,
            "albumId" to normalized.albumId,
            "createdAt" to FieldValue.serverTimestamp(),
            "updatedAt" to FieldValue.serverTimestamp(),
        )
        val docRef = db.collection(SONGS_COLLECTION).add(data).await()
        return docRef.id
    }

    suspend fun updateSong(songId: String, input: SongInput) {
        val normalized = input.normalized()
        require(normalized.title.isNotEmpty()) { "Song title is required." }

        db.collection(SONGS_COLLECTION).document(songId).update(
            mapOf(
                "title" to normalized.title,
                "description" to normalized.description,
                "image" to normalized.image,
                "lyrics" to normalized.lyrics,
                "styles" to normalized.styles,
                "artistId" to normalized.artistId,
                "albumId" to normalized.albumId,
                "updatedAt" to FieldValue.serverTimestamp(),
            )
        ).await()
    }

    suspend fun deleteSong(songId: String, userId: String) {
        val revSnap = db.collection(SONGS_COLLECTION)
            .document(songId)
            .collection(REVISIONS_SUBCOLLECTION)
            .whereEqualTo("userId", userId)
            .get()
            .await()

        if (!revSnap.isEmpty) {
            val batch = db.batch()
            revSnap.documents.forEach { batch.delete(it.reference) }
            batch.commit().await()
        }
        db.collection(SONGS_COLLECTION).document(songId).delete().await()
    }

    fun observeSongRevisions(songId: String, userId: String): Flow<Result<List<SongRevision>>> =
        callbackFlow {
            val registration = db.collection(SONGS_COLLECTION)
                .document(songId)
                .collection(REVISIONS_SUBCOLLECTION)
                .whereEqualTo("userId", userId)
                .addSnapshotListener { snapshot, error ->
                    if (error != null) {
                        trySend(Result.failure(error))
                        return@addSnapshotListener
                    }
                    val items = snapshot?.documents.orEmpty().map { doc ->
                        SongRevision(
                            id = doc.id,
                            songId = doc.getString("songId") ?: songId,
                            userId = doc.getString("userId") ?: userId,
                            versionNumber = (doc.getLong("versionNumber") ?: 1L).toInt(),
                            note = doc.getString("note") ?: "",
                            title = doc.getString("title") ?: "Untitled Song",
                            description = doc.getString("description") ?: "",
                            image = doc.getString("image") ?: "",
                            lyrics = doc.getString("lyrics") ?: "",
                            styles = doc.getString("styles") ?: "",
                            artistId = doc.getString("artistId") ?: "",
                            albumId = doc.getString("albumId") ?: "",
                            createdAt = doc.getTimestamp("createdAt"),
                        )
                    }.sortedWith(
                        compareByDescending<SongRevision> { it.versionNumber }
                            .thenByDescending { it.createdAt?.toDate()?.time ?: 0L }
                    )
                    trySend(Result.success(items))
                }
            awaitClose { registration.remove() }
        }

    suspend fun createSongRevision(
        songId: String,
        userId: String,
        input: SongInput,
        versionNumber: Int,
        note: String = "",
    ): String {
        val normalized = input.normalized()
        require(normalized.title.isNotEmpty()) { "Song title is required to save a revision." }

        val data = hashMapOf(
            "songId" to songId,
            "userId" to userId,
            "versionNumber" to max(1, versionNumber),
            "note" to note.trim().take(ValidationLimits.MAX_TITLE_CHARS),
            "title" to normalized.title,
            "description" to normalized.description,
            "image" to normalized.image,
            "lyrics" to normalized.lyrics,
            "styles" to normalized.styles,
            "artistId" to normalized.artistId,
            "albumId" to normalized.albumId,
            "createdAt" to FieldValue.serverTimestamp(),
        )
        val docRef = db.collection(SONGS_COLLECTION)
            .document(songId)
            .collection(REVISIONS_SUBCOLLECTION)
            .add(data)
            .await()
        return docRef.id
    }

    suspend fun deleteSongRevision(songId: String, revisionId: String) {
        db.collection(SONGS_COLLECTION)
            .document(songId)
            .collection(REVISIONS_SUBCOLLECTION)
            .document(revisionId)
            .delete()
            .await()
    }

    // -------------------------------------------------------------------------
    // Contact Messages
    // -------------------------------------------------------------------------

    suspend fun submitContactMessage(userId: String, input: ContactMessageInput): String {
        val name = input.name.trim().take(ValidationLimits.MAX_CONTACT_NAME_CHARS)
        val email = input.email.trim().take(ValidationLimits.MAX_CONTACT_EMAIL_CHARS)
        val subject = input.subject.trim().take(ValidationLimits.MAX_CONTACT_SUBJECT_CHARS)
        val message = input.message.trim().take(ValidationLimits.MAX_CONTACT_MESSAGE_CHARS)

        require(email.isNotEmpty()) { "Email address is required." }
        require(subject.isNotEmpty()) { "Please enter a subject." }
        require(message.isNotEmpty()) { "Please enter a message." }

        val data = hashMapOf(
            "userId" to userId,
            "name" to name,
            "email" to email,
            "category" to input.category.firestoreValue,
            "subject" to subject,
            "message" to message,
            "createdAt" to FieldValue.serverTimestamp(),
        )
        val docRef = db.collection(CONTACT_COLLECTION).add(data).await()
        return docRef.id
    }

    companion object {
        private const val IDEAS_COLLECTION = "ideas"
        private const val ARTISTS_COLLECTION = "artists"
        private const val ALBUMS_COLLECTION = "albums"
        private const val SONGS_COLLECTION = "songs"
        private const val REVISIONS_SUBCOLLECTION = "revisions"
        private const val CONTACT_COLLECTION = "contactMessages"
    }
}
