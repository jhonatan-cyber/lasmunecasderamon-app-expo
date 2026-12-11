import { StyleSheet } from "react-native";

import { formColumn, tabBarBottomPadding } from "@/constants/layout";
import { BorderRadius } from "@/constants/spacing";
import { FontFamily } from "@/constants/fonts";

export const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { ...formColumn, padding: 16, paddingBottom: tabBarBottomPadding },
  section: { padding: 16, borderRadius: BorderRadius.card, borderWidth: 1, marginBottom: 16 },
  sectionTitle: {
    fontSize: 13,
    fontFamily: FontFamily.black,
    marginBottom: 15,
    textTransform: "uppercase",
    opacity: 0.6,
  },
  selectorBtn: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    backgroundColor: "rgba(155,155,155,0.03)",
  },
  selectorText: { fontSize: 14, fontFamily: FontFamily.bold },
  backBtnRight: {
    flexDirection: "row",
    alignItems: "center",
    height: 38,
    borderRadius: 9999,
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: 12,
    gap: 6,
  },
  backTextRight: {
    fontFamily: FontFamily.extrabold,
    fontSize: 13,
    letterSpacing: 0.5,
  },
});
