import React, { memo } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { CATEGORIES } from "../constants/config";

const CategorySelector = memo(({ selectedCategory, onCategorySelect }) => {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>Category:</Text>
      <View style={styles.buttons}>
        {Object.entries(CATEGORIES).map(([key, category]) => (
          <TouchableOpacity
            key={key}
            style={[
              styles.button,
              {
                backgroundColor:
                  selectedCategory === key
                    ? category.color
                    : category.lightColor,
              },
            ]}
            onPress={() => onCategorySelect(key)}
          >
            <MaterialCommunityIcons
              name={category.icon}
              size={16}
              color={selectedCategory === key ? "#FFFFFF" : category.color}
            />
            <Text
              style={[
                styles.buttonText,
                {
                  color: selectedCategory === key ? "#FFFFFF" : category.color,
                },
              ]}
            >
              {category.name}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
});

CategorySelector.displayName = "CategorySelector";

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#FFFFFF",
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  label: {
    fontSize: 14,
    color: "#666",
    marginBottom: 8,
    fontWeight: "500",
  },
  buttons: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  button: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: 8,
    marginHorizontal: 2,
  },
  buttonText: {
    fontSize: 12,
    fontWeight: "600",
    marginLeft: 4,
  },
});

export default CategorySelector;
