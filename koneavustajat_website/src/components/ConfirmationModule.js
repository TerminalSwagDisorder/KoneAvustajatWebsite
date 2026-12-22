import React, { useEffect, useRef } from "react";
import { Button } from "react-bootstrap";
import { useLocation } from "react-router-dom";
import { useConfirmation } from "../utils/Contexts";
import { useRenderContent } from "../utils/ContentUtils";

const ConfirmationModule = () => {
	const { confirmation, resolveConfirmation } = useConfirmation();
	const renderContent = useRenderContent();
	const location = useLocation();
	const panelRef = useRef(null);
	const cancelButtonRef = useRef(null);
	const returnFocusRef = useRef(null);

	useEffect(() => {
		return () => resolveConfirmation(false);
	}, [location.key, resolveConfirmation]);

	useEffect(() => {
		if (!confirmation) return;

		const activeElement = document.activeElement;
		if (activeElement !== document.body && !panelRef.current?.contains(activeElement)) {
			returnFocusRef.current = activeElement;
		}
		cancelButtonRef.current?.focus({ preventScroll: true });
	}, [confirmation]);

	if (!confirmation) return null;

	const handleAnswer = (accepted) => {
		const shouldRestoreFocus = panelRef.current?.contains(document.activeElement);
		resolveConfirmation(accepted, confirmation.id);

		if (shouldRestoreFocus && returnFocusRef.current?.isConnected) {
			returnFocusRef.current.focus({ preventScroll: true });
		}
	};

	return (
		<div
			key={confirmation.id}
			ref={panelRef}
			className="confirmation-module"
			role="dialog"
			aria-modal="false"
			aria-labelledby="confirmation-title"
			aria-describedby="confirmation-message"
			onKeyDown={(event) => {
				if (event.key === "Escape") {
					event.preventDefault();
					event.stopPropagation();
					handleAnswer(false);
				}
			}}
		>
			<h2 id="confirmation-title">
				{confirmation.title || renderContent("common.confirmation.title", "Please confirm")}
			</h2>
			<p id="confirmation-message">{confirmation.content}</p>
			<div className="confirmation-actions">
				<Button
					ref={cancelButtonRef}
					type="button"
					variant="outline-secondary"
					className="confirmation-cancel"
					onClick={() => handleAnswer(false)}
				>
					{confirmation.cancelText || renderContent("common.confirmation.cancel", "Cancel")}
				</Button>
				<Button type="button" variant="primary" onClick={() => handleAnswer(true)}>
					{confirmation.confirmText || renderContent("common.confirmation.confirm", "Confirm")}
				</Button>
			</div>
		</div>
	);
};

export default ConfirmationModule;