# Bill Split

A React Native app (Expo) that uses Gemini AI to scan a restaurant receipt, extract every line item, and split the bill fairly between people — with per-item assignment, equal tax sharing, and a full history of past splits.

---

## Features

- **Scan any receipt** — photograph or pick from gallery; Gemini parses items, prices, quantities, tax, and totals automatically
- **Review & edit** — confirm or correct every item before continuing
- **Select people** — pick from device contacts or add named guests; contact list virtualised and debounced-searchable
- **Assign items** — tap each item to assign it to one or more people; filter by person; one-tap "split equally"
- **Fair split** — item cost divided among assignees; tax always split equally; optional discount applied at item level
- **Summary & save** — result saved automatically to local history; share a plain-text breakdown via any app
- **History** — home screen shows recent splits; tap to view full detail or re-edit assignments
- **Settings** — set your name, preferred currency, and Gemini API key

---

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Expo SDK 51 / React Native 0.74 |
| Language | TypeScript |
| Navigation | React Navigation v6 (native stack) |
| AI | Google Gemini REST API (`gemini-2.5-flash` with `gemini-3.1-flash-lite-preview` primary) |
| Storage | AsyncStorage |
| Contacts | expo-contacts |
| Image picking | expo-image-picker |

---

## Getting started

### Prerequisites

- Node 18+
- Expo CLI (`npm i -g expo`)
- A **Gemini API key** from [aistudio.google.com](https://aistudio.google.com)
- Android device / emulator (or iOS simulator on Mac)

### Install

```bash
git clone https://github.com/AG2M4N/scan-and-split.git
cd bill-split
npm install
```

### Run

```bash
npx expo start
```

Scan the QR with Expo Go, or press `a` for Android emulator.

### First launch

The app will prompt for your name and Gemini API key on first open. The key is stored locally on-device only and never sent anywhere except Google's API.

---

## Project structure

```
src/
  screens/
    HomeScreen.tsx          # Recent splits + start new bill
    UploadScreen.tsx        # Camera / gallery picker
    ProcessingScreen.tsx    # Gemini in-progress animation
    ReviewScreen.tsx        # Edit extracted items
    ContactsScreen.tsx      # Select people (contacts + guests)
    AssignScreen.tsx        # Assign items to people
    SummaryScreen.tsx       # Final split + auto-save
    SplitDetailScreen.tsx   # View / re-edit a past split
    SettingsScreen.tsx      # Name, currency, API key
  components/
    Avatar.tsx
    TopBar.tsx
    PrimaryBtn.tsx
  gemini.ts                 # Gemini API call + JSON parsing
  storage.ts                # AsyncStorage helpers
  tokens.ts                 # Design tokens (colours, fonts)
  types.ts                  # Shared TypeScript types
```

---

## How the split works

1. Each item's line total (`unitPrice × quantity`) is divided equally among everyone assigned to it.
2. If a discount percent is set, it is applied to item totals (not tax).
3. Tax is divided equally among all people regardless of what they ordered.
4. `person total = (assigned item shares × discount factor) + (tax ÷ n)`

---

## Building for production

```bash
# Install EAS CLI
npm i -g eas-cli

# Configure (first time)
eas build:configure

# Build APK for Android
eas build --platform android --profile preview
```

See [`eas.json`](eas.json) for build profiles.

---

## License

MIT
