# Wikipedia Rabbit Hole 🐇

Discover the paths between any two Wikipedia articles! This app visualizes how Wikipedia articles are connected through hyperlinks.

## Features

- **Path Finding**: Find multiple paths between any two Wikipedia articles using bidirectional BFS
- **Interactive Graph**: Visualize connections with a D3.js force-directed graph
- **Path Highlighting**: Click on paths to highlight them in the graph
- **Article Previews**: Click nodes to see article summaries
- **Statistics**: View path lengths, search time, and common hub articles

## Getting Started

### Prerequisites
- Node.js (v18+ recommended)

### Installation

1. **Install backend dependencies:**
```bash
cd backend
npm install
```

2. **Install frontend dependencies:**
```bash
cd frontend
npm install
```

### Running the App

1. **Start the backend server (Terminal 1):**
```bash
cd backend
npm start
```
The API will run on http://localhost:3001

2. **Start the frontend dev server (Terminal 2):**
```bash
cd frontend
npm run dev
```
The app will open at http://localhost:5173

### Usage

1. Enter a starting Wikipedia article (e.g., "Albert Einstein")
2. Enter a destination article (e.g., "Pizza")
3. Adjust the "Max Paths" slider to control how many paths to find
4. Adjust the "Max Depth" slider to control how deep to search
5. Click "Find Paths" and watch the magic happen!

## Tech Stack

- **Backend**: Node.js, Express, Wikipedia API
- **Frontend**: React, Vite, D3.js
- **Algorithm**: Bidirectional BFS for efficient path finding

## Project Structure

```
├── backend/
│   ├── src/
│   │   ├── server.js          # Express server
│   │   ├── routes/wiki.js     # API endpoints
│   │   ├── services/
│   │   │   ├── wikipedia.js   # Wikipedia API client
│   │   │   └── pathfinder.js  # BFS algorithm
│   │   └── cache/linkCache.js # In-memory caching
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/        # React components
│   │   ├── hooks/             # Custom hooks
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── package.json
```
