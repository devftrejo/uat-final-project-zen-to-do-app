// Configuration constants
export const OPENAI_CONFIG = {
  API_URL: "https://api.openai.com/v1/chat/completions",
  // Move API key to environment variables or secure storage
  // API_KEY should be loaded from @react-native-async-storage/async-storage
  // or react-native-dotenv for security
};

export const STORAGE_KEYS = {
  TASKS: "@zen_todo_tasks",
  DAILY_QUOTE: "@zen_daily_quote",
  DAILY_PHOTO: "@zen_daily_photo",
  LAST_MEDITATION: "@zen_last_meditation",
};

export const ANIMATION_CONFIG = {
  FADE_DURATION: 2000,
  BREATHING_DURATION: 4000,
  RIPPLE_DURATION: 600,
  SPLASH_DURATION: 800,
};

export const TIMER_CONFIG = {
  ZEN_TIMER_DURATION: 30,
  MEDITATION_BREATH_COUNT: 4,
};

export const CATEGORIES = {
  focus: {
    name: "Focus",
    icon: "target",
    color: "#6B73FF",
    lightColor: "#F0F1FF",
  },
  home: {
    name: "Home",
    icon: "home",
    color: "#FF6B9D",
    lightColor: "#FFF0F5",
  },
  work: {
    name: "Work",
    icon: "briefcase",
    color: "#FF8C42",
    lightColor: "#FFF5F0",
  },
  growth: {
    name: "Growth",
    icon: "sprout",
    color: "#4ECDC4",
    lightColor: "#F0FFFE",
  },
};

export const FALLBACK_QUOTES = [
  "The present moment is the only moment available to us.",
  "Breathe deeply and find peace in this moment.",
  "Progress, not perfection, is the goal.",
  "What you seek is seeking you.",
  "Embrace the calm within the storm of daily life.",
];

export const NOTIFICATION_CONFIG = {
  MORNING_HOUR: 9,
  AFTERNOON_HOUR: 14,
  EVENING_HOUR: 19,
  MINUTE: 0,
};
