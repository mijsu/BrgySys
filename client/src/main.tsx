import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import barangayLogo from "@assets/barangaylogo.png";

// set favicon to barangay logo (imported so Vite bundles the asset)
const setFavicon = (href: string) => {
	let link: HTMLLinkElement | null = document.querySelector("link[rel~='icon']");
	if (!link) {
		link = document.createElement("link");
		link.rel = "icon";
		document.getElementsByTagName("head")[0].appendChild(link);
	}
	link.href = href;
};

setFavicon(barangayLogo);

createRoot(document.getElementById("root")!).render(<App />);
