import React, { useEffect, useState, createContext, useContext, useRef, useCallback } from "react";
import { useLocation } from "react-router-dom";
import { refreshProfile } from '../api/api';

// Create contexts
const ThemeContext = createContext();
const LanguageContext = createContext();
const ContentContext = createContext();
const ModalContext = createContext();
const AuthContext = createContext();
const PaymentContext = createContext();
const ErrorContext = createContext();
const ConfirmationContext = createContext();

export const useTheme = () => useContext(ThemeContext);
export const useLanguage = () => useContext(LanguageContext);
export const useContent = () => useContext(ContentContext);
export const useModal = () => useContext(ModalContext);
export const useAuth = () => useContext(AuthContext);
export const usePayment = () => useContext(PaymentContext);
export const useError = () => useContext(ErrorContext);
export const useConfirmation = () => useContext(ConfirmationContext);

export const AuthProvider = ({ children }) => {
	const [currentUser, setCurrentUser] = useState(null);
	const [isLoading, setIsLoading] = useState(true);
	const { displayError } = useError();
	const currentUserRef = useRef(null);
	const requestVersionRef = useRef(0);

	const handleUserChange = useCallback((user) => {
		requestVersionRef.current += 1;
		currentUserRef.current = user;
		setCurrentUser(user);
		setIsLoading(false);
	}, []);

	const refreshProfileData = useCallback(async (signal) => {
		const requestVersion = ++requestVersionRef.current;
		const user = await refreshProfile(signal);

		// Ignore results superseded by another refresh or local user change.
		if (signal?.aborted || requestVersion !== requestVersionRef.current) return;

		// Clear page-specific data if another tab switched accounts.
		if (currentUserRef.current && user && currentUserRef.current.UserID !== user.UserID) {
			window.location.reload();
			return;
		}

		const sessionEnded = Boolean(currentUserRef.current) && !user;
		handleUserChange(user);

		if (sessionEnded) {
			displayError("Your session has ended. Please sign in again.", "info");
		}
	}, [handleUserChange, displayError]);

	useEffect(() => {
		const controller = new AbortController();
		let timeout;

		const checkLoginStatus = async () => {
			let delay = 20000;

			try {
				if (!document.hidden) await refreshProfileData(controller.signal);
			} catch (error) {
				if (controller.signal.aborted) return;

				console.error("Error checking login status:", error.message || error);
				delay = 10000;
			}

			if (!controller.signal.aborted) {
				timeout = setTimeout(checkLoginStatus, delay);
			}
		};

		void checkLoginStatus();

		return () => {
			controller.abort();
			requestVersionRef.current += 1;
			clearTimeout(timeout);
		};
	}, [refreshProfileData]);

	return (
		<AuthContext.Provider value={{ currentUser, handleUserChange, refreshProfileData, isLoading }}>
			{children}
		</AuthContext.Provider>
	);
};

export const ThemeProvider = ({ children }) => {
    // Initialize theme from local storage or default to "light"
    const [theme, setTheme] = useState(localStorage.getItem("theme") || "light");

    // Update local storage when theme changes
    useEffect(() => {
        localStorage.setItem("theme", theme);
        document.body.setAttribute("data-theme", theme);  // Apply the theme to the document body
    }, [theme]);

    const toggleTheme = () => {
        setTheme(prevTheme => prevTheme === "light" ? "dark" : "light");
    };

    return (
        <ThemeContext.Provider value={{ theme, toggleTheme }}>
            {children}
        </ThemeContext.Provider>
    );
};

export const LanguageProvider = ({ children }) => {

	const [language, setLanguage] = useState(localStorage.getItem("language") || "en");

	useEffect(() => {
		localStorage.setItem("language", language);
	}, [language]);

	const changeLanguage = (newLanguage) => {
		if (!["en", "fi"].includes(newLanguage)) {
			console.error("Unsupported language:", newLanguage);
		}
		setLanguage(newLanguage);
	};

	return (
		<LanguageContext.Provider value={{ language, changeLanguage }}>
			{children}
		</LanguageContext.Provider>
	);
};

export const ContentProvider = ({ fetchContent, children }) => {
	const [content, setContent] = useState({});
	const [overridenContent, setOverridenContent] = useState({});
	const location = useLocation();

	const fetchPageContent = async (identifiers) => {
        if (typeof identifiers !== "object") {
            throw new Error(`Page identifiers should be an object with "page" (Required), "section" (Optional) & "specific" (Optional).`);
        }
		try {
			const data = await fetchContent(identifiers);
			setContent(data);
			return data;
		} catch (error) {
			console.error(`Error fetching content for page ${identifiers}:`, error);
		}
	};

	const fetchPageContentOverride = async (identifiers) => {
        if (typeof identifiers !== "object") {
            throw new Error(`Page identifiers should be an object with "page" (Required), "section" (Optional) & "specific" (Optional).`);
        }
		try {
			const data = await fetchContent(identifiers);
			setOverridenContent((previousContent) => {
				const mergedContent = { ...previousContent };

				for (const [identifier, translations] of Object.entries(data)) {
					mergedContent[identifier] = {
						...mergedContent[identifier],
						...translations
					};
				}

				return mergedContent;
			});
			return data;
		} catch (error) {
			console.error(`Error fetching content for page ${identifiers}:`, error);
		}
	};

	useEffect(() => {
		// Extract page name from the current route
		const page = location.pathname === "/" ? "home" : location.pathname.slice(1);
		fetchPageContent({ page: page });
        console.log(`Fetching content to: ${page}`);
	}, [location]);

	return (
		<ContentContext.Provider value={{ content, fetchPageContent, overridenContent, fetchPageContentOverride }}>
			{children}
		</ContentContext.Provider>
	);
};

export const ModalProvider = ({ children }) => {
	const { currentUser } = useAuth();
	const [isOpen, setIsOpen] = useState(false);
	const [modalContent, setModalContent] = useState(null);

	const openModal = (content) => {
        if (!currentUser || currentUser.RoleID !== 4) {
			setModalContent(null);
			setIsOpen(false);
            console.warn("Unauthorized attempt to open modal.");
            return;
        }
		setModalContent(content);
		setIsOpen(true);
	};

	const closeModal = () => {
		setModalContent(null);
		setIsOpen(false);
	};

	return (
		<ModalContext.Provider value={{ isOpen, modalContent, openModal, closeModal }}>
			{children}
		</ModalContext.Provider>
	);
};

export const PaymentProvider = ({ children }) => {
	const [clientSecret, setClientSecret] = useState(null);

	return (
		<PaymentContext.Provider value={{ clientSecret, setClientSecret }}>
			{children}
		</PaymentContext.Provider>
	);
};

export const ErrorProvider = ({ children }) => {
	const [errorContent, setErrorContent] = useState(null);
	const [type, setType] = useState(null);
	const timerRef = useRef(null);

	const displayError = useCallback((content, errorType = "error") => {
		setErrorContent(content.message ? content.message : content);
		setType(errorType);

		if (timerRef.current) clearTimeout(timerRef.current);

		timerRef.current = setTimeout(() => {
			setErrorContent(null);
			setType(null);
		}, 5000);
	}, []);

	const clearError = useCallback(() => {
		if (timerRef.current) clearTimeout(timerRef.current);
		setErrorContent(null);
		setType(null);
	}, []);

	useEffect(() => {
		return () => {
			if (timerRef.current) clearTimeout(timerRef.current);
		};
	}, []);

	return (
		<ErrorContext.Provider value={{ errorContent, type, displayError, clearError }}>
			{children}
		</ErrorContext.Provider>
	);
};

export const ConfirmationProvider = ({ children }) => {
	const [confirmation, setConfirmation] = useState(null);
	const pendingConfirmationRef = useRef(null);
	const confirmationIdRef = useRef(0);

	const resolveConfirmation = useCallback((accepted, id) => {
		const pending = pendingConfirmationRef.current;
		if (!pending || (id !== undefined && pending.id !== id)) return;

		pendingConfirmationRef.current = null;
		pending.cleanup();
		setConfirmation(null);
		pending.resolve(accepted === true);
	}, []);

	const displayConfirmation = useCallback((content, options = {}) => {
		const { signal } = options;
		if (signal?.aborted) return Promise.resolve(false);

		resolveConfirmation(false);

		return new Promise((resolve) => {
			const id = ++confirmationIdRef.current;
			const onAbort = () => resolveConfirmation(false, id);

			pendingConfirmationRef.current = {
				id,
				resolve,
				cleanup: () => signal?.removeEventListener("abort", onAbort)
			};
			signal?.addEventListener("abort", onAbort, { once: true });

			setConfirmation({
				id,
				content,
				title: options.title,
				confirmText: options.confirmText,
				cancelText: options.cancelText
			});
		});
	}, [resolveConfirmation]);


	useEffect(() => {
		return () => {
			const pending = pendingConfirmationRef.current;
			pendingConfirmationRef.current = null;
			pending?.cleanup();
			pending?.resolve(false);
		};
	}, []);

	return (
		<ConfirmationContext.Provider value={{ confirmation, displayConfirmation, resolveConfirmation }}>
			{children}
		</ConfirmationContext.Provider>
	);
};