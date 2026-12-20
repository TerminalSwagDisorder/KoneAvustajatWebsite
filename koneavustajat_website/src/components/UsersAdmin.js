import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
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
	Image,
	Spinner
} from "react-bootstrap";
import { useAuth, useError } from "../utils/Contexts";
import { useRenderContent } from "../utils/ContentUtils";
import { FaChevronUp, FaChevronDown, FaAngleDoubleLeft, FaAngleDoubleRight, FaAngleLeft, FaAngleRight } from "react-icons/fa";

const UsersAdmin = ({ fetchDynamicData, fetchDataAmount, fetchSearchData, updateDynamicData, postDynamicData }) => {
	const renderContent = useRenderContent();
	const { displayError } = useError();
	const { currentUser, handleUserChange } = useAuth();
	const navigate = useNavigate();

	const [users, setUsers] = useState([]);
	const [selectedUser, setSelectedUser] = useState([]);
	const [totalPages, setTotalPages] = useState(0);
	const [page, setPage] = useState(1);
	const [currentOperation, setCurrentOperation] = useState("");
	const [formFields, setFormFields] = useState({});
	const [searchToggle, setSearchToggle] = useState(false);
	const [searchActive, setSearchActive] = useState(false);
	const [searchKey, setSearchKey] = useState("UserID");
	const [searchTerm, setSearchTerm] = useState({});
	const [orderBy, setOrderBy] = useState([]);
	const [isLoading, setIsLoading] = useState(false);
	const [EmailValid, setEmailValid] = useState(false);
	const [isManagingTokens, setIsManagingTokens] = useState(false);

	const EmailRegex = /^[-A-Za-z0-9!#$%&'*+/=?^_`{|}~]+(?:\.[-A-Za-z0-9!#$%&'*+/=?^_`{|}~]+)*@(?:[A-Za-z0-9](?:[-A-Za-z0-9]*[A-Za-z0-9])?\.)+[A-Za-z0-9](?:[-A-Za-z0-9]*[A-Za-z0-9])?$/;
	
	
	const roleMap = {
		1: renderContent("usersadmin.option.guest", "Guest"),
		2: renderContent("usersadmin.option.customer", "Customer"),
		3: renderContent("usersadmin.option.employee", "Employee"),
		4: renderContent("usersadmin.option.admin", "Admin")
	};

	const statusMap = {
		1: renderContent("usersadmin.status.active", "Active"),
		2: renderContent("usersadmin.status.pending_activation", "Pending activation"),
		3: renderContent("usersadmin.status.deactivated", "Deactivated"),
		4: renderContent("usersadmin.status.banned", "Banned"),
		5: renderContent("usersadmin.status.pending_admin_approval", "Pending admin approval (invitation)")
	};

	// Function to fetch data and set users state
	const fetchData = async () => {
		try {
			const data = await fetchDynamicData(page, "admin/users", null, orderBy);
			await handlePagination();
			setUsers(data);
		} catch (error) {
			displayError(error.message || error);
		}
	};

	const reFetchSearchTermData = async () => {
		try {
			const data = await fetchSearchData(searchTerm, "admin/users", orderBy);

			setSearchActive(true);
			setUsers(data);
			setTotalPages(1);
			setPage(1);
		} catch (error) {
			displayError(error);
		}
	};

	const handlePagination = async () => {
		try {
			const dataCount = await fetchDataAmount("users");
			setTotalPages(dataCount.index);
		} catch (error) {
			displayError(error.message || error);
		}
	};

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

	// Use useEffect to fetch data on component mount
	useEffect(() => {
		fetchData();
	}, []);

	useEffect(() => {
		if (!searchActive) {
			fetchData();
		}
		if (searchActive && orderBy) {
			reFetchSearchTermData();
		}
	}, [page, searchActive, orderBy]);

	const handleSubmit = async (event) => {
		event.preventDefault();
		try {
			let success;
			let successMessage;
			if (currentOperation === "modify") {
				success = await updateDynamicData(formFields, "admin/users/update", null, selectedUser.UserID);
				successMessage = `Successfully modified user ${selectedUser.UserID}!`;
			} else if (currentOperation === "add") {
				success = await postDynamicData(formFields, "admin/users/add", null);
				successMessage = "Successfully added new user, they should be getting an email soon!";
			} else if (currentOperation === "activation") {
				if (currentUser.UserID === selectedUser.UserID) {
					displayError("You cannot change activation for yourself", "warning");
					closeForm();
					return;
				}
				const StatusID = Number(formFields.StatusID) !== 1 ? 1 : 4;
				
				success = await updateDynamicData({ StatusID }, "admin/users/update", null, selectedUser.UserID);
				successMessage = `Successfully ${StatusID === 1 ? "activated" : "banned"} user ${selectedUser.UserID}!`;
			} else if (currentOperation === "delete") {
				//success = await deleteDynamicData("admin/users", null, selectedUser.UserID);
			} else {
				displayError("No valid operation for submission");
			}
			if (success) {
				if (success.loggedOut) {
					closeForm();
					handleUserChange(null);
					navigate("/signin");
					return;
				}
				await fetchData();
				displayError(successMessage, "success");
				closeForm();
			}
		} catch (error) {
			displayError(error);
		}
	};

	const handleSelectUser = (user, operation) => {
		setFormFields(operation === "activation" ? { StatusID: user.StatusID } : {});
		setCurrentOperation(operation);
		setSelectedUser(user);
		window.scrollTo(0, 180);
	};
	
	const handleAddNewUser = (operation) => {
		setFormFields({
			Name: "", Email: "", RoleID: 2, Department: ""
		});
		setCurrentOperation(operation);
		window.scrollTo(0, 180);
	};

	const handleViewOrders = (user) => {
		navigate("/admin/orders", { state: { usersOrders: user } });
	};

	const handleViewEmailTransactions = (user) => {
		navigate("/admin/email-transactions", { state: { usersEmailTransactions: user } });
	};

	const closeForm = () => {
		setFormFields({});
		setCurrentOperation(null);
		setSelectedUser(null);
		//setFormFields({});
	};

	const clearSearchTerm = async () => {
		try {
			setSearchActive(false);
			if (searchTerm) setSearchTerm({});
			await fetchData();
		} catch (error) {
			displayError(error);
		}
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


	const handleSearchKey = (value) => {
		setSearchKey(value);
	};

	const handleSearchTerm = (event) => {
		setSearchTerm((prevFields) => ({
			...prevFields,
			[event.target.name]: event.target.type === "checkbox" ? event.target.checked : event.target.value
		}));
	};

	const handleSearchRendering = () => {
		setSearchToggle(searchToggle === true ? false : true);
	};

	const fetchSearchTermData = async (event) => {
		event.preventDefault();
		try {
			if (!searchToggle) {
				displayError("Search is not active!");
				return;
			}
			
			if (!searchTerm || Object.keys(searchTerm).length === 0) {
				displayError("Search cannot be empty!");
				return;
			}

			const emptyCheck = Object.entries(searchTerm).every(([key, value]) => key === "inverted" || key === "strict" || value == null || String(value).trim() === "");
			if (emptyCheck) {
				displayError("Search cannot be empty!");
				return;
			}
			
			const data = await fetchSearchData(searchTerm, "admin/users", orderBy);
			
			if (!data || data.length === 0) {
				displayError("No data found using this search term!");
				return;
			}

			setSearchActive(true);
			setUsers(data);
			setTotalPages(1);
			setPage(1);
			displayError(`Found ${data.length} items from the search.`, "success");

		} catch (error) {
			displayError(error);
			console.error(error);
		}
	};

	const handleInputChange = (event) => {
		
		setFormFields((prevFields) => ({
			...prevFields,
			[event.target.name]: event.target.value,
		}));

		if (event.target.name === "Email") {
			setEmailValid(EmailRegex.test(event.target.value));
		}
		
		if (event.target.id === "UserID") {
			let userId = parseInt(event.target.value, 10);

			if (userId < users[0].UserID) {
				userId = users[users.length - 1].UserID;
			}
			if (userId > users[users.length - 1].UserID) {
				userId = users[0].UserID;
			}

			let selectedUser = users.find((order) => order.UserID === userId);
			if (selectedUser === undefined || typeof selectedUser !== "object" || typeof selectedUser === "undefined") {
				selectedUser = {
					ID: userId,
					Name: "Not a user",
					Error: "Invalid order: User with the UserID does not exist"
				};
			}
			setCurrentOperation("view");
		}
	};

	const handleTokenAction = async (action) => {
		if (isManagingTokens) return;
		setIsManagingTokens(true);

		try {
			const result = await postDynamicData({
				Action: action,
				TokenType: formFields.TokenType || "activation"
			}, `admin/users/tokens/${selectedUser.UserID}`, null);

			displayError(result.message, "success");
			closeForm();

			if (result.loggedOut) {
				handleUserChange(null);
				navigate("/signin");
			}
		} catch (error) {
			displayError(error.message || error);
		} finally {
			setIsManagingTokens(false);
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

	const renderUsers = () => {
		if (Array.isArray(users) && users.length > 0) {
			return (
				<>
					{users.map((user) => (
						<tr key={user.UserID}>
							<td> {user.UserID}</td>
							<td> {user.Email}</td>
							<td> {roleMap[user.RoleID]}</td>
							<td> {statusMap[user.StatusID]}</td>
							<td>
								{renderAdminButtons(user)}
								<Button className="user-select-button" onClick={() => handleSelectUser(user, "view")}>
									View user
								</Button>
								<Button className="user-select-button" onClick={() => handleViewEmailTransactions(user.UserID)}>
									View email transactions
								</Button>
								{user.CustomerID && (
									<Button className="user-select-button" onClick={() => handleViewOrders(user.CustomerID)}>
										View orders
									</Button>
								)}
							</td>
						</tr>
					))}
				</>
			);
		} else {
			return <h3>{renderContent("usersadmin.section.no_users", "No users available")}</h3>;
		}
	};

	const renderOtherButtons = () => {
		return (
			<Button className="user-add-button" onClick={() => handleAddNewUser("add")}>
				{renderContent("usersadmin.button.add_new_user", "Add new user")}
			</Button>
	)};

	const renderAdminButtons = (user) => {
		if (currentUser && currentUser.RoleID === 4) {
			return (
				<>
					<Button className="user-select-button" disabled={currentUser.UserID === user.UserID} onClick={() => handleSelectUser(user, "activation")}>
						{user.StatusID === 1 ? "Ban" : "Activate"} User
					</Button>
					<Button className="user-select-button" onClick={() => handleSelectUser(user, "modify")}>
						{renderContent("usersadmin.button.modify_user", "Modify user")}
					</Button>
					<Button className="user-select-button" onClick={() => handleSelectUser(user, "tokens")}>
						{renderContent("usersadmin.token.title", "Manage tokens")}
					</Button>
				</>
			);
		}
	};

	const renderBasedOnUser = () => {
		if (selectedUser && currentOperation === "view") {
			return (
				<div id="partform" className="partform d-flex justify-content-center align-items-center">
					<Form className="adminForm border rounded shadow p-4 bg-opaque">
						<div className="d-flex justify-content-end mb-3">
							<CloseButton onClick={() => closeForm()} />
						</div>
						<h4 className=" mb-3">{renderContent("usersadmin.section.user_details", "User details")}</h4>
						{Object.keys(selectedUser).map((key, index) => (
							<ul key={index}>
								<li>
									<b>{key}</b>:{" "}
									{key === "Url" || key === "Image_Url" ? (
										<a href={selectedUser[key]} target="_blank" rel="noopener noreferrer">
											{selectedUser[key]}
										</a>
									) : key === "StatusID" ? (
										statusMap[selectedUser[key]]
									) : key === "RoleID" ? (
										roleMap[selectedUser[key]]
									) : typeof selectedUser[key] === "boolean" ? (
										selectedUser[key] === 1 ? "True" : "False" 
									) : typeof selectedUser[key] === "object" ? (
											renderNestedObject(selectedUser[key])
									) : key === "ProfileImage" ? (
										<Image
											src={process.env.PUBLIC_URL + "/profile_images/" + selectedUser[key]}
											alt={key}
											style={{ width: "100px", height: "auto" }}
										/>
										
									) : (
										selectedUser[key]
									)}
								</li>
							</ul>
						))}
					</Form>
				</div>
			);
		}
	};

	const renderNestedObject = (nestedObj) => {
		return (
			<ul>
				{Object.entries(nestedObj).map(([key, value], idx) => (
					<li key={idx}>
						<span>
							<b>{value.AddressTypeID === 1 ? "Billing" : value.AddressTypeID === 2 ? "Shipping" : key}</b>:{" "}
						</span>
					{typeof value === "object" && value !== null ? (
						renderNestedObject(value)
					) : (
						value
					)}
					</li>
				))}
			</ul>
		);
	};

	const renderConfirmation = () => {
		if (!currentUser || currentUser.RoleID !== 4 || !selectedUser || currentOperation !== "activation") return null;

			return (
				<div id="partform" className="partform d-flex justify-content-center align-items-center">
					<Form onSubmit={handleSubmit} className="adminForm border rounded shadow p-4 bg-opaque">
						<div className="d-flex justify-content-end mb-3">
							<CloseButton onClick={() => closeForm()} />
						</div>
						{currentOperation === "activation" ? (
							<>
							<h4 className="mb-3">
								{selectedUser.StatusID === 1
									? renderContent("usersadmin.section.confirm_ban_user", "Are you sure you want to ban this user?")
									: renderContent("usersadmin.section.confirm_activate_user", "Are you sure you want to activate this user?")}
							</h4>
								<ul>
									<p><b>{renderContent("usersadmin.label.current_activation_status", "Current activation status:")}</b> {statusMap[selectedUser.StatusID]} </p>
									<p><b>{renderContent("usersadmin.label.id", "ID:")}</b> {selectedUser.UserID} </p>
									<p><b>{renderContent("usersadmin.label.email", "Email:")}</b> {selectedUser.Email} </p>
									<p><b>{renderContent("usersadmin.label.name", "Name:")}</b> {selectedUser.Name} </p>
								</ul>
							</>
						) : (
							<>
								<h4 className=" mb-3">{renderContent("usersadmin.section.unsupported_operation", "Unsupported operation type")}</h4>
							</>
						)}
						<Button variant="primary" type="submit" disabled={currentUser.UserID === selectedUser.UserID}>
							Yes
						</Button>						
						<Button variant="primary" style={{"background-color": "#990000"}} onClick={() => closeForm()}>
							No
						</Button>
					</Form>
				</div>
			);
	};

	const renderTokenManagement = () => {
		if (!selectedUser || currentOperation !== "tokens") return null;

		const tokenType = formFields.TokenType || "activation";

		const tokenOptions = [
			["activation", renderContent("usersadmin.token.activation", "Activation links")],
			["password_reset", renderContent("usersadmin.token.password_reset", "Password reset links")],
			["admin_added_user", renderContent("usersadmin.token.invitation", "Invitation links")],
			["session", renderContent("usersadmin.token.session", "All login sessions")],
			["all", renderContent("usersadmin.token.all", "All tokens and login sessions")]
		];

		return (
			<div className="partform d-flex justify-content-center align-items-center">
				<Form className="adminForm border rounded shadow p-4 bg-opaque" onSubmit={(event) => {
					event.preventDefault();
					handleTokenAction("revoke");
				}}>
					<div className="d-flex justify-content-end mb-3">
						<CloseButton onClick={closeForm} disabled={isManagingTokens} />
					</div>

					<h4>{renderContent("usersadmin.token.title", "Manage tokens")}</h4>
					<p>{selectedUser.Email}</p>

					<Form.Select
						className="mb-3"
						name="TokenType"
						value={tokenType}
						onChange={handleInputChange}
						disabled={isManagingTokens}
						aria-label={renderContent("usersadmin.token.type", "Token type")}
					>
						{tokenOptions.map(([value, label]) => (
							<option key={value} value={value}>{label}</option>
						))}
					</Form.Select>

					<p>
						{renderContent(
							"usersadmin.token.explanation",
							"Revoked links stop working. Revoking sessions signs the user out on their next authenticated request."
						)}
					</p>

					<Button type="submit" variant="danger" disabled={isManagingTokens}>
						{renderContent("usersadmin.token.revoke", "Revoke selected tokens")}
					</Button>

					{((selectedUser.StatusID === 2 && tokenType === "activation") ||
						(selectedUser.StatusID === 5 && tokenType === "admin_added_user")) && (
						<>
							<p className="mt-3">
								{renderContent(
									"usersadmin.token.reissue_explanation",
									"A replacement link invalidates earlier links of this type and allows the user to complete registration or activate their account."
								)}
							</p>

							<Button
								type="button"
								className="mt-2"
								disabled={isManagingTokens}
								onClick={() => handleTokenAction("reissue")}
							>
								{renderContent("usersadmin.token.reissue", "Send replacement link")}
							</Button>
						</>
					)}
				</Form>
			</div>
		);
	};

	const searchButton = () => {
		return (
			<>
				<Button onClick={() => handleSearchRendering()}>{renderContent("usersadmin.search.toggle", "Toggle search")}</Button>
				<Button onClick={() => clearSearchTerm()}  disabled={Object.entries(searchTerm).length === 0}>{renderContent("usersadmin.search.clear", "Clear search")}</Button>
			</>
		)
	}

	const renderSearch = () => {
		if (searchToggle && users) {
			return (
			<div className="searchForm">
				<Form
					className="bg-opaque"
					onSubmit={fetchSearchTermData}
					style={{ width: "400px" }}
				>
					<Dropdown>
						<Dropdown.Toggle variant="success" id="dropdown-basic">
							{searchKey || "Choose search type"}
						</Dropdown.Toggle>

						<Dropdown.Menu>
							{Object.keys(users[0] || {}).map((key) => (
								<Dropdown.Item
									key={key}
									onClick={() => handleSearchKey(key)}>
									{key}

								</Dropdown.Item>
							))}
						</Dropdown.Menu>
					</Dropdown>
					{renderSearchInput(searchKey)}
					<Button style={{ width: "40%" }} type="submit">
						Search
					</Button>
					<Button style={{ width: "40%" }} onClick={() => clearSearchTerm()} disabled={!searchToggle}>
					Clear
					</Button>
				</Form>
				<br />
			</div>
			)
		}
	}
	
	const renderSearchInput = (key) => {
		if (!key) return;
		return (
			<>
				<Form.Group className="mb-3">
					<Form.Label>{key}</Form.Label>
					<Form.Control 
					type="text" 
					id={key}
					name={key} 
					value={searchTerm[key] || ""} 
					onChange={handleSearchTerm} 
					/>
				</Form.Group>
				<Form.Group className="mb-3">
					<Form.Check
						type="checkbox"
						label="Strict search"
						name="strict"
						onChange={handleSearchTerm}
						id="strict"
						checked={Boolean(searchTerm.strict)}
					/>
				</Form.Group>
				<Form.Group className="mb-3">
					<Form.Check
						type="checkbox"
						label="Inverted search"
						name="inverted"
						onChange={handleSearchTerm}
						id="inverted"
						checked={Boolean(searchTerm.inverted)}
					/>
				</Form.Group>
			</>
		);
	};


	const renderTooltip = (props) => (
		<Tooltip id="button-tooltip" {...props}>
			Password must be at least 9 characters long, include 1 capital letter, and 1 number.
		</Tooltip>
	);
	
	const renderAddUserForm = () => {
		if (currentOperation !== "add") return;
		// Name, Email, RoleID, Department
		return (
			<div>
				<Container
					style={{
						display: "flex",
						justifyContent: "center",
						alignItems: "center",
						minHeight: "90vh"
					}}>
					<div
						style={{
							width: "75rem",
							padding: "20px",
							borderRadius: "8px",
							boxShadow: "0 4px 8px rgba(0,0,0,0.1)"
						}}>
							
						<Form onSubmit={handleSubmit} className="adminForm border rounded shadow p-4 bg-opaque">
							<div className="d-flex justify-content-end mb-3">
								<CloseButton onClick={() => closeForm()} />
							</div>
							<h1>{renderContent("usersadmin.title.signup", "Sign up")}</h1>

							<Form.Group className="mb-3">
								<Form.Label>{renderContent("usersadmin.label.name_form", "Name")}</Form.Label>
								<Form.Control
									type="text"
									placeholder={renderContent("usersadmin.placeholder.name", "Enter Name")}
									required
									name="Name"
									value={formFields.Name}
									onChange={handleInputChange}
								/>
							</Form.Group>

							<Form.Group className="mb-3" controlId="formBasicEmail">
								<Form.Label>{renderContent("usersadmin.label.email_form", "Email address")}</Form.Label>
								<Form.Control
									type="Email"
									placeholder={renderContent("usersadmin.placeholder.email", "Enter Email")}
									required
									name="Email"
									value={formFields.Email}
									onChange={handleInputChange}
									className={EmailValid ? "valid-input" : "invalid-input"}
								/>
							</Form.Group>

							<Form.Group className="mb-3">
								<Form.Label>{renderContent("usersadmin.label.role", "Role")}</Form.Label>
								<Form.Select name="RoleID" value={formFields.RoleID} onChange={handleInputChange}>
									<option disabled>
										Guest
									</option>
									<option value="2">
										Customer
									</option>
									<option disabled>
										Employee
									</option>
									<option value="4">
										Admin
									</option>
								</Form.Select>
							</Form.Group>

							{formFields && formFields.RoleID === "4" && (
							<Form.Group className="mb-3">
								<Form.Label>{renderContent("usersadmin.label.department", "Department")}</Form.Label>
								<Form.Control
									type="text"
									placeholder={renderContent("usersadmin.placeholder.department", "Enter department")}
									required
									name="Department"
									value={formFields.Department}
									onChange={handleInputChange}
								/>
							</Form.Group>
							)}

							<Button type={isLoading ? "" : "submit"} style={{ width: "100%" }} disabled={isLoading}>
								{isLoading ? (
									<>
										<Spinner as="span" animation="border" size="sm" role="status" aria-hidden="true" />
										<span className="visually-hidden">Loading...</span>
									</>
								) : (
									renderContent("usersadmin.button.send_invitation", "Send invitation")
								)}
							</Button>
						</Form>

					</div>
				</Container>
			</div>
		);
	};

	const renderUserModification = () => {
		if (currentUser && currentUser.RoleID === 4 && selectedUser && currentOperation === "modify") {
			const viewOnly = ["UserID", "Email"];
			return (
				<div id="partform" className="partform d-flex justify-content-center align-items-center">
					<Form onSubmit={handleSubmit} className="adminForm border rounded shadow p-4 bg-opaque">
						<div className="d-flex justify-content-end mb-3">
							<CloseButton onClick={() => closeForm()} />
						</div>
						<h4 className=" mb-3">{renderContent("usersadmin.button.modify_user_form", "Modify user")}</h4>
						{Object.keys(selectedUser).map((key, index) => (
							<ul key={index}>
									<b>{key}</b>:{" "}
									{key === "StatusID" ? (
										statusMap[selectedUser[key]]
									) : viewOnly.includes(key) && key !== "Password" ? (
										selectedUser[key]
									)  : typeof selectedUser[key] === "boolean" ? (
										selectedUser[key] === 1 ? "True" : "False" 
									) : typeof selectedUser[key] === "object" ? (
											renderNestedObject(selectedUser[key])
									) : key === "ProfileImage" ? (
										<Image
											src={process.env.PUBLIC_URL + "/profile_images/" + selectedUser[key]}
											alt={key}
											style={{ width: "100px", height: "auto" }}
										/>
									) : (
										<Form.Group className="mb-3">
											<Form.Control
												type="text"
												placeholder={selectedUser[key]}
												name={key}
												onChange={handleInputChange}
											/>
										</Form.Group>
									)}
							</ul>
						))}
						<Button variant="primary" type="submit">
							{renderContent("usersadmin.button.modify_user", "Modify user")}
						</Button>
					</Form>
				</div>
			);
		}
	};

	return (
		<div>
			{renderBasedOnUser()}
			{renderOtherButtons()}
			{searchButton()}
			{renderSearch()}
			{renderAddUserForm()}
			{renderTokenManagement()}
			{renderConfirmation()}
			{renderUserModification()}
			{renderPagination()}
			<h1>{renderContent("usersadmin.title.manage", "Manage Users")}</h1>
			<Table responsive="md" hover bordered className="table-striped">
				<thead>
					<tr>
						<th className="order-by" onClick={() => handleOrderBy("UserID")}>{renderContent("usersadmin.table.userid", "UserID")} {renderSortIcon("UserID")}</th>
						<th className="order-by" onClick={() => handleOrderBy("Email")}>{renderContent("usersadmin.table.email", "Email")} {renderSortIcon("Email")}</th>
						<th className="order-by" onClick={() => handleOrderBy("RoleID")}>{renderContent("usersadmin.table.role", "Role")} {renderSortIcon("RoleID")}</th>
						<th className="order-by" onClick={() => handleOrderBy("StatusID")}>{renderContent("usersadmin.table.status", "Status")} {renderSortIcon("StatusID")}</th>
						<th>{renderContent("usersadmin.table.actions", "Actions")}</th>
			 
					</tr>
				</thead>
				<tbody>{renderUsers()}</tbody>
			</Table>
		</div>
	);
};


export default UsersAdmin;
