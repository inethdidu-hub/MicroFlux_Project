# 🛠️ MicroFlux Mechanical Enclosure & 3D CAD Hardware

[![SolidWorks](https://img.shields.io/badge/SolidWorks-2024-E2231A?style=flat-square&logo=dassaultsystemes&logoColor=white)](https://www.solidworks.com/)
[![Format](https://img.shields.io/badge/CAD%20Format-STEP%20AP214%20(ISO%2010303--21)-1565C0?style=flat-square)](Microflux_Solidworks/)
[![Manufacturing](https://img.shields.io/badge/Fabrication-FDM%20%2F%20SLA%203D%20Printable-2E7D32?style=flat-square)](#-3d-printing--manufacturing-guidelines)
[![Architecture](https://img.shields.io/badge/Enclosure-3--Tier%20Modular%20%2B%20Slidable%20Holder-6A1B9A?style=flat-square)](#-modular-enclosure-stackup)

This directory contains the complete 3D mechanical CAD enclosure designed in **SolidWorks 2024** for the **MicroFlux Hybrid IoT Anti-Theft Tracker**. All assemblies and individual structural components are exported in vendor-neutral **STEP AP214 (`ISO 10303-21`)** format for seamless importing, interference checking, and 3D printing.

---

## 📑 Table of Contents

1. [Directory Structure & CAD Inventory](#-directory-structure--cad-inventory)
2. [Modular Enclosure Stackup](#-modular-enclosure-stackup)
3. [Part-by-Part Mechanical Breakdown](#-part-by-part-mechanical-breakdown)
4. [PCB-to-Enclosure Mechanical Integration](#-pcb-to-enclosure-mechanical-integration)
5. [Anti-Tamper Slidable Holder Mechanism](#-anti-tamper-slidable-holder-mechanism)
6. [RF, Thermal & Acoustic Design Considerations](#-rf-thermal--acoustic-design-considerations)
7. [3D Printing & Manufacturing Guidelines](#-3d-printing--manufacturing-guidelines)
8. [Opening & Inspecting the STEP Files](#-opening--inspecting-the-step-files)

---

## 📂 Directory Structure & CAD Inventory

```text
hardware/
├── Microflux_Solidworks/
│   ├── Assembly as STEP/
│   │   └── Final Assembly.STEP        # Complete stacked mechanical + PCB assembly (53.76 MB)
│   └── Each part as STEP/
│       ├── Top Layer.STEP             # Protective top shell & alert/antenna clearance lid (0.31 MB)
│       ├── Middle Layer.STEP          # Main structural frame housing PCB1 & A9G module (14.18 MB)
│       ├── Bottom Layer.STEP          # Lower power bay housing battery & buck converter (15.63 MB)
│       ├── Slidable_Holder.STEP       # Quick-detach sliding mount & tamper trigger base (0.18 MB)
│       └── PCB1.step                  # 3D exported Altium PCB model for fit verification (6.16 MB)
└── README.md                          # This documentation
```

### Direct File Reference Table

| Component File | Export Format | CAD Source | File Size | Role in Assembly |
| :--- | :---: | :---: | :---: | :--- |
| [`Final Assembly.STEP`](Microflux_Solidworks/Assembly%20as%20STEP/Final%20Assembly.STEP) | STEP AP214 | SolidWorks 2024 | `53.76 MB` | Full mated multi-tier assembly with internal PCB |
| [`Top Layer.STEP`](Microflux_Solidworks/Each%20part%20as%20STEP/Top%20Layer.STEP) | STEP AP214 | SolidWorks 2024 | `0.31 MB` | Upper enclosure cap protecting ESP32 & warning indicators |
| [`Middle Layer.STEP`](Microflux_Solidworks/Each%20part%20as%20STEP/Middle%20Layer.STEP) | STEP AP214 | SolidWorks 2024 | `14.18 MB` | Primary electronics bay & standoff frame for `PCB1` |
| [`Bottom Layer.STEP`](Microflux_Solidworks/Each%20part%20as%20STEP/Bottom%20Layer.STEP) | STEP AP214 | SolidWorks 2024 | `15.63 MB` | Lower compartment for battery pack, LM2596 & mount interface |
| [`Slidable_Holder.STEP`](Microflux_Solidworks/Each%20part%20as%20STEP/Slidable_Holder.STEP) | STEP AP214 | SolidWorks 2024 | `0.18 MB` | Sliding mounting bracket attached to bag/asset + magnet seat |
| [`PCB1.step`](Microflux_Solidworks/Each%20part%20as%20STEP/PCB1.step) | STEP AP214 | Altium / Open CASCADE | `6.16 MB` | Exact 3D model of the `70.17 × 70.10 mm` tracker PCB |

---

## 🏗️ Modular Enclosure Stackup

The tracker uses a **3-tier vertical sandwich architecture** paired with a **slidable mounting base**. Separating the power bay from the RF/MCU board simplifies maintenance (SIM insertion, battery swap, and USB/UART flashing) while keeping wiring neatly segregated.

```mermaid
flowchart TD
    TOP["Top Layer - Protective Upper Cover"]
    PCB["PCB1 - Custom ESP32 Tracker Board 70.17 x 70.10 mm"]
    MID["Middle Layer - Electronics & A9G Module Frame"]
    BOT["Bottom Layer - Battery & LM2596 Power Bay"]
    HOLD["Slidable Holder - Asset Mount + Tamper Magnet Seat"]

    TOP -->|"Encloses & Protects"| PCB
    PCB -->|"Seated via 4x R10 mm Corner Pillars"| MID
    MID -->|"Stacked & Fastened Over"| BOT
    BOT <-->|"Slides & Locks Into"| HOLD
    HOLD -.->|"Magnet Separation Triggers Reed Switch GPIO 32"| PCB
```

---

## 🧩 Part-by-Part Mechanical Breakdown

| Part | Mechanical Function & Engineering Notes |
| :--- | :--- |
| **Top Layer** (`Top Layer.STEP`) | Caps the top electronics tier, protecting the ESP32-WROOM-32E, piezo buzzer (`LS1`), and warning LED (`D1`) from dust and impact while remaining RF-transparent (polymer shell) for Wi-Fi, GPS, and GSM signals. |
| **Middle Layer** (`Middle Layer.STEP`) | Central structural chassis that seats `PCB1` and secures the Ai-Thinker A9G module and inter-board harness. Incorporates internal alignment bosses corresponding to the PCB's four concave corner cutouts. |
| **Bottom Layer** (`Bottom Layer.STEP`) | Houses the rechargeable Li-Ion power source and the LM2596 `4.2 V` DC-DC buck converter, isolating higher-mass power components at the base for a lower center of gravity and clean cable routing up to `PCB1`. |
| **Slidable Holder** (`Slidable_Holder.STEP`) | Low-profile rail bracket permanently affixed inside a bag, luggage lining, or vehicle panel. Allows the tracker enclosure to slide cleanly into place while holding the stationary tamper-reference magnet aligned with the internal reed switch. |
| **3D PCB Model** (`PCB1.step`) | Exact mechanical representation of `PCB1.PcbDoc` used during SolidWorks assembly design to verify component clearance (`C6` 1000 µF electrolytic capacitor, `LS1` buzzer, `B5B-XH-A` headers, and Reset/Boot tactile switches). |

---

## 📐 PCB-to-Enclosure Mechanical Integration

The mechanical enclosure and the custom Altium PCB were co-designed so the board nests tightly without wasted internal volume:

<p align="center">
  <img src="../firmware/assets/pcb_routing.jpg" width="380" alt="MicroFlux Custom PCB Profile with Corner Cutouts">
  <br>
  <em>Figure: Custom <code>70.17 × 70.10 mm</code> PCB outline featuring four <code>R = 10.0 mm</code> concave corner arcs engineered to clear the enclosure's vertical structural pillars.</em>
</p>

* **Matched Footprint:** The PCB's `70.17 × 70.10 mm` contour nests inside the `Middle Layer` wall envelope with clearance for 3D-printed tolerances.
* **Four Corner Cutouts (`R = 10.0 mm`):** Rather than drilling mounting holes through dense copper routing zones, the PCB corners are relieved with concave arcs that register directly against the enclosure's corner columns, preventing XY shifting under vibration.
* **Service Access:** Removing the `Top Layer` exposes the `Pro.` UART header, `Reset` / `Boot` switches, and status LEDs without disturbing the bottom power wiring.

*(For complete schematic, Gerber, drill, and BOM details, see **[`../pcb/README.md`](../pcb/README.md)**.)*

---

## 🧲 Anti-Tamper Slidable Holder Mechanism

The **Slidable Holder** is both a mechanical retention bracket and part of MicroFlux's **physical tamper-detection loop**:

1. **Armed / Seated State:** When the MicroFlux tracker is fully slid into `Slidable_Holder`, the permanent magnet seated in the holder aligns directly beneath the internal **Magnetic Reed Switch** (`R-Switch` → ESP32 `GPIO 32`). The reed contacts remain closed, reporting `tamper = false` (**SYSTEM SECURE**).
2. **Unauthorized Removal (Tamper Event):** If someone forcibly pulls or slides the tracker off the holder, the magnetic flux density $B$ at the reed switch drops rapidly with separation distance $r$ (scaling approximately as $B \propto 1/r^3$ for a dipole magnet):
   $$B(r) \approx \frac{\mu_0}{2\pi}\,\frac{m}{r^3}$$
   Once $B(r) < B_{\mathrm{release}}$, the reed switch snaps open, immediately triggering:
   * Local non-blocking piezo buzzer (`GPIO 13`) + warning LED (`GPIO 14`) alarm.
   * Instant Firebase tamper state update (`tamper: true`, `< 1.0 s` latency) shifting the mobile dashboard to the red **`DEVICE REMOVED`** alert screen.

<p align="center">
  <a href="https://youtube.com/shorts/nIRhGEgOnHw">
    <img src="https://img.youtube.com/vi/nIRhGEgOnHw/hqdefault.jpg" width="320" alt="Instant Magnetic Tamper Detection Demo">
  </a>
  <br>
  <a href="https://youtube.com/shorts/nIRhGEgOnHw">
    <img src="https://img.shields.io/badge/Watch%20Tamper%20Demo-YouTube%20Shorts-FF0000?style=for-the-badge&logo=youtube&logoColor=white" alt="Watch Tamper Demo on YouTube">
  </a>
  <br>
  <em>Video: Instant magnetic tamper alert triggered when the tracker is separated from the slidable holder.</em>
</p>

---

## 📡 RF, Thermal & Acoustic Design Considerations

* **RF Transparency (Non-Metallic Housing):** The enclosure must be fabricated in non-conductive thermoplastics (PLA+, PETG, or ABS—never carbon-fiber-filled conductive filament) to avoid attenuating the `2.4 GHz` ESP32 Wi-Fi antenna, `1.575 GHz` GPS patch antenna, and `900/1800 MHz` GSM antenna.
* **Thermal Margin:** Both the `AMS1117-3.3` LDO (`~0.20 W` typical) and the `LM2596` buck converter generate localized heat during continuous cellular activity; printing in **PETG** or **ABS** (`HDT ≥ 70 °C`) is recommended over standard PLA if the tracker will be deployed inside vehicles exposed to direct sunlight.
* **Acoustic Escape:** Position the piezo buzzer (`LS1`) beneath the `Top Layer` clearance area so the audible Beep-Beep alarm remains clearly heard through the housing during proximity or tamper events.

---

## 🖨️ 3D Printing & Manufacturing Guidelines

Recommended FDM slicing profile for fabricating the four enclosure parts (`Top Layer`, `Middle Layer`, `Bottom Layer`, and `Slidable_Holder`):

| Parameter | Recommended Value | Rationale |
| :--- | :--- | :--- |
| **Material** | **PETG** (recommended) or **PLA+** | Higher thermal resistance (`PETG`) for vehicle/bag deployment; RF-transparent |
| **Layer Height** | `0.20 mm` (or `0.16 mm` for `Slidable_Holder`) | Smooth sliding tolerances on rails and crisp standoff fit |
| **Perimeters / Walls** | `3 – 4 walls` (`1.2 – 1.6 mm`) | Impact strength against drops and bag compression |
| **Infill** | `20% – 25%` (Gyroid or Grid) | Balanced stiffness and low carry weight |
| **Supports** | Tree / Organic supports (touching buildplate) | Clean overhangs on sliding rails and internal ledges |
| **Fit Tolerance Check** | `±0.20 mm` XY compensation (if tight) | Ensure smooth sliding engagement between `Bottom Layer` and `Slidable_Holder` |

---

## 💻 Opening & Inspecting the STEP Files

All `.STEP` files follow **ISO 10303-21 (AP214)** and can be opened directly in:

* **SolidWorks 2024+** (native authoring environment)
* **Autodesk Fusion 360** (`File → Open → Select .STEP`)
* **FreeCAD** (free, open-source inspection & STL export)
* **PrusaSlicer / Bambu Studio / OrcaSlicer** (modern slicers import `.STEP` files directly with higher curved-surface precision than `.STL`)

> [!TIP]
> To 3D print individual components, import the four parts inside [`Microflux_Solidworks/Each part as STEP/`](Microflux_Solidworks/Each%20part%20as%20STEP/) (`Top Layer.STEP`, `Middle Layer.STEP`, `Bottom Layer.STEP`, and `Slidable_Holder.STEP`). Use [`Final Assembly.STEP`](Microflux_Solidworks/Assembly%20as%20STEP/Final%20Assembly.STEP) only for visual inspection and interference verification.
