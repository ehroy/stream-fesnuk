# Stream YouTube ke Facebook Live via Node.js

Proyek ini menggunakan **Node.js** + **FFmpeg** + **yt-dlp** untuk mengambil video YouTube dan menyiarkannya langsung ke Facebook Live.  
Cocok untuk streaming 24/7 dengan auto-restart jika stream mati.

---

## 📦 **Prasyarat**

1. **Node.js** >= 18  
   Unduh: [https://nodejs.org](https://nodejs.org)

# 1️⃣ Set Execution Policy & Install Chocolatey (jika belum ada)
Set-ExecutionPolicy Bypass -Scope Process -Force
[System.Net.ServicePointManager]::SecurityProtocol = [System.Net.ServicePointManager]::SecurityProtocol -bor 3072
iex ((New-Object System.Net.WebClient).DownloadString('https://community.chocolatey.org/install.ps1'))

# 2️⃣ Install FFmpeg
choco install ffmpeg -y

# 3️⃣ Cek versi FFmpeg
ffmpeg -version
