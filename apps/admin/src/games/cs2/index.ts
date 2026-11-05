import { CrosshairIcon } from "lucide-react";
import { defineGameAdmin } from "../define";

export default defineGameAdmin({
  id: "cs2",
  page: { title: "Counter-Strike 2", icon: CrosshairIcon, load: () => import("./cs2-page") },
});
