# Barangay Clearance System - Design Guidelines

## Design Approach
**Reference-Based Design System Hybrid**: Combine Apple's minimalist clarity, GovTech's trustworthy professionalism, and modern SaaS dashboard patterns (Linear, Vercel) to create a premium government-grade interface.

## Core Design Principles

### Typography
- **Primary Font**: SF Pro Display / Inter (headings, UI elements)
- **Secondary Font**: Poppins (body text, forms)
- **Hierarchy**:
  - Page titles: 2xl to 3xl, font-semibold
  - Section headers: xl, font-medium
  - Body text: base, font-normal
  - Labels: sm, font-medium, text-muted-foreground
  - Metadata: xs, font-normal

### Layout System
**Spacing Primitives**: Use Tailwind units of 2, 4, 6, 8, 12, 16, 24
- Component padding: p-4 to p-6
- Section spacing: gap-6 to gap-8
- Page margins: px-4 md:px-6 lg:px-8
- Card spacing: p-6 to p-8

### Color Strategy (No Specific Colors - Structure Only)
- **Gradient Accents**: Blue → Indigo spectrum for primary actions and headers
- **Neutral Base**: Slate tones for backgrounds and borders
- **Highlight**: Gold/amber accents for premium badges, verified states
- **Status Indicators**: Semantic colors for pending/approved/rejected states
- **Glassmorphism**: Use backdrop-blur with subtle transparency on overlays

## Component Library

### Navigation & Layout
**Sidebar Navigation** (Staff/Admin dashboards):
- Fixed left sidebar, w-64
- Logo and barangay name at top (h-16)
- Navigation items with icons (Lucide), hover states with subtle background shift
- Role badge display
- Logout at bottom

**Top Bar** (Citizen view):
- Horizontal navigation with profile dropdown
- System logo left, actions right
- Notification bell icon

### Cards & Containers
**Shadcn Card Variants**:
- **Dashboard Cards**: Rounded-lg, border, shadow-sm, p-6, hover:shadow-md transition
- **Feature Cards**: Glass effect with backdrop-blur, gradient borders
- **Stat Cards**: Number display (3xl font-bold), label below, icon top-right
- **Action Cards**: Primary gradient background, contrasting text, clickable with scale transform

### Forms
**Registration/Profile Forms**:
- Full-width max-w-2xl centered container
- Label above input pattern
- Shadcn Input components with clear focus states
- File upload with drag-drop zone, preview thumbnails
- Multi-step indicator if needed (stepper component)

**Request Forms**:
- Structured sections with dividers
- Purpose dropdown with searchable options
- Attachment uploader (Firebase Storage)
- Reference number display (auto-generated, monospace font)
- Submit button: full-width on mobile, auto on desktop

### Tables & Data Display
**Records/Monitoring Tables**:
- Shadcn DataTable with pagination
- Sticky header
- Row hover: subtle background change
- Column headers: sortable with icons
- Filters: top bar with search input, status badges, date range
- Action column: icon buttons (view, edit, delete)

**Status Badges**:
- Pending: outline style, neutral
- Validated: filled, blue/indigo
- Approved: filled, success green
- Rejected: outline, destructive red

### Modals & Overlays
**Detail/Validation Modal**:
- Shadcn Dialog component
- max-w-3xl centered
- Header with title and close button
- Scrollable content area
- Sticky footer with action buttons
- Backdrop with glassmorphism

### Buttons
**Hierarchy**:
- Primary: Gradient fill (blue→indigo), white text
- Secondary: Outline, current text
- Destructive: Red variant
- Ghost: Transparent, hover background
- Icon buttons: Square, rounded, hover state

**Sizes**: sm (forms), default (general), lg (CTAs)

## Page-Specific Guidelines

### 1. Login Page
- Full viewport height, centered card (max-w-md)
- Gradient background (radial or mesh pattern)
- Logo and barangay name centered above card
- Card: p-8, glass effect optional
- Email/password inputs with labels
- "Remember me" checkbox
- Primary gradient login button (w-full)
- Forgot password link (text-sm, right-aligned)

### 2. Citizen Dashboard
- Greeting header: "Welcome, [Name]" (2xl font-bold)
- Grid layout: 3 columns on desktop, responsive stack
- Quick action cards: "Apply for Clearance", "Track Requests", "View Clearances"
- Recent requests table preview (3-5 rows)
- Stats overview: Total requests, Approved, Pending (stat cards)
- Analytics chart placeholder (line/bar chart area)

### 3. Profile/Registration
- Two-column layout: Form left, preview right (desktop)
- Avatar upload circle with camera icon overlay
- Personal info section, address section, document section
- ID upload zone: dashed border, drag-drop text
- Preview uploaded documents below
- Save button: sticky or fixed at bottom

### 4. Request Form
- Step indicator at top if multi-step
- Purpose selection (dropdown with common options)
- Additional details (textarea)
- Supporting documents uploader
- Terms acceptance checkbox
- Reference number display after submission (highlighted box)
- Success state: checkmark icon, reference number, next steps

### 5. Staff Validation Screen
- Two-panel layout: List left (1/3), Detail right (2/3)
- List: Cards for each pending request, click to expand detail
- Detail panel: Full request info, attachments viewer, applicant profile
- Action buttons: Approve (primary gradient), Reject (destructive), Request Info (secondary)
- Validation notes textarea
- History timeline of request status changes

### 6. Records/Monitoring
- Page header with filters bar
- DataTable: columns (Reference No., Name, Purpose, Date, Status, Actions)
- Export button (top-right)
- Pagination controls
- Empty state: illustration + "No records found" message

### 7. Clearance Document
- A4 printable layout (8.5x11 aspect)
- Official header: Barangay logo, seal, name
- "BARANGAY CLEARANCE" title (2xl font-bold, centered)
- Recipient info block (neat alignment)
- Purpose statement
- QR code (bottom-right or center-bottom)
- Reference number (monospace, prominent)
- Issue date and validity
- Official signature line with names and titles
- Print button (hidden when printing via @media print)

### 8. Activity Logs (Integration Page)
- Timeline view: vertical line with event nodes
- Each log: icon, action description, user, timestamp
- Filters: date range, user, action type
- Real-time indicator (pulsing dot when live)
- Search bar for filtering logs

## Visual Effects

### Animations (Minimal, Purposeful)
- Page transitions: fade in (200ms)
- Card hover: subtle scale (1.02) and shadow increase
- Button click: scale down (0.98)
- Modal entry: slide up + fade
- Skeleton loaders for Firestore data fetching

### Glassmorphism Application
- Modal backdrops
- Floating action buttons
- Feature cards on dashboard
- Implementation: backdrop-blur-md with bg-opacity-80

### Shadows & Depth
- Cards: shadow-sm default, shadow-md hover
- Modals: shadow-xl
- Dropdowns: shadow-lg
- Floating elements: shadow-2xl

## Responsive Behavior
- Mobile (< 768px): Single column, stacked cards, hamburger menu
- Tablet (768-1024px): Two columns, compact sidebar
- Desktop (> 1024px): Full multi-column layout, expanded sidebar

## Accessibility
- All interactive elements keyboard navigable
- Focus visible states on all inputs/buttons
- Proper heading hierarchy (h1 → h6)
- ARIA labels for icons-only buttons
- Form validation with clear error messages
- Sufficient contrast ratios throughout

## Images
**No hero images required** - This is a government application system focused on functionality. Use illustrative icons and graphics for:
- Empty states (illustration + message)
- Document upload zones (icon + instruction text)
- Success/error states (checkmark/warning icons)
- Dashboard stat cards (Lucide icons)