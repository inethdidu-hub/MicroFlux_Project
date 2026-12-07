## ⚙️ ESP32 Firmware – Intelligent Tracker Control System

The ESP32 firmware serves as the central control unit of the MicroFlux IoT security system. It coordinates hardware peripherals, manages multiple communication interfaces, processes sensor inputs, estimates proximity, and synchronizes tracker information with the cloud database.

The firmware is designed to operate in both Wi-Fi and cellular environments, ensuring continuous security monitoring even when a conventional Wi-Fi connection is unavailable.

### 1. Firmware Architecture

The firmware is built around the ESP32 microcontroller, which communicates with the Ai-Thinker A9G GPS/GPRS module through UART2 serial communication.

Its primary responsibilities include:

- GPS location acquisition and processing.
- Cellular-based Location Services (LBS) fallback.
- Wi-Fi network scanning and safe-zone detection.
- Dynamic switching between Wi-Fi and GPRS communication.
- Real-time Firebase Realtime Database synchronization.
- ThingSpeak MQTT-based cellular data communication.
- Proximity monitoring and security alert generation.
- Magnetic tamper detection.
- Local battery voltage monitoring.
- GSM signal quality monitoring.
- Remote SMS-based configuration and control.
- Processing commands received from the mobile application.

### 2. Hardware Interface and Pin Configuration

The ESP32 interfaces with several external hardware components to implement the security and tracking functionalities.

| ESP32 GPIO | Connected Component | Function |
|---|---|---|
| GPIO 13 | Active Piezo Buzzer | Audible security warnings |
| GPIO 14 | Warning LED | Visual security indication |
| GPIO 15 | A9G PWR_KEY | Controls A9G power-on/reset sequence through a transistor |
| GPIO 32 | Reed Switch | Magnetic tamper detection |
| GPIO 34 | Battery Voltage Divider | Local analog battery voltage measurement |
| GPIO 16 (RX2) | A9G TXD | Receives serial data from A9G |
| GPIO 17 (TX2) | A9G RXD | Transmits serial commands to A9G |
| GND | Common Ground | Shared electrical reference |

**Power Supply Considerations**

The A9G module requires a stable 4.2V power supply. Cellular network registration and GPRS transmission can generate instantaneous current demands approaching 2A.

Therefore, an LM2596 buck converter is used to provide the regulated supply. Thick, low-resistance connections are maintained between the converter output and the A9G VBAT/GND terminals to minimize voltage drops during high-current operations.

### 3. Dual-Mode Location Tracking

MicroFlux implements a hybrid localization mechanism to maintain location awareness under different environmental conditions.

**GPS-Based Localization**

The Ai-Thinker A9G module receives satellite signals and provides GPS coordinates. The firmware processes the received GPS information using the GPS data parser.

The acquired latitude and longitude values are synchronized with the cloud database and made available to the Flutter mobile application.

GPS provides accurate outdoor positioning when sufficient satellite visibility is available.

**Cellular Location-Based Services (LBS)**

When GPS reception becomes unavailable or unreliable, particularly in indoor environments, the system can use cellular network-based location services as an alternative.

The A9G module obtains cellular network information that can be used by an LBS service to estimate the device's geographical location.

This provides an alternative location source when conventional GPS positioning is limited.

*Note: LBS accuracy depends on cellular tower availability, network information, and the external location service.*

### 4. Smart Wi-Fi Safe-Zone Detection

One of the main power optimization mechanisms implemented in MicroFlux is intelligent Wi-Fi safe-zone detection.

The ESP32 periodically scans nearby Wi-Fi networks and identifies configured or recognized safe networks.

When the tracker detects a trusted Wi-Fi environment, it can switch to Wi-Fi-based cloud communication and disable unnecessary high-power GPRS tracking operations.

When the tracker leaves the safe Wi-Fi environment, cellular communication can be activated to maintain remote connectivity.

This mechanism provides two important benefits:

- Reduces unnecessary cellular communication and power consumption.
- Maintains remote tracking capabilities when Wi-Fi connectivity is unavailable.

**Wi-Fi RSSI-Based Proximity Estimation**

The firmware uses Wi-Fi Received Signal Strength Indicator (RSSI) measurements to estimate the proximity between the tracker and a reference Wi-Fi environment.

The Log-Distance Path Loss Model is used:

\[
RSSI=-10n\log_{10}(d)+A
\]

Rearranging the equation:

\[
d=10^{\frac{A-RSSI}{10n}}
\]

Where:

- \(d\) = Estimated distance in meters.
- \(RSSI\) = Measured received signal strength in dBm.
- \(A\) = Reference RSSI at one meter.
- \(n\) = Environmental path-loss exponent.

The firmware uses the following calibration parameters:

- Reference RSSI: -45.0 dBm.
- Path-loss exponent: 2.8.

These values provide an approximate indoor proximity estimate. Actual performance depends on walls, obstacles, interference, antenna orientation, and environmental conditions.

### 5. Hybrid Communication Architecture

MicroFlux supports multiple communication pathways to ensure reliable synchronization between the tracker and the cloud database.

**Wi-Fi Communication**

When Wi-Fi connectivity is available, the ESP32 communicates directly with Firebase Realtime Database using HTTP/REST requests.

This connection supports:

- Real-time tracker status updates.
- Location synchronization.
- Battery level updates.
- Security alert states.
- Mobile application commands.
- Configuration and monitoring information.

**GPRS Communication**

When Wi-Fi connectivity is unavailable, the A9G module provides cellular connectivity.

The firmware uses the A9G GPRS functionality to communicate with ThingSpeak through MQTT.

ThingSpeak acts as the cellular communication intermediary, allowing the tracker to exchange data with the cloud infrastructure.

The overall communication architecture is illustrated below.

```mermaid
flowchart TD
    subgraph Hardware["Hardware Layer"]
        ESP32["ESP32 Microcontroller"]
        A9G["Ai-Thinker A9G"]
        Sensors["Sensors and Peripherals"]
        ESP32 <-->|UART2| A9G
        Sensors --> ESP32
    end

    subgraph Network["Communication Layer"]
        WIFI["Wi-Fi HTTP / REST"]
        GPRS["GPRS Cellular / MQTT"]
    end

    subgraph Cloud["Cloud Layer"]
        Firebase["Firebase Realtime Database"]
        TS["ThingSpeak"]
    end

    APP["Flutter Mobile Application"]

    ESP32 <-->|Wi-Fi| WIFI
    WIFI <-->|HTTP / REST| Firebase
    A9G <-->|GPRS / MQTT| TS
    TS <-->|Cloud Synchronization| Firebase
    APP <-->|Firebase SDK| Firebase
```

### 6. Security Monitoring and Alert Generation

The firmware continuously monitors security-related conditions and activates appropriate warning mechanisms when predefined conditions are detected.

**Proximity Alerts**

The tracker monitors proximity-related conditions and communicates security status changes to the cloud database.

When the configured security conditions are violated, an alert can be generated and delivered to the mobile application.

**Magnetic Tamper Detection**

A Reed Switch connected to GPIO 32 is used to detect unauthorized physical access or removal of the protected object.

The sensor operates using an active-low input configuration with an appropriate pull-up arrangement.

When the magnetic contact condition changes, the ESP32 identifies the tamper event and updates the corresponding security state.

**Independent Warning System**

MicroFlux incorporates two independent local warning mechanisms:

- GPIO 13: Active Piezo Buzzer.
- GPIO 14: Warning LED.

The firmware generates a dynamic Beep-Beep warning pattern and visual LED indications according to the current security state.

The warning logic is designed to be non-blocking, allowing the ESP32 to continue performing communication, sensor monitoring, and database synchronization operations while alerts are active.

### 7. Local Battery Monitoring

Battery voltage is monitored directly through the ESP32 ADC using a resistor voltage divider.

The hardware configuration consists of two 100kΩ resistors connected in series, with the midpoint connected to GPIO 34.

The voltage divider reduces the battery voltage to a level suitable for the ESP32 ADC input.

The original battery voltage can be estimated using:

\[
V_{battery}=V_{ADC}\times\frac{R_1+R_2}{R_2}
\]

For equal resistor values:

\[
V_{battery}=2V_{ADC}
\]

The firmware processes the ADC measurements to estimate the battery voltage and corresponding battery percentage.

The resulting battery information is synchronized with Firebase, allowing the Flutter application to display live battery information.

### 8. GSM Signal Strength Monitoring

The firmware periodically communicates with the A9G module to obtain cellular signal strength information through the GSM `AT+CSQ` command.

The returned signal quality value (CSQ) is processed and used to determine the current cellular connection quality.

The mobile application presents the resulting status using the following categories:

- Excellent
- Good
- Poor
- Weak
- No Signal

This feature allows users to understand the cellular connectivity conditions of their tracking device.

The signal strength information is also useful for identifying potential communication problems in areas with limited cellular coverage.

### 9. Remote SMS Configuration and Device Management

MicroFlux supports remote configuration through SMS commands sent directly to the SIM card installed in the A9G module.

This allows users to modify important tracker settings without physically accessing the device or connecting it to a computer.

**Supported SMS Commands**

| SMS Command | Function |
|---|---|
| `WIFI:SSID,Password` | Updates the saved Wi-Fi network credentials |
| `WIFI:RESET` | Clears stored Wi-Fi credentials |
| `WIFI:CLEAR` | Alternative command for clearing Wi-Fi credentials |
| `STATUS` | Requests the current tracker status |
| `APN:ApnName` | Updates the cellular network APN |

**Wi-Fi Credential Configuration**

When the tracker receives a valid `WIFI:SSID,Password` command, the firmware extracts the network name and password and stores the updated credentials in ESP32 flash memory using the Preferences storage mechanism.

The device then confirms the configuration through SMS and reboots to apply the updated settings.

**Wi-Fi Reset and Cellular-Only Operation**

The `WIFI:RESET` and `WIFI:CLEAR` commands remove the previously stored Wi-Fi credentials.

Following the reset and reboot, the tracker can operate using its GPRS cellular communication pathway.

**Device Status Request**

The `STATUS` command generates a status report containing relevant tracker information, including:

- Current GPS latitude and longitude.
- Google Maps location link.
- Battery level.
- Tamper alarm status.
- GPRS connection status.
- Ringcut status.

**Access Point Name Configuration**

The `APN:ApnName` command allows the user to update the cellular network APN configuration.

The default APN is configured as `mobitel`.

### 10. Remote Command Processing

The Flutter application allows users to remotely control tracker functionality through commands synchronized with Firebase.

The ESP32 retrieves the relevant command states and performs the corresponding hardware or firmware operations.

Supported operations include:

- Activating and deactivating warning controls.
- Updating security thresholds.
- Resetting tamper-related states.
- Triggering SMS-based location requests.
- Synchronizing device configuration changes.

The firmware supports both Wi-Fi-based and cellular-based command communication, depending on the active network pathway.

### 11. ThingSpeak Rate-Limit Management and App-Side Watchdog

During GPRS communication, the A9G module uses ThingSpeak MQTT for cellular data exchange.

ThingSpeak imposes a minimum 15-second update interval for consecutive channel updates, which can delay the synchronization of rapidly changing command states.

A specific issue occurred with the `send_sms_location` trigger.

When the Flutter application changed this Firebase value to `true`, the cellular communication pathway could not immediately synchronize the subsequent reset to `false` because of the ThingSpeak update restriction.

This could leave the trigger active longer than intended and result in duplicate SMS transmissions.

**Implemented Solution: Flutter App-Side Watchdog**

Instead of modifying the ESP32 firmware, the issue was resolved through a watchdog mechanism implemented in the Flutter application.

The operation follows these steps:

1. The user requests an SMS location update through the mobile application.
2. The application writes `send_sms_location = true` directly to Firebase.
3. A 20-second watchdog timer starts in the Flutter client.
4. The tracker receives and processes the command.
5. After 20 seconds, the Flutter application writes `send_sms_location = false` directly to Firebase.
6. The command is reset independently of the ThingSpeak update interval.

This approach avoids modifying the existing firmware communication logic and prevents the command from remaining continuously active due to delayed cellular synchronization.

### 12. Non-Blocking Firmware Design

The firmware is designed to handle multiple operations without unnecessarily stopping the main execution flow.

These operations include:

- GPS data processing.
- GSM communication.
- Wi-Fi scanning.
- Firebase synchronization.
- Sensor monitoring.
- Buzzer and LED warning patterns.
- Battery measurements.
- Remote command processing.

Non-blocking execution is particularly important because cellular communication can involve relatively long response times.

Using non-blocking timing mechanisms for periodic operations and warning patterns allows the ESP32 to continue monitoring important hardware events while performing network-related tasks.

### 13. Firmware Dependencies and Development Environment

The ESP32 firmware is developed using the Arduino IDE.

**Required Hardware**

- ESP32 Development Board.
- Ai-Thinker A9G GPS/GPRS Module.
- LM2596 DC-DC Buck Converter.
- Active Piezo Buzzer.
- Warning LED.
- Reed Switch.
- Two 100kΩ resistors for battery voltage measurement.
- SIM card with cellular data and SMS capabilities.

**Software Dependencies**

| Library / Component | Purpose |
|---|---|
| TinyGPS++ | GPS NMEA data parsing |
| Preferences | Persistent Wi-Fi credential storage |
| WiFi | ESP32 Wi-Fi connectivity |
| HardwareSerial | UART2 communication with A9G |
| HTTPClient | HTTP-based cloud communication |
| Firebase REST API | Database synchronization |
| MQTT Client | ThingSpeak cellular communication |

Some of the above interfaces are provided through the ESP32 Arduino core, while external libraries must be installed separately according to the firmware imports.

### 14. Firmware Installation and Configuration

Follow these steps to upload the firmware to the ESP32.

**Step 1 – Prepare the Development Environment**

Install the Arduino IDE and configure the ESP32 board support package.

Select:

`Tools → Board → ESP32 Arduino → ESP32 Dev Module`

**Step 2 – Install Required Libraries**

Install the required external dependencies, including TinyGPS++ and any MQTT or other libraries imported by the firmware.

**Step 3 – Configure Cloud Credentials**

Open `esp32_tracker.ino` and configure the required project-specific credentials:

- Firebase database URL and authentication configuration, if applicable.
- ThingSpeak channel information.
- ThingSpeak MQTT username, client ID, and password.
- Cellular APN configuration.

Keep private credentials out of publicly accessible source code.

**Step 4 – Connect the Hardware**

Connect the ESP32 and A9G module according to the hardware pinout described above.

Ensure that both modules share a common ground and that the A9G receives a stable regulated power supply.

**Step 5 – Upload the Firmware**

Connect the ESP32 to the computer using USB, select the correct COM port, compile the sketch, and upload it to the board.

**Step 6 – Verify Operation**

After uploading, inspect the Arduino Serial Monitor to verify:

- ESP32 initialization.
- A9G module communication.
- GPS data reception.
- Wi-Fi connectivity.
- GPRS network registration.
- Firebase synchronization.
- Sensor and security event detection.

### 15. Firmware Testing and Performance Validation

The firmware was evaluated under different connectivity and security scenarios.

| Test Scenario | Communication Mode | Average Latency | Success Rate |
|---|---|---:|---:|
| Proximity Alert | Wi-Fi / Direct RTDB | < 1.0 s | 100% |
| Proximity Alert | GPRS / ThingSpeak | ~ 8.0 s | 95% |
| SMS Location Trigger | GPRS / ThingSpeak | ~ 12.0 s | 98% |
| Tamper Alert | Wi-Fi / GPRS | < 1.0 s | 100% |

Outdoor GPS positioning accuracy was observed to be approximately 3–5 meters under the tested conditions.

*These measurements represent observed experimental results under the tested conditions and are not guaranteed performance specifications.*

---

**Firmware Design Summary**

The MicroFlux ESP32 firmware integrates embedded systems programming, GPS/GSM communication, wireless networking, cloud connectivity, sensor interfacing, and intelligent power management into a unified IoT security platform.

By combining Wi-Fi and cellular communication, hybrid localization, remote SMS configuration, real-time cloud synchronization, and independent hardware warning mechanisms, the firmware enables the tracker to provide continuous monitoring and remote security management across different operating environments.
