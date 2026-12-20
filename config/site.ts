export const siteConfig = {
  name: "Rockstar Sales Universe",
  description: "Explore Rockstar games, compare opening weekends and follow the sales history of Grand Theft Auto and Red Dead Redemption.",
  navigation: [
    { href: "/", label: "Home" },
    { href: "/games", label: "Games" },
    { href: "/dashboard", label: "Dashboard" },
    { href: "/compare", label: "Compare" },
    { href: "/records", label: "Records" },
    { href: "/online", label: "Online" },
    { href: "/data-lab", label: "Data Lab" }
  ]
} as const;
