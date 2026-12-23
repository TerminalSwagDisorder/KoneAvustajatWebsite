import React from "react";
import { Button, Container } from "react-bootstrap";
import { useRenderContent } from "../utils/ContentUtils";
import { useOrderTerms } from "../utils/TermsUtils";

export const TermsContent = ({ document }) => {
	const content = Object.fromEntries(
		document.Blocks.flatMap((block) =>
			(block.items || [block]).map((field) => [
				field.identifier,
				field.text
			])
		)
	);

	const renderContent = useRenderContent(content);

	return (
		<div lang={document.Language}>
			{document.Blocks.map((block, index) => {
				if (block.type === "list") {
					return (
						<ul key={`list-${index}`}>
							{block.items.map((item) => (
								<li key={item.identifier} lang={item.language}>
									{renderContent(item.identifier, item.text)}
								</li>
							))}
						</ul>
					);
				}

				const text = renderContent(block.identifier, block.text);

				if (block.type === "title") {
					return (
						<h1 key={block.identifier} lang={block.language}>
							{text}
						</h1>
					);
				}

				if (block.type === "heading") {
					return (
						<h2
							className="h4 mt-4"
							key={block.identifier}
							lang={block.language}>
							{text}
						</h2>
					);
				}

				return (
					<p key={block.identifier} lang={block.language}>
						{text}
					</p>
				);
			})}

			<small className="text-break">
				{renderContent("terms.footer.version", "Versio:")} {document.Version}
			</small>
		</div>
	);
};

const Terms = () => {
	const renderContent = useRenderContent();
	const { document, error, loading, reload } = useOrderTerms();

	return (
		<Container as="main" className="my-5">
			{loading && (
				<p role="status">
					{renderContent("terms.status.loading", "Loading terms...")}
				</p>
			)}

			{error && (
				<div role="alert">
					<p>{error}</p>
					<Button onClick={reload}>
						{renderContent("terms.button.retry", "Try again")}
					</Button>
				</div>
			)}

			{document && <TermsContent document={document} />}
		</Container>
	);
};

export default Terms;