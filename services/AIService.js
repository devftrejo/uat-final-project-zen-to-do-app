import { OPENAI_CONFIG, FALLBACK_QUOTES } from "../constants/config";
import { StorageService } from "./StorageService";

export const AIService = {
  async generateDailyZenQuote() {
    try {
      const apiKey = await StorageService.loadApiKey();
      if (!apiKey) {
        throw new Error("No API key found");
      }

      const response = await fetch(OPENAI_CONFIG.API_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "gpt-3.5-turbo",
          messages: [
            {
              role: "user",
              content: `Generate a thoughtful, zen-like quote for daily mindfulness and productivity. 
                     The quote should be:
                     - Calming and inspiring
                     - Related to mindfulness, presence, or gentle productivity
                     - Between 10-25 words
                     - Original and meaningful
                     - Suitable for someone managing their daily tasks
                     
                     Please respond with only the quote, no quotation marks or attribution.`,
            },
          ],
          max_tokens: 100,
          temperature: 0.8,
        }),
      });

      if (!response.ok) {
        throw new Error(`API request failed: ${response.status}`);
      }

      const data = await response.json();
      return data.choices[0].message.content.trim();
    } catch (error) {
      console.error("Error generating zen quote:", error);
      // Return a random fallback quote
      return FALLBACK_QUOTES[
        Math.floor(Math.random() * FALLBACK_QUOTES.length)
      ];
    }
  },

  async generateReminderMessage(timeOfDay) {
    try {
      const apiKey = await StorageService.loadApiKey();
      if (!apiKey) {
        throw new Error("No API key found");
      }

      const prompts = {
        morning:
          "Generate a gentle, zen-like morning reminder about mindful productivity and starting the day with intention. Keep it under 15 words.",
        afternoon:
          "Generate a gentle, zen-like afternoon reminder about taking a mindful break and centering yourself. Keep it under 15 words.",
        evening:
          "Generate a gentle, zen-like evening reminder about reflecting on the day and finding gratitude. Keep it under 15 words.",
      };

      const response = await fetch(OPENAI_CONFIG.API_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "gpt-3.5-turbo",
          messages: [
            {
              role: "user",
              content: prompts[timeOfDay],
            },
          ],
          max_tokens: 50,
          temperature: 0.8,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        return data.choices[0].message.content.trim();
      } else {
        throw new Error("API request failed");
      }
    } catch (error) {
      console.log("Using fallback reminder message");

      // Fallback messages
      const fallbacks = {
        morning: "Take a deep breath and set your intention for today.",
        afternoon: "Pause for a moment. How are you feeling right now?",
        evening: "What are you grateful for today? Take a moment to reflect.",
      };

      return fallbacks[timeOfDay] || "Take a mindful moment for yourself.";
    }
  },
};
