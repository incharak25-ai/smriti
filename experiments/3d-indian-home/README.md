# Smriti • 3D Indian Morning Home Prototype

This is an **isolated experimental prototype** exploring an immersive, animated, high-fidelity 3D Indian domestic environment for the **Smriti** cognitive care platform.

---

## 🌟 Vision & Design Purpose

Smriti serves older adults and individuals navigating cognitive health journeys across India and the North East. For therapeutic cognitive recall and engagement, sensory familiarity is paramount:
* **The Comfort of Morning:** In Indian households, early morning represents a sacred, peaceful interlude marked by the sound of birds, the boiling of cardamom-ginger chai, sunlight streaming through grilled windows, and the presence of Tulsi and fresh marigolds.
* **Lived-in Reality, Not CGI Primitives:** Rather than flat quiz interfaces, childish cartoons, or sterile blocky CAD shapes, this upgraded prototype delivers an authentic, lived-in Indian morning home.

---

## 🛠️ Visual & Technological Upgrades

### 1. Real 3D Assets (Poly Haven CC0 Public Domain)
* **Wooden Chairs (`WoodenChair_01`):** Photorealistic teak/sheesham dining chairs with authentic PBR wood textures, ambient occlusion, and natural surface wear.
* **Tea Set (`tea_set_01`):** High-poly ceramic teapot with lid, cup, saucer, and serving plate.
* **Botanical Potted Plant (`potted_plant_01`):** Realistic indoor plant with detailed leaf geometry, tangent-space normal maps, and terracotta pot.
* **Hand-Hammered Brass Urli (`brass_pot_01`):** Authentic hand-hammered brass vessel with metallic reflections and floating fresh marigold blossoms (*genda phool*).
* **High Dynamic Range Environment Map (`anniversary_lounge_1k.hdr`):** 360° HDR Image-Based Lighting (IBL) providing realistic reflections and highlights on all brass, ceramic, glass, and wood surfaces.

### 2. Handcrafted Carpentry & Lived-In Details
* **Multi-Plank Teak Table:** 5 longitudinal planks separated by 1.5mm chamfered V-groove seams, turned multi-tiered baluster legs, and wooden cross stretchers.
* **Handwoven Dhurrie (Rug):** Authentic Indian cotton/jute woven rug under the table with geometric borders in indigo, terracotta, and turmeric gold, complete with fringe tassels.
* **Tea Biscuits on Plate:** Marie / Parle-G style tea biscuits with embossed borders and golden-baked crust.
* **Brass Mortar & Pestle (*Hamamdasta*):** On the table runner with bruised green cardamom pods and ginger.
* **Open Heritage Window Shutters:** Carved teak wood louvers resting against the lime-washed walls with antique brass hinges.
* **Framed Heritage Art:** Traditional Indian folk art motif in dark teak frame with glass on the wall.
* **Vintage Wooden Switchboard:** Classic Indian brass toggle switches on teak mounting block.

### 3. Soft Natural Lighting & Radiosity
* **Soft Morning Sunlight:** Directional light at warm golden morning angle with `PCFSoftShadowMap` (radius 2.0) casting soft-edged grill shadows.
* **Indirect Terracotta Bounce Light:** Upward bounce light simulating sunlight hitting the floor tiles and warmly illuminating the ceiling beams and crevices.
* **Environment Map (IBL):** Natural ambient reflections on metallic surfaces instead of harsh darkness.
* **Volumetric Sunbeam:** Dancing Brownian dust motes in the light shaft.

---

## 🚀 How to Run the Prototype

The prototype is completely isolated from the existing Smriti application. You have two convenient ways to run it:

### Method 1: Instant Zero-Install Run (Recommended)
Because the prototype includes a native Node ESM static server and browser import map, you can run it immediately without running `npm install`:

```bash
cd experiments/3d-indian-home
node server.mjs
```
Open **`http://localhost:5174`** in your browser.

### Method 2: Vite Development Server
```bash
cd experiments/3d-indian-home
npm install
npm run dev
```
Open **`http://localhost:5174`** (or the port Vite displays).

---

## 🔍 Interactive Features Preserved

1. **Rotate & Zoom:** Click and drag with mouse (or swipe on touch screen) to explore the room. Scroll or pinch to zoom.
2. **Camera Presets:** Click the bottom pills `[🌅 Room Overview]`, `[☕ Chai Table]`, `[🪟 Morning Window]`, `[🪴 Tulsi & Urli]` to smoothly glide the camera to key areas.
3. **Interactive Objects:**
   * **Click the Cup of Chai:** The cup tilts gently, steam billows, and a cognitive memory card appears exploring morning tea rituals.
   * **Click the Brass Kettle / Teapot:** The kettle tilts in a pour motion, lid rattles, and plays a brass chime.
   * **Click the Brass Urli:** Creates water ripples and reorients floating marigold blossoms.
   * **Click the Tulsi Plant:** Displays cultural reflections about the sacred morning herb.
4. **Sunlight & Time of Day Slider:** Drag the slider from 6:00 AM dawn (deep golden horizon) to 9:00 AM bright morning sun.
5. **Breeze & Steam Controls:** Modulate the curtain flutter and tea steam intensity in real time.
6. **Sound Toggle:** Turn on procedural morning birdsong and gentle morning breeze.
7. **Return to Smriti:** Click the "Return to Smriti" button in the top bar to safely exit back to the main app dashboard.

---

## 📋 Asset & License Attribution

* `WoodenChair_01`: CC0 Public Domain, by Poly Haven
* `tea_set_01`: CC0 Public Domain, by Poly Haven
* `potted_plant_01`: CC0 Public Domain, by Poly Haven
* `brass_pot_01`: CC0 Public Domain, by Poly Haven
* `anniversary_lounge_1k.hdr`: CC0 Public Domain, by Poly Haven

---

## 🛡️ Non-Interference Guarantee

* **Zero changes to Smriti production files:** `frontend/src/App.jsx`, `frontend/package.json`, `frontend/vite.config.js`, all patient/caregiver components, auth, games, APIs, and PWA configuration remain 100% untouched.
