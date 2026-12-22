package app.songcodex.android.data

import android.content.Context
import androidx.credentials.CredentialManager
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import androidx.credentials.exceptions.GetCredentialCancellationException
import androidx.credentials.exceptions.NoCredentialException
import app.songcodex.android.R
import com.google.android.libraries.identity.googleid.GetGoogleIdOption
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import com.google.firebase.Firebase
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.auth.FirebaseUser
import com.google.firebase.auth.GoogleAuthProvider
import com.google.firebase.auth.UserProfileChangeRequest
import com.google.firebase.auth.auth
import kotlinx.coroutines.channels.awaitClose
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.callbackFlow
import kotlinx.coroutines.tasks.await

class AuthRepository(
    private val auth: FirebaseAuth = Firebase.auth,
) {
    val authState: Flow<FirebaseUser?> = callbackFlow {
        val listener = FirebaseAuth.AuthStateListener { firebaseAuth ->
            trySend(firebaseAuth.currentUser)
        }
        auth.addAuthStateListener(listener)
        trySend(auth.currentUser)
        awaitClose { auth.removeAuthStateListener(listener) }
    }

    val currentUser: FirebaseUser?
        get() = auth.currentUser

    suspend fun signInWithEmail(email: String, password: String) {
        auth.signInWithEmailAndPassword(email.trim(), password).await()
    }

    suspend fun signUpWithEmail(email: String, password: String, displayName: String) {
        val result = auth.createUserWithEmailAndPassword(email.trim(), password).await()
        val trimmedName = displayName.trim()
        if (trimmedName.isNotEmpty() && result.user != null) {
            val request = UserProfileChangeRequest.Builder()
                .setDisplayName(trimmedName)
                .build()
            result.user?.updateProfile(request)?.await()
        }
    }

    suspend fun resetPassword(email: String) {
        auth.sendPasswordResetEmail(email.trim()).await()
    }

    suspend fun updateDisplayName(displayName: String) {
        val user = auth.currentUser ?: error("No signed-in user.")
        val request = UserProfileChangeRequest.Builder()
            .setDisplayName(displayName.trim())
            .build()
        user.updateProfile(request).await()
    }

    /**
     * Signs in via Android Credential Manager using Google ID Token and links it with Firebase Auth.
     * Note: Google Sign-In on Android requires a Google account on the device/emulator and the app's
     * SHA-1 fingerprint registered in Firebase Project Settings.
     */
    suspend fun signInWithGoogle(activityContext: Context) {
        val webClientId = activityContext.getString(R.string.default_web_client_id)
        val credentialManager = CredentialManager.create(activityContext)

        val response = try {
            val googleIdOption = GetGoogleIdOption.Builder()
                .setFilterByAuthorizedAccounts(false)
                .setServerClientId(webClientId)
                .setAutoSelectEnabled(false)
                .build()
            val request = GetCredentialRequest.Builder()
                .addCredentialOption(googleIdOption)
                .build()
            credentialManager.getCredential(request = request, context = activityContext)
        } catch (noCred: NoCredentialException) {
            // Fallback to explicit Google Sign-In modal prompt
            val signInOption = GetSignInWithGoogleOption.Builder(webClientId).build()
            val fallbackRequest = GetCredentialRequest.Builder()
                .addCredentialOption(signInOption)
                .build()
            try {
                credentialManager.getCredential(request = fallbackRequest, context = activityContext)
            } catch (_: NoCredentialException) {
                throw IllegalStateException(
                    "No Google account available on this device/emulator. Sign into Google in Android Settings, or use Email/Password.",
                    noCred
                )
            }
        } catch (cancelled: GetCredentialCancellationException) {
            throw IllegalStateException("Google sign-in was cancelled.", cancelled)
        }

        val credential = response.credential
        if (credential is CustomCredential &&
            credential.type == GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL
        ) {
            val googleIdToken = GoogleIdTokenCredential.createFrom(credential.data)
            val firebaseCred = GoogleAuthProvider.getCredential(googleIdToken.idToken, null)
            auth.signInWithCredential(firebaseCred).await()
        } else {
            error("Unexpected credential type received from Google Sign-In.")
        }
    }

    fun signOut() {
        auth.signOut()
    }
}
