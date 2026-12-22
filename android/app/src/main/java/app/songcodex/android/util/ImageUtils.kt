package app.songcodex.android.util

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.Uri
import android.util.Base64
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import app.songcodex.android.model.ValidationLimits
import java.io.ByteArrayOutputStream
import kotlin.math.max
import kotlin.math.roundToInt

/**
 * Resizes an image URI into a compact Base64 JPEG data URL matching the Firestore
 * security rules <= 200,000 char constraint so images sync seamlessly with Web.
 */
fun resizeGalleryImageToDataUrl(context: Context, uri: Uri): String {
    val inputBytes = context.contentResolver.openInputStream(uri)?.use { it.readBytes() }
        ?: throw IllegalArgumentException("Could not read selected image.")

    val original = BitmapFactory.decodeByteArray(inputBytes, 0, inputBytes.size)
        ?: throw IllegalArgumentException("Only valid JPG or PNG images are supported.")

    val maxDim = 640
    val longest = max(original.width, original.height)
    val scaled = if (longest > maxDim) {
        val ratio = maxDim.toFloat() / longest.toFloat()
        val targetW = max(1, (original.width * ratio).roundToInt())
        val targetH = max(1, (original.height * ratio).roundToInt())
        Bitmap.createScaledBitmap(original, targetW, targetH, true).also {
            if (it != original) original.recycle()
        }
    } else {
        original
    }

    val qualities = intArrayOf(84, 70, 55, 40)
    for (quality in qualities) {
        val out = ByteArrayOutputStream()
        scaled.compress(Bitmap.CompressFormat.JPEG, quality, out)
        val encoded = Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)
        val dataUrl = "data:image/jpeg;base64,$encoded"
        if (dataUrl.length <= ValidationLimits.MAX_IMAGE_CHARS) {
            if (scaled !== original) scaled.recycle()
            return dataUrl
        }
    }

    if (scaled !== original) scaled.recycle()
    throw IllegalArgumentException("Image is too large even after compression. Try a smaller JPG or PNG.")
}

fun decodeDataUrlBitmap(dataUrl: String): ImageBitmap? {
    val commaIndex = dataUrl.indexOf(',')
    if (commaIndex <= 0 || commaIndex + 1 >= dataUrl.length) return null
    return try {
        val base64 = dataUrl.substring(commaIndex + 1)
        val bytes = Base64.decode(base64, Base64.DEFAULT)
        BitmapFactory.decodeByteArray(bytes, 0, bytes.size)?.asImageBitmap()
    } catch (_: Throwable) {
        null
    }
}
