import AsyncStorage from "@react-native-async-storage/async-storage";
import { STORAGE_KEYS } from "../constants/config";

export const StorageService = {
  // Tasks
  async saveTasks(tasks) {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(tasks));
    } catch (error) {
      console.error("Error saving tasks:", error);
      throw error;
    }
  },

  async loadTasks() {
    try {
      const storedTasks = await AsyncStorage.getItem(STORAGE_KEYS.TASKS);
      if (storedTasks !== null) {
        const parsedTasks = JSON.parse(storedTasks);
        return parsedTasks.map((task) => ({
          ...task,
          category: task.category || "focus",
          createdAt: new Date(task.createdAt),
        }));
      }
      return [];
    } catch (error) {
      console.error("Error loading tasks:", error);
      return [];
    }
  },

  // Daily Quote
  async saveDailyQuote(quote) {
    try {
      const quoteData = {
        quote,
        date: new Date().toISOString(),
      };
      await AsyncStorage.setItem(
        STORAGE_KEYS.DAILY_QUOTE,
        JSON.stringify(quoteData)
      );
    } catch (error) {
      console.error("Error saving daily quote:", error);
      throw error;
    }
  },

  async loadDailyQuote() {
    try {
      const storedQuoteData = await AsyncStorage.getItem(
        STORAGE_KEYS.DAILY_QUOTE
      );
      if (storedQuoteData) {
        return JSON.parse(storedQuoteData);
      }
      return null;
    } catch (error) {
      console.error("Error loading daily quote:", error);
      return null;
    }
  },

  // Daily Photo
  async saveDailyPhoto(photoUri, filter = "none") {
    try {
      const photoData = {
        photo: photoUri,
        date: new Date().toISOString(),
        filter: filter,
      };
      await AsyncStorage.setItem(
        STORAGE_KEYS.DAILY_PHOTO,
        JSON.stringify(photoData)
      );
    } catch (error) {
      console.error("Error saving daily photo:", error);
      throw error;
    }
  },

  async loadDailyPhoto() {
    try {
      const storedPhotoData = await AsyncStorage.getItem(
        STORAGE_KEYS.DAILY_PHOTO
      );
      if (storedPhotoData) {
        return JSON.parse(storedPhotoData);
      }
      return null;
    } catch (error) {
      console.error("Error loading daily photo:", error);
      return null;
    }
  },

  // Meditation Status
  async saveMeditationStatus() {
    try {
      await AsyncStorage.setItem(
        STORAGE_KEYS.LAST_MEDITATION,
        new Date().toISOString()
      );
    } catch (error) {
      console.error("Error saving meditation status:", error);
      throw error;
    }
  },

  async loadMeditationStatus() {
    try {
      const lastMeditationDate = await AsyncStorage.getItem(
        STORAGE_KEYS.LAST_MEDITATION
      );
      return lastMeditationDate;
    } catch (error) {
      console.error("Error loading meditation status:", error);
      return null;
    }
  },

  // API Key (for secure storage)
  async saveApiKey(apiKey) {
    try {
      await AsyncStorage.setItem("@openai_api_key", apiKey);
    } catch (error) {
      console.error("Error saving API key:", error);
      throw error;
    }
  },

  async loadApiKey() {
    try {
      const apiKey = await AsyncStorage.getItem("@openai_api_key");
      return apiKey;
    } catch (error) {
      console.error("Error loading API key:", error);
      return null;
    }
  },
};
