
# SellerPanel — Seller Management & Inventory Dashboard

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?logo=javascript&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)
![Tests](https://img.shields.io/badge/Verification-45_Tests_Passed-brightgreen)

SellerPanel is a responsive seller-management dashboard designed to simplify product management, order tracking, inventory operations and business reporting through a unified interface.

The project focuses on practical business workflows, scalable frontend architecture, API integration through a simulated service layer, data validation, performance engineering and automated testing.

## Application Preview

![Seller Dashboard](benchmarks/results/seller-simplified/screenshots/dashboard-1440.png)

![Product Management](benchmarks/results/seller-simplified/screenshots/products-1440.png)

[View all desktop and mobile screenshots](benchmarks/results/seller-simplified/screenshots)

## Core Features

### Business Dashboard

- Displays revenue, order counts, product counts and low-stock alerts.
- Visualizes business data through interactive charts.
- Provides recent order summaries and inventory insights.
- Updates dashboard metrics based on order fulfilment status.

### Product Management

- Create, view, update and delete products.
- Search products using debounced search queries.
- Filter, sort and paginate product catalogs.
- Validate product information using React Hook Form and Zod.
- Support large synthetic catalogs for scalability testing.

### Order Management

- View orders and individual order details.
- Manage order fulfilment statuses.
- Preserve historical order item information independently of catalog updates.
- Calculate revenue from delivered orders.

### Inventory Management

- Monitor available product quantities.
- Identify products below the configured stock threshold.
- Adjust inventory quantities through the dashboard.
- Access operational stock information from a centralized workspace.

### Store Settings

- Configure store information.
- Customize low-stock thresholds.
- Configure product table page size.
- Persist settings locally.

### Responsive User Experience

- Responsive layouts for desktop, tablet and mobile devices.
- Collapsible sidebar and mobile navigation drawer.
- Keyboard-accessible navigation and dialogs.
- Loading skeletons, reusable components and independently scrollable workspaces.

## Technology Stack

| Category | Technologies |
|----------|-------------|
| Frontend | React 19, JavaScript, Vite |
| Styling | Tailwind CSS v4, Lucide React |
| Routing | React Router |
| Data Fetching | TanStack Query |
| Data Tables | TanStack Table |
| Form Management | React Hook Form |
| Validation | Zod |
| API Simulation | Mock Service Worker (MSW) |
| Data Visualization | Recharts |
| Testing | Vitest, React Testing Library, Playwright |
| Performance Analysis | Lighthouse, Custom Benchmark Scripts |
| Version Control | Git, GitHub |

## Application Architecture

```mermaid
flowchart TD
    A[Seller Dashboard] --> B[React Pages and Components]
    B --> C[Feature Modules]
    C --> D[TanStack Query]
    D --> E[Mock Service Worker API]
    E --> F[Validation and Data Processing]
    F --> G[In-Memory Product and Order Store]
    G --> H[Retail Sample or Synthetic Dataset]
    C --> I[Dashboard Metrics and Charts]
    C --> J[Local Store Settings]
```

The application separates presentation, feature logic, simulated API communication and data management. This structure allows frontend workflows to be developed and tested independently of a production backend.

## Performance Engineering

Performance improvements were measured against a corrected baseline during the earlier Phase 3 engineering work.

| Performance Metric | Baseline | Optimized |
|--------------------|---------:|----------:|
| Search requests for a 9-character SKU | 9 | 1 |
| Initial JavaScript bundle | 1,224,720 B | 713,841 B |
| Gzipped JavaScript bundle | 396,427 B | 225,010 B |
| Desktop Lighthouse performance | 81 | 100 |
| Cumulative Layout Shift (CLS) | 0.4027 | 0 |
| Initialization time with 50,000 products | 1,350.44 ms | 1,168.34 ms |

### Optimization Techniques

- **Search debouncing:** Reduced unnecessary search requests by 88.89% in the measured SKU-search scenario.
- **Request cancellation:** Prevented obsolete search requests from interfering with the latest results.
- **Route-based code splitting:** Reduced the JavaScript required during initial page loading.
- **Lazy loading:** Deferred chart components and validation dependencies until needed.
- **Efficient data generation:** Replaced eager Faker data generation with a deterministic Mulberry32 generator for benchmark workloads.
- **Pagination:** Limited mounted table rows regardless of catalog size.
- **Layout optimization:** Reduced visual instability through consistent loading skeletons and component sizing.

These are historical results from controlled local benchmarks, not production traffic measurements or guarantees for the latest simplified release.

### Benchmark Evidence

- [Performance Engineering Report](docs/PERFORMANCE_ENGINEERING.md)
- [Benchmark Summary](docs/BENCHMARKS.md)
- [Corrected Baseline Results](benchmarks/results/baseline-corrected)
- [Optimized Benchmark Results](benchmarks/results/final)

## Testing and Quality Assurance

The latest simplified workspace has the following documented verification results:

| Verification | Result |
|-------------|-------:|
| Unit and integration tests | 31 passed |
| End-to-end tests | 14 passed |
| Total automated tests | 45 passed |
| ESLint | Passed |
| Production build | Passed |

Automated verification covers:

- Product creation, editing and deletion.
- Product search, filtering and pagination.
- Input and form validation.
- Inventory quantity adjustments.
- Order status transitions.
- Store settings.
- Responsive navigation and workspace behavior.
- Dataset integrity and INR currency formatting.

Responsive checks were performed at 1440px, 1280px, 1024px, 768px and 390px viewport widths using Chromium on Linux.

### Verification Artifacts

- [Verification Summary](benchmarks/results/seller-simplified/verification.json)
- [End-to-End Test Results](benchmarks/results/seller-simplified/e2e-results.json)
- [Unit Test Coverage](benchmarks/results/seller-simplified/unit-coverage.txt)

## Dataset and Business Logic

The default application uses an attributed sample from the UCI Online Retail dataset containing:

- 75 products.
- 57 historical invoices.
- Original invoice dates and quantities.
- Adapted INR prices.
- Demonstration inventory quantities and fulfilment statuses.

The application uses a fixed teaching conversion of £1 to ₹100. This is not a live or historical exchange rate.

Historical order prices are stored in integer paise to support consistent monetary calculations. Revenue is calculated using delivered orders.

Deterministic synthetic datasets are also supported for scalability and engineering benchmarks involving up to 50,000 products.

### Dataset Attribution

Daqing Chen (2015), Online Retail, UCI Machine Learning Repository.

- [Original Dataset](https://archive.ics.uci.edu/dataset/352/online+retail)
- [Dataset DOI](https://doi.org/10.24432/C5BW33)
- [CC BY 4.0 License](https://creativecommons.org/licenses/by/4.0/)
- [Dataset Adaptations and Current Scope](docs/SELLER_SIMPLIFICATION.md)

## Getting Started

### Prerequisites

- Node.js
- npm
- Git

### Clone the Repository

```bash
git clone https://github.com/AnkitIn-Code/Internship-Sellerpannel.git
cd Internship-Sellerpannel
```

### Install Dependencies

```bash
npm ci
```

### Start the Development Server

```bash
npm run dev
```

Open the local URL displayed in the terminal.

No external backend server or database configuration is required for the demo.

### Create a Production Build

```bash
npm run build
npm run preview
```

## Running Tests

### Unit and Integration Tests

```bash
npm run test
```

### Coverage Report

```bash
npm run test:coverage
```

### End-to-End Tests

```bash
npx playwright install chromium
npm run build
E2E_RESULTS_DIR=benchmarks/results/local-verification npm run test:e2e
```

### Code Quality

```bash
npm run lint
```

## Project Structure

```text
Internship-Sellerpannel/
├── src/
│   ├── app/
│   ├── components/
│   ├── features/
│   ├── hooks/
│   ├── mocks/
│   ├── pages/
│   ├── styles/
│   ├── tests/
│   ├── utils/
│   └── main.jsx
├── public/
├── scripts/
├── e2e/
├── benchmarks/
│   ├── scripts/
│   └── results/
├── docs/
├── package.json
├── playwright.config.js
├── vite.config.js
└── README.md
```

## Engineering Highlights

- Modular, feature-oriented frontend architecture.
- Business-oriented product, inventory and order management.
- Simulated API integration and validated data workflows.
- Efficient asynchronous data fetching and query management.
- Reproducible performance benchmarks.
- Automated unit, integration and browser testing.
- Documented engineering decisions and measurable optimization results.

## Documentation

| Document | Description |
|----------|-------------|
| [Current Application Scope](docs/SELLER_SIMPLIFICATION.md) | Latest features and dataset limitations |
| [Architecture](docs/ARCHITECTURE.md) | Application architecture |
| [Design System](docs/DESIGN_SYSTEM.md) | UI and component guidelines |
| [Performance Engineering](docs/PERFORMANCE_ENGINEERING.md) | Optimization techniques and measurements |
| [Benchmarks](docs/BENCHMARKS.md) | Benchmark methodology and results |

Earlier architecture and performance reports are retained as historical engineering documentation.

## Current Limitations

- The application uses a simulated API rather than a production backend.
- Product, inventory and order changes are stored in memory and reset on reload.
- Store settings persist locally.
- Authentication, payment processing and production database integration are outside the current scope.
- Historical performance benchmarks should not be interpreted as current production measurements.

## Developer

**Ankit Kumar**

Computer Science undergraduate interested in full-stack development, backend engineering, business applications and performance optimization.

- [GitHub](https://github.com/AnkitIn-Code)
- [LinkedIn](https://www.linkedin.com/in/ankit-kumar-34404a290)
