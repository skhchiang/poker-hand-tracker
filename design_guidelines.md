# Design Guidelines for Poker Hand Tracker

## Design Approach
**Spreadsheet-Inspired Utilitarian Design** - This application prioritizes functional clarity over visual flair. The design should feel like a clean, digital ledger with grid-based organization.

## Core Design Principles
1. **Functional Clarity First** - Every element serves a practical purpose in tracking game data
2. **Spreadsheet Aesthetics** - Clean grid layout with clear cell boundaries
3. **Minimal Visual Decoration** - Standard HTML elements with basic styling
4. **Immediate Data Entry** - Quick, frictionless input for live game tracking

## Typography
- **Primary Font**: System font stack (Arial, Helvetica, sans-serif)
- **Headers**: Bold weight for player names and row labels
- **Data Cells**: Regular weight, legible size (14-16px)
- **Table Labels**: Slightly larger (16-18px) for section headers

## Layout System
- **Single Column Layout**: All functionality on one page, no navigation needed
- **Top Controls Section**: Player input and Add Hand button stacked vertically with modest spacing (16-24px margins)
- **Main Table**: Full-width or max-width container (900-1200px) centered on page
- **Spacing**: Consistent padding in table cells (8-12px), generous gutters between controls and table (24-32px)

## Component Structure

### Input Controls
- **Player Name Input**: Standard text input with clear label, paired with "Add Player" button
- **Buttons**: Plain rectangular buttons with subtle borders, clear text labels
- **Layout**: Controls grouped at top of page with 16px spacing between elements

### Ledger Table
- **Structure**: 
  - Header row with "Hand" column + dynamic player columns
  - "Buy-In" row with number inputs for each player
  - Dynamic hand rows with number inputs
  - Footer "Total Net" row with calculated totals
- **Table Styling**: Clear grid lines, alternating row backgrounds optional for readability
- **Cell Design**: Minimal padding, clear borders, input fields flush with cell boundaries
- **Number Inputs**: Right-aligned for proper numerical alignment, no spinners if possible

### Visual Hierarchy
- Static labels (Hand, Buy-In, Total Net) slightly emphasized
- Player name columns bold or distinguished
- Total Net row visually separated (border-top or subtle background)

## Interaction Design
- **Input Fields**: Focus states with subtle border highlight
- **Buttons**: Simple hover state (slight background change)
- **Dynamic Updates**: No loading states needed - instant calculation display

## Color Palette
- **Background**: White or very light gray (#f5f5f5)
- **Table Borders**: Light gray (#ccc or #ddd)
- **Text**: Dark gray or black (#333 or #000)
- **Accents**: Minimal - perhaps subtle blue for focused inputs (#007bff)
- **Total Row**: Slightly distinguished background (#f9f9f9 or very light yellow)

## Technical Constraints
- Use plain CSS only (no frameworks)
- Standard HTML input elements
- React functional components with hooks
- Real-time calculation without page refresh

## Images
**No images required** - This is a pure data-entry utility application. The design relies entirely on table structure and form elements.