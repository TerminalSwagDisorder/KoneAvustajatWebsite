import React, { useState } from "react";
import { useLocation  } from "react-router-dom";
import { ListGroup, Col } from "react-bootstrap";
import {
	Button,
	Container,
	Table,
	Form,
	Dropdown,
	Alert,
	CloseButton,
	OverlayTrigger,
	Tooltip,
	Image
} from "react-bootstrap";
import { FaChevronUp, FaChevronDown, FaAngleDoubleLeft, FaAngleDoubleRight, FaAngleLeft, FaAngleRight } from "react-icons/fa";
import { useAuth, useError } from "../utils/Contexts";
import DOMPurify from "dompurify";
import { useRenderContent } from "../utils/ContentUtils";
import { useSearch } from "../utils/SearchUtils";
import SearchRenderer from "./SearchRenderer";

const EmailTransactionsAdmin = ({ fetchDynamicData, fetchDataAmount, fetchSearchData, updateDynamicData }) => {
	const renderContent = useRenderContent();
	const { displayError } = useError();
	const { currentUser } = useAuth();
	const { state, key: navigationKey } = useLocation();

	const [selectedEmailTransaction, setSelectedEmailTransaction] = useState(null);
	const [currentOperation, setCurrentOperation] = useState("");
	const [formFields, setFormFields] = useState({});
	const [orderBy, setOrderBy] = useState([]);
	const search = useSearch({
		type: "emails",
		navigationKey,
		initialSearch: state?.usersEmailTransactions
			? { key: "ToUserID", value: state.usersEmailTransactions }
			: null,
		orderBy,
		fetchDynamicData,
		fetchSearchData,
		fetchDataAmount
	});

	const {
		data: emailTransactions,
		page,
		setPage,
		totalPages,
		refresh: refreshData
	} = search;
	
	const handlePageChange = (newPage) => {
		setPage(newPage);
	};

	const handlePageOverride = (event) => {
		let pageNum = parseInt(event.target.value, 10);

		if (pageNum < 1) {
			pageNum = totalPages;
		}
		if (pageNum > totalPages) {
			pageNum = 1;
		}
		setPage(pageNum);
	};

	const handleSelectEmailTransaction = (transaction, operation) => {
		setFormFields({});
		setCurrentOperation(operation);
		setSelectedEmailTransaction(transaction);
		window.scrollTo(0, 180);
	};

	const closeForm = () => {
		setFormFields({});
		setCurrentOperation(null);
		setSelectedEmailTransaction(null);
		//setFormFields({});
	};

	const handleOrderBy = (column) => {
		setOrderBy((prevFields) => {
			const exists = prevFields.find((item) => item.column === column);
			if (exists) {
				if (exists.column === column && exists.direction === "desc") {
					return prevFields.map((item) => (item.column === column ? { ...item, direction: "asc" } : item));
				} else if (exists.column === column && exists.direction === "asc") {
					return prevFields.filter((item) => item.column !== column);
				} else {
					return prevFields.map((item) => (item.column === column ? { ...item, direction: "desc" } : item));
				}
			} else {
				return [...prevFields, { column, direction: "desc" }];
			}
		});
	};

	const renderSortIcon = (column) => {
		const orderItem = orderBy.find((item) => item.column === column);
		if (orderItem) {
			if (orderItem.direction === "asc") {
				return <FaChevronUp />;
			} else if (orderItem.direction === "desc") {
				return <FaChevronDown />;
			} else {
				return "";
			}			
		}
		return "";
	};

	const handleSubmit = async (event) => {
		event.preventDefault();
		try {
			let success;
			if (currentOperation === "delete") {
				//success = await deleteDynamicData("part", null, selectedEmailTransaction.EmailID);
			} else {
				displayError("No valid operation for submission");
			}
			if (success) {
				refreshData();
				closeForm();
			}
		} catch (error) {
			displayError(error);
		}
	};

	const handleInputChange = (event) => {
		
		setFormFields((prevFields) => ({
			...prevFields,
			[event.target.name]: event.target.value,
		}));
		
		if (event.target.id === "EmailID") {
			let transactionId = parseInt(event.target.value, 10);

			if (transactionId < emailTransactions[0].EmailID) {
				transactionId = emailTransactions[emailTransactions.length - 1].EmailID;
			}
			if (transactionId > emailTransactions[emailTransactions.length - 1].EmailID) {
				transactionId = emailTransactions[0].EmailID;
			}

			let selectedEmailTransaction = emailTransactions.find((transaction) => transaction.EmailID === transactionId);
			if (selectedEmailTransaction === undefined || typeof selectedEmailTransaction !== "object" || typeof selectedEmailTransaction === "undefined") {
				selectedEmailTransaction = {
					ID: transactionId,
					Name: "Not a transaction",
					Error: "Invalid transaction: Transaction with the EmailID does not exist"
				};
			}
			setCurrentOperation("view");
		}
	};

	const renderPagination = () => {
		return (
			<>
				<div className="paginationButtons">
					<Button onClick={() => handlePageChange(1)} disabled={page === 1}>
						<FaAngleDoubleLeft />
					</Button>

					<Button onClick={() => handlePageChange(page - 1)} disabled={page === 1}>
						<FaAngleLeft />
					</Button>
					<h3>
						<input
								type="number"
								step="1"
								min="1"
								max={totalPages}
								value={page}
								onChange={handlePageOverride}
								className="pagination-override"
							/> / {totalPages}
					</h3>
					<Button onClick={() => handlePageChange(page + 1)} disabled={page === totalPages}>
						<FaAngleRight />
					</Button>

					<Button onClick={() => handlePageChange(totalPages)} disabled={page === totalPages}>
						<FaAngleDoubleRight />
					</Button>
				</div>
			</>
		);
	};

	const renderEmailTransactions = () => {
		if (Array.isArray(emailTransactions) && emailTransactions.length > 0) {
			return (
				<>
					{emailTransactions.map((transaction) => (
						<tr key={transaction.EmailID}>
							<td> {transaction.EmailID}</td>
							<td> {transaction.ToEmail}</td>
							<td> {transaction.FromEmail}</td>
							<td> {transaction.Subject}</td>
							<td>
								<Button className="user-select-button" onClick={() => handleSelectEmailTransaction(transaction, "condensedview")}>
									Quick view
								</Button>
								<Button className="user-select-button" onClick={() => handleSelectEmailTransaction(transaction, "view")}>
									View transaction
								</Button>
							</td>
						</tr>
					))}
				</>
			);
		} else {
			return <h3>{renderContent("emailtransactionsadmin.section.no_data", "No emailTransactions available")}</h3>;
		}
	};

	const renderBasedOnEmailTransaction = () => {
		if (!selectedEmailTransaction || (currentOperation !== "condensedview" && currentOperation !== "view")) {
			return null;
		}
		
		let sanitizedContent;
		
		const condensedFields = ["ToEmail", "FromEmail", "Subject", "Content", "CreatedAt"];

		const disableLinksHook = (node) => {
			if (node.tagName && node.tagName.toLowerCase() === "a") {
				node.removeAttribute("href");
			}
		};

		
		if (selectedEmailTransaction.Content) {
			//DOMPurify.addHook("afterSanitizeAttributes", disableLinksHook); // more leanient, and fine-grained
			sanitizedContent = DOMPurify.sanitize(selectedEmailTransaction.Content, {
				FORBID_ATTR: ["href"],
				FORBID_TAGS: ["script"],
			});
		}

		const keysToRender = Object.keys(selectedEmailTransaction).filter((key) =>
			currentOperation === "view" || (currentOperation === "condensedview" && condensedFields.includes(key))
		);

		return (
			<div id="partform" className="partform d-flex justify-content-center align-items-center">
				<Form className="adminForm border rounded shadow p-4 bg-opaque">
					<div className="d-flex justify-content-end mb-3">
						<CloseButton onClick={closeForm} />
					</div>
					<h4 className="mb-3">{renderContent("emailtransactionsadmin.section.details", "Email transaction details")}</h4>
					{keysToRender.map((key, index) => (
						<ul key={index}>
							<li>
								<b>{key}</b>:{" "}
								{key === "Url" || key === "Image_Url" ? (
									<a href={selectedEmailTransaction[key]} target="_blank" rel="noopener noreferrer">
										{selectedEmailTransaction[key]}
									</a>
								) : typeof selectedEmailTransaction[key] === "object" && selectedEmailTransaction[key] !== null ? (
									renderNestedObject(selectedEmailTransaction[key])
								) : key === "Image" ? (
									<Image
										src={process.env.PUBLIC_URL + "/product_images/" + selectedEmailTransaction[key]}
										alt={key}
										style={{ width: "100px", height: "auto" }}
									/>
								) : (key.toLowerCase().includes("date") || key.toLowerCase().includes("createdat")) && new Date(selectedEmailTransaction[key]).toUTCString() !== "Invalid Date" ? (
									new Date(selectedEmailTransaction[key]).toUTCString()
								) : key === "Content" ? (
									<div
										className="email-content"
										dangerouslySetInnerHTML={{ __html: sanitizedContent }}
									/>

								) : (
									selectedEmailTransaction[key]
								)}
							</li>
						</ul>
					))}
				</Form>
			</div>
		);
	};

	const renderNestedObject = (nestedObj) => {
		if (currentOperation === "condensedview") {
			const condensedItems = ["ToEmail", "FromEmail", "Subject", "Content", "CreatedAt"];
			
			return (
				<ul>
					{Object.entries(nestedObj).map(([key, value], idx) => {
						if (Number.isNaN(parseInt(key)) && condensedItems.includes(key) || !Number.isNaN(parseInt(key))) {
							return (
							<li key={idx}>
								<span>
									<b>{value.AddressTypeID === 1 ? "Billing" : value.AddressTypeID === 2 ? "Shipping" : value.table ? value.table : key }</b>:{" "}
								</span>
							{typeof value === "object" && value !== null ? (
								renderNestedObject(value)
							) :  key.toLowerCase().includes("date") && new Date(value).toUTCString() !== "Invalid Date" ? (
								new Date(value).toUTCString()
							) : key === "Url" || key === "Image_Url" ? (
							<a href={value} target="_blank" rel="noopener noreferrer">
								{value}
							</a>
							) : (
								value
							)}
							</li>
							)
						}
						return null;
					})}
				</ul>
			);
		}
		return (
			<ul>
				{Object.entries(nestedObj).map(([key, value], idx) => (
					<li key={idx}>
						<span>
								<b>{value.AddressTypeID === 1 ? "Billing" : value.AddressTypeID === 2 ? "Shipping" : value.table ? value.table : key }</b>:{" "}
						</span>
					{typeof value === "object" && value !== null ? (
						renderNestedObject(value)
					) :  key.toLowerCase().includes("date") && new Date(value).toUTCString() !== "Invalid Date" ? (
						new Date(value).toUTCString()
					) : (
						value
					)}
					</li>
				))}
			</ul>
		);
	};

	return (
		<div>
				
			{renderBasedOnEmailTransaction()}
			<SearchRenderer search={search} />
			{renderPagination()}
			<h1>{renderContent("emailtransactionsadmin.title.manage", "Manage Transactions")}</h1>
			<Table responsive="md" hover bordered className="table-striped">
				<thead>
					<tr>
						<th className="order-by" onClick={() => handleOrderBy("EmailID")}>{renderContent("emailtransactionsadmin.table.emailid", "EmailID")} {renderSortIcon("EmailID")}</th>
						<th className="order-by" onClick={() => handleOrderBy("ToEmail")}>{renderContent("emailtransactionsadmin.table.toemail", "ToEmail")}{renderSortIcon("ToEmail")}</th>
						<th className="order-by" onClick={() => handleOrderBy("FromEmail")}>{renderContent("emailtransactionsadmin.table.fromemail", "FromEmail")}{renderSortIcon("FromEmail")}</th>
						<th className="order-by" onClick={() => handleOrderBy("Subject")}>{renderContent("emailtransactionsadmin.table.subject", "Subject")}{renderSortIcon("Subject")}</th>
						<th>{renderContent("emailtransactionsadmin.table.actions", "Actions")}</th>
					</tr>
				</thead>
				<tbody>{renderEmailTransactions()}</tbody>
			</Table>
		</div>
	);
};


export default EmailTransactionsAdmin;
