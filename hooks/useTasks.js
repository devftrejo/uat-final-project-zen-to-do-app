import { useState, useEffect, useCallback } from "react";
import { Alert } from "react-native";
import * as Haptics from "expo-haptics";
import { StorageService } from "../services/StorageService";

export const useTasks = () => {
  const [tasks, setTasks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Load tasks on mount
  useEffect(() => {
    loadTasks();
  }, []);

  // Save tasks whenever tasks change
  useEffect(() => {
    if (!isLoading) {
      saveTasks();
    }
  }, [tasks, isLoading]);

  const loadTasks = useCallback(async () => {
    try {
      setIsLoading(true);
      const loadedTasks = await StorageService.loadTasks();
      setTasks(loadedTasks);
    } catch (error) {
      console.error("Error loading tasks:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const saveTasks = useCallback(async () => {
    try {
      await StorageService.saveTasks(tasks);
    } catch (error) {
      console.error("Error saving tasks:", error);
    }
  }, [tasks]);

  const addTask = useCallback((taskText, category = "focus") => {
    if (taskText.trim() !== "") {
      const newTask = {
        id: Date.now().toString(),
        text: taskText.trim(),
        category,
        completed: false,
        createdAt: new Date(),
      };

      setTasks((prevTasks) => [...prevTasks, newTask]);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

      return newTask;
    }
    return null;
  }, []);

  const toggleTaskCompletion = useCallback((id) => {
    setTasks((prevTasks) =>
      prevTasks.map((task) => {
        if (task.id === id) {
          const updatedTask = { ...task, completed: !task.completed };

          if (updatedTask.completed) {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          } else {
            Haptics.selectionAsync();
          }

          return updatedTask;
        }
        return task;
      })
    );
  }, []);

  const deleteTask = useCallback((id) => {
    Alert.alert("Delete Task", "Are you sure you want to delete this task?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          setTasks((prevTasks) => prevTasks.filter((task) => task.id !== id));
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        },
      },
    ]);
  }, []);

  const getFilteredTasks = useCallback(
    (categoryFilter = "all") => {
      if (categoryFilter === "all") {
        return tasks;
      }
      return tasks.filter((task) => {
        const taskCategory = task.category || "focus";
        return taskCategory === categoryFilter;
      });
    },
    [tasks]
  );

  const getCategoryCount = useCallback(
    (categoryKey) => {
      return tasks.filter(
        (task) => task.category === categoryKey && !task.completed
      ).length;
    },
    [tasks]
  );

  const getCompletedTasksCount = useCallback(() => {
    return tasks.filter((task) => task.completed).length;
  }, [tasks]);

  const getTotalTasksCount = useCallback(() => {
    return tasks.length;
  }, [tasks]);

  return {
    tasks,
    isLoading,
    addTask,
    toggleTaskCompletion,
    deleteTask,
    getFilteredTasks,
    getCategoryCount,
    getCompletedTasksCount,
    getTotalTasksCount,
    refreshTasks: loadTasks,
  };
};
