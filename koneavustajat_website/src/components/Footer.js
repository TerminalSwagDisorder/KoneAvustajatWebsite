import React from "react";
import { Link } from "react-router-dom";
import { useRenderContent } from "../utils/ContentUtils";

const Footer = () => {
	const renderContent = useRenderContent();

	return (
		<footer className="container border-top py-4 mt-5 d-flex flex-wrap gap-3">
			<Link to="/about">
				{renderContent("nav.menu.about", "About us")}
			</Link>
			<Link to="/contact">
				{renderContent("nav.menu.contact", "Contact us")}
			</Link>
			<Link to="/terms">
				{renderContent("nav.menu.terms", "Terms of sale and service")}
			</Link>
		</footer>
	);
};

export default Footer;