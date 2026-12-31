/** @type {import('tailwindcss').Config} */
module.exports = {
  // NOTE: Update this to include the paths to all files that contain Nativewind classes.
  content: [
    "./app/**/*.{js,jsx,ts,tsx}",
    "./src/**/*.{js,jsx,ts,tsx}",
    "../../packages/native-ui/src/PushNotificationSetting.tsx",
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      fontFamily: { sans: ["Poppins-Regular"] },
      colors: {
        surface: "#F3F4F6",
        "snackbar-surface": "#322F35",
        "snackbar-text": "#F5EFF7",
        border: "#E5E7EB",
        muted: "#6B7280",
        ink: "#111827",
        success: "#3D8055",
        danger: "#FB2C36",
        black: {
          DEFAULT: "#111827",
          50: "#F3F4F6",
          100: "#E5E7EB",
          500: "#111827",
          900: "#111827",
        },
        primary: {
          50: "#FFF1EB",
          100: "#FDD8C9",
          200: "#FCBAA0",
          300: "#F99B78",
          500: "#F26A3D",
          600: "#DA5930",
          700: "#AF4525",
          800: "#85351E",
          900: "#65291A",
        },
        secondary: {
          50: "#EFF7F0",
          100: "#D3E8D8",
          200: "#AFD3B9",
          300: "#84B695",
          400: "#5E9973",
          500: "#3D8055",
          600: "#326C47",
          700: "#285639",
          800: "#20452E",
          900: "#193625",
        },
        white: {
          DEFAULT: "#ffffff",
          600: "#E5E7EB",
          700: "#6B7280",
          800: "#6B7280",
          900: "#4B5563",
        },
        brandBlack: {
          50: "#F3F4F6",
          100: "#F3F4F6",
          200: "#D1D5DB",
          300: "#6B7280",
          400: "#4B5563",
          500: "#111827",
          600: "#111827",
          700: "#111827",
          800: "#111827",
          900: "#111827",
        },
      },
    },
  },
  plugins: [
    require("tailwindcss/plugin")(({ addUtilities }) => {
      addUtilities({
        ".font-normal": { fontFamily: "Poppins-Regular", fontWeight: "400" },
        ".font-medium": { fontFamily: "Poppins-Medium", fontWeight: "400" },
        ".font-semibold": { fontFamily: "Poppins-SemiBold", fontWeight: "400" },
        ".font-bold": { fontFamily: "Poppins-Bold", fontWeight: "400" },
      });
    }),
  ],
};
