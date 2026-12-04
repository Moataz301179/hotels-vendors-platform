import Constants from "expo-constants";
import { visualReviewEnabled } from "./visualReview";
import { devSignInEnabled } from "./devSignIn";

/** Same gate as the layout; refactors cannot re-enable it from one screen. */
export function runtimeDevSignInEnabled(): boolean {
  return devSignInEnabled({
    flag: process.env.EXPO_PUBLIC_HOVIN_DEV_SIGNIN,
    visualReview: visualReviewEnabled({
      isDev: typeof __DEV__ !== "undefined" && __DEV__,
      flag: process.env.EXPO_PUBLIC_HOVIN_VISUAL_REVIEW,
    }),
    executionEnvironment: Constants.executionEnvironment,
  });
}
