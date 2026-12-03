// Collaborator colors for the document editor. Each is drawn behind white 12px text
// (cursor labels) and as 14px text on white (Active Editors), so each must reach
// 4.5:1 contrast with #ffffff. Keep the hues distinct from the own-caret #800080.
export const USER_COLORS = [
  "#0062cc", // blue, 5.80:1
  "#1e7e34", // green, 5.14:1
  "#c82333", // red, 5.61:1
  "#946200", // amber, 5.24:1
  "#117a8b", // teal, 5.02:1
  "#565da1", // lms purple-600, 6.04:1
];

// The same username always gets the same color, in every client.
const userColor = (username: string): string => {
  const hash = username.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return USER_COLORS[hash % USER_COLORS.length];
};

export default userColor;
