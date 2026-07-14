import React, { memo } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
} from "react-native";
import { Card, IconButton, Checkbox } from "react-native-paper";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { CATEGORIES } from "../constants/config";

const TaskItem = memo(
  ({ item, onToggleCompletion, onDelete, ripples = [] }) => {
    const category = CATEGORIES[item.category] || CATEGORIES.focus;

    return (
      <Card style={styles.card}>
        <View
          style={[styles.categoryBorder, { backgroundColor: category.color }]}
        />

        <View style={styles.container}>
          <View style={styles.checkboxContainer}>
            <Checkbox
              status={item.completed ? "checked" : "unchecked"}
              onPress={() => onToggleCompletion(item.id)}
              color={category.color}
            />
            {ripples
              .filter((ripple) => ripple.taskId === item.id)
              .map((ripple) => (
                <Animated.View
                  key={ripple.id}
                  style={[
                    styles.ripple,
                    {
                      transform: [{ scale: ripple.scale }],
                      opacity: ripple.opacity,
                      backgroundColor: category.color,
                    },
                  ]}
                />
              ))}
          </View>

          <View style={styles.content}>
            <View style={styles.header}>
              <MaterialCommunityIcons
                name={category.icon}
                size={16}
                color={category.color}
                style={styles.categoryIcon}
              />
              <View
                style={[
                  styles.categoryBadge,
                  { backgroundColor: category.lightColor },
                ]}
              >
                <Text
                  style={[styles.categoryBadgeText, { color: category.color }]}
                >
                  {category.name}
                </Text>
              </View>
            </View>

            <Text style={[styles.text, item.completed && styles.completedText]}>
              {item.text}
            </Text>
          </View>

          <IconButton
            icon="delete-outline"
            size={20}
            onPress={() => onDelete(item.id)}
            color={category.color}
            style={styles.deleteButton}
          />
        </View>
      </Card>
    );
  }
);

TaskItem.displayName = "TaskItem";

const styles = StyleSheet.create({
  card: {
    marginVertical: 4,
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    position: "relative",
    overflow: "hidden",
  },
  categoryBorder: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
    zIndex: 1,
  },
  container: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
  },
  checkboxContainer: {
    position: "relative",
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
  },
  ripple: {
    position: "absolute",
    width: 20,
    height: 20,
    borderRadius: 10,
    top: 10,
    left: 10,
  },
  content: {
    flex: 1,
    marginLeft: 8,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
  },
  categoryIcon: {
    marginRight: 6,
  },
  categoryBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    alignSelf: "flex-start",
  },
  categoryBadgeText: {
    fontSize: 10,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  text: {
    fontSize: 16,
    color: "#333",
    lineHeight: 20,
  },
  completedText: {
    textDecorationLine: "line-through",
    color: "#888888",
    opacity: 0.6,
  },
  deleteButton: {
    margin: 0,
  },
});

export default TaskItem;
