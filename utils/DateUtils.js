export const DateUtils = {
  isNewDay(lastDate) {
    if (!lastDate) return true;

    const today = new Date();
    const compareDate = new Date(lastDate);

    return (
      today.getDate() !== compareDate.getDate() ||
      today.getMonth() !== compareDate.getMonth() ||
      today.getFullYear() !== compareDate.getFullYear()
    );
  },

  getCurrentTimestamp() {
    return new Date().toISOString();
  },

  getDateString(date = new Date()) {
    return date.toISOString().split("T")[0];
  },
};
