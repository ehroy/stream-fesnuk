import { spawn } from "child_process";
import path from "path";

const fbStream = "rtmps://live-api-s.facebook.com:443/rtmp/streamkey";

const ytUrl = "https://www.youtube.com/watch?v=xxxx";

let streamAttempt = 0;
let ffmpegProcess = null;

function log(type, message) {
  const timestamp = new Date().toLocaleTimeString("id-ID");
  const icons = {
    info: "ℹ️",
    success: "✅",
    error: "❌",
    warning: "⚠️",
    process: "🔄",
    video: "🎥",
    restart: "🔁",
  };
  console.log(`[${timestamp}] ${icons[type] || "•"} ${message}`);
}

function startStream() {
  streamAttempt++;
  log(
    "process",
    `Attempt #${streamAttempt} - Mengambil stream URL via yt-dlp...`
  );

  const ytdlp = spawn(path.join(".", "yt-dlp_x86.exe"), [
    "-f",
    "best",
    "-g",
    ytUrl,
  ]);

  let videoUrl = "";
  let errorOutput = "";

  ytdlp.stdout.on("data", (data) => {
    videoUrl += data.toString().trim();
  });

  ytdlp.stderr.on("data", (data) => {
    errorOutput += data.toString();
  });

  ytdlp.on("close", (code) => {
    if (code !== 0 || !videoUrl) {
      log("error", `yt-dlp gagal (exit code: ${code})`);
      if (errorOutput) {
        console.log("   └─", errorOutput.trim());
      }
      log("restart", "Retry dalam 5 detik...");
      return setTimeout(startStream, 5000);
    }

    log("success", "URL stream berhasil didapat");
    log("video", videoUrl.substring(0, 80) + "...");

    startFFmpeg(videoUrl);
  });

  ytdlp.on("error", (err) => {
    log("error", `yt-dlp error: ${err.message}`);
    log("restart", "Retry dalam 5 detik...");
    setTimeout(startStream, 5000);
  });
}

function startFFmpeg(videoUrl) {
  log("process", "Memulai streaming ke Facebook...");

  ffmpegProcess = spawn("ffmpeg", [
    "-re",
    "-i",
    videoUrl,
    "-vf",
    "scale=1280:720:force_original_aspect_ratio=decrease",
    "-c:v",
    "libx264",
    "-preset",
    "veryfast",
    "-maxrate",
    "2500k",
    "-bufsize",
    "3000k",
    "-g",
    "50",
    "-c:a",
    "aac",
    "-b:a",
    "160k",
    "-f",
    "flv",
    fbStream,
  ]);

  let streamStarted = false;

  ffmpegProcess.stderr.on("data", (data) => {
    const output = data.toString();

    // Deteksi stream dimulai
    if (!streamStarted && output.includes("Stream mapping:")) {
      streamStarted = true;
      log("success", "Stream LIVE ke Facebook!");
    }

    // Tampilkan info penting saja
    if (output.includes("frame=") || output.includes("time=")) {
      const timeMatch = output.match(/time=(\S+)/);
      const fpsMatch = output.match(/fps=\s*(\d+)/);
      if (timeMatch && fpsMatch) {
        process.stdout.write(
          `\r   ⏱️  Time: ${timeMatch[1]} | FPS: ${fpsMatch[1]}   `
        );
      }
    }

    // Tampilkan error
    if (
      output.toLowerCase().includes("error") ||
      output.toLowerCase().includes("failed")
    ) {
      console.log(); // newline
      log("error", output.trim());
    }
  });

  ffmpegProcess.on("close", (code) => {
    console.log(); // newline setelah progress

    if (code === 0) {
      log("info", "Stream selesai normal");
    } else {
      log("warning", `FFmpeg berhenti (exit code: ${code})`);
    }

    log("restart", "Restart stream dalam 5 detik...");
    ffmpegProcess = null;
    setTimeout(startStream, 5000);
  });

  ffmpegProcess.on("error", (err) => {
    console.log(); // newline
    log("error", `FFmpeg error: ${err.message}`);
    log("restart", "Restart stream dalam 5 detik...");
    ffmpegProcess = null;
    setTimeout(startStream, 5000);
  });
}

// Graceful shutdown
process.on("SIGINT", () => {
  console.log("\n");
  log("warning", "Menghentikan stream...");

  if (ffmpegProcess) {
    ffmpegProcess.kill("SIGTERM");
    setTimeout(() => {
      if (ffmpegProcess) {
        ffmpegProcess.kill("SIGKILL");
      }
    }, 3000);
  }

  setTimeout(() => {
    log("info", "Stream dihentikan. Goodbye!");
    process.exit(0);
  }, 3500);
});

// Start
log("info", "=== Facebook Live Stream Bot ===");
log("info", `Target: ${ytUrl}`);
log("process", "Memulai...\n");

startStream();
