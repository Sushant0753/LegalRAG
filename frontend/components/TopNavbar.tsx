import { FiMenu, FiMoon, FiSun, FiBookOpen } from "react-icons/fi";
import { useTheme } from "@/contexts/ThemeContext";
export default function TopNavbar({
  menu,
  menuButton,
  expanded,
}: {
  menu: () => void;
  menuButton: React.RefObject<HTMLButtonElement | null>;
  expanded: boolean;
}) {
  const { theme, toggleTheme } = useTheme();
  return (
    <header>
      <button
        ref={menuButton}
        aria-expanded={expanded}
        aria-controls="research-sidebar"
        className="mobile"
        onClick={menu}
        aria-label="Open menu"
      >
        <FiMenu />
      </button>
      <FiBookOpen /> Indian law library{" "}
      <button aria-label="Toggle theme" onClick={toggleTheme}>
        {theme === "light" ? <FiMoon /> : <FiSun />}
      </button>
    </header>
  );
}
