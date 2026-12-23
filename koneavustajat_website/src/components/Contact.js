import React from "react";
import { Container, Row, Col } from "react-bootstrap";
import { useRenderContent } from "../utils/ContentUtils";

const Contact = () => {
	const renderContent = useRenderContent();
	const contactEmail = renderContent("contact.details.email", "contact@example.com");
	const businessSubject = renderContent("contact.business.email_subject", "Business enquiry");

	return (
		<Container as="main" className="my-5">
			<h1>{renderContent("contact.header.title", "Contact us")}</h1>
			<p className="mb-4">
				{renderContent(
					"contact.header.description",
					"Contact information for questions about our services, computer parts and orders."
				)}
			</p>

			<Row className="g-4">
				<Col md={6}>
					<section aria-labelledby="contact-details-title">
						<h2 id="contact-details-title" className="h4">
							{renderContent("contact.details.title", "Contact details")}
						</h2>

						<dl className="mb-0">
							<dt>{renderContent("contact.details.email_label", "Email")}</dt>
							<dd className="text-break">
								<a href={`mailto:${contactEmail}`}>{contactEmail}</a>
							</dd>

							<dt>{renderContent("contact.details.phone_label", "Phone")}</dt>
							<dd>{renderContent("contact.details.phone", "[Phone number]")}</dd>

							<dt>{renderContent("contact.details.hours_label", "Contact hours")}</dt>
							<dd>{renderContent("contact.details.hours", "[Contact hours]")}</dd>

							<dt>
								{renderContent("contact.details.response_time_label", "Typical response time")}
							</dt>
							<dd>
								{renderContent("contact.details.response_time", "[Typical response time]")}
							</dd>
						</dl>
					</section>
				</Col>

				<Col md={6}>
					<section aria-labelledby="contact-company-title">
						<h2 id="contact-company-title" className="h4">
							{renderContent("contact.company.title", "Company information")}
						</h2>

						<dl className="mb-0">
							<dt>{renderContent("contact.company.name_label", "Company name")}</dt>
							<dd>{renderContent("contact.company.name", "[Company name]")}</dd>

							<dt>
								{renderContent("contact.company.business_id_label", "Business ID (Y-tunnus)")}
							</dt>
							<dd>{renderContent("contact.company.business_id", "[Business ID]")}</dd>

							<dt>{renderContent("contact.company.address_label", "Address")}</dt>
							<dd>
								{renderContent(
									"contact.company.address",
									"[Street address, postal code and city]"
								)}
							</dd>

							<dt>{renderContent("contact.company.service_area_label", "Service area")}</dt>
							<dd>{renderContent("contact.company.service_area", "[Service area]")}</dd>
						</dl>
					</section>
				</Col>
			</Row>

			<section className="mt-4" aria-labelledby="contact-business-title">
				<h2 id="contact-business-title" className="h4">
					{renderContent("contact.business.title", "Business enquiries")}
				</h2>
				<p>
					{renderContent(
						"contact.business.description",
						"Online checkout is currently intended for private customers. For business purchases, quotations or cooperation, please contact us directly."
					)}
				</p>
				<p>
					{renderContent(
						"contact.business.instructions",
						"Include your company name, contact details and a short description of what you need."
					)}
				</p>
				<a href={`mailto:${contactEmail}?subject=${encodeURIComponent(businessSubject)}`}>
					{renderContent("contact.business.email_link", "Email us about a business enquiry")}
				</a>
			</section>
		</Container>
	);
};

export default Contact;