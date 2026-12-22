import java.util.Base64
import org.gradle.api.GradleException
import org.jetbrains.kotlin.gradle.dsl.JvmTarget

plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
    alias(libs.plugins.kotlin.compose)
    alias(libs.plugins.google.services)
}

val googleServicesFile = layout.projectDirectory.file("google-services.json").asFile
if (!googleServicesFile.exists()) {
    val encodedConfig = System.getenv("GOOGLE_SERVICES_JSON_BASE64")?.trim()
    if (!encodedConfig.isNullOrEmpty()) {
        googleServicesFile.writeBytes(Base64.getDecoder().decode(encodedConfig))
    }
}

tasks.configureEach {
    if (name.endsWith("GoogleServices")) {
        doFirst {
            if (!googleServicesFile.exists()) {
                throw GradleException(
                    "Missing android/app/google-services.json. Download it via Firebase CLI " +
                        "(`npx -y firebase-tools@latest apps:sdkconfig ANDROID <ANDROID_APP_ID> --project song-codex --out android/app/google-services.json`), " +
                        "copy android/app/google-services.example.json with your Firebase credentials, " +
                        "or set GOOGLE_SERVICES_JSON_BASE64."
                )
            }
        }
    }
}

android {
    namespace = "app.songcodex.android"
    compileSdk = 35

    defaultConfig {
        applicationId = "app.songcodex.android"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0-beta"

        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    buildFeatures {
        compose = true
        buildConfig = true
    }
}

kotlin {
    compilerOptions {
        jvmTarget.set(JvmTarget.JVM_17)
    }
}

dependencies {
    implementation(libs.androidx.core.ktx)
    implementation(libs.androidx.lifecycle.runtime.ktx)
    implementation(libs.androidx.lifecycle.runtime.compose)
    implementation(libs.androidx.lifecycle.viewmodel.compose)
    implementation(libs.androidx.activity.compose)

    implementation(platform(libs.androidx.compose.bom))
    implementation(libs.androidx.compose.ui)
    implementation(libs.androidx.compose.ui.graphics)
    implementation(libs.androidx.compose.ui.tooling.preview)
    implementation(libs.androidx.compose.material3)
    implementation(libs.androidx.compose.material.icons.extended)
    implementation(libs.androidx.navigation.compose)

    implementation(platform(libs.firebase.bom))
    implementation(libs.firebase.auth)
    implementation(libs.firebase.firestore)

    implementation(libs.androidx.credentials)
    implementation(libs.androidx.credentials.play.services.auth)
    implementation(libs.googleid)

    implementation(libs.androidx.datastore.preferences)
    implementation(libs.coil.compose)
    implementation(libs.kotlinx.coroutines.play.services)

    testImplementation(libs.junit)
    androidTestImplementation(libs.androidx.junit)
    androidTestImplementation(libs.androidx.espresso.core)
    androidTestImplementation(platform(libs.androidx.compose.bom))
    androidTestImplementation(libs.androidx.compose.ui.test.junit4)
    debugImplementation(libs.androidx.compose.ui.tooling)
    debugImplementation(libs.androidx.compose.ui.test.manifest)
}
