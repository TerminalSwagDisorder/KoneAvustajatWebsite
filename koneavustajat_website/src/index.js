import React from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import App from "./App";
import { Provider } from "react-redux";
import { store, persistor } from "./redux/store";
import { PersistGate } from "redux-persist/integration/react";
import reportWebVitals from "./reportWebVitals";
import "bootstrap/dist/css/bootstrap.min.css";
import { AuthProvider, ThemeProvider, LanguageProvider, ErrorProvider, ConfirmationProvider } from "./utils/Contexts";

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
	<React.StrictMode>
		<Provider store={store}>
			<PersistGate loading={null} persistor={persistor}>
			  <ThemeProvider>
				  <LanguageProvider>
						<ErrorProvider>
							<ConfirmationProvider>
								<AuthProvider>
									<App />
								</AuthProvider>
							</ConfirmationProvider>
						</ErrorProvider>
					</LanguageProvider>
				</ThemeProvider>
			</PersistGate>
		</Provider>
	</React.StrictMode>
);

// For manual reset of the persistant redux storage
// persistor.purge(); 

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
// reportWebVitals();
