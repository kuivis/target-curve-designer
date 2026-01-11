# Dirac Live Target Curve Editor

A web-based tool for designing and editing Dirac Live target curves.

## Features
- **Visual Editor**: Interactive drag-and-drop curve editing.
- **Precise Control**: Keyboard point adjustments (Arrow keys for 0.1dB, Shift+Arrow for 1.0dB).
- **Format Support**: Loads and saves `.targetcurve` files compatible with Dirac Live.
- **Library**: Manage your local collection of curves.

## Getting Started

### Prerequisites
- Node.js (v14 or higher)
- npm

### Installation
1. Install server dependencies:
   ```bash
   cd server
   npm install
   ```
2. Install client dependencies:
   ```bash
   cd client
   npm install
   ```

### Running the Application

You need to run **both** the backend and frontend servers in separate terminals.

**1. Start the Backend Server (API):**
```bash
cd server
node server.js
```
*Runs on http://localhost:3001*

**2. Start the Frontend (Client):**
```bash
cd client
npm run dev
```
*Runs on http://localhost:5173*

## Usage
- Open `http://localhost:5173`.
- Select a preset from the sidebar to load it.
- **Edit**: Drag points or use arrow keys. Click on empty space to add points.
- **Delete**: Select a point and press `Delete`/`Backspace` to remove it.
- **Save**: Enter a name and click "Save Changes" to save to the server.
- **Export**: Click "Export" to download the `.targetcurve` file for use in Dirac Live.

## Stopping the Server

To stop the servers, you can usually press `Ctrl+C` in the terminal where they are running.

If you need to force kill all backend instances (e.g., if one is stuck in the background), you can run:

```bash
pkill -f "node server.js"
```
