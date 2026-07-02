<div align="center">
  <h1>Audit.ly</h1>
  <p>Your Personal Time & Habit Audit Assistant</p>
  
  [![Made with React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](#)
  [![Powered by Electron](https://img.shields.io/badge/Electron-191970?style=for-the-badge&logo=Electron&logoColor=white)](#)
  [![Firebase Backend](https://img.shields.io/badge/Firebase-039BE5?style=for-the-badge&logo=Firebase&logoColor=white)](#)
</div>

<br />

## 🌟 About The Project

**Audit.ly** (also known as Personal Time Audit) is a comprehensive, desktop-first application designed to help you take control of your time, build powerful habits, and organize your ideas seamlessly. 

By combining traditional habit-tracking mechanics with advanced AI insights, Audit.ly doesn't just tell you what you did—it analyzes your patterns and helps you optimize your daily routine.

### ✨ Key Features

* 📊 **Interactive Dashboard** - Get a bird's-eye view of your day, your tasks, and your productivity metrics in real-time.
* 🤖 **AI Analyst** - Powered by advanced AI (Google Gemini), your personal analyst reviews your routines and provides actionable feedback.
* 📈 **Timeline & Charts View** - Visualize your day with comprehensive timelines and beautifully rendered charts.
* 📝 **Smart Notebook** - A built-in, highly organized markdown notebook with categorizations and a fluid editor.
* 💡 **Ideas Board** - Never lose a spark of inspiration. Use the Quick Idea Button to capture and organize your thoughts instantly.
* 🔄 **Habit Tracker** - Build streaks, monitor your daily goals, and stay accountable.

## 🛠 Built With

* **Frontend:** React, TypeScript, Vite
* **Desktop Environment:** Electron
* **Backend & Database:** Firebase (Firestore)
* **AI Integration:** Google Gemini API

## 🚀 Getting Started

To get a local copy up and running, follow these simple steps.

### Prerequisites

* [Node.js](https://nodejs.org/en/) (v16 or higher)
* A [Firebase](https://firebase.google.com/) Project
* A [Google Gemini API Key](https://ai.google.dev/)

### Installation

1. **Clone the repo**
   ```sh
   git clone https://github.com/kassaan/audit.ly.git
   ```
2. **Install NPM packages**
   ```sh
   npm install
   ```
3. **Set up Environment Variables**
   Rename `.env.example` to `.env.local` and enter your Gemini API key:
   ```env
   VITE_GEMINI_API_KEY=your_api_key_here
   ```
   *(Note: Ensure your Firebase configuration is properly set in `src/utils/firebase.ts`)*

4. **Run the Development Server**
   ```sh
   npm run dev
   ```

## 📦 Building for Production

To create a standalone executable (`.exe`) for Windows:
```sh
npm run build
```
The compiled installer will be available in the `dist-electron` folder. 

## 🔒 Security

All user data is strictly controlled via robust Firebase Firestore security rules (`firestore.rules`). See the `security_spec.md` file for an in-depth breakdown of the application's security architecture.

---
<div align="center">
  <i>Designed to help you master your time.</i>
</div>
