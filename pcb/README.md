# 🔌 MicroFlux Custom PCB & Schematic Design

[![Altium Designer](https://img.shields.io/badge/Altium%20Designer-26.1-A5915F?style=flat-square&logo=altiumdesigner&logoColor=white)](https://www.altium.com/)
[![Layers](https://img.shields.io/badge/PCB%20Stackup-2--Layer%20FR--4-2E7D32?style=flat-square)](Project%20Outputs%20for%20MicroFlux/)
[![Dimensions](https://img.shields.io/badge/Board%20Size-70.17%20×%2070.10%20mm-1565C0?style=flat-square)](Project%20Outputs%20for%20MicroFlux/PCB1.GM)
[![MCU](https://img.shields.io/badge/MCU-ESP32--WROOM--32E%20(16MB)-E7352C?style=flat-square&logo=espressif&logoColor=white)](https://www.espressif.com/)

This directory contains the complete **Altium Designer** electrical schematic, 2-layer PCB layout, Bill of Materials (BOM), Pick-and-Place coordinates, NC Drill reports, and manufacturing-ready Gerber files for the **MicroFlux Hybrid IoT Anti-Theft Tracker** (`ENTC MICRO FLUX`).

---

## 📑 Table of Contents

1. [Directory Structure](#-directory-structure)
2. [Schematic & PCB Layout Previews](#-schematic--pcb-layout-previews)
3. [Circuit Subsystems & Power Architecture](#-circuit-subsystems--power-architecture)
4. [Circuit Design Calculations & Equations](#-circuit-design-calculations--equations)
5. [PCB Fabrication & Drill Specifications](#-pcb-fabrication--drill-specifications)
6. [Gerber & Manufacturing Output Files](#-gerber--manufacturing-output-files)
7. [Bill of Materials (SMD & Key Active Parts)](#-bill-of-materials-smd--key-active-parts)
8. [Assembly & Power-Integrity Guidelines](#-assembly--power-integrity-guidelines)

---

## 📂 Directory Structure

```text
pcb/
├── MicroFlux.PrjPcb                     # Altium Designer main project file
├── esp32 schematic.SchDoc               # Complete electrical schematic (Drawn by Udul Dewmina)
├── PCB1.PcbDoc                          # 2-layer routed PCB layout (70.17 × 70.10 mm)
├── MicroFlux.BomDoc                     # Altium ActiveBOM document
├── MicroFlux.xlsx                       # Exported SMD Bill of Materials spreadsheet
├── CAMtastic1.Cam / CAMtastic2.Cam      # CAM verification workspaces
├── Project Outputs for MicroFlux/       # Fabrication-ready Gerbers, NC Drill & Pick-and-Place
│   ├── PCB1.GTL / PCB1.GBL              # Top & Bottom copper layers
│   ├── PCB1.GTS / PCB1.GBS              # Top & Bottom solder mask
│   ├── PCB1.GTO / PCB1.GBO              # Top & Bottom silkscreen overlay
│   ├── PCB1.GTP / PCB1.GBP              # Top & Bottom solder paste stencil
│   ├── PCB1.GM / PCB1.GKO               # Board profile & keep-out outline
│   ├── PCB1-Plated.TXT / PCB1.DRR       # Excellon NC Drill file & tool report
│   └── Pick Place for PCB1.csv          # SMD assembly centroid coordinates
└── README.md                            # This documentation
```

---

## 🖼️ Schematic & PCB Layout Previews

| Complete Electrical Schematic (`esp32 schematic.SchDoc`) | 2-Layer PCB Routing (`PCB1.PcbDoc`) |
| :---: | :---: |
| <img src="../firmware/assets/circuit_schematic.png" width="460" alt="MicroFlux ESP32 Schematic"> | <img src="../firmware/assets/pcb_routing.jpg" width="320" alt="MicroFlux 2-Layer PCB Layout"> |
| *Modular schematic featuring ESP32-WROOM-32E, AMS1117-3.3 LDO, Boot/Reset networks, A9G PWR_KEY driver, piezo buzzer driver, and sensor headers.* | *Compact `70.17 × 70.10 mm` 2-layer layout with four `R = 10 mm` corner cutouts tailored to fit the custom 3D-printed enclosure.* |

---

## ⚡ Circuit Subsystems & Power Architecture

The board partitions low-noise digital logic (`+3.3 V`) from high-current cellular bursts (`+4.2 V`) to prevent GSM/GPRS brownout resets:

```mermaid
flowchart LR
    subgraph PWR["Dual Power Distribution"]
        PESP["P-ESP Input"] -->|Reverse Protection| D2["D2 - SS14 Schottky"]
        D2 --> U1["U1 - AMS1117-3.3 LDO"]
        U1 -->|"+3.3 V Rail"| C_LDO["C7/C8 10uF + C9/C10 0.1uF"]
        PA9G["4.2V Input - LM2596"] -->|Bulk Surge Buffer| C6["C6 - 1000uF 25V"]
    end

    subgraph CORE["ESP32 Core & Control"]
        ESP["MD1 - ESP32-WROOM-32E 16MB"]
        BR["Boot & Reset RC Switches"]
        PRO["Pro. UART0 Header"]
        C_LDO --> ESP
        BR --> ESP
        PRO <--> ESP
    end

    subgraph IO["Peripherals, Drivers & Sensors"]
        Q2["Q2 BC846B + R9 1k"] -->|PWR_KEY| A9G["A9G B5B-XH-A Port"]
        Q1["Q1 BC846B + R7 1k + D4 1N4148"] --> LS1["LS1 Piezo Buzzer"]
        R8["R8 330 Ohm"] --> D1["D1 Warning LED"]
        REED["R-Switch Header"] --> ESP
        VSENS["V-Sensor Header"] --> ESP
    end

    C6 -->|"+4.2 V Rail"| A9G
    C6 -->|"+4.2 V Rail"| LS1
    ESP -->|IO15 PWR| Q2
    ESP <-->|UART + R5 1k| A9G
    ESP -->|IO13| Q1
    ESP -->|IO14| R8
```

### Functional Block Summary

* **Main MCU (`MD1`):** `ESP32-WROOM-32E (16MB)` with dedicated `22 µF` (`C1`) + `0.1 µF` (`C2`) power decoupling, `10 kΩ` pull-ups on `EN` (`R3`) and `IO0` (`R6`), and an external UART0 programming header (`Pro.`).
* **Debounced Boot & Reset Network:** Hardware tactile switches buffered through `470 Ω` series resistors (`R1`, `R4`) and `0.1 µF` capacitors (`C4`, `C5`) to eliminate contact bounce during firmware flashing.
* **3.3 V Linear Regulation (`U1`):** `AMS1117-3.3` fed through an `SS14` (`40 V / 1 A`) Schottky reverse-polarity diode (`D2`) with paired `10 µF` + `0.1 µF` input/output ceramic capacitors (`C7–C10`).
* **A9G Cellular Interface & Surge Reserve:** 5-pin `B5B-XH-A` connector with a `1000 µF / 25 V` electrolytic reservoir capacitor (`C6`), `1 kΩ` UART TX series protection (`R5`), and an NPN low-side `PWR_KEY` switch (`Q2` `BC846B,215` + `R9` `1 kΩ`).
* **Security Alert Drivers:** High-volume `SD1614T5-A1` piezo buzzer (`LS1`) driven from `+4.2 V` through `Q1` (`BC846B,215` + `R7` `1 kΩ`) with inductive flyback diode `D4` (`1N4148`), plus `D1` warning LED (`IO14`, `R8 = 330 Ω`) and `D3` SMD power indicator (`+3.3 V`, `R2 = 330 Ω`).
* **Sensor Interfaces:** Dedicated 3-pin headers for the magnetic **Reed Switch** (`R-Switch`) and **Battery Voltage Divider** (`V-Sensor`).

---

## 🧮 Circuit Design Calculations & Equations

### 1. AMS1117-3.3 LDO Power Dissipation & Junction Temperature

With reverse-polarity diode `D2` (`SS14`, forward drop $V_D \approx 0.45\ \mathrm{V}$), the linear regulator dissipates:

$$P_{\mathrm{LDO}} = \left(V_{\mathrm{in}} - V_D - V_{\mathrm{out}}\right) \times I_{\mathrm{ESP32}}$$

$$T_J = T_A + P_{\mathrm{LDO}} \cdot R_{\theta JA}$$

For a nominal $V_{\mathrm{in}} = 5.0\ \mathrm{V}$, $V_{\mathrm{out}} = 3.3\ \mathrm{V}$, and average Wi-Fi active draw $I_{\mathrm{ESP32}} \approx 0.16\ \mathrm{A}$:

$$P_{\mathrm{LDO}} \approx (5.0 - 0.45 - 3.3) \times 0.16 \approx 0.20\ \mathrm{W}$$

keeping junction temperature well within safe thermal limits without an external heatsink.

---

### 2. ESP32 Power-On Reset (`EN`) RC Time Constant

The `EN` pin uses `R3 = 10 kΩ` and `C3 = 1 µF` to guarantee a clean hardware reset after `+3.3 V` stabilizes:

$$\tau_{\mathrm{EN}} = R_3 \cdot C_3 = 10 \times 10^3\ \mathrm{\Omega} \times 1 \times 10^{-6}\ \mathrm{F} = 10\ \mathrm{ms}$$

$$V_{\mathrm{EN}}(t) = V_{CC}\left(1 - e^{-t / \tau_{\mathrm{EN}}}\right)$$

---

### 3. LED Current-Limiting Sizing (`D1` Warning LED & `D3` Power LED)

Both indicator LEDs are current-limited via `330 Ω` (`0805`) resistors (`R2`, `R8`) from `3.3 V`:

$$I_{\mathrm{LED}} = \frac{V_{CC} - V_F}{R} \approx \frac{3.3\ \mathrm{V} - 2.0\ \mathrm{V}}{330\ \mathrm{\Omega}} \approx 3.94\ \mathrm{mA}$$

This stays far below the ESP32 per-pin source limit (`40 mA` max / `12 mA` recommended) while providing crisp visual indication.

---

### 4. NPN Transistor Saturation Drive (`Q1` Buzzer & `Q2` A9G `PWR_KEY`)

Both `BC846B,215` NPN switches (`Q1`, `Q2`) use `1 kΩ` (`0603`) base resistors (`R7`, `R9`):

$$I_B = \frac{V_{\mathrm{GPIO}} - V_{BE,\mathrm{sat}}}{R_B} \approx \frac{3.3\ \mathrm{V} - 0.7\ \mathrm{V}}{1000\ \mathrm{\Omega}} = 2.6\ \mathrm{mA}$$

With minimum DC current gain $h_{FE} \ge 200$ for `BC846B`, $I_B = 2.6\ \mathrm{mA}$ drives both transistors deep into saturation ($V_{CE,\mathrm{sat}} < 0.2\ \mathrm{V}$), minimizing switching losses for the buzzer (`LS1`) and reliably pulling A9G `PWR_KEY` low during the `2 s` boot pulse.

---

### 5. Bulk Capacitor Voltage Droop Under GSM TDMA Bursts (`C6 = 1000 µF`)

During GSM/GPRS transmit slots ($I_{\mathrm{burst}} \approx 2\ \mathrm{A}$, slot width $\Delta t = 577\ \mathrm{\mu s}$), the bulk electrolytic reservoir capacitor `C6` buffers transient current before the buck converter loop responds:

$$\Delta V_{\mathrm{droop}} \approx \frac{I_{\mathrm{burst}} \cdot \Delta t}{C_6} + I_{\mathrm{burst}} \cdot \mathrm{ESR}_{C6}$$

Pairing `C6 = 1000 µF` directly at the A9G connector with low-impedance copper bypass wiring to the LM2596 keeps the `+4.2 V` rail well above the A9G brownout threshold (`~3.4 V`).

---

### 6. Battery Voltage Divider Scaling (`V-Sensor`)

Using matched $R_1 = R_2 = 100\ \mathrm{k\Omega}$ resistors scales the `3.3 V – 4.2 V` single-cell Li-Ion battery safely into the ESP32 12-bit ADC range (`0 – 3.3 V`):

$$V_{\mathrm{ADC}} = V_{\mathrm{batt}} \cdot \frac{R_2}{R_1 + R_2} = 0.5\,V_{\mathrm{batt}} \in [1.65\ \mathrm{V},\; 2.10\ \mathrm{V}]$$

---

## 🏭 PCB Fabrication & Drill Specifications

Extracted directly from `PCB1.GM`, `PCB1.DRR`, and `PCB1.EXTREP`:

| Parameter | Specification |
| :--- | :--- |
| **EDA Tool** | Altium Designer `26.1.1` |
| **Layer Count** | 2-Layer FR-4 (`Top Layer` + `Bottom Layer`) |
| **Board Dimensions** | `70.17 mm × 70.10 mm` (nominal `70 × 70 mm`) |
| **Outline Geometry** | Custom square profile with four `R = 10.0 mm` concave corner arcs for enclosure pillars |
| **Plated Through-Holes (PTH)** | **66 total holes** across 7 drill tool sizes |
| **Solder Mask / Silkscreen** | Top & Bottom Solder Mask (`GTS`/`GBS`) + Top/Bottom Silkscreen (`GTO`/`GBO`) |

### NC Drill Tool Table (`PCB1.DRR`)

| Tool | Hole Diameter | Hole Type | Plating | Count |
| :---: | :---: | :---: | :---: | :---: |
| `T1` | `0.700 mm` (`28 mil`) | Round | PTH | 2 |
| `T2` | `0.711 mm` (`28 mil`) | Round | PTH | 33 |
| `T3` | `0.900 mm` (`35 mil`) | Round | PTH | 2 |
| `T4` | `1.000 mm` (`39 mil`) | Round | PTH | 21 |
| `T5` | `1.016 mm` (`40 mil`) | Round | PTH | 2 |
| `T6` | `1.050 mm` (`41 mil`) | Round | PTH | 2 |
| `T7` | `1.400 mm` (`55 mil`) | Round | PTH | 4 |
| **Total** | — | — | — | **66** |

---

## 📦 Gerber & Manufacturing Output Files

All fabrication files are pre-generated inside [`Project Outputs for MicroFlux/`](Project%20Outputs%20for%20MicroFlux/):

| Extension | Layer Description | Purpose |
| :--- | :--- | :--- |
| `.GTL` / `.GBL` | Top / Bottom Copper | Signal & power plane etching |
| `.GTS` / `.GBS` | Top / Bottom Solder Mask | Pad openings & trace insulation |
| `.GTO` / `.GBO` | Top / Bottom Overlay | Component silkscreen & `ENTC MICRO FLUX` branding |
| `.GTP` / `.GBP` | Top / Bottom Solder Paste | SMD reflow stencil fabrication |
| `.GM` / `.GKO` | Profile / Keep-Out Layer | CNC board routing contour (`70.17 × 70.10 mm`) |
| `PCB1-Plated.TXT` | Excellon NC Drill | Plated through-hole & via drilling coordinates |
| `Pick Place for PCB1.csv` | Assembly Centroid File | Automated SMT pick-and-place X/Y/Rotation table |

---

## 📋 Bill of Materials (SMD & Key Active Parts)

### SMD Components (from `MicroFlux.xlsx` & `Pick Place for PCB1.csv`)

| Designators | Qty | Value / Part | Package | Manufacturer / MPN |
| :--- | :---: | :--- | :--- | :--- |
| `C1` | 1 | Bulk Ceramic Cap (`22 µF` schematic / `1206` pad) | `1206` | Samsung `CL31B105KOFNNNE` (or `22 µF 1206`) |
| `C2, C4, C5, C9, C10` | 5 | `0.1 µF` 50 V X7R Ceramic Cap | `0603` | Yageo `CC0603KRX7R9BB104` |
| `C3` | 1 | `1 µF` 50 V X7R Ceramic Cap (`EN` delay) | `0603` | Yageo `CC0603KRX7R9BB105` |
| `C7, C8` | 2 | `10 µF` 10 V X5R Ceramic Cap (`AMS1117`) | `0402` | Samsung `CL05A106MP5NUNC` |
| `D2` | 1 | `SS14` Schottky Diode (`40 V, 1 A`) | `SMA` | onsemi `SS14` |
| `R1, R4` | 2 | `470 Ω` ±1% 125 mW Chip Resistor | `0805` | Yageo `RC0805FR-07470RL` |
| `R2, R8` | 2 | `330 Ω` ±1% 125 mW Chip Resistor | `0805` | Yageo `RC0805FR-07330RL` |
| `R3, R6` | 2 | `10 kΩ` ±1% 100 mW Chip Resistor | `0603` | Vishay `CRCW060310K0FKEA` |
| `R5, R7, R9` | 3 | `1 kΩ` ±1% 100 mW Chip Resistor | `0603` | Yageo `RC0603FR-071KL` |

### Key Active, Electrolytic & Connector Components (from `esp32 schematic.SchDoc`)

| Designator | Qty | Component | Function |
| :--- | :---: | :--- | :--- |
| `MD1` | 1 | `ESP32-WROOM-32E (16MB)` | Main Wi-Fi / BLE microcontroller |
| `U1` | 1 | `AMS1117-3.3` | `3.3 V` LDO voltage regulator |
| `Q1, Q2` | 2 | `BC846B,215` (NPN) | Low-side drivers for Buzzer (`LS1`) & A9G `PWR_KEY` |
| `D4` | 1 | `1N4148` | Buzzer inductive flyback protection diode |
| `D1, D3` | 2 | Warning LED (`D1`) & SMD Power LED (`D3`) | Visual status & power indicators |
| `C6` | 1 | `1000 µF, 25 V` Electrolytic Capacitor | High-current surge buffer for A9G `+4.2 V` rail |
| `LS1` | 1 | `SD1614T5-A1` Active Piezo Buzzer | Audible anti-theft alarm |
| `A9G` | 1 | `B5B-XH-A` 5-pin JST-XH Header | Power, UART & `PWR_KEY` link to A9G module |
| `Reset, Boot` | 2 | Tactile Push Switches | Manual ESP32 reset & bootloader mode entry |
| `Pro., P-ESP, 4.2V, R-Switch, V-Sensor` | 5 | 2-pin / 3-pin Pin Headers | Programming, dual power rails, reed switch & voltage divider |

---

## 🛠️ Assembly & Power-Integrity Guidelines

> [!IMPORTANT]
> 1. **High-Current Bypass Wiring:** Solder short, thick (`20–22 AWG`) copper wires directly from the external LM2596 buck converter (`4.2 V` / `GND`) to the A9G power input and `C6` pads to handle `2 A` cellular registration peaks without voltage sag.
> 2. **Antenna Keep-Out:** Ensure the `ESP32-WROOM-32E` PCB antenna overhang remains clear of copper pours and metallic fasteners inside the enclosure.
> 3. **Reflow & Hand-Soldering Order:** Populate small SMD passives (`0402`/`0603`/`0805`) and `U1`/`D2`/`Q1`/`Q2` first, followed by `MD1` (`ESP32-WROOM-32E`), and finally through-hole components (`C6`, `LS1`, tactile switches, and JST/pin headers).
> 4. **3D Enclosure Fit:** The exported 3D PCB model (`PCB1.step`) is already integrated into the SolidWorks enclosure assembly—see **[`../hardware/README.md`](../hardware/README.md)** for full mechanical mounting details.
