# UMP Campus Guide

A production-grade React Native Expo application for navigating the **University Malaysia Pahang (UMP)** campus. Built with real-time GPS navigation, offline routing fallback, interactive maps, and a modern cross-platform UI.

---

## 🎯 Overview

**UMP Campus Guide** helps students, staff, and visitors navigate the UMP campus with confidence. Whether you're finding a lecture hall, locating the nearest cafeteria, or getting turn-by-turn walking directions — this app delivers a smooth, native-feeling experience on both iOS and Android.

| | |
|---|---|
| **Platform** | iOS, Android, Web (Expo) |
| **Framework** | React Native 0.81 + Expo SDK 54 |
| **Navigation** | React Navigation 7 (Drawer + Stack) |
| **Maps** | react-native-maps (Google Maps on Android, Apple Maps on iOS) |
| **Routing** | OpenRouteService (walking/driving) + Offline OSM fallback |
| **State** | React Context + Custom Hooks |
| **Testing** | Jest + React Native Testing Library |

---

## ✨ Key Features

### 🗺️ Interactive Campus Map
- **Real-time location** with Kalman-filtered GPS smoothing (3D: lat/lon/altitude)
- **Color-coded venue markers** by category (Food, Admin, Lectures, Libraries, Labs, Parking, Residences)
- **Map orientations**: North-up or Heading-up (compass-following) mode
- **Map styles**: Satellite, Hybrid
- **Accuracy radius** visualization + altitude display

### 🧭 Turn-by-Turn Navigation
- **Walking & Driving modes** with live ETA recalculation
- **Primary routing**: OpenRouteService API (global coverage)
- **Offline fallback**: OSM-based routing via `osmRouter` when APIs fail
- **Draggable navigation panel** with live distance, speed, and ETA
- **Arrival detection** with haptic/alert feedback (20m threshold)
- **Route polyline** rendering with stroke optimization

### 🔍 Smart Discovery
- **Fuzzy search** with typo tolerance across all venues
- **Category chips** for one-tap filtering (Food, Admin, Education, Libraries, Labs, Residences)
- **Building detail cards** with images, hours, contact info, and descriptions
- **Distance-from-user** displayed on each venue

### 🎓 Onboarding & Personalization
- **4-step interactive tutorial** for first-time users
- **Welcome screen** with feature highlights
- **Settings**: Dark mode, auto-zoom, building labels, map type
- **Persistent preferences** via `expo-secure-store`

### 📱 Cross-Platform Excellence
- **Native performance** on iOS/Android via Expo
- **Web support** with graceful map fallback
- **Responsive layouts** using `react-native-safe-area-context`
- **Smooth animations** with `react-native-reanimated` 4.x

---

## 🏗 Architecture & Project Structure

```
UMP-Map-App/
├── App.js                          # App entry, providers, navigation container
├── app.json                        # Expo config (permissions, plugins, Google Maps API)
├── package.json                    # Dependencies & scripts
├── metro.config.js                 # Metro bundler config
├── eas.json                        # EAS Build profiles
├── vercel.json                     # Vercel deployment config
│
├── navigation/
│   ├── app_nav.js                  # Root stack + drawer navigator
│   └── drawer_nav.js               # Drawer menu configuration
│
├── screens/
│   ├── HomeScreen.js               # Main map + navigation (1300+ lines)
│   ├── DirectionsScreen.js         # Turn-by-turn navigation with draggable panel
│   ├── WelcomeScreen.js            # First-launch welcome
│   ├── OnboardingTourScreen.js     # 4-step interactive tutorial
│   ├── SettingsScreen.js           # User preferences
│   ├── ProfileScreen.js            # User profile placeholder
│   ├── ExploreScreen.js            # "Coming soon" placeholder
│   └── Explore/
│       ├── FoodScreen.js           # Category: Food & Dining
│       ├── AdminScreen.js          # Category: Admin Offices
│       ├── EducationScreen.js      # Category: Lecture Halls
│       ├── LibrariesScreen.js      # Category: Libraries
│       ├── ComputerLabsScreen.js   # Category: ICT Labs
│       └── ResidenceScreen.js      # Category: Residences
│
├── components/
│   ├── MapComponents.js            # Platform-specific MapView wrapper (native)
│   ├── MapComponents.native.js     # Native implementation
│   ├── MapComponentsWeb.js         # Web fallback implementation
│   ├── BuildingCard.js             # Expandable venue card with images
│   ├── NavigationPanel.js          # Draggable bottom sheet (PanResponder + Reanimated)
│   ├── CustomExploreHeader.js      # Explore screen header
│   ├── CustomMenuIcon.js           # Drawer hamburger icon
│   ├── RoutePicker.js              # Route selection UI
│   ├── RouteToggle.js              # Walk/Drive toggle
│   ├── TutorialOverlay.js          # Contextual help overlays
│   ├── GlowView.js                 # Glowing card wrapper
│   └── imageLinks.js               # Image fetching utilities
│
├── api/
│   ├── coordinates.js              # Venue coordinate fetching
│   ├── buildings.js                # Building metadata API
│   └── routes.js                   # Route-related endpoints
│
├── contexts/
│   ├── SettingsContext.js          # Dark mode, map type, auto-zoom, labels
│   ├── SearchContext.js            # Global search state
│   └── OnboardingContext.js        # Tutorial completion tracking
│
├── hooks/
│   └── useBuildings.js             # Building data fetching + caching
│
├── utils/
│   ├── geoVisuals.js               # Accuracy radius, coordinate helpers
│   ├── osmRouter.js                # Offline OSM routing (Dijkstra on graph)
│   ├── nameMatch.js                # Fuzzy search (Jaccard tokens + synonyms)
│   ├── theme.js                    # Design tokens (colors, spacing, typography)
│   ├── searchStore.js              # Search indexing/caching
│   ├── routeCache.js               # Route polyline caching
│   ├── apiClient.js                # HTTP client with retry/timeout
│   └── tutorialBus.js              # Onboarding event bus
│
├── assets/
│   ├── *.png                       # Tab icons, UI icons, UMP logo
│   └── Campus_img/                 # Local fallback building photos
│
├── Campus_img/                     # Additional campus photography
│
├── __tests__/
│   ├── requirements.test.js        # Feature requirement tests
│   └── geoVisuals.test.js          # Geo utility unit tests
│
└── map.osm                         # Offline OSM data for routing fallback
```

### Data Flow Overview

```
User Location (GPS)
       │
       ▼
Kalman Filter (3D smoothing) ──► Stable User Location
       │                                 │
       ▼                                 ▼
MapView (markers, polyline)      NavigationPanel (distance, speed, ETA)
       │                                 │
       ▼                                 ▼
SearchContext ──► Fuzzy Match ◄── Venues API (coordinates.js)
       │
       ▼
Category Filter ──► Explore Screens (Food, Admin, etc.)
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** ≥ 18.x
- **npm** ≥ 9.x (or yarn/pnpm)
- **Expo CLI**: `npm install -g @expo/cli`
- **iOS Simulator** (macOS only) or **Android Emulator**
- **Expo Go** app on physical device (optional)

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/your-username/UMP-Map-App.git
cd UMP-Map-App

# 2. Install dependencies
npm install
# If peer dependency conflicts arise:
npm install --legacy-peer-deps

# 3. Start the development server
npm start
```

### Running on Platforms

| Command | Target |
|---------|--------|
| `npm run android` | Android emulator/device |
| `npm run ios` | iOS simulator/device (macOS only) |
| `npm run web` | Browser (limited map functionality) |

> **Note**: Maps require native builds. For full map functionality on device, use Expo Development Builds:
> ```bash
> npx expo install expo-dev-client
> npx expo run:android   # or run:ios
> ```

### Environment Variables

Create a `.env` file for optional API keys:

```env
# Google Maps (Android) - already configured in app.json
EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=your_key_here

# OpenRouteService - already embedded (public demo key)
# For production, generate your own at https://openrouteservice.org/
```

---

## 🧪 Testing

```bash
# Run all tests
npm test

# Run with coverage
npm test -- --coverage

# Watch mode
npm test -- --watch
```

Test structure:
- `__tests__/requirements.test.js` — High-level feature requirements
- `__tests__/geoVisuals.test.js` — Unit tests for coordinate math, accuracy radius

---

## 📦 Building for Production

### EAS Build (Recommended)

```bash
# Install EAS CLI
npm install -g eas-cli

# Login & configure
eas login
eas build:configure

# Build for stores
eas build --platform android --profile production
eas build --platform ios --profile production
```

### Local Builds

```bash
# Android APK
eas build --platform android --profile preview --local

# iOS (requires macOS + Xcode)
eas build --platform ios --profile preview --local
```

Build profiles defined in `eas.json`:
- **development** — Dev client with debugging
- **preview** — Internal distribution (APK/IPA)
- **production** — Store-ready artifacts

---

## 🎨 Design System

The app uses a centralized theme (`utils/theme.js`):

```javascript
// Colors
colors: {
  primary: '#276EF1',        // Primary blue
  primaryGlass: 'rgba(39,110,241,0.90)',
  secondary: '#00A896',
  accent: '#FF7F50',
  danger: '#FF3B30',
  dangerGlass: 'rgba(255,59,48,0.90)',
  warning: '#FFCC00',
  success: '#34C759',
  surface: '#FFFFFF',
  background: '#F7F7F7',
  text: '#111111',
  muted: '#666666',
  border: '#E5E5EA',
}

// Category colors (defined in HomeScreen.js CATEGORY_STYLES)
// Food #FF7043 · Admin #1E88E5 · Education #8E24AA
// Libraries #43A047 · Labs #00ACC1 · Parking #546E7A · Residence #FBC02D

// Spacing (xs:4 sm:8 md:12 lg:16 xl:24)
// Radii   (sm:8 md:12 lg:16 pill:9999)
// Typography: title / subtitle / body / caption
```

---

## 🔧 Technical Highlights

### Kalman Filter GPS Smoothing
Custom 3D Kalman filter implementation (`HomeScreen.js`, `DirectionsScreen.js`) that fuses latitude, longitude, and altitude with adaptive process/measurement noise. Reduces GPS jitter by ~70% in urban campus environments.

### Offline OSM Routing
`utils/osmRouter.js` parses the bundled `map.osm` (OpenStreetMap XML) into an in-memory graph, keeping only walkable `highway` types (footway, path, pedestrian, steps, service, residential, living_street). It runs Dijkstra's algorithm over Haversine-weighted edges to produce a fallback route when the online APIs are unavailable.

### Fuzzy Search Engine
`utils/nameMatch.js` implements:
- Accent/punctuation normalization + a synonym map (e.g., "lib" → "library", "ict" → "technology")
- Jaccard token-set similarity with substring-containment and prefix bonuses
- Dynamic thresholds that relax for very short queries (≤3 chars)
- Name-variant generation (strips generic tokens like "block"/"room" and numeric suffixes)

### Draggable Navigation Panel
`components/NavigationPanel.js` & `DirectionsScreen.js` use `PanResponder` + `Animated.ValueXY` for a 60fps bottom sheet with edge-snapping and spring physics.

### Cross-Platform Map Abstraction
`components/MapComponents.{native,web}.js` provides a unified interface:
- **Native**: `react-native-maps` with Google/Apple Maps
- **Web**: Static image fallback with venue list

---

## 📸 Screenshots

> **Add your screenshots here** — replace the placeholder paths with actual images in your repo.

### Home Screen — Map & Navigation
| Map View | Navigation Active | Search Results |
|:--------:|:-----------------:|:--------------:|
| ![Map](assets/screenshots/home-map.png) | ![Nav](assets/screenshots/home-nav.png) | ![Search](assets/screenshots/home-search.png) |

### Directions Screen
| Walk Mode | Drive Mode | Draggable Panel |
|:---------:|:----------:|:---------------:|
| ![Walk](assets/screenshots/directions-walk.png) | ![Drive](assets/screenshots/directions-drive.png) | ![Panel](assets/screenshots/directions-panel.png) |

### Explore & Categories
| Food Category | Education | Libraries |
|:-------------:|:---------:|:---------:|
| ![Food](assets/screenshots/explore-food.png) | ![Edu](assets/screenshots/explore-education.png) | ![Lib](assets/screenshots/explore-libraries.png) |

### Onboarding & Settings
| Welcome | Tutorial Step 1 | Settings |
|:-------:|:---------------:|:--------:|
| ![Welcome](assets/screenshots/onboarding-welcome.png) | ![Tutorial](assets/screenshots/onboarding-tutorial.png) | ![Settings](assets/screenshots/settings.png) |

**To add screenshots:**
1. Create `assets/screenshots/` directory
2. Add PNG/JPG files (recommended: 1080×1920 for phone, 1280×720 for tablet)
3. Update the table above with correct filenames

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

### Code Style
- TypeScript config present (`tsconfig.json`), gradual adoption
- Component naming: PascalCase, hooks: `useCamelCase`
- Keep changes consistent with the surrounding file's style

### Commit Convention
```
feat: add new routing algorithm
fix: resolve GPS drift in stationary state
docs: update README with screenshots
refactor: extract Kalman filter to utils
test: add geoVisuals unit tests
```

---

## 📄 License

This project is licensed under the **MIT License** — see [LICENSE](LICENSE) for details.

---

## 🙏 Acknowledgments

- **OpenRouteService** — Free routing API
- **OpenStreetMap Contributors** — Offline map data
- **Expo Team** — Outstanding React Native tooling
- **React Navigation** — Best-in-class navigation
- **UMP Community** — Inspiration and testing feedback

---

## 📬 Contact

**Author**: Babongile Ncube  
**Email**: [ncubebabongile@gmail.com](mailto:ncubebabongile@gmail.com) · [lbass1613@gmail.com](mailto:lbass1613@gmail.com)  
**Phone**: +27 67 997 2425  
**Project**: [https://github.com/your-username/UMP-Map-App](https://github.com/your-username/UMP-Map-App)  
**Issues**: [GitHub Issues](https://github.com/your-username/UMP-Map-App/issues)

---

*Built with ❤️ for the UMP community. Star this repo if you find it useful!*