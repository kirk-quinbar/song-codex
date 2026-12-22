<#
.SYNOPSIS
Builds, installs, and launches SongCodex Android on a running or configured Android Emulator.

.DESCRIPTION
1. Verifies Java (JDK 17+), Android SDK (ANDROID_HOME / LOCALAPPDATA\Android\Sdk), adb, and emulator.
2. Starts the first available AVD if no emulator is currently booted (unless -SkipBoot is set).
3. Compiles the debug APK (via gradlew.bat if present or system gradle / Android Studio Gradle).
4. Installs app-debug.apk on the emulator and launches app.songcodex.android/.MainActivity.
#>
param(
    [string]$AvdName = "",
    [switch]$SkipBuild,
    [switch]$RunUnitTests
)

$ErrorActionPreference = "Stop"
$AndroidRoot = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host "=== SongCodex Android Emulator Runner ===" -ForegroundColor Cyan

# Locate Android SDK
$SdkPath = $env:ANDROID_HOME
if (-not $SdkPath) { $SdkPath = $env:ANDROID_SDK_ROOT }
if (-not $SdkPath -and (Test-Path "$env:LOCALAPPDATA\Android\Sdk")) {
    $SdkPath = "$env:LOCALAPPDATA\Android\Sdk"
}
if (-not $SdkPath -or -not (Test-Path $SdkPath)) {
    Write-Error "Android SDK not found. Set ANDROID_HOME or install Android Studio SDK to $env:LOCALAPPDATA\Android\Sdk."
    exit 1
}

$Adb = Join-Path $SdkPath "platform-tools\adb.exe"
$Emulator = Join-Path $SdkPath "emulator\emulator.exe"
if (-not (Test-Path $Adb)) {
    Write-Error "adb.exe not found at $Adb. Install Android SDK Platform-Tools in Android Studio SDK Manager."
    exit 1
}

# Check JDK
if (-not (Get-Command java -ErrorAction SilentlyContinue)) {
    Write-Error "Java (JDK 17+) was not found on PATH. Install Microsoft OpenJDK 17+ or add Android Studio JBR to PATH."
    exit 1
}

Push-Location $AndroidRoot
try {
    # Ensure gitignored Firebase config exists locally before building
    $GoogleServicesPath = Join-Path $AndroidRoot "app\google-services.json"
    if (-not (Test-Path $GoogleServicesPath)) {
        if ($env:GOOGLE_SERVICES_JSON_BASE64) {
            [IO.File]::WriteAllBytes($GoogleServicesPath, [Convert]::FromBase64String($env:GOOGLE_SERVICES_JSON_BASE64.Trim()))
            Write-Host "Restored app\google-services.json from GOOGLE_SERVICES_JSON_BASE64." -ForegroundColor Yellow
        } elseif (-not $SkipBuild) {
            Write-Error "Missing android/app/google-services.json. Run 'npx -y firebase-tools@latest apps:sdkconfig ANDROID <ANDROID_APP_ID> --project song-codex --out android/app/google-services.json' or copy android/app/google-services.example.json."
            exit 1
        }
    }

    # Locate Gradle runner
    $GradleCmd = $null
    if (Test-Path (Join-Path $AndroidRoot "gradlew.bat")) {
        $GradleCmd = ".\gradlew.bat"
    } elseif (Get-Command gradle -ErrorAction SilentlyContinue) {
        $GradleCmd = "gradle"
    } else {
        Write-Error "Neither gradlew.bat nor system 'gradle' was found. Open c:\Antigravity\android in Android Studio once to generate the Gradle wrapper, or install Gradle 8.13+."
        exit 1
    }

    if ($RunUnitTests) {
        Write-Host "Running unit tests..." -ForegroundColor Yellow
        & $GradleCmd testDebugUnitTest
        if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    }

    if (-not $SkipBuild) {
        Write-Host "Building Debug APK..." -ForegroundColor Yellow
        & $GradleCmd assembleDebug
        if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    }

    # Check if an emulator/device is already attached
    $DevicesOutput = & $Adb devices
    $HasDevice = ($DevicesOutput | Select-String -Pattern "emulator-\d+\s+device|device$").Length -gt 0

    if (-not $HasDevice) {
        if (-not (Test-Path $Emulator)) {
            Write-Error "No connected emulator found and emulator.exe is missing at $Emulator."
            exit 1
        }
        if (-not $AvdName) {
            $Avds = & $Emulator -list-avds
            $AvdName = ($Avds | Select-Object -First 1)
        }
        if (-not $AvdName) {
            Write-Error "No Android Virtual Devices (AVDs) exist yet. Create one in Android Studio > Device Manager (e.g. Pixel 8, API 35 with Google Play)."
            exit 1
        }
        Write-Host "Booting Android Emulator AVD: $AvdName ..." -ForegroundColor Yellow
        Start-Process -FilePath $Emulator -ArgumentList "-avd", $AvdName, "-netdelay", "none", "-netspeed", "full" | Out-Null

        Write-Host "Waiting for emulator boot completion..." -ForegroundColor Yellow
        & $Adb wait-for-device
        do {
            Start-Sleep -Seconds 2
            $bootCompleted = (& $Adb shell getprop sys.boot_completed 2>$null).Trim()
        } while ($bootCompleted -ne "1")
    }

    $ApkPath = Join-Path $AndroidRoot "app\build\outputs\apk\debug\app-debug.apk"
    if (-not (Test-Path $ApkPath)) {
        Write-Error "APK not found at $ApkPath"
        exit 1
    }

    Write-Host "Installing APK onto emulator..." -ForegroundColor Yellow
    & $Adb install -r $ApkPath
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

    Write-Host "Launching SongCodex..." -ForegroundColor Green
    & $Adb shell am start -n "app.songcodex.android/.MainActivity"
}
finally {
    Pop-Location
}
