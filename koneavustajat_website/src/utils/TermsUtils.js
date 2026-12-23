import { useCallback, useEffect, useState } from "react";
import { useLanguage } from "./Contexts";
import { fetchOrderTerms } from "../api/api";

export const useOrderTerms = () => {
	const { language: selectedLanguage } = useLanguage();
	const language = selectedLanguage === "fi" ? "fi" : "en";

	const [document, setDocument] = useState(null);
	const [error, setError] = useState("");
	const [loading, setLoading] = useState(true);
	const [request, setRequest] = useState(0);

	const reload = useCallback(() => {
		setDocument(null);
		setError("");
		setLoading(true);
		setRequest((previous) => previous + 1);
	}, []);

	useEffect(() => {
		const controller = new AbortController();

		setDocument(null);
		setError("");
		setLoading(true);

		fetchOrderTerms(language, controller.signal)
			.then((data) => {
				if (!controller.signal.aborted) setDocument(data);
			})
			.catch((error) => {
				if (!controller.signal.aborted) {
					setError(error.message || String(error));
				}
			})
			.finally(() => {
				if (!controller.signal.aborted) setLoading(false);
			});

		return () => controller.abort();
	}, [language, request]);

	return {
		document: document?.Language === language ? document : null,
		error,
		loading,
		reload
	};
};