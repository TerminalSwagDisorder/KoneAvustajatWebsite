import { useCallback, useEffect, useState } from "react";
import { useError } from "./Contexts";

const commonPartFields = ["ID", "Name", "Manufacturer", "Price", "Url", "Image", "Image_Url"];

const partFields = {
	chassis: ["Chassis_Type", "Dimensions", "Color", "Compatibility"],
	cpu: ["Core_Count", "Thread_Count", "Base_Clock", "Cache", "Socket", "Cpu_Cooler", "TDP", "Integrated_GPU"],
	cpu_cooler: ["Compatibility", "Cooling_Potential", "Fan_RPM", "Noise_Level", "Dimensions"],
	gpu: ["Cores", "Core_Clock", "Memory", "Interface", "Dimensions", "TDP"],
	memory: ["Type", "Amount", "Speed", "Latency"],
	motherboard: ["Chipset", "Form_Factor", "Memory_Compatibility"],
	psu: ["Is_ATX12V", "Efficiency", "Modular", "Dimensions"],
	storage: ["Capacity", "Form_Factor", "Interface", "Cache", "Flash", "TBW"]
};

const searchConfigurations = {
	part: {
		tableName: "part",
		contentPrefix: "computerwizard/browse",
		filters: ["priceMax", "priceMin"]
	},
	inventory: {
		tableName: "inventory",
		countTable: "part_inventory",
		contentPrefix: "usedparts",
		fields: ["PartID", "PartTypeID", "Name", "Manufacturer", "ModelNumber", "SerialNumber", "Price", "Available", "DateAdded", "AdditionalDetails"],
		filters: ["priceMax", "priceMin", "availableMax", "availableMin"]
	},
	users: {
		tableName: "admin/users",
		countTable: "users",
		contentPrefix: "usersadmin",
		fields: ["UserID", "Name", "Gender", "ProfileImage", "RoleID", "Email", "StatusID"],
		filters: []
	},
	orders: {
		tableName: "admin/orders",
		countTable: "orders",
		contentPrefix: "ordersadmin",
		fields: ["OrderID", "OrderTypeID", "CustomerID", "ReceiptID", "OrderDate", "Status", "TotalPrice", "Currency", "Items", "PaymentMethod", "PaymentProvider", "TransactionID", "PaymentStatus", "PaymentDate", "ModifiedAt"],
		filters: ["priceMax", "priceMin"]
	},
	emails: {
		tableName: "admin/email-transactions",
		countTable: "email_transactions",
		contentPrefix: "emailtransactionsadmin",
		fields: ["EmailID", "EmailTypeID", "ToUserID", "ToEmail", "FromEmail", "Subject", "Text", "Content", "CreatedAt"],
		filters: []
	}
};

const hasValue = (value) => value !== undefined && value !== null && String(value).trim() !== "";

const createSearchState = (contextKey, fields, initialSearch, visible = false) => {
	const hasInitialSearch = fields.includes(initialSearch?.key) && hasValue(initialSearch?.value);
	const draft = hasInitialSearch ? { [initialSearch.key]: String(initialSearch.value), strict: true } : {};

	return {
		contextKey,
		key: hasInitialSearch ? initialSearch.key : fields[0],
		draft,
		applied: hasInitialSearch ? { ...draft } : null,
		visible: visible || hasInitialSearch,
		page: 1
	};
};

export const useSearch = ({
	type,
	partName = "",
	orderBy,
	fetchDynamicData,
	fetchSearchData,
	fetchDataAmount,
	navigationKey = "",
	initialSearch = null
}) => {
	const { displayError } = useError();
	const config = searchConfigurations[type];
	const fields = type === "part" ? [...commonPartFields, ...partFields[partName]] : config.fields;
	const contextKey = JSON.stringify([type, partName, navigationKey]);
	const countTable = type === "part" ? partName : config.countTable;
	const [searchState, setSearchState] = useState(() => createSearchState(contextKey, fields, initialSearch));
	const [data, setData] = useState([]);
	const [totalPages, setTotalPages] = useState(1);
	const [loading, setLoading] = useState(false);
	const [refreshVersion, setRefreshVersion] = useState(0);

	// Reset before committing a request for a different category/navigation entry.
	if (searchState.contextKey !== contextKey) {
		setSearchState(createSearchState(contextKey, fields, initialSearch, searchState.visible));
		setData([]);
		setTotalPages(1);
	}

	const { applied, page } = searchState;
	const { tableName } = config;

	useEffect(() => {
		let ignore = false;

		const loadData = async () => {
			setLoading(true);
			// setData([]);

			try {
				let rows;
				let pages = 1;

				if (applied !== null) {
					const terms = { ...applied };
					if (partName) terms.partName = partName;
					rows = await fetchSearchData(terms, tableName, orderBy);
				} else {
					const [defaultRows, count] = await Promise.all([
						fetchDynamicData(page, tableName, partName, orderBy),
						fetchDataAmount(countTable)
					]);
					rows = defaultRows;
					pages = Math.max(1, Number(count.index) || 1);
				}

				if (ignore) return;
				setTotalPages(pages);

				if (page > pages) {
					setSearchState((previous) => ({ ...previous, page: pages }));
					return;
				}

				setData(rows);
			} catch (error) {
				if (!ignore) displayError(error.message || error);
			} finally {
				if (!ignore) setLoading(false);
			}
		};

		loadData();
		return () => { ignore = true; };
	}, [contextKey, tableName, countTable, partName, applied, page, orderBy, refreshVersion, fetchDynamicData, fetchSearchData, fetchDataAmount, displayError]);

	const refresh = useCallback(() => {
		setRefreshVersion((previous) => previous + 1);
	}, []);

	const setPage = (value) => {
		const nextPage = Number(value);
		if (!Number.isInteger(nextPage) || nextPage < 1) return;
		setSearchState((previous) => ({
			...previous,
			page: previous.applied !== null ? 1 : Math.min(nextPage, totalPages)
		}));
	};

	const changeField = (key) => {
		if (!fields.includes(key) || key === searchState.key) return;

		const retainedKeys = [...config.filters, "strict", "inverted"];
		const keepFilters = (terms) => Object.fromEntries(
			Object.entries(terms || {}).filter(([name]) => retainedKeys.includes(name))
		);

		setSearchState((previous) => {
			const appliedFilters = keepFilters(previous.applied);

			return {
				...previous,
				key,
				draft: keepFilters(previous.draft),
				applied: config.filters.some((name) => hasValue(appliedFilters[name]))
					? appliedFilters
					: null,
				page: 1
			};
		});
	};

	const changeTerm = (event) => {
		const { name, type: inputType, checked, value } = event.target;
		setSearchState((previous) => ({
			...previous,
			draft: { ...previous.draft, [name]: inputType === "checkbox" ? checked : value }
		}));
	};

	const submit = (event) => {
		event.preventDefault();
		const criteria = [searchState.key, ...config.filters];
		const terms = {};

		for (const name of [...criteria, "strict", "inverted"]) {
			const value = searchState.draft[name];
			if (hasValue(value) && value !== false) {
				terms[name] = typeof value === "string" ? value.trim() : value;
			}
		}

		if (!criteria.some((name) => hasValue(terms[name]))) {
			displayError("Search cannot be empty!");
			return;
		}

		setSearchState((previous) => ({
			...previous,
			draft: terms,
			applied: { ...terms },
			page: 1
		}));
	};

	const clear = () => {
		setSearchState((previous) => ({ ...previous, draft: {}, applied: null, page: 1 }));
	};

	const toggle = () => {
		setSearchState((previous) => ({ ...previous, visible: !previous.visible }));
	};

	return {
		config, fields, data, loading, refresh, setPage, changeField, changeTerm, submit, clear, toggle,
		page,
		totalPages: applied !== null ? 1 : totalPages,
		searchKey: searchState.key,
		searchTerm: searchState.draft,
		searchToggle: searchState.visible,
		searchActive: applied !== null,
		canClear: applied !== null || Object.values(searchState.draft).some(
			(value) => hasValue(value) && value !== false
		)
	};
};