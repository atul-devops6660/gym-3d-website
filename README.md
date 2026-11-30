# Promaker Health & Fitness Club (full stack)

Frontend: HTML, CSS, JavaScript, Three.js | Backend: Node.js | Database: SQLite

## Folder guide
    public/index.html   website
    public/admin.html   admin page
    public/images/      photos
    server.js           backend API + database
    Dockerfile, docker-compose.yml, .github/   DevOps

## 1. Run on your computer
Install Node.js 22 LTS (22.13 or newer), open a terminal in this folder.

Windows PowerShell:

    $env:ADMIN_PASSWORD="choose-a-strong-password"; npm start

Mac/Linux:

    ADMIN_PASSWORD="choose-a-strong-password" npm start

Website: http://localhost:3000   Admin: http://localhost:3000/admin
Do not double-click index.html any more: the form needs the server.

## 2. Run with Docker
Create a file named .env containing: ADMIN_PASSWORD=choose-a-strong-password

    docker compose up -d --build

## 3. GitHub
    git init
    git add .
    git commit -m "Full stack version"
    git branch -M main
    git remote add origin https://github.com/YOUR_USERNAME/promaker-gym.git
    git push -u origin main

Each push runs the checks in the Actions tab (this does not deploy).

## 4. Go live
GitHub Pages cannot run the backend. Use a small Linux VPS:
install Docker, clone the repo, create .env, run the compose command.
Add a domain and HTTPS (for example with the Caddy web server) BEFORE
using the admin page or collecting real enquiries. Behind a proxy, publish
the port as "127.0.0.1:3000:3000". The spam limit will then be shared by
all visitors, as they appear to come from the proxy.
To update: git pull && docker compose up -d --build
Back up the database volume regularly.
