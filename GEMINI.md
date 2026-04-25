# Vedop (CISVEDOP) - Project Context

Vedop is a mobile application for searching public transport connections in the Czech Republic, built with **React Native CLI** and **TypeScript**. It leverages the **Transitous API** (MOTIS engine) and follows the **Carbon Design System** for a modern UI/UX.

## Project Overview

*   **Goal:** A fast, reliable, and visually appealing alternative to traditional Czech transport search systems.
*   **Architecture:** **100% Client-Side (Serverless)**. Logic, state management, and API calls reside entirely within the app.
*   **Data Source:** [Transitous API](https://api.transitous.org/) for routing, stops, and schedules across the Czech Republic.
*   **Design:** Built using IBM's [Carbon Design System](https://github.com/carbon-design-system/carbon-react-native).

## Key Technologies

*   **Framework:** React Native CLI (v0.85.2)
*   **Language:** TypeScript
*   **UI Library:** `@carbon/react-native`, `@carbon/icons`, `@carbon/themes`
*   **Navigation:** `@react-navigation/native` with Native Stack
*   **Storage:** `@react-native-async-storage/async-storage` (for caching and favorites)
*   **Location:** `@react-native-community/geolocation`

## Project Structure

*   `src/models/`: TypeScript interfaces for core entities (`Trip`, `Stop`, `Connection`, `Departure`, `SearchFilters`).
*   `src/services/TransitousService.ts`: The central service for API interactions, data normalization, and local caching.
*   `src/screens/`:
    *   `DashboardScreen.tsx`: Main search interface, favorites, and recent routes.
    *   `SearchResultsScreen.tsx`: Lists connection results.
    *   `TripDetailScreen.tsx`: Detailed timeline and stop-by-stop view of a specific trip.
    *   `StopBoardScreen.tsx`: Departure board for a specific stop.
*   `src/navigation/`: Navigation configuration and route type definitions.
*   `src/theme/`: App-wide theme management (Light/Dark/System modes) using `AppTheme.tsx`.
*   `src/ui/`: Shared UI components and icons.

## Building and Running

*   **Install Dependencies:** `npm install`
*   **Start Metro Bundler:** `npm start`
*   **Run Android:** `npm run android`
*   **Run iOS:** `npm run ios`
*   **Linting:** `npm run lint`
*   **Testing:** `npm test` (uses Jest)

## Development Conventions

1.  **Surgical API Integration:** All external data fetching must go through `TransitousService.ts`. Ensure results are normalized into the models defined in `src/models/`.
2.  **Carbon Design System:** Use components from `@carbon/react-native` (e.g., `Button`, `Tile`, `TextInput`, `Text`) to maintain visual consistency.
3.  **Theming:** Always use the `useAppTheme` hook and the `colors` object for styling to ensure compatibility with light and dark modes. Avoid hardcoding hex colors.
4.  **Type Safety:** Adhere strictly to TypeScript. Ensure all navigation parameters are correctly typed in `src/navigation/types.ts`.
5.  **Caching:** Utilize the caching mechanisms in `TransitousService` to minimize redundant API calls and improve performance.
6.  **Localization:** While currently targeting the Czech Republic, keep UI strings in a way that facilitates future localization (though currently hardcoded in Czech in many places).

## Important Files

*   `package.json`: Project dependencies and scripts.
*   `App.tsx`: App entry point and provider setup.
*   `src/services/TransitousService.ts`: Core logic for data retrieval.
*   `vedop-plan.md`: The original implementation plan and architectural vision.
*   `openapi.yaml`: API definition for the backend (if applicable or used for reference).
