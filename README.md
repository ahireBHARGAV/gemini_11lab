# VoiceOF - AI Voice Assistant

A minimal, modern AI chat assistant built with React, Vite, and TailwindCSS.
Features:

- **Gemini API Key Rotation**: Automatically switches keys if one fails (Quota, Rate Limit, etc).
- **ElevenLabs TTS**: Reads out assistant responses using realistic voice synthesis.
- **Modern UI**: Dark mode, responsive sidebar, auto-scrolling chat.

## Setup

1. **Install Dependencies**

   ```bash
   npm install
   ```

2. **Run Development Server**

   ```bash
   npm run dev
   ```

3. **Open App**
   - Go to the URL shown in terminal (usually `http://localhost:5173`)

## Usage

1. Open the **Sidebar** using the menu icon (top left).
2. Enter your **ElevenLabs API Key**.
3. Add one or more **Gemini API Keys**.
4. Close sidebar and start chatting!

## Project Structure

- `src/App.jsx`: Main UI and application logic.
- `src/api.js`: API interaction logic for Gemini and ElevenLabs.
- `src/index.css`: Global styles and Tailwind directives.
