import React from "react";
import { Container } from "react-bootstrap";
import { Link } from "react-router-dom";
import { useRenderContent } from "../utils/ContentUtils";

const About = () => {
	const renderContent = useRenderContent();

	return (
		<Container as="main" className="my-5">
			<h1>{renderContent("about.header.title", "About us")}</h1>
			<p className="mb-4">
				{renderContent(
					"about.header.description",
					"Learn more about the website, the computer wizard and KoneAvustajat."
				)}
			</p>

			<section className="mb-4" aria-labelledby="about-website-title">
				<h2 id="about-website-title" className="h4">
					{renderContent("about.website.title", "About the website")}
				</h2>
				<p>
					{renderContent(
						"about.website.description",
						"This website helps you explore computer parts and plan a computer build. More information about the website and its features will be added here."
					)}
				</p>
				<Link to="/computerwizard/browse">
					{renderContent("about.website.browse_link", "Browse computer parts")}
				</Link>
			</section>

			<section className="mb-4" aria-labelledby="about-wizard-title">
				<h2 id="about-wizard-title" className="h4">
					{renderContent("about.wizard.title", "The computer wizard")}
				</h2>
				<p>
					{renderContent(
						"about.wizard.description",
						"The wizard suggests a computer build based on your budget and preferences. More information about how it works and how to use it will be added here."
					)}
				</p>
				<Link to="/computerwizard/wizard">
					{renderContent("about.wizard.wizard_link", "Try the computer wizard")}
				</Link>
			</section>

			<section className="mb-4" aria-labelledby="about-company-title">
				<h2 id="about-company-title" className="h4">
					{renderContent("about.company.title", "About KoneAvustajat")}
				</h2>
				<p>
					{renderContent(
						"about.company.description",
						"Information about KoneAvustajat, its background and services will be added here."
					)}
				</p>
			</section>

			<section className="mb-4" aria-labelledby="about-used-parts-title">
				<h2 id="about-used-parts-title" className="h4">
					{renderContent("about.used_parts.title", "Used computer parts")}
				</h2>
				<p>
					{renderContent(
						"about.used_parts.description",
						"You can also browse available used computer parts. More information about the used-parts selection and purchasing process will be added here."
					)}
				</p>
				<Link to="/usedparts">
					{renderContent("about.used_parts.browse_link", "Browse used parts")}
				</Link>
			</section>

			<section className="mb-4" aria-labelledby="about-services-title">
				<h2 id="about-services-title" className="h4">
					{renderContent("about.services.title", "Services and support")}
				</h2>
				<p>
					{renderContent(
						"about.services.description",
						"KoneAvustajat also offers services for assembling, maintaining and repairing computers."
					)}
				</p>
				<ul>
					<li>
						{renderContent(
							"about.services.assembly",
							"Computer assembly and component installation, including work involving customer-supplied components."
						)}
					</li>
					<li>
						{renderContent(
							"about.services.maintenance",
							"Separately charged maintenance, repairs, fault diagnosis and cost estimates."
						)}
					</li>
					<li>
						{renderContent(
							"about.services.support",
							"Technical assistance by email or remote support. The support included with a purchase is described in the terms."
						)}
					</li>
					<li>
						{renderContent(
							"about.services.warranty",
							"Help with warranty enquiries and starting manufacturer warranty processes."
						)}
					</li>
				</ul>
				<p>
					{renderContent(
						"about.services.pricing",
						"The scope and pricing of separately charged services are agreed before the work begins."
					)}
				</p>
				<Link to="/terms">
					{renderContent("about.services.terms_link", "Read the terms of sale and service")}
				</Link>
			</section>

			<section aria-labelledby="about-help-title">
				<h2 id="about-help-title" className="h4">
					{renderContent("about.help.title", "Help and enquiries")}
				</h2>
				<p>
					{renderContent(
						"about.help.description",
						"For questions about the website, our services or business purchases, please see our contact page."
					)}
				</p>
				<Link to="/contact">
					{renderContent("about.help.contact_link", "Contact us")}
				</Link>
			</section>
		</Container>
	);
};

export default About;