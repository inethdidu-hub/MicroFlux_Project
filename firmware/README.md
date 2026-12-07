# ⚙️ MicroFlux Firmware & Mobile Application

[![ESP32](https://img.shields.io/badge/ESP32-Espressif-E7352C?style=flat-square&logo=espressif&logoColor=white)](https://www.espressif.com)
[![Arduino / C++](https://img.shields.io/badge/Arduino%20C%2B%2B-00599C?style=flat-square&logo=c%2B%2B&logoColor=white)](https://www.arduino.cc/)
[![Flutter](https://img.shields.io/badge/Flutter-%2302569B.svg?style=flat-square&logo=Flutter&logoColor=white)](https://flutter.dev)
[![Firebase](https://img.shields.io/badge/Firebase-RealtimeDB-039BE5?style=flat-square&logo=Firebase&logoColor=white)](https://firebase.google.com)
[![ThingSpeak](https://img.shields.io/badge/ThingSpeak-MQTT%20%2F%20ThingHTTP-0076A8?style=flat-square)](https://thingspeak.com)

This directory contains the complete embedded firmware, cloud relay infrastructure, and cross-platform Flutter mobile application for the **MicroFlux Hybrid IoT Anti-Theft Tracker**. Together, these components coordinate real-time localization (GPS, Wi-Fi geolocation, and cellular LBS fallback), magnetic tamper detection, Wi-Fi RSSI proximity estimation, local battery and GSM telemetry, remote SMS management, and instant cloud synchronization.

---

## 📑 Table of Contents

1. [Directory Structure](#-directory-structure)
2. [System & Communication Architecture](#-system--communication-architecture)
3. [ESP32 Embedded Firmware](#-esp32-embedded-firmware)
4. [Hardware Pinout & Power Considerations](#-hardware-pinout--power-considerations)
5. [Mathematical Models & Signal Processing](#-mathematical-models--signal-processing)
6. [Flutter Mobile Application & UI Preview](#-flutter-mobile-application--ui-preview)
7. [Development Environment & Cloud Database](#-development-environment--cloud-database)
8. [App-Side Rate-Limit Watchdog](#-app-side-rate-limit-watchdog)
9. [Remote SMS Command Protocol](#-remote-sms-command-protocol)
10. [Quantitative Validation & Performance Metrics](#-quantitative-validation--performance-metrics)
11. [Live System Demonstrations](#-live-system-demonstrations)
12. [Build, Flash & Deployment Guide](#-build-flash--deployment-guide)

---

## 📂 Directory Structure

```text
firmware/
├── esp32_tracker/
│   ├── esp32_tracker.ino              # Main ESP32 + A9G hybrid tracker firmware
│   ├── relay_server.js                # Authenticated HTTP-to-HTTPS Firebase relay proxy
│   └── a9g_communication_test/        # Standalone UART & AT-command diagnostic sketch
├── lib/
│   ├── main.dart                      # Flutter UI, dashboard, maps, alerts & SMS triggers
│   ├── background_service.dart        # Foreground/background geofencing & telemetry watchdog
│   └── firebase_options.dart          # Firebase platform configuration
├── proxy_server/                      # Lightweight HTTP-to-HTTPS Firebase bridge
├── assets/                            # App icons, alarm audio & documentation screenshots
├── pubspec.yaml                       # Flutter dependencies & asset manifest
└── README.md                          # This documentation
```

---

## 📐 System & Communication Architecture

MicroFlux dynamically selects between **Wi-Fi (Direct HTTPS REST)** when inside a trusted Wi-Fi safe-zone and **GPRS Cellular (ThingSpeak MQTT / ThingHTTP)** when roaming outdoors. This hybrid approach minimizes power draw indoors while guaranteeing uninterrupted anti-theft tracking outdoors.

```mermaid
flowchart TD
    subgraph HW["Hardware Layer - Tracker Module"]
        ESP32["ESP32 Main MCU"]
        A9G["Ai-Thinker A9G GPS/GPRS"]
        Buzzer["Active Piezo Buzzer - GPIO 13"]
        LED["Warning LED - GPIO 14"]
        PWR["PWR_KEY Driver Q2 - GPIO 15"]
        Reed["Reed Tamper Switch - GPIO 32"]
        Divider["Battery Voltage Divider - GPIO 34"]

        ESP32 <-->|UART Serial Link| A9G
        ESP32 -->|GPIO Output| Buzzer
        ESP32 -->|GPIO Output| LED
        ESP32 -->|2s Boot Pulse| PWR
        PWR -->|Power Control| A9G
        Reed -->|Active-Low Input| ESP32
        Divider -->|12-bit ADC Input| ESP32
    end

    subgraph NET["Hybrid Communication Layer"]
        WIFI["Wi-Fi Safe-Zone - HTTPS REST"]
        GPRS["Cellular GPRS - MQTT & ThingHTTP"]
        SMS["Direct GSM SMS Channel"]
    end

    subgraph CLOUD["Cloud Infrastructure"]
        Firebase["Firebase Realtime Database"]
        TS["ThingSpeak Gateway & Proxy"]
    end

    subgraph MOBILE["Mobile Client Layer"]
        App["Flutter Mobile App - Background & UI"]
    end

    ESP32 <-->|Trusted Wi-Fi| WIFI
    WIFI <-->|JSON PATCH / GET| Firebase
    A9G <-->|Cellular Roaming| GPRS
    GPRS <-->|MQTT / ThingHTTP| TS
    TS <-->|Cloud Relay| Firebase
    A9G <-->|AT+CMGS / AT+CMGR| SMS
    SMS <-->|Remote Config & Fallback| App
    App <-->|Realtime SDK Sync| Firebase
```

### 🖼️ Visual Architecture Overview

<p align="center">
  <img src="assets/software_architecture.png" width="760" alt="MicroFlux Hybrid IoT Tracking System Architecture Diagram">
</p>

---

## ⚙️ ESP32 Embedded Firmware

The embedded firmware (`esp32_tracker/esp32_tracker.ino`) is engineered around a **non-blocking state machine** so that long-latency cellular AT transactions never stall local tamper detection, buzzer patterns, or serial NMEA parsing.

### Key Firmware Subsystems

| Subsystem | Implementation Details |
| :--- | :--- |
| **Auto-Boot & Self-Healing Watchdog** | Checks A9G responsiveness on startup via `AT` probes; pulses `GPIO 15` (`PWR_KEY` via transistor `Q2`) for `2 s` if offline. Monitors A9G serial activity with a `45 s` GPRS watchdog and automatically re-initializes GPRS after `3` consecutive HTTP failures. |
| **Tri-Mode Localization Pipeline** | Prioritizes **Wi-Fi Geolocation** (Unwired Labs API) indoors, **GPS Satellite Lock** (`TinyGPS++` NMEA parsing at `AT+GPSRD=2`) outdoors, and **Cellular Tower LBS** fallback when satellites are obstructed. |
| **Smart Wi-Fi Safe-Zone Manager** | Periodically scans for the user-configured safe Wi-Fi network stored in non-volatile flash (`Preferences`). Switches to low-power Wi-Fi HTTPS telemetry when connected and resumes cellular GPRS upon leaving the safe zone. |
| **Non-Blocking Local Alert Engine** | Drives independent audible (`GPIO 13`) and visual (`GPIO 14`) alert patterns for magnetic tamper events, geofence/proximity breaches, and manual app triggers without blocking main loop telemetry. |
| **Stationary GPS Drift Suppression** | Compares new GPS fixes against `lastUploadedLat` / `lastUploadedLon` using geodesic distance before uploading, filtering out stationary satellite jitter while preserving immediate tamper updates. |
| **Persistent Flash Configuration** | Uses ESP32 `Preferences` (`system-config` namespace) to retain Wi-Fi SSID/password, owner phone number, cellular APN, ringcut preference, and alert states across power cycles. |

### 💻 Firmware Source Preview (Arduino IDE)

<p align="center">
  <img src="assets/arduino_ide.jpg" width="780" alt="ESP32 Tracker Firmware in Arduino IDE 2.3.8">
  <br>
  <em>Figure: <code>esp32_tracker.ino</code> open in Arduino IDE 2.3.8 showing the non-blocking HTTP state machine, GPS drift filtering, and Wi-Fi geolocation variables.</em>
</p>

---

## 🔌 Hardware Pinout & Power Considerations

| ESP32 Pin | Connected Component | Signal Direction / Type | Function |
| :--- | :--- | :--- | :--- |
| **GPIO 13 (IO13)** | Active Piezo Buzzer (`LS1` via `Q1`) | Digital Output | Audible non-blocking Beep-Beep alarm & startup self-test |
| **GPIO 14 (IO14)** | Warning LED (`D1`) | Digital Output (Active-High) | Visual tamper & proximity alert indicator |
| **GPIO 15 (IO15)** | A9G `PWR_KEY` (via `Q2`) | Digital Output (`2 s` pulse) | Hardware power-on and watchdog reset of the A9G module |
| **GPIO 32 (IO32)** | Magnetic Reed Switch | Digital Input | Tamper detection sensor for unauthorized device removal |
| **GPIO 34 (IO34)** | Battery Voltage Divider | Analog Input (12-bit ADC) | Midpoint of `100 kΩ / 100 kΩ` divider for local Li-Ion sensing |
| **UART TX / RX** | A9G `RXD` / `TXD` | Full-Duplex Serial (`115200 bps`) | AT commands, NMEA GPS stream, GPRS HTTP/MQTT & SMS I/O |
| **GND** | Shared System Ground | Power Reference | Common ground across ESP32, A9G, and LM2596 output |
| **VBAT (A9G)** | LM2596 Buck Output (`+4.2 V`) | Regulated Power Rail | Dedicated high-current supply for cellular burst transmissions |

> [!IMPORTANT]
> Cellular network registration, GPRS transmissions, and LBS sweeps draw instantaneous current surges up to **2 A**. Maintain short, thick copper bypass traces/wires directly from the LM2596 buck converter (`4.2 V` / `GND`) and a bulk decoupling capacitor (`1000 µF`) at the A9G `VBAT` pins to prevent brownout resets.

---

## 🧮 Mathematical Models & Signal Processing

All estimation and filtering algorithms below are implemented directly in `esp32_tracker.ino` and the Flutter mobile client (`lib/main.dart`, `lib/background_service.dart`).

### 1. Exponential Moving Average (EMA) RSSI Filter

Raw indoor Wi-Fi RSSI measurements fluctuate heavily due to multipath fading and human body shadowing. Before computing proximity distance, the ESP32 applies a first-order **Exponential Moving Average (EMA)** low-pass filter (`esp32_tracker.ino`):

$$\mathrm{RSSI}_{\mathrm{smooth}}[k] = \alpha \cdot \mathrm{RSSI}_{\mathrm{raw}}[k] + (1 - \alpha) \cdot \mathrm{RSSI}_{\mathrm{smooth}}[k - 1]$$

Where:
* $\mathrm{RSSI}_{\mathrm{raw}}[k]$ is the instantaneous Wi-Fi signal strength (`WiFi.RSSI()`) in $\mathrm{dBm}$ at sample $k$.
* $\mathrm{RSSI}_{\mathrm{smooth}}[k]$ is the filtered signal strength initialized to $\mathrm{RSSI}_{\mathrm{raw}}[0]$ on the first valid read.
* $\alpha = 0.25$ is the smoothing factor (giving $25\%$ weight to the latest sample and $75\%$ to historical inertia), effectively suppressing false proximity alarms from transient signal dips.

---

### 2. Log-Distance Path Loss Model (Indoor Proximity Estimation)

Using the smoothed RSSI value, the tracker estimates radial distance $d$ from the reference Wi-Fi access point via the **Log-Distance Path Loss Model**:

$$\mathrm{RSSI}(d) = A - 10\,n \log_{10}(d)$$

Solving for $d$ yields the exact expression executed on the ESP32 (`pow(10.0, (-45.0 - smoothedRssi) / 28.0)`):

$$d = 10^{\frac{A - \mathrm{RSSI}_{\mathrm{smooth}}}{10\,n}}$$

Where:
* $d$ = Estimated indoor proximity distance in meters ($\mathrm{m}$).
* $A = -45.0\ \mathrm{dBm}$ = Calibrated reference signal strength measured at $d_0 = 1\ \mathrm{m}$.
* $n = 2.8$ = Indoor path-loss exponent (empirically tuned for typical rooms with light obstructions; $10n = 28.0$).

---

### 3. Outdoor Geodesic Distance (Haversine Formulation)

When operating outdoors via GPS, both the ESP32 drift filter (`TinyGPSPlus::distanceBetween`) and the Flutter background service (`Geolocator.distanceBetween`) compute the great-circle separation $D$ between the user's smartphone $(\phi_1, \lambda_1)$ and the tracker $(\phi_2, \lambda_2)$:

$$a = \sin^2\!\left(\frac{\phi_2 - \phi_1}{2}\right) + \cos(\phi_1)\cos(\phi_2)\sin^2\!\left(\frac{\lambda_2 - \lambda_1}{2}\right)$$

$$D = 2R \arcsin\!\left(\sqrt{a}\right)$$

Where $R \approx 6{,}371{,}000\ \mathrm{m}$ is Earth's mean radius, and $\phi, \lambda$ are latitude and longitude in radians. A **Proximity Risk Alert** is raised whenever:

$$D > D_{\mathrm{limit}}$$

where $D_{\mathrm{limit}}$ is the user-configurable safety threshold (default `20 m`).

---

### 4. NMEA-0183 Coordinate Conversion

Raw GPS sentences from the A9G arrive in `DDMM.MMMM` (latitude) and `DDDMM.MMMM` (longitude) format. The firmware converts them to signed decimal degrees via:

$$\theta_{\mathrm{dec}} = s \cdot \left(\mathrm{degrees} + \frac{\mathrm{minutes}}{60}\right), \qquad s = \begin{cases} +1 & \text{if hemisphere} \in \{\mathrm{N},\, \mathrm{E}\} \\ -1 & \text{if hemisphere} \in \{\mathrm{S},\, \mathrm{W}\} \end{cases}$$

---

### 5. Local Battery Voltage Divider & Li-Ion State-of-Charge (SoC)

To prevent ADC noise, `readLocalBattery()` averages $N = 20$ consecutive 12-bit readings on `GPIO 34` (`0` to `4095` at $V_{\mathrm{ref}} = 3.3\ \mathrm{V}$):

$$\overline{\mathrm{ADC}} = \frac{1}{20}\sum_{i=1}^{20} \mathrm{ADC}_i$$

$$V_{\mathrm{ADC}} = \frac{\overline{\mathrm{ADC}}}{4095} \times 3.3\ \mathrm{V}$$

Using a matched resistor divider ($R_1 = R_2 = 100\ \mathrm{k}\Omega$), the true Li-Ion terminal voltage $V_{\mathrm{batt}}$ is reconstructed as:

$$V_{\mathrm{batt}} = V_{\mathrm{ADC}} \times \frac{R_1 + R_2}{R_2} = 2\,V_{\mathrm{ADC}}$$

Finally, battery percentage is linearly mapped across the nominal single-cell Li-Ion operating window ($V_{\min} = 3.3\ \mathrm{V}$ to $V_{\max} = 4.2\ \mathrm{V}$) and clamped to $[0\%, 100\%]$:

$$\mathrm{SoC}\ (\%) = \min\!\left(100,\; \max\!\left(0,\; \frac{V_{\mathrm{batt}} - 3.3}{4.2 - 3.3} \times 100\right)\right)$$

---

### 6. GSM Signal Strength (CSQ) to Power (dBm) Mapping

Every `30 s`, the ESP32 polls `AT+CSQ` from the A9G module. Per 3GPP TS 27.007, the integer CSQ index ($0 \le \mathrm{CSQ} \le 31$) maps linearly to received cellular signal power:

$$P_{\mathrm{dBm}} = -113 + 2 \times \mathrm{CSQ}$$

The Flutter app classifies the received CSQ value into five real-time diagnostic tiers:

| CSQ Range | Equivalent Power ($P_{\mathrm{dBm}}$) | Mobile App Status Label | Diagnostic Interpretation |
| :---: | :---: | :--- | :--- |
| `0` (or `99`) | $\le -113\ \mathrm{dBm}$ / Unknown | **No Signal** | No cellular network detected; check SIM / antenna |
| `1 – 9` | $-111$ to $-95\ \mathrm{dBm}$ | **Very Weak** | Critical signal; high risk of GPRS dropouts |
| `10 – 14` | $-93$ to $-85\ \mathrm{dBm}$ | **Poor Connection** | Marginal link; higher module transmit power draw |
| `15 – 19` | $-83$ to $-75\ \mathrm{dBm}$ | **Stable Connection** | Reliable normal tracking and command sync |
| `20 – 31` | $-73$ to $-51\ \mathrm{dBm}$ | **Excellent Connection** | Optimal low-latency cellular tracking performance |

---

## 📱 Flutter Mobile Application & UI Preview

The companion Flutter application (`lib/main.dart`, `lib/background_service.dart`) pairs live Firebase Realtime Database streams with an Android background geofencing service.

### Live Dashboard States

| System Secure Mode | Tamper Alert Mode (`DEVICE REMOVED`) |
| :---: | :---: |
| <img src="assets/mobile_dashboard_secure.jpg" width="290" alt="MicroFlux Mobile App - System Secure State"> | <img src="assets/mobile_dashboard_alert.jpg" width="290" alt="MicroFlux Mobile App - Device Removed Tamper Alert"> |
| *Normal operation (`SYSTEM SECURE`): live `100%` battery arc gauge, `1.2 m` proximity vs. `20 m` safety limit, and active remote **Buzzer** control.* | *Active alert (`DEVICE REMOVED`): dynamic crimson header triggered by reed-switch tamper separation, showing `0.8 m` live distance and instant alert controls.* |

### Key App Features

* **Dynamic Security Header & Arc Battery Gauge:** Shifts visually between **System Secure** and **Device Removed / Risk Zone** alert palettes while rendering a custom-painted battery gauge synchronized to the ESP32 telemetry.
* **6-Tile Quick Action Grid:** One-tap controls for **LED Light**, **Buzzer**, **Ringcut**, **Phone Alarm**, **GPS Map** (Google Maps live tracking), and **SMS Location** fallback request.
* **Background Geofence & Low-Battery Notifier:** Runs continuously via `flutter_background_service` to trigger audible alarms and push notifications at critical battery thresholds (`20%`, `10%`, `5%`, `3%`).
* **One-Tap Provisioning & Sign-Out:** Onboarding saves SIM/Wi-Fi details to Firebase and pre-populates the SMS composer with `WIFI:SSID,Password`; signing out stops background services and opens an SMS pre-filled with `WIFI:RESET`.

---

## 💻 Development Environment & Cloud Database

| Flutter Client Source (`lib/main.dart`) | Firebase Realtime Database JSON Tree |
| :---: | :---: |
| <img src="assets/vscode_main_dart.jpg" width="420" alt="VS Code showing Flutter main.dart"> | <img src="assets/firebase_rtdb.jpg" width="320" alt="Firebase Realtime Database JSON structure"> |
| *VS Code workspace displaying `MicroFluxApp`, Firebase initialization, and background service bootstrapping.* | *Live Firebase RTDB schema separating `/bag_data` (telemetry: `lat`, `lon`, `battery`, `csq`, `tamper`, `wifi_dist`) from `/commands` (controls & thresholds).* |

---

## 🔄 App-Side Rate-Limit Watchdog

During GPRS cellular fallback, the A9G exchanges data through ThingSpeak, which enforces a **15-second minimum interval** between consecutive channel updates. Without intervention, the tracker could not clear `send_sms_location` back to `false` immediately after executing it, risking duplicate SMS replies.

To solve this cleanly without adding cellular overhead, the Flutter client implements an **App-Side 20-Second Debounce Watchdog**:

```mermaid
sequenceDiagram
    participant User as User
    participant App as Flutter App
    participant FB as Firebase RTDB
    participant TS as ThingSpeak Proxy
    participant MCU as ESP32 + A9G

    User->>App: Tap "SMS Location"
    App->>FB: Write send_sms_location = true
    App->>App: Start 20 s Watchdog Timer
    MCU->>TS: Poll commands over GPRS
    TS->>FB: Fetch /commands.json
    FB-->>MCU: send_sms_location = true
    MCU->>User: Send GPS / Google Maps SMS
    Note over App: 20 s Watchdog expires
    App->>FB: Auto-reset send_sms_location = false
    Note over FB,MCU: Prevents duplicate SMS despite 15 s ThingSpeak rate limit
```

---

## ✉️ Remote SMS Command Protocol

Send any of the following commands directly to the SIM card installed in the A9G module for out-of-band configuration and recovery:

| Command Syntax | Action & Device Response |
| :--- | :--- |
| `WIFI:SSID,Password` | Persists new Wi-Fi credentials to ESP32 flash (`Preferences`), replies with a confirmation SMS, and reboots to join the new network. |
| `WIFI:RESET` / `WIFI:CLEAR` | Erases saved Wi-Fi credentials from flash memory, replies with confirmation, and reboots into pure GPRS cellular tracking mode. |
| `STATUS` | Replies with a live report containing GPS latitude/longitude, a clickable Google Maps link, battery percentage, tamper state, GPRS state, and ringcut status. |
| `APN:ApnName` | Updates the cellular data APN stored in flash (defaults to `mobitel`). |

---

## 📊 Quantitative Validation & Performance Metrics

Measured during system-level field and indoor validation:

| Test Scenario | Active Link Mode | Average Latency | Reliability / Success Rate | Positioning Accuracy |
| :--- | :--- | :---: | :---: | :--- |
| **Proximity Alert** | Wi-Fi (Direct Firebase REST) | $< 1.0\ \mathrm{s}$ | $100\%$ | Indoor RSSI Model |
| **Proximity Alert** | GPRS (ThingHTTP / MQTT) | $\sim 8.0\ \mathrm{s}$ | $95\%$ | $3 - 5\ \mathrm{m}$ (Outdoor GPS) |
| **SMS Location Trigger** | GPRS (ThingHTTP) | $\sim 12.0\ \mathrm{s}$ | $98\%$ | $3 - 5\ \mathrm{m}$ (Outdoor GPS) |
| **Magnetic Tamper Alert** | Wi-Fi / GPRS | $< 1.0\ \mathrm{s}$ | $100\%$ | Instant Hardware Input |

---

## 🎥 Live System Demonstrations

| Proximity Threshold Breach & Alarm Demo | Instant Magnetic Tamper Detection Demo |
| :---: | :---: |
| [![Proximity Threshold Breach & Alarm Demo](https://img.youtube.com/vi/WsFquIaDV2k/hqdefault.jpg)](https://youtube.com/shorts/WsFquIaDV2k) | [![Instant Magnetic Tamper Detection Demo](https://img.youtube.com/vi/nIRhGEgOnHw/hqdefault.jpg)](https://youtube.com/shorts/nIRhGEgOnHw) |
| [![Watch on YouTube](https://img.shields.io/badge/Watch%20Demo-YouTube%20Shorts-FF0000?style=for-the-badge&logo=youtube&logoColor=white)](https://youtube.com/shorts/WsFquIaDV2k) | [![Watch on YouTube](https://img.shields.io/badge/Watch%20Demo-YouTube%20Shorts-FF0000?style=for-the-badge&logo=youtube&logoColor=white)](https://youtube.com/shorts/nIRhGEgOnHw) |
| *Real-time alarm activation when the tracker exceeds the user-defined safety distance threshold.* | *Instant local buzzer/LED and mobile alert triggered upon separating the tracker from its magnetic slidable holder.* |

---

## 🚀 Build, Flash & Deployment Guide

### 1. Flashing the ESP32 Firmware

1. Open [esp32_tracker/esp32_tracker.ino](esp32_tracker/esp32_tracker.ino) in **Arduino IDE** (`v2.x` recommended).
2. Install the **ESP32 Board Package** by Espressif Systems and select `Tools → Board → ESP32 Dev Module`.
3. Install required libraries via Library Manager:
   * `TinyGPSPlus` (Mikal Hart)
   * Built-in ESP32 Core libraries: `WiFi`, `WiFiClientSecure`, `HTTPClient`, `Preferences`
4. Replace the placeholder credentials in `esp32_tracker.ino` (never commit live secrets to public repos):
   * ThingSpeak ThingHTTP keys (`tsGetCommandsKey`, `tsWriteTelemetryKey`, `tsResetCommandsKey`)
   * ThingSpeak MQTT credentials (`tsChannelID`, `tsMqttClientID`, `tsMqttUsername`, `tsMqttPassword`)
   * Unwired Labs Wi-Fi Geolocation token (`unwiredToken`) and default Wi-Fi/APN settings
5. Connect the ESP32 over USB, select the COM port, compile, and flash. Verify the dual startup buzzer beep and `115200 bps` Serial Monitor output.

### 2. Running the HTTP-to-HTTPS Relay Proxy (Optional for A9G)

The A9G cellular stack uses lightweight HTTP requests; `esp32_tracker/relay_server.js` provides a secure, token-authenticated bridge to Firebase RTDB over HTTPS:

```bash
export FIREBASE_HOST="your-project-id-default-rtdb.firebaseio.com"
export DEVICE_TOKEN="your_32_plus_char_random_secret_token"
node esp32_tracker/relay_server.js
```

### 3. Building & Running the Flutter Mobile App

1. Ensure the **Flutter SDK** is installed and run `flutter doctor`.
2. From inside the `firmware/` directory, install packages:
   ```bash
   flutter pub get
   ```
3. Configure Firebase for Android/iOS (`lib/firebase_options.dart` and `android/app/google-services.json`).
4. Connect an Android/iOS device and launch:
   ```bash
   flutter run
   ```
