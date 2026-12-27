# 🕹️ PIXEL ARCADE

**INSERT COIN. ENTER THE GAME.**

PIXEL ARCADE is a retro-inspired arcade gaming website featuring classic games, neon visuals, arcade-style sound effects, and dynamic advertisements.

## ✨ Features

- 🎮 **Snake** – Play the classic Snake game.
- 👻 **Pac-Man** – Navigate the maze, collect pellets, and avoid ghosts.
- 🔊 **Arcade Sound Effects** – Retro 8-bit audio effects.
- 🕹️ **Retro UI** – Neon colours, CRT-inspired visuals, and arcade decorations.
- 📢 **Advertisement Carousel** – Three rotating advertisements displayed in the bottom-right corner.
- 💾 **Local Storage** – Save supported game preferences and scores locally.

## 🛠️ Tech Stack

### Frontend
- React
- TypeScript
- Vite
- CSS

### Backend
- Python
- FastAPI
- Uvicorn

## 📁 Project Structure

```text
pixel-arcade/
├── api/
│   └── main.py
├── public/
│   └── (Images and game assets)
├── src/
│   ├── components/
│   │   └── AdvertisementCarousel.tsx
│   ├── (Game components and application files)
│   └── style.css
├── requirements.txt
├── package.json
├── vite.config.ts
└── README.md
```

## 🚀 Getting Started

### Prerequisites
- Node.js and npm
- Python 3.10+
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/Sunny-Abraham-Mathew/Chatbot.git
cd Chatbot/pixel-arcade
```

### 2. Install Frontend Dependencies

```bash
npm install
```

### 3. Set Up Python Environment

If you don't already have a virtual environment:

```bash
python -m venv .venv
```

Activate it on Windows:

```powershell
.venv\Scripts\Activate.ps1
```

Install backend dependencies:

```bash
pip install -r requirements.txt
```

### 4. Start the Backend

```bash
python -m uvicorn api.main:app --reload --host 127.0.0.1 --port 8001
```

Backend API:
`http://127.0.0.1:8001`

API documentation:
`http://127.0.0.1:8001/docs`

### 5. Start the Frontend

Open another terminal:

```bash
npm run dev
```

Open the local URL displayed by Vite, usually:

`http://localhost:5173`

## 📢 Advertisement API

The backend provides an endpoint:

| Method | Endpoint | Description |
|---|---|---|
| GET | `/pops` | Returns the advertisement data |

The frontend retrieves advertisements through the Vite proxy.

Currently, the API provides three advertisements:

1. Special Offer
2. Level Up
3. Hidden Secret

The carousel automatically rotates between advertisements.

## 🎯 Project Goal

To recreate the nostalgic experience of classic arcade gaming through a modern web application, combining interactive games, retro aesthetics, and a dynamic advertisement system.

---

**Developed as a personal web development project.**

🕹️ INSERT COIN. ENTER THE GAME.
