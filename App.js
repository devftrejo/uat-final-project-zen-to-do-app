import React, { useState, useEffect, useCallback } from "react";
import {
  Text,
  SafeAreaView,
  StyleSheet,
  View,
  TextInput,
  TouchableOpacity,
  FlatList,
  Keyboard,
  TouchableWithoutFeedback,
  Animated,
  Modal,
  Image,
  Alert,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "expo-haptics";
import * as Notifications from "expo-notifications";
import { Camera, CameraView } from "expo-camera";
import { Card, IconButton, Checkbox } from "react-native-paper";
import { MaterialCommunityIcons } from "@expo/vector-icons";

// Import custom components and services
import CategorySelector from "./components/CategorySelector";
import TaskItem from "./components/TaskItem";
import { useTasks } from "./hooks/useTasks";
import { StorageService } from "./services/StorageService";
import { AIService } from "./services/AIService";
import { DateUtils } from "./utils/DateUtils";
import { CATEGORIES, ANIMATION_CONFIG, TIMER_CONFIG } from "./constants/config";

// Configure notifications
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export default function App() {
  // Use custom hook for task management
  const {
    tasks,
    isLoading: isLoadingTasks,
    addTask: addTaskToList,
    toggleTaskCompletion,
    deleteTask,
    getFilteredTasks,
    getCategoryCount,
  } = useTasks();

  // UI State management
  const [taskText, setTaskText] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("focus");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [zenQuote, setZenQuote] = useState(
    "Welcome to your Zen space. Loading today's wisdom..."
  );
  const [isLoadingQuote, setIsLoadingQuote] = useState(false);
  const [fadeAnimation] = useState(new Animated.Value(0));

  // Camera and photo states
  const [showCamera, setShowCamera] = useState(false);
  const [hasPermission, setHasPermission] = useState(null);
  const [cameraRef, setCameraRef] = useState(null);
  const [dailyPhoto, setDailyPhoto] = useState(null);
  const [capturedPhoto, setCapturedPhoto] = useState(null);
  const [zenTimer, setZenTimer] = useState(30);
  const [isTimerActive, setIsTimerActive] = useState(false);
  const [breathingScale] = useState(new Animated.Value(1));

  // Meditation states
  const [showMeditation, setShowMeditation] = useState(false);
  const [meditationBreathCount, setMeditationBreathCount] = useState(0);
  const [meditationBreathingScale] = useState(new Animated.Value(1));
  const [meditationPhase, setMeditationPhase] = useState("inhale");

  // Ripple effect states
  const [ripples, setRipples] = useState([]);

  // Splash screen states
  const [showSplash, setShowSplash] = useState(true);
  const [logoScale] = useState(new Animated.Value(0));
  const [splashRipples, setSplashRipples] = useState([]);

  // Import configurations and services
  const isNewDay = useCallback((lastQuoteDate) => {
    return DateUtils.isNewDay(lastQuoteDate);
  }, []);

  const checkMeditationStatus = useCallback(async () => {
    try {
      const lastMeditationDate = await StorageService.loadMeditationStatus();
      if (lastMeditationDate && !isNewDay(lastMeditationDate)) {
        setShowMeditation(false);
      } else {
        setShowMeditation(true);
      }
    } catch (error) {
      console.error("Error checking meditation status:", error);
      setShowMeditation(false);
    }
  }, [isNewDay]);

  const hideSplashScreen = useCallback(() => {
    setShowSplash(false);
    setTimeout(() => {
      checkMeditationStatus();
    }, 500);
  }, [checkMeditationStatus]);

  const createSplashRipples = useCallback(() => {
    const rippleCount = 4;
    const newRipples = [];

    for (let i = 0; i < rippleCount; i++) {
      const rippleId = Date.now() + i;
      const ripple = {
        id: rippleId,
        scale: new Animated.Value(0),
        opacity: new Animated.Value(0.8),
      };

      newRipples.push(ripple);

      setTimeout(() => {
        Animated.parallel([
          Animated.timing(ripple.scale, {
            toValue: 6,
            duration: 2000,
            useNativeDriver: true,
          }),
          Animated.timing(ripple.opacity, {
            toValue: 0,
            duration: 2000,
            useNativeDriver: true,
          }),
        ]).start();
      }, i * 400);
    }

    setSplashRipples(newRipples);

    setTimeout(() => {
      hideSplashScreen();
    }, 2500);
  }, [hideSplashScreen]);

  // Splash screen animation
  const startSplashAnimation = useCallback(() => {
    Animated.timing(logoScale, {
      toValue: 1,
      duration: 800,
      useNativeDriver: true,
    }).start(() => {
      createSplashRipples();
    });
  }, [logoScale, createSplashRipples]);

  const startMeditationBreathing = useCallback(() => {
    setMeditationBreathCount(0);
    meditationBreathingScale.setValue(1);
  }, [meditationBreathingScale]);

  const closeMeditation = async () => {
    try {
      await StorageService.saveMeditationStatus();
      setShowMeditation(false);
      setMeditationBreathCount(0);
    } catch (error) {
      console.error("Error saving meditation status:", error);
      setShowMeditation(false);
    }
  };

  const createRipple = (taskId) => {
    const rippleId = Date.now();
    const newRipple = {
      id: rippleId,
      taskId: taskId,
      scale: new Animated.Value(0),
      opacity: new Animated.Value(0.6),
    };

    setRipples((prevRipples) => [...prevRipples, newRipple]);

    Animated.parallel([
      Animated.timing(newRipple.scale, {
        toValue: 4,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(newRipple.opacity, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setRipples((prevRipples) =>
        prevRipples.filter((ripple) => ripple.id !== rippleId)
      );
    });
  };

  const requestCameraPermissions = async () => {
    const { status } = await Camera.requestCameraPermissionsAsync();
    setHasPermission(status === "granted");
  };

  // Generate AI reminder message with fallbacks
  const generateReminderMessage = useCallback(async (timeOfDay) => {
    return await AIService.generateReminderMessage(timeOfDay);
  }, []);

  // Schedule daily zen reminders
  const scheduleDailyReminders = useCallback(async () => {
    try {
      // Cancel existing scheduled notifications first
      await Notifications.cancelAllScheduledNotificationsAsync();

      // Morning reminder (9 AM)
      const morningMessage = await generateReminderMessage("morning");
      await Notifications.scheduleNotificationAsync({
        content: {
          title: "Good Morning, Zen Warrior 🧘",
          body: morningMessage,
          sound: "default",
        },
        trigger: {
          hour: 9,
          minute: 0,
          repeats: true,
        },
      });

      // Afternoon reminder (2 PM)
      const afternoonMessage = await generateReminderMessage("afternoon");
      await Notifications.scheduleNotificationAsync({
        content: {
          title: "Mindful Afternoon Check-in 🌸",
          body: afternoonMessage,
          sound: "default",
        },
        trigger: {
          hour: 14,
          minute: 0,
          repeats: true,
        },
      });

      // Evening reminder (7 PM)
      const eveningMessage = await generateReminderMessage("evening");
      await Notifications.scheduleNotificationAsync({
        content: {
          title: "Evening Reflection Time 🌅",
          body: eveningMessage,
          sound: "default",
        },
        trigger: {
          hour: 19,
          minute: 0,
          repeats: true,
        },
      });

      console.log("Daily notifications scheduled successfully");
    } catch (error) {
      console.error("Error scheduling notifications:", error);
    }
  }, [generateReminderMessage]);

  // Setup notification permissions and schedule daily reminders
  const setupNotifications = useCallback(async () => {
    try {
      const { status } = await Notifications.requestPermissionsAsync();
      if (status !== "granted") {
        console.log("Notification permissions not granted");
        return;
      }

      // Schedule daily reminders
      await scheduleDailyReminders();

      console.log("Notifications setup complete");
    } catch (error) {
      console.error("Error setting up notifications:", error);
    }
  }, [scheduleDailyReminders]);

  const loadDailyZenQuote = useCallback(async () => {
    try {
      const storedQuoteData = await StorageService.loadDailyQuote();

      if (storedQuoteData) {
        const { quote, date } = storedQuoteData;

        if (!isNewDay(date)) {
          setZenQuote(quote);
          return;
        }
      }

      await generateDailyZenQuote();
    } catch (error) {
      console.error("Error loading daily quote:", error);
      setZenQuote("Take a deep breath. You are exactly where you need to be.");
    }
  }, [isNewDay]);

  const generateDailyZenQuote = useCallback(async () => {
    setIsLoadingQuote(true);

    try {
      const newQuote = await AIService.generateDailyZenQuote();
      await StorageService.saveDailyQuote(newQuote);
      setZenQuote(newQuote);
    } catch (error) {
      console.error("Error generating zen quote:", error);
      setZenQuote("Take a deep breath. You are exactly where you need to be.");
    } finally {
      setIsLoadingQuote(false);
    }
  }, []);

  const loadDailyPhoto = useCallback(async () => {
    try {
      const storedPhotoData = await StorageService.loadDailyPhoto();

      if (storedPhotoData) {
        const { photo, date, filter } = storedPhotoData;

        if (!isNewDay(date)) {
          setDailyPhoto({ uri: photo, filter });
        }
      }
    } catch (error) {
      console.error("Error loading daily photo:", error);
    }
  }, [isNewDay]);

  const saveDailyPhoto = async (photoUri, filter = "none") => {
    try {
      await StorageService.saveDailyPhoto(photoUri, filter);
      setDailyPhoto({ uri: photoUri, filter });
    } catch (error) {
      console.error("Error saving daily photo:", error);
    }
  };

  const addTask = () => {
    if (taskText.trim() !== "") {
      addTaskToList(taskText, selectedCategory);
      setTaskText("");
      Keyboard.dismiss();
    }
  };

  const handleToggleTaskCompletion = (id) => {
    const task = tasks.find((t) => t.id === id);
    if (task && !task.completed) {
      createRipple(id);
    }
    toggleTaskCompletion(id);
  };

  const hasTodaysPhoto = () => {
    return dailyPhoto !== null;
  };

  const openCamera = () => {
    if (hasPermission) {
      setShowCamera(true);
      setZenTimer(30);
      setIsTimerActive(true);
      setCapturedPhoto(null);
    } else {
      Alert.alert(
        "Camera Permission",
        "Please allow camera access to capture your daily gratitude moment."
      );
    }
  };

  const closeCamera = () => {
    setShowCamera(false);
    setIsTimerActive(false);
    setZenTimer(30);
    breathingScale.setValue(1);
  };

  const takePicture = async () => {
    if (cameraRef && zenTimer === 0) {
      try {
        const photo = await cameraRef.takePictureAsync({
          quality: 0.8,
          base64: true,
        });
        setCapturedPhoto(photo);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      } catch (error) {
        console.error("Error taking picture:", error);
      }
    }
  };

  const savePhoto = () => {
    if (capturedPhoto) {
      const photoUri = `data:image/jpg;base64,${capturedPhoto.base64}`;
      saveDailyPhoto(photoUri, "none");
      closeCamera();
    }
  };

  const retakePhoto = () => {
    setCapturedPhoto(null);
    setZenTimer(30);
    setIsTimerActive(true);
  };

  const refreshZenQuote = async () => {
    await generateDailyZenQuote();
  };

  const skipSplashScreen = () => {
    hideSplashScreen();
  };

  const skipMeditation = () => {
    closeMeditation();
  };

  const renderCategoryFilters = () => (
    <View style={styles.categoryFiltersContainer}>
      <TouchableOpacity
        style={[
          styles.categoryFilterButton,
          categoryFilter === "all" && styles.categoryFilterButtonActive,
        ]}
        onPress={() => setCategoryFilter("all")}
      >
        <Text
          style={[
            styles.categoryFilterButtonText,
            categoryFilter === "all" && styles.categoryFilterButtonTextActive,
          ]}
        >
          All ({tasks?.filter((t) => !t.completed).length || 0})
        </Text>
      </TouchableOpacity>

      {CATEGORIES &&
        Object.entries(CATEGORIES).map(([key, category]) => {
          const count = getCategoryCount ? getCategoryCount(key) : 0;
          return (
            <TouchableOpacity
              key={key}
              style={[
                styles.categoryFilterButton,
                categoryFilter === key && styles.categoryFilterButtonActive,
                { borderColor: category.color },
              ]}
              onPress={() => setCategoryFilter(key)}
            >
              <MaterialCommunityIcons
                name={category.icon}
                size={14}
                color={categoryFilter === key ? "#FFFFFF" : category.color}
              />
              <Text
                style={[
                  styles.categoryFilterButtonText,
                  categoryFilter === key &&
                    styles.categoryFilterButtonTextActive,
                  {
                    color: categoryFilter === key ? "#FFFFFF" : category.color,
                  },
                ]}
              >
                {category.name} ({count})
              </Text>
            </TouchableOpacity>
          );
        })}
    </View>
  );

  const renderTaskItem = ({ item }) => (
    <TaskItem
      item={item}
      onToggleCompletion={handleToggleTaskCompletion}
      onDelete={deleteTask}
      ripples={ripples}
    />
  );

  // Initialize with some demo data if hooks aren't working
  const filteredTasks = getFilteredTasks
    ? getFilteredTasks(categoryFilter)
    : [];

  // Load daily zen quote, daily photo, and setup on app start
  useEffect(() => {
    startSplashAnimation();
    loadDailyZenQuote();
    loadDailyPhoto();
    requestCameraPermissions();
    setupNotifications();
  }, [
    loadDailyZenQuote,
    loadDailyPhoto,
    startSplashAnimation,
    setupNotifications,
  ]);

  // Animate the Zen quote appearance
  useEffect(() => {
    Animated.timing(fadeAnimation, {
      toValue: 1,
      duration: 2000,
      useNativeDriver: true,
    }).start();

    const timeout = setTimeout(() => {
      Animated.timing(fadeAnimation, {
        toValue: 0.7,
        duration: 1000,
        useNativeDriver: true,
      }).start();
    }, 2000);

    return () => clearTimeout(timeout);
  }, [zenQuote]);

  // Zen timer and breathing guide
  useEffect(() => {
    let interval = null;

    if (isTimerActive && zenTimer > 0) {
      interval = setInterval(() => {
        setZenTimer((timer) => timer - 1);
      }, 1000);

      Animated.loop(
        Animated.sequence([
          Animated.timing(breathingScale, {
            toValue: 1.2,
            duration: 4000,
            useNativeDriver: true,
          }),
          Animated.timing(breathingScale, {
            toValue: 1,
            duration: 4000,
            useNativeDriver: true,
          }),
        ])
      ).start();
    } else if (zenTimer === 0) {
      setIsTimerActive(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }

    return () => clearInterval(interval);
  }, [isTimerActive, zenTimer]);

  // Meditation breathing animation
  useEffect(() => {
    if (showMeditation && !showSplash) {
      startMeditationBreathing();
    }
  }, [showMeditation, showSplash]);

  // Meditation breathing cycle
  useEffect(() => {
    if (showMeditation && meditationBreathCount < 4) {
      const breathingAnimation = Animated.sequence([
        Animated.timing(meditationBreathingScale, {
          toValue: 1.4,
          duration: 4000,
          useNativeDriver: true,
        }),
        Animated.timing(meditationBreathingScale, {
          toValue: 1,
          duration: 4000,
          useNativeDriver: true,
        }),
      ]);

      breathingAnimation.start(() => {
        if (showMeditation) {
          setMeditationBreathCount((prev) => prev + 1);
        }
      });
    } else if (meditationBreathCount >= 4 && showMeditation) {
      setTimeout(() => {
        closeMeditation();
      }, 1000);
    }
  }, [meditationBreathCount, showMeditation]);

  return (
    <>
      {showSplash && (
        <Modal visible={showSplash} animationType="none">
          <TouchableWithoutFeedback onPress={skipSplashScreen}>
            <View style={styles.splashContainer}>
              <View style={styles.splashContent}>
                {splashRipples.map((ripple) => (
                  <Animated.View
                    key={ripple.id}
                    style={[
                      styles.splashRipple,
                      {
                        transform: [{ scale: ripple.scale }],
                        opacity: ripple.opacity,
                      },
                    ]}
                  />
                ))}

                <Animated.View
                  style={[
                    styles.splashLogoContainer,
                    { transform: [{ scale: logoScale }] },
                  ]}
                >
                  <View style={styles.splashLogo}>
                    <MaterialCommunityIcons
                      name="meditation"
                      size={40}
                      color="#FFFFFF"
                      style={styles.logoIcon}
                    />
                    <Text style={styles.splashTitle}>Zen To-Do</Text>
                    <Text style={styles.splashSubtitle}>
                      Mindful Productivity
                    </Text>
                  </View>
                </Animated.View>

                <Text style={styles.skipHint}>Tap to continue</Text>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </Modal>
      )}

      <SafeAreaView style={styles.container}>
        {/* Fixed Header Section - Not Scrollable */}
        <View style={styles.fixedHeader}>
          <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
            <View>
              <View style={styles.header}>
                <Text style={styles.title}>Zen To-Do</Text>
              </View>

              <Animated.View
                style={[styles.zenContainer, { opacity: fadeAnimation }]}
              >
                <Card style={styles.zenCard}>
                  <Text style={styles.zenText}>
                    {isLoadingQuote ? "Generating today's wisdom..." : zenQuote}
                  </Text>
                  <TouchableOpacity
                    style={styles.refreshButton}
                    onPress={refreshZenQuote}
                    disabled={isLoadingQuote}
                  >
                    <MaterialCommunityIcons
                      name={isLoadingQuote ? "loading" : "refresh"}
                      size={18}
                      color="#FFFFFF"
                    />
                    <Text style={styles.refreshText}>
                      {isLoadingQuote ? "Loading..." : "New Zen"}
                    </Text>
                  </TouchableOpacity>
                </Card>
              </Animated.View>

              <View style={styles.photoSection}>
                {hasTodaysPhoto() ? (
                  <Card style={styles.photoCard}>
                    <View style={styles.photoContainer}>
                      <Image
                        source={{ uri: dailyPhoto.uri }}
                        style={styles.dailyPhotoImage}
                        resizeMode="contain"
                        onLoad={(event) => {
                          // Optional: Log image dimensions for debugging
                          const { width, height } = event.nativeEvent.source;
                          console.log(
                            `Daily photo dimensions: ${width}x${height}`
                          );
                        }}
                      />
                      <View style={styles.photoOverlay}>
                        <Text style={styles.photoLabel}>
                          Today's Gratitude Moment
                        </Text>
                        <TouchableOpacity
                          style={styles.retakeButton}
                          onPress={openCamera}
                        >
                          <MaterialCommunityIcons
                            name="camera-retake"
                            size={16}
                            color="#FFFFFF"
                          />
                          <Text style={styles.retakeText}>Retake</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </Card>
                ) : (
                  <Card style={styles.photoPlaceholder}>
                    <Text style={styles.placeholderText}>
                      Capture today's moment of gratitude
                    </Text>
                  </Card>
                )}
              </View>

              <CategorySelector
                selectedCategory={selectedCategory}
                onCategorySelect={setSelectedCategory}
              />

              <View style={styles.inputContainer}>
                <TextInput
                  style={styles.input}
                  placeholder="What would you like to accomplish?"
                  value={taskText}
                  onChangeText={setTaskText}
                  onSubmitEditing={addTask}
                />
                <TouchableOpacity style={styles.addButton} onPress={addTask}>
                  <Text style={styles.addButtonText}>Add</Text>
                </TouchableOpacity>
              </View>

              {renderCategoryFilters()}
            </View>
          </TouchableWithoutFeedback>
        </View>

        {/* Scrollable Task List */}
        <FlatList
          style={styles.taskList}
          contentContainerStyle={styles.taskListContent}
          data={filteredTasks}
          keyExtractor={(item) => item.id}
          renderItem={renderTaskItem}
          showsVerticalScrollIndicator={true}
          scrollEnabled={true}
          bounces={true}
          extraData={categoryFilter}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          ListEmptyComponent={
            <View style={styles.emptyList}>
              <Text style={styles.emptyText}>
                {categoryFilter === "all"
                  ? "Your mind is clear. Add tasks when you're ready."
                  : `No ${categoryFilter} tasks yet. Take a mindful moment.`}
              </Text>
            </View>
          }
        />

        {!hasTodaysPhoto() && (
          <TouchableOpacity
            style={styles.floatingCameraButton}
            onPress={openCamera}
          >
            <MaterialCommunityIcons name="camera" size={24} color="#FFFFFF" />
          </TouchableOpacity>
        )}
      </SafeAreaView>

      {/* Meditation Modal */}
      <Modal
        visible={showMeditation && !showSplash}
        animationType="fade"
        transparent={true}
      >
        <View style={styles.meditationOverlay}>
          <View style={styles.meditationContainer}>
            <Text style={styles.meditationTitle}>Take a moment to breathe</Text>
            <Text style={styles.meditationSubtitle}>
              Meditate on today's wisdom
            </Text>

            <View style={styles.zenQuoteContainer}>
              <Text style={styles.meditationQuote}>{zenQuote}</Text>
            </View>

            <View style={styles.breathingContainer}>
              <Animated.View
                style={[
                  styles.breathingCircle,
                  { transform: [{ scale: meditationBreathingScale }] },
                ]}
              >
                <Text style={styles.breatheText}>Breathe</Text>
              </Animated.View>

              <Text style={styles.breathCountText}>
                Breath {meditationBreathCount + 1} of 4
              </Text>
            </View>

            <TouchableOpacity
              style={styles.skipButton}
              onPress={skipMeditation}
            >
              <Text style={styles.skipButtonText}>Skip for today</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Camera Modal */}
      <Modal visible={showCamera} animationType="slide">
        <View style={styles.cameraContainer}>
          {capturedPhoto ? (
            <View style={styles.photoPreview}>
              <Image
                source={{ uri: capturedPhoto.uri }}
                style={styles.previewImage}
                resizeMode="cover"
              />

              <View style={styles.previewActions}>
                <TouchableOpacity
                  style={styles.retakeActionButton}
                  onPress={retakePhoto}
                >
                  <MaterialCommunityIcons
                    name="camera-retake"
                    size={20}
                    color="#A1D6B5"
                  />
                  <Text style={styles.actionButtonText}>Retake</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.saveButton} onPress={savePhoto}>
                  <MaterialCommunityIcons
                    name="check"
                    size={20}
                    color="#FFFFFF"
                  />
                  <Text style={styles.saveButtonText}>Save Moment</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <View style={styles.cameraContainer}>
              <CameraView
                style={styles.camera}
                ref={(ref) => setCameraRef(ref)}
                facing="back"
              />

              {/* Camera overlay content positioned absolutely */}
              <View style={styles.cameraOverlay}>
                <TouchableOpacity
                  style={styles.closeButton}
                  onPress={closeCamera}
                >
                  <MaterialCommunityIcons
                    name="close"
                    size={24}
                    color="#FFFFFF"
                  />
                </TouchableOpacity>

                {isTimerActive && (
                  <View style={styles.zenTimerContainer}>
                    <Animated.View
                      style={[
                        styles.breathingGuide,
                        { transform: [{ scale: breathingScale }] },
                      ]}
                    >
                      <Text style={styles.breathingText}>Breathe</Text>
                    </Animated.View>
                    <Text style={styles.timerText}>{zenTimer}s</Text>
                    <Text style={styles.timerSubtext}>
                      Find your moment of gratitude
                    </Text>
                  </View>
                )}

                <View style={styles.captureContainer}>
                  <TouchableOpacity
                    style={[
                      styles.captureButton,
                      zenTimer > 0 && styles.captureButtonDisabled,
                    ]}
                    onPress={takePicture}
                    disabled={zenTimer > 0}
                  >
                    <View style={styles.captureButtonInner} />
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          )}
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F5F5",
  },
  fixedHeader: {
    flexShrink: 0, // Prevent header from shrinking
    backgroundColor: "#F5F5F5",
  },
  header: {
    padding: 20,
    backgroundColor: "#A1D6B5",
    alignItems: "center",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#FFFFFF",
  },
  zenContainer: {
    padding: 16,
  },
  zenCard: {
    padding: 16,
    backgroundColor: "#A1D6B5",
    borderRadius: 8,
  },
  zenText: {
    fontSize: 16,
    fontStyle: "italic",
    textAlign: "center",
    color: "#775F99",
    lineHeight: 24,
  },
  refreshButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 12,
  },
  refreshText: {
    fontSize: 14,
    color: "#FFFFFF",
    marginLeft: 4,
  },
  inputContainer: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  input: {
    flex: 1,
    height: 50,
    borderWidth: 1,
    borderColor: "#A1D6B5",
    borderRadius: 8,
    paddingHorizontal: 16,
    backgroundColor: "#FFFFFF",
  },
  addButton: {
    marginLeft: 8,
    backgroundColor: "#A1D6B5",
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 8,
    paddingHorizontal: 16,
  },
  addButtonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
  },
  taskList: {
    flex: 1,
    paddingHorizontal: 16,
  },
  taskListContent: {
    paddingBottom: 120,
    paddingTop: 8,
    flexGrow: 1,
  },
  emptyList: {
    padding: 24,
    alignItems: "center",
  },
  emptyText: {
    fontSize: 16,
    color: "#888888",
    textAlign: "center",
    fontStyle: "italic",
  },
  photoSection: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  photoCard: {
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "#FFFFFF",
    minHeight: 200,
    maxHeight: 500, // Increased max height for better viewing
  },
  photoContainer: {
    position: "relative",
    width: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  dailyPhotoImage: {
    width: "100%",
    minHeight: 200,
    maxHeight: 450, // Slightly less than card to account for overlay
    aspectRatio: undefined, // Let the image determine its own aspect ratio
  },
  photoOverlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "rgba(161, 214, 181, 0.9)",
    padding: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  photoLabel: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "bold",
  },
  retakeButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  retakeText: {
    color: "#FFFFFF",
    fontSize: 12,
    marginLeft: 4,
  },
  photoPlaceholder: {
    padding: 20,
    backgroundColor: "rgba(161, 214, 181, 0.1)",
    borderRadius: 12,
    borderStyle: "dashed",
    borderWidth: 2,
    borderColor: "#A1D6B5",
  },
  placeholderText: {
    color: "#A1D6B5",
    fontSize: 14,
    textAlign: "center",
    fontStyle: "italic",
  },
  floatingCameraButton: {
    position: "absolute",
    right: 20,
    bottom: 100,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#A1D6B5",
    justifyContent: "center",
    alignItems: "center",
    elevation: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  categoryFiltersContainer: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingVertical: 8,
    flexWrap: "wrap",
  },
  categoryFilterButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#DDD",
    backgroundColor: "#FFFFFF",
    marginRight: 8,
    marginBottom: 6,
  },
  categoryFilterButtonActive: {
    backgroundColor: "#A1D6B5",
    borderColor: "#A1D6B5",
  },
  categoryFilterButtonText: {
    fontSize: 12,
    color: "#666",
    marginLeft: 4,
    fontWeight: "500",
  },
  categoryFilterButtonTextActive: {
    color: "#FFFFFF",
    fontWeight: "600",
  },
  // Splash screen styles
  splashContainer: {
    flex: 1,
    backgroundColor: "#A1D6B5",
  },
  splashContent: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
  },
  splashRipple: {
    position: "absolute",
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 2,
    borderColor: "rgba(255, 255, 255, 0.4)",
    backgroundColor: "transparent",
  },
  splashLogoContainer: {
    alignItems: "center",
    zIndex: 10,
  },
  splashLogo: {
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    borderRadius: 20,
    padding: 30,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.2)",
  },
  logoIcon: {
    marginBottom: 10,
  },
  splashTitle: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#FFFFFF",
    marginBottom: 5,
    textAlign: "center",
  },
  splashSubtitle: {
    fontSize: 16,
    color: "rgba(255, 255, 255, 0.9)",
    textAlign: "center",
    fontStyle: "italic",
  },
  skipHint: {
    position: "absolute",
    bottom: 50,
    fontSize: 14,
    color: "rgba(255, 255, 255, 0.7)",
    textAlign: "center",
  },
  // Meditation modal styles
  meditationOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.8)",
    justifyContent: "center",
    alignItems: "center",
  },
  meditationContainer: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 30,
    alignItems: "center",
    marginHorizontal: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 20,
  },
  meditationTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#A1D6B5",
    marginBottom: 8,
    textAlign: "center",
  },
  meditationSubtitle: {
    fontSize: 16,
    color: "#666",
    marginBottom: 20,
    textAlign: "center",
  },
  zenQuoteContainer: {
    backgroundColor: "#F9FFF9",
    borderRadius: 15,
    padding: 20,
    marginBottom: 30,
    borderLeftWidth: 4,
    borderLeftColor: "#A1D6B5",
  },
  meditationQuote: {
    fontSize: 18,
    fontStyle: "italic",
    color: "#333",
    textAlign: "center",
    lineHeight: 26,
  },
  breathingContainer: {
    alignItems: "center",
    marginBottom: 30,
  },
  breathingCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "rgba(161, 214, 181, 0.2)",
    borderWidth: 3,
    borderColor: "#A1D6B5",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  breatheText: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#A1D6B5",
  },
  breathCountText: {
    fontSize: 16,
    color: "#666",
  },
  skipButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#A1D6B5",
  },
  skipButtonText: {
    color: "#A1D6B5",
    fontSize: 14,
    fontWeight: "bold",
  },
  // Camera modal styles
  cameraContainer: {
    flex: 1,
    backgroundColor: "#000",
    position: "relative",
  },
  camera: {
    flex: 1,
    width: "100%",
    height: "100%",
  },
  cameraOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "transparent",
  },
  closeButton: {
    position: "absolute",
    top: 50,
    left: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  zenTimerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  breathingGuide: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "rgba(161, 214, 181, 0.3)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  breathingText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "bold",
  },
  timerText: {
    color: "#FFFFFF",
    fontSize: 48,
    fontWeight: "bold",
    marginBottom: 8,
  },
  timerSubtext: {
    color: "#FFFFFF",
    fontSize: 16,
    opacity: 0.8,
    textAlign: "center",
  },
  captureContainer: {
    position: "absolute",
    bottom: 30,
    left: 0,
    right: 0,
    alignItems: "center",
  },
  captureButton: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
  },
  captureButtonDisabled: {
    backgroundColor: "rgba(255, 255, 255, 0.3)",
  },
  captureButtonInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#A1D6B5",
  },
  photoPreview: {
    flex: 1,
    backgroundColor: "#000",
  },
  previewImage: {
    flex: 1,
    width: "100%",
  },
  previewActions: {
    position: "absolute",
    bottom: 30,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "space-around",
    paddingHorizontal: 40,
  },
  retakeActionButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.9)",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
  },
  saveButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#A1D6B5",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
  },
  actionButtonText: {
    color: "#A1D6B5",
    fontSize: 14,
    fontWeight: "bold",
    marginLeft: 6,
  },
  saveButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "bold",
    marginLeft: 6,
  },
});
