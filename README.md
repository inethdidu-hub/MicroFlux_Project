# 🛡️ MicroFlux: Hybrid IoT Smart Anti-Theft Tracker

[![Flutter](https://img.shields.io/badge/Flutter-%2302569B.svg?style=flat-square&logo=Flutter&logoColor=white)](https://flutter.dev)
[![Arduino / C++](https://img.shields.io/badge/Arduino%20C%2B%2B-00599C?style=flat-square&logo=c%2B%2B&logoColor=white)](https://www.arduino.cc/)
[![ESP32](https://img.shields.io/badge/ESP32-Espressif-E7352C?style=flat-square&logo=espressif&logoColor=white)](https://www.espressif.com)
[![Firebase](https://img.shields.io/badge/Firebase-RealtimeDB-039BE5?style=flat-square&logo=Firebase&logoColor=white)](https://firebase.google.com)
[![ThingSpeak](https://img.shields.io/badge/ThingSpeak-MQTT--Broker-blue?style=flat-square)](https://thingspeak.com)

MicroFlux is a hybrid hardware-software IoT security system designed to prevent theft and track valuables (e.g., bags, vehicles) in real-time. It leverages an ESP32 microcontroller interfaced with an Ai-Thinker A9G cellular/GPS module, linked to a Firebase Realtime Database and controlled via a premium Flutter mobile application.

> [!TIP]
> Looking for deep-dive embedded firmware, mathematical models, Flutter app architecture, and flashing instructions? See the dedicated **[Firmware & Mobile App Documentation](firmware/README.md)**.

---

## 📁 Repository Overview

| Directory | Contents |
| :--- | :--- |
| **[`firmware/`](firmware/)** | ESP32 tracker firmware (`esp32_tracker.ino`), Flutter mobile app (`lib/`), HTTP-to-HTTPS relay proxies, and **[Firmware & App README](firmware/README.md)**. |
| **[`pcb/`](pcb/)** | Altium Designer schematics (`esp32 schematic.SchDoc`), 2-layer PCB layouts, Gerber fabrication outputs, BOM, and **[PCB & Schematic README](pcb/README.md)**. |
| **[`hardware/`](hardware/)** | SolidWorks 2024 3-tier mechanical enclosure CAD assemblies, STEP AP214 parts, and **[Hardware Enclosure README](hardware/README.md)**. |

---

## ⚡ Key Features

*   **Dual-Mode Localization:** High-accuracy GPS tracking combined with Wi-Fi geolocation and cellular tower LBS (Location Based Services) fallback for indoor tracking.
*   **Smart Wi-Fi Safe-Zones:** Automatically senses home/safe Wi-Fi networks to dynamically switch off high-power GPRS cellular tracking, extending battery life.
*   **Independent Warning Systems:** Dynamic, non-blocking warning alarms (Beep-Beep warning tone) on GPIO 13 and LED alerts on GPIO 14.
*   **Local Battery ADC Sensing:** Hardware-level voltage division monitored locally via ESP32 ADC (GPIO 34) for accurate live battery metrics.
*   **Live GSM Signal Tracking:** Continuous signal strength (CSQ) polling, allowing the mobile app to monitor cellular connection quality (Excellent, Stable, Poor, Very Weak, No Signal) in real-time.
*   **Remote SMS Configuration & Sign Out:** Reset or update tracker Wi-Fi credentials via SMS commands (`WIFI:SSID,Password` or `WIFI:RESET`).
*   **Instant Command Delivery:** Hybrid connection management (Wi-Fi HTTP / GPRS MQTT) for instant warning controls, threshold configurations, and tamper resets.

---

## 📐 System Architecture

The following diagram illustrates the hardware communication and cloud synchronization of the MicroFlux project:

```mermaid
graph TD
    %% Hardware Layer
    subgraph HW["Hardware Layer - Tracker Module"]
        ESP32["ESP32 Main MCU"]
        A9G["A9G GPS/GPRS Module"]
        Buzzer["Piezo Buzzer - GPIO 13"]
        LED["Warning LED - GPIO 14"]
        Reed["Reed Tamper Switch - GPIO 32"]
        Divider["Resistor Voltage Divider - GPIO 34"]

        ESP32 <-->|UART Serial Link| A9G
        ESP32 -->|PWM/GPIO| Buzzer
        ESP32 -->|GPIO| LED
        Reed -->|Active-Low Input| ESP32
        Divider -->|Analog Read| ESP32
    end

    %% Network & Cloud Layer
    subgraph CLOUD["Cloud Layer"]
        Firebase["Firebase Realtime Database"]
        TS["ThingSpeak MQTT Broker"]
    end

    %% User Layer
    subgraph MOBILE["Mobile Layer"]
        App["Flutter Mobile Application"]
    end

    %% Connections
    ESP32 <-->|Wi-Fi HTTP / Firebase REST| Firebase
    A9G <-->|GPRS Cellular MQTT| TS
    TS -.->|ThingSpeak Proxy Relay| Firebase
    App <-->|Firebase SDK / Live Sync| Firebase
```

### 🖼️ Visual Architecture Overview

<p align="center">
  <img src="firmware/assets/software_architecture.png" width="750" alt="MicroFlux Software Architecture">
</p>

### 📶 Mathematical Proximity Modeling (EMA + Log-Distance Path Loss)

To suppress indoor multipath fluctuations, the ESP32 first smooths raw Wi-Fi RSSI readings using an **Exponential Moving Average (EMA)** filter ($\alpha = 0.25$):

$$\mathrm{RSSI}_{\mathrm{smooth}}[k] = 0.25\,\mathrm{RSSI}_{\mathrm{raw}}[k] + 0.75\,\mathrm{RSSI}_{\mathrm{smooth}}[k-1]$$

To estimate proximity distance ($d$) using the smoothed Wi-Fi RSSI, the ESP32 firmware implements the **Log-Distance Path Loss Model**:

$$\mathrm{RSSI} = -10n \log_{10}(d) + A$$

Solving for distance ($d$) yields the formula executed in the tracker's firmware:

$$d = 10^{\frac{A - \mathrm{RSSI}_{\mathrm{smooth}}}{10n}}$$

Where:
*   $d$ = Estimated distance in meters.
*   $A$ = Received signal strength at 1 meter (calibrated to **$-45.0\ \mathrm{dBm}$**).
*   $n$ = Path loss exponent (calibrated to **$2.8$** for typical indoor environments with minor obstructions).

*(Additional equations for battery ADC SoC estimation, Haversine GPS distance, NMEA conversion, and CSQ power mapping are documented in [firmware/README.md](firmware/README.md#-mathematical-models--signal-processing).)*

---

### 🔌 Circuit Schematic & PCB Design

Below are the custom circuit schematic and PCB board layout designed for the MicroFlux tracker:

| Circuit Schematic | PCB Layout |
| :---: | :---: |
| ![Circuit Schematic](firmware/assets/circuit_schematic.png) | ![PCB Layout](firmware/assets/pcb_routing.jpg) |

---

## 🔌 Hardware Pinout & Wiring

| ESP32 Pin | Connected Component | Description |
| :--- | :--- | :--- |
| **GPIO 13 (IO13)** | Buzzer (Active Piezo) | Positive terminal of warning alarm buzzer |
| **GPIO 14 (IO14)** | Warning LED | Active-high LED warning indicator |
| **GPIO 15 (IO15)** | A9G PWR_KEY | Connected to A9G Power pin via transistor to boot/reset the module |
| **GPIO 32 (IO32)** | Reed Switch | Magnetic tamper detection sensor (Input / Active-Low) |
| **GPIO 34 (IO34)** | Battery Divider | Analog Input connected to middle of a 100k/100k voltage divider |
| **UART RX / TX** | A9G TXD / RXD | Serial communication link to the cellular/GPS module |
| **GND** | Shared Ground | Connected to ESP32 GND, A9G GND, and LM2596 Output Negative |
| **VBAT (A9G)** | LM2596 Out (+) | Regulated 4.2V power supply for cell registration surges |

> [!IMPORTANT]
> Because cellular network registration and LBS sweeps can cause current surges up to 2A, it is mandatory to solder two thick copper bypass wires from the LM2596 buck converter output directly to the A9G's VBAT and GND pins to prevent brownout reboots.

---

## 📱 Mobile App UI Preview & Configurations

The Flutter mobile application provides a responsive dashboard that dynamically shifts appearance between secure operation and active tamper/proximity alerts:

| System Secure State | Device Removed / Tamper Alert |
| :---: | :---: |
| <img src="firmware/assets/mobile_dashboard_secure.jpg" width="270" alt="MicroFlux Mobile App - System Secure"> | <img src="firmware/assets/mobile_dashboard_alert.jpg" width="270" alt="MicroFlux Mobile App - Device Removed Alert"> |

### Key Dashboard Components:
*   **Dynamic Title Header:** Color-shifts between Secure (`SYSTEM SECURE`) and Crimson Alert (`DEVICE REMOVED` / Proximity Alert).
*   **Sign Out (Logout):** Top-right header button clears saved preferences, terminates local background sync services, and opens the SMS app pre-filled with `WIFI:RESET` to clean the device configuration.
*   **Battery Status Gauge:** Custom-painted arc visual indicator syncing with ESP32 local ADC.
*   **GSM Signal Strength Card:** Dynamic cellular strength parser displaying network quality descriptions (Excellent, Stable, Poor, Very Weak, No Signal) with matching status indicator colors.

### 💻 Software Development & Database Console

Here are previews of the development environment and the cloud database structure:

| Firebase RTDB JSON Tree | Arduino IDE (`esp32_tracker.ino`) | VS Code (`lib/main.dart`) |
| :---: | :---: | :---: |
| ![Firebase RTDB](firmware/assets/firebase_rtdb.jpg) | ![Arduino IDE](firmware/assets/arduino_ide.jpg) | ![VS Code](firmware/assets/vscode_main_dart.jpg) |

### 🔄 App-Side Command Debouncing & Rate-Limit Watchdog

Under cellular fallback mode, the A9G module communicates via ThingSpeak, which enforces a **15-second rate limit** on consecutive channel updates. This rate limit prevented the cellular module from immediately resetting the SMS trigger back to `false`, causing duplicate SMS transmissions.

To resolve this without altering firmware, we implemented an **App-Side Watchdog Timer** in the Flutter client:
1.  **User Action:** User triggers the SMS command in the app.
2.  **State Write:** The app writes `send_sms_location = true` directly to Firebase.
3.  **Active Watchdog:** The app starts a **20-second watchdog timer** in the background.
4.  **Automatic State Clear:** After 20 seconds, the app writes `send_sms_location = false` directly to Firebase (bypassing ThingSpeak's rate limits).

This guarantees the tracker reads the command exactly once, resolving duplicate SMS issues.

---

## ✉️ Remote SMS Commands Reference

You can configure the tracker by sending these SMS commands directly to the SIM card inside the module:

*   **`WIFI:SSID,Password`**
    Updates the Wi-Fi credentials on the tracker. The device will reply with a confirmation SMS and reboot to connect to the new network.
*   **`WIFI:RESET`** / **`WIFI:CLEAR`**
    Clears all saved Wi-Fi credentials from the tracker's flash memory. The device will reply and reboot into pure GPRS cellular tracking mode.
*   **`STATUS`**
    Returns a text report containing the current GPS latitude/longitude, Google Maps coordinate link, local battery level, tamper alarm status, GPRS connection state, and ringcut status.
*   **`APN:ApnName`**
    Updates the cellular network APN (defaults to `mobitel`).

---

## 📊 Quantitative Testing & Performance Metrics

The following metrics were captured during system validation and testing:

| Test Scenario | Connection Mode | Average Latency | Success Rate | GPS Accuracy (Outdoors) |
| :--- | :--- | :---: | :---: | :---: |
| **Proximity Alert** | Wi-Fi (Direct RTDB) | $< 1.0\ \mathrm{s}$ | $100\%$ | N/A (Indoor RSSI) |
| **Proximity Alert** | GPRS (ThingHTTP) | $\sim 8.0\ \mathrm{s}$ | $95\%$ | $3 - 5\ \mathrm{meters}$ |
| **SMS Location Trigger** | GPRS (ThingHTTP) | $\sim 12.0\ \mathrm{s}$ | $98\%$ | $3 - 5\ \mathrm{meters}$ |
| **Tamper Alert (Magnet)** | Wi-Fi / GPRS | $< 1.0\ \mathrm{s}$ | $100\%$ | N/A (Hardware Interrupt) |

---

## 🚀 Getting Started

For full step-by-step build, configuration, and relay proxy instructions, see **[firmware/README.md](firmware/README.md#-build-flash--deployment-guide)**.

### 1. ESP32 Firmware Installation
1. Open [firmware/esp32_tracker/esp32_tracker.ino](firmware/esp32_tracker/esp32_tracker.ino) in Arduino IDE.
2. Install dependencies: `TinyGPS++`, `Preferences` (built-in).
3. Configure your ThingSpeak keys and Firebase credentials inside the code.
4. Select board `ESP32 Dev Module` and flash the code.

### 2. Flutter Mobile App Setup
1. Ensure Flutter SDK is installed on your PC.
2. Navigate to `firmware/` and run `flutter pub get`.
3. Configure your Firebase project options inside `firmware/lib/firebase_options.dart`.
4. Connect your mobile phone and run `flutter run` to launch the app!

---

## 🎥 Project Demonstrations

Click either preview below to watch live hardware and mobile app demonstrations on YouTube:

| Proximity Threshold Breach & Alarm Demo | Instant Magnetic Tamper Detection Demo |
| :---: | :---: |
| [![Proximity Threshold Breach & Alarm Demo](https://img.youtube.com/vi/WsFquIaDV2k/hqdefault.jpg)](https://youtube.com/shorts/WsFquIaDV2k) | [![Instant Magnetic Tamper Detection Demo](https://img.youtube.com/vi/nIRhGEgOnHw/hqdefault.jpg)](https://youtube.com/shorts/nIRhGEgOnHw) |
| [![Watch on YouTube](https://img.shields.io/badge/Watch%20Demo-YouTube%20Shorts-FF0000?style=for-the-badge&logo=youtube&logoColor=white)](https://youtube.com/shorts/WsFquIaDV2k) | [![Watch on YouTube](https://img.shields.io/badge/Watch%20Demo-YouTube%20Shorts-FF0000?style=for-the-badge&logo=youtube&logoColor=white)](https://youtube.com/shorts/nIRhGEgOnHw) |
| *Real-time alarm activation when the tracker exceeds the user-defined safety distance threshold.* | *Instant local buzzer/LED and mobile alert triggered upon separating the tracker from its magnetic slidable holder.* |

---

## 👥 Project Group

<p align="center">
  <img src="https://github.com/user-attachments/assets/24195e18-96a1-4bf2-8888-00b905282060" width="500" alt="Team MicroFlux">
  <br>
  <em>Figure: Team MicroFlux | M.Ineth Didulanga | Gethmin Ranasighe | Dineth Sewmina | Udul Dewmina</em>
</p>
