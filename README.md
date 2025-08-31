# Auditly - Lightweight Audit Checklist + Tracking

A modern, single-page web application for managing audit checklists, conducting audits, tracking findings, and managing action items.

## Project Structure

The project has been refactored from a single HTML file into a modular structure:

```
Auditly/
├── index.html          # Main HTML file
├── styles/
│   └── main.css        # All CSS styles
├── js/
│   ├── database.js     # Data management and CRUD operations
│   ├── ui.js          # UI rendering functions
│   ├── events.js      # Event handlers and user interactions
│   └── app.js         # Application initialization
└── README.md          # This file
```

## File Descriptions

### `index.html`
**Purpose**: Main HTML structure and entry point
**Justification**: Separates the HTML structure from styling and logic, making it easier to maintain and understand the document structure.
**Alternatives**: Could use a templating system like Handlebars or a framework like React, but for this lightweight app, plain HTML is sufficient.

### `styles/main.css`
**Purpose**: All CSS styling including variables, layout, components, and responsive design
**Justification**: Centralizes all styling in one file, making it easy to maintain the design system and modify the visual appearance.
**Alternatives**: Could split into multiple CSS files (base.css, components.css, layout.css) or use CSS-in-JS, but for this size project, a single file is manageable.

### `js/database.js`
**Purpose**: Data persistence, CRUD operations, and sample data seeding
**Justification**: Separates data management concerns from UI logic, making the code more maintainable and testable.
**Alternatives**: Could use a proper database (SQLite, PostgreSQL) or a state management library like Redux, but localStorage is sufficient for this single-user application.

### `js/ui.js`
**Purpose**: All UI rendering functions for different pages and components
**Justification**: Centralizes all DOM manipulation and rendering logic, making it easier to maintain consistent UI patterns.
**Alternatives**: Could use a virtual DOM library like React or Vue, but for this application, direct DOM manipulation is efficient and straightforward.

### `js/events.js`
**Purpose**: Event handlers for user interactions and form submissions
**Justification**: Separates user interaction logic from rendering logic, making the code more modular and easier to test.
**Alternatives**: Could use event delegation more extensively or implement a custom event system, but the current approach is clear and maintainable.

### `js/app.js`
**Purpose**: Application initialization and boot sequence
**Justification**: Provides a clear entry point for the application and handles the startup sequence.
**Alternatives**: Could use a module bundler like Webpack or a framework initialization system, but for this simple app, a single initialization file is appropriate.

## Key Features

- **Checklist Management**: Create and edit audit checklists with sections and items
- **Audit Execution**: Conduct audits using checklists with pass/fail/NA responses
- **Findings Tracking**: Automatic creation and management of findings from failed audit items
- **Action Items**: Create and track action items linked to findings
- **Scoring System**: Weighted scoring based on severity levels
- **Data Export/Import**: JSON-based data portability
- **Responsive Design**: Works on desktop and mobile devices

## Usage

1. Open `index.html` in a modern web browser
2. The application will automatically load with sample data
3. Navigate between tabs to access different features
4. Data is automatically saved to localStorage

## Technical Decisions

- **No Build Process**: Keeps the application simple and deployable anywhere
- **Vanilla JavaScript**: No framework dependencies for maximum compatibility
- **LocalStorage**: Client-side data persistence suitable for single-user scenarios
- **CSS Variables**: Modern CSS features for consistent theming
- **Modular Structure**: Separated concerns for maintainability

## Browser Compatibility

- Modern browsers with ES6+ support
- CSS Grid and Flexbox support required
- LocalStorage support required
