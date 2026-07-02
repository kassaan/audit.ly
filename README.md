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

* 📊 **Interactive Dashboard**: Your command center for daily productivity. The dashboard aggregates data across your tasks and habits, offering a real-time, bird's-eye view of your day. It instantly highlights what requires your immediate attention, what tasks are pending, and displays productivity metrics that keep you focused on your core goals without feeling overwhelmed.
* 🤖 **AI Analyst**: Go beyond simple tracking. Audit.ly includes a built-in AI analyst that actively reviews your logged tasks, habits, and time allocations. It provides personalized, actionable feedback—identifying inefficiencies in your routine, suggesting optimal times for deep work, and helping you recalibrate your schedule based on your historical performance.
* 📈 **Timeline & Charts View**: Visualizing your time is the first step to mastering it. This feature provides comprehensive timelines and beautifully rendered charts to map out exactly where your hours go. Easily spot trends over days, weeks, or months, identify time sinks, and understand your peak productivity windows at a glance.
* 📝 **Smart Notebook**: A robust, built-in markdown editor tailored for developers and knowledge workers. The Smart Notebook allows you to seamlessly jot down meeting notes, draft specifications, or log daily reflections. It features dynamic categorization, tagging, and a fluid interface so your notes stay highly organized and instantly accessible without leaving the app.
* 💡 **Ideas Board**: Never lose a spark of inspiration. The Ideas Board serves as a central repository for all your fleeting thoughts and brainstorming sessions. With the global Quick Idea Button, you can capture and organize ideas instantly from anywhere within the application, ensuring that your creative momentum is never interrupted.
* 🔄 **Habit Tracker**: Consistency is key to personal growth. The Habit Tracker is designed to help you build and maintain powerful daily routines. Monitor your daily goals, visually track your streaks, and stay accountable with intuitive progress bars that motivate you to maintain positive habits over the long term.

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
   Rename `.env.example` to `.env` and enter your Gemini API key:
   ```env
   GEMINI_API_KEY=your_api_key_here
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
