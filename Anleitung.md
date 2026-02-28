# Anleitung: Installation und Bedienung der App

## Installation

1.  **Voraussetzungen**:
    *   Node.js (v18 oder höher)
    *   Ein Google Gemini API-Key (für das Standard-Backend)
    *   Optional: Ollama (lokal installiert), falls du lokale Modelle nutzen möchtest.

2.  **Abhängigkeiten installieren**:
    ```bash
    npm install
    ```

3.  **Umgebungsvariablen**:
    Erstelle eine `.env` Datei (basierend auf `.env.example`) und trage deinen `GEMINI_API_KEY` ein.

4.  **App starten**:
    ```bash
    npm run dev
    ```
    Die App ist dann unter `http://localhost:3000` erreichbar.

## Bedienung

1.  **Spiel erstellen**:
    *   Gib im Tab **"Creator"** eine Spielidee ein (z.B. "Ein Weltraum-Shooter mit Upgrades").
    *   Klicke auf **"Generate Game"**. Die KI-Agenten beginnen nun mit der Arbeit.

2.  **Agenten-Logs**:
    *   Im Tab **"Agent Logs"** kannst du den Fortschritt und die "Gedanken" der verschiedenen Agenten (Story, Code, Sound, Balancing etc.) in Echtzeit verfolgen.

3.  **Vorschau & Testen**:
    *   Sobald die Generierung abgeschlossen ist, wechselt die App zum Tab **"Live Preview"**.
    *   Hier kannst du das Spiel direkt spielen. Mit dem **"Restart"** Button kannst du das Spiel jederzeit zurücksetzen.

4.  **Berichte & Dokumentation**:
    *   Im Tab **"Reports & Docs"** findest du die detaillierten Ausarbeitungen der spezialisierten Agenten (z.B. Sound-Konzept, Testberichte).

5.  **Einstellungen & Agenten-Feintuning**:
    *   Klicke auf das **Zahnrad-Symbol** in der Seitenleiste.
    *   Hier kannst du jedem Agenten spezifische Anweisungen geben (z.B. "Nutze Phaser.js" oder "Schreibe im Cyberpunk-Stil").
    *   Du kannst hier auch das Backend (Gemini oder Ollama) konfigurieren.

6.  **Export**:
    *   Klicke auf **"Download ZIP"**, um das fertige Spiel inklusive aller Berichte als ZIP-Archiv herunterzuladen.
