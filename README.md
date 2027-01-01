# 🎮 PlaySphere – Gaming & Entertainment Platform

**PlaySphere** is a full-stack gaming platform where users can play games, track their performance, view game history, and compete through leaderboards.

Built with Django REST Framework, React, TypeScript, and MySQL, PlaySphere brings multiple interactive games together in one platform.

## ✨ Features

### 🔐 User Authentication

- User registration and login
- JWT-based authentication
- User profile management
- Profile picture and bio updates

### 🎯 Games

- **TicTac Arena** – Play against AI or another player.
- **Snake Rush** – Classic snake arcade game.
- **Memory Match** – Match cards and improve your memory.
- **Quiz Battle** – Test your knowledge with different difficulty levels.

### 📊 Dashboard & Statistics

- Personal gaming dashboard
- Total games played
- Wins, losses, and draws
- Gaming performance statistics
- Recent game history

### 🏆 Leaderboard

- Global player rankings
- Game-based leaderboard filtering
- Player win rates
- Personal ranking

### ⚙️ Profile Settings

- Update personal information
- Change username and email
- Upload profile picture
- Update profile bio

## 🛠️ Technology Stack

| Category             | Technologies          |
| -------------------- | --------------------- |
| Backend              | Python, Django 5.2.20 |
| API                  | Django REST Framework |
| Frontend             | React, TypeScript     |
| Database             | MySQL                 |
| Authentication       | JWT                   |
| Real-time foundation | Django Channels       |
| Styling              | CSS                   |
| Development Tools    | VS Code, Git, GitHub  |

## 📁 Project Structure

```text
PlaySphere/
│
├── backend/
│   ├── config/
│   ├── accounts/
│   ├── games/
│   ├── multiplayer/
│   ├── leaderboard/
│   ├── manage.py
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── games/
│   │   │   ├── tictac/
│   │   │   ├── snake/
│   │   │   ├── memory/
│   │   │   └── quiz/
│   │   ├── hooks/
│   │   └── types/
│   ├── package.json
│   └── tsconfig.json
│
└── README.md
```

## 🚀 Getting Started

Follow these steps to run PlaySphere locally.

### 1. Clone the Repository

```bash
git clone https://github.com/tejas6533/PlaySphere.git
cd PlaySphere
```

### 2. Backend Setup

Open a terminal:

```bash
cd backend
python -m venv venv
```

Activate the virtual environment on Windows:

```powershell
.\venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

### 3. Database Configuration

Create a MySQL database:

```sql
CREATE DATABASE playsphere_db
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;
```

Configure your MySQL database credentials in the Django settings.

### 4. Run Database Migrations

```bash
python manage.py makemigrations
python manage.py migrate
```

### 5. Start Django Backend

```bash
python manage.py runserver
```

Backend URL:

`http://127.0.0.1:8000/`

### 6. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
```

Create a `.env` file inside the frontend folder:

```env
VITE_API_URL=http://127.0.0.1:8000/api
```

Start the React development server:

```bash
npm run dev
```

Frontend URL:

`http://localhost:5173/`

## 📸 Screenshots

Add your application screenshots here.

\<!-- Example: ![Dashboard]\(screenshots/dashboard.png) ![Leaderboard]\(screenshots/leaderboard.png) -->

## 🔮 Future Enhancements

- Real-time multiplayer gaming rooms
- Friend invitations and private game rooms
- More interactive games
- Advanced player achievements
- Enhanced gaming analytics

## 👨‍💻 Developer

**Tejas Tagde**

GitHub: [@tejas6533](https://github.com/tejas6533)

Project Repository: [PlaySphere](https://github.com/tejas6533/PlaySphere)
Testing my second merged pull request.
---

⭐ If you like this project, consider giving it a star!

**Play. Compete. Improve. Repeat. 🎮**
My GitHub YOLO achievement practice.
